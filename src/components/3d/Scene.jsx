import { useLocation } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useStudio } from "../../context/StudioContext";
import { useCallback, useRef, useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import {
  BASE_CAMERA_Z,
  computeRobotFraming,
  getBreakpoint,
  getRouteKind,
} from "../../lib/robotFraming";
import {
  AdaptiveQualityController,
  QUALITY_PRESETS,
  yieldToMain,
} from "./qualityManager";
import Robot from "./Robot";

const BASE_CAMERA_POS = new THREE.Vector3(0, 0, BASE_CAMERA_Z);
const DEFAULT_ACCENT_DARK = new THREE.Color("#22d3ee");
const DEFAULT_ACCENT_LIGHT = new THREE.Color("#0e7490");

// Flight & reduced-motion fade durations (seconds)
const MIN_FLIGHT_DURATION = 1.45;
const MAX_FLIGHT_DURATION = 1.78;
const REDUCED_FADE_OUT_S = 0.16;
const REDUCED_FADE_IN_S = 0.2;

/**
 * Cubic Hermite scalar evaluation with end velocity = 0.
 * Zero velocity at start when v0 = 0 (no jump), exact C1 continuity when retargeting mid-flight.
 */
function hermiteValue(p0, v0, p1, T, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  return h00 * p0 + h10 * (T * v0) + h01 * p1;
}

function hermiteVelocity(p0, v0, p1, T, u) {
  const u2 = u * u;
  const dh00 = 6 * u2 - 6 * u;
  const dh10 = 3 * u2 - 4 * u + 1;
  return (dh00 * (p0 - p1)) / T + dh10 * v0;
}

function clampVelVec(vec, maxSpeed) {
  const len = vec.length();
  if (len > maxSpeed && len > 0) {
    vec.multiplyScalar(maxSpeed / len);
  }
}

/**
 * Generates a single lightweight radial shadow texture once (zero per-frame FBO cost).
 */
function createFloorShadowTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.06,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.24)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function Scene({
  onSceneReady,
  restoreEpoch = 0,
  reducedMotion = false,
  tabHidden = false,
  initialQualityTier = "high",
  qualityPreset = QUALITY_PRESETS.high,
  envResolution = 256,
  onQualityChange,
}) {
  const { theme } = useTheme();
  const { lookAtCta, projectAccent, projectScrollRef } = useStudio();
  const location = useLocation();
  const path = location.pathname;
  const groupRef = useRef(null);
  const shadowRef = useRef(null);
  const accentLightRef = useRef(null);
  const keyLightRef = useRef(null);
  const { viewport, invalidate } = useThree();

  const isDark = theme === "dark";
  const route = getRouteKind(path);

  const pathRef = useRef(path);
  const isDarkRef = useRef(isDark);
  const reducedMotionRef = useRef(reducedMotion);
  const tabHiddenRef = useRef(tabHidden);
  const projectAccentRef = useRef(projectAccent);
  const presetRef = useRef(qualityPreset);
  const onSceneReadyRef = useRef(onSceneReady);
  const onQualityChangeRef = useRef(onQualityChange);

  const robotMountedRef = useRef(false);
  const mountedRef = useRef(true);
  const compileTokenRef = useRef(0);
  const readyStateRef = useRef({
    compiling: false,
    compiled: false,
    frames: 0,
    notified: false,
  });
  const qualityControllerRef = useRef(new AdaptiveQualityController(initialQualityTier));
  const pointerRef = useRef({ x: 0, y: 0 });
  const pointerWeightRef = useRef(0);
  const activationStartRef = useRef(null);
  const activeUntilRef = useRef(0);
  const idleTimerRef = useRef(null);
  const reducedFramesLeftRef = useRef(3);
  const lastFrameWallMsRef = useRef(null);
  const shadowFrameCounterRef = useRef(0);
  const shadowDirtyRef = useRef(false);
  const qualityDirtyRef = useRef(true);
  const cachedFramingRef = useRef(null);
  const resizeDirtyRef = useRef(true);

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const wake = useCallback(
    (durationMs = 1200, reducedFrames = 2) => {
      if (tabHiddenRef.current) return;
      clearIdleTimer();
      const now = performance.now();
      activeUntilRef.current = Math.max(activeUntilRef.current, now + durationMs);
      reducedFramesLeftRef.current = Math.max(reducedFramesLeftRef.current, reducedFrames);
      invalidate();
    },
    [clearIdleTimer, invalidate]
  );

  // Recompute cached framing only when path or viewport actually changes (never per frame).
  const refreshFraming = useCallback(
    (activePath, activeViewport) => {
      const width = typeof window !== "undefined" ? window.innerWidth : 1280;
      const height = typeof window !== "undefined" ? window.innerHeight : 720;
      const framing = computeRobotFraming(activePath, activeViewport, width, height);
      cachedFramingRef.current = framing;
      resizeDirtyRef.current = false;
      return framing;
    },
    []
  );

  useEffect(() => {
    pathRef.current = path;
    resizeDirtyRef.current = true;
    wake(2200, 3);
  }, [path, wake]);

  useEffect(() => {
    isDarkRef.current = isDark;
    shadowDirtyRef.current = true;
    wake(650, 3);
  }, [isDark, wake]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    clearIdleTimer();
    lastFrameWallMsRef.current = null;
    qualityControllerRef.current.resetWindow();
    wake(reducedMotion ? 100 : 800, 3);
  }, [reducedMotion, clearIdleTimer, wake]);

  useEffect(() => {
    tabHiddenRef.current = tabHidden;
    if (tabHidden) {
      clearIdleTimer();
      lastFrameWallMsRef.current = null;
    } else {
      qualityControllerRef.current.resetWindow();
      lastFrameWallMsRef.current = null;
      wake(500, 2);
    }
  }, [tabHidden, clearIdleTimer, wake]);

  useEffect(() => {
    projectAccentRef.current = projectAccent;
    wake(1100, 2);
  }, [projectAccent, wake]);

  useEffect(() => {
    wake(1100, 2);
  }, [lookAtCta, wake]);

  useEffect(() => {
    presetRef.current = qualityPreset;
    qualityDirtyRef.current = true;
    shadowDirtyRef.current = Boolean(qualityPreset.shadowsEnabled);
    if (keyLightRef.current) {
      keyLightRef.current.castShadow = Boolean(qualityPreset.shadowsEnabled);
      if (keyLightRef.current.shadow) {
        const prevSize = keyLightRef.current.shadow.mapSize.x;
        if (prevSize !== qualityPreset.shadowMapSize) {
          keyLightRef.current.shadow.mapSize.set(
            qualityPreset.shadowMapSize,
            qualityPreset.shadowMapSize
          );
          if (keyLightRef.current.shadow.map) {
            keyLightRef.current.shadow.map.dispose();
            keyLightRef.current.shadow.map = null;
          }
        }
      }
    }
    wake(400, 2);
  }, [qualityPreset, wake]);

  useEffect(() => {
    onSceneReadyRef.current = onSceneReady;
  }, [onSceneReady]);

  useEffect(() => {
    onQualityChangeRef.current = onQualityChange;
  }, [onQualityChange]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      compileTokenRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (restoreEpoch > 0) {
      compileTokenRef.current += 1;
      activationStartRef.current = null;
      pointerWeightRef.current = 0;
      if (groupRef.current) {
        groupRef.current.visible = false;
      }
      if (shadowRef.current) {
        shadowRef.current.visible = false;
      }
      readyStateRef.current = {
        compiling: false,
        compiled: false,
        frames: 0,
        notified: false,
      };
      shadowDirtyRef.current = false;
      qualityDirtyRef.current = true;
      wake(1000, 3);
    }
  }, [restoreEpoch, wake]);

  // Passive window listeners: restore pointer tracking under pointer-events-none canvas and wake active rendering.
  useEffect(() => {
    const onPointerMove = (e) => {
      if (reducedMotionRef.current) return;
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerRef.current.x = (e.clientX / w) * 2 - 1;
      pointerRef.current.y = -((e.clientY / h) * 2 - 1);
      wake(1200, 1);
    };

    const onScroll = () => {
      if (getRouteKind(pathRef.current) === "projects") {
        wake(750, 2);
      }
    };

    const onResize = () => {
      resizeDirtyRef.current = true;
      wake(700, 3);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });

    return () => {
      clearIdleTimer();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, [wake, clearIdleTimer]);

  const handleRobotReady = useCallback(() => {
    robotMountedRef.current = true;
    wake(1000, 3);
  }, [wake]);

  const shadowTexture = useMemo(() => createFloorShadowTexture(), []);
  useEffect(() => {
    return () => {
      if (shadowTexture) shadowTexture.dispose();
    };
  }, [shadowTexture]);

  // Flight controller state kept purely in refs (zero re-renders per frame)
  const flightOpacityRef = useRef(1);
  const getFlightOpacity = useCallback(() => flightOpacityRef.current, []);

  const flightRef = useRef({
    route: null,
    active: false,
    elapsed: 0,
    duration: 1.6,
    startPos: new THREE.Vector3(),
    startVelPos: new THREE.Vector3(),
    currPos: new THREE.Vector3(),
    currVelPos: new THREE.Vector3(),
    startScale: 1,
    startVelScale: 0,
    currScale: 1,
    currVelScale: 0,
    startRotY: 0,
    startVelRotY: 0,
    currRotY: 0,
    currVelRotY: 0,
    startOpacity: 1,
    startVelOpacity: 0,
    currVelOpacity: 0,
    startIdleBlend: 1,
    arcLiftY: 0,
    arcDepthZ: 0,
    arcSideX: 0,
    bank: 0,
    turnOffset: 0,
    pitchOffset: 0,
    idleBlend: 1,
    rmPhase: "idle",
    rmElapsed: 0,
    rmRoute: null,
    rmStartOpacity: 1,
  });

  const initializedRef = useRef(false);
  useLayoutEffect(() => {
    if (initializedRef.current || !groupRef.current) return;
    initializedRef.current = true;
    const initial = refreshFraming(pathRef.current, viewport);
    const initialRoute = getRouteKind(pathRef.current);
    const f = flightRef.current;

    f.route = initialRoute;
    f.rmRoute = initialRoute;
    f.startPos.set(initial.pos[0], initial.pos[1], initial.pos[2]);
    f.currPos.copy(f.startPos);
    f.startScale = initial.scale;
    f.currScale = initial.scale;
    f.startRotY = initial.rotY;
    f.currRotY = initial.rotY;
    f.startOpacity = initial.opacity;
    flightOpacityRef.current = initial.opacity;

    groupRef.current.position.copy(f.currPos);
    groupRef.current.scale.setScalar(f.currScale);
    groupRef.current.rotation.set(0, f.currRotY, 0);

    if (shadowRef.current) {
      shadowRef.current.position.set(
        f.currPos.x,
        f.currPos.y - 0.04 * f.currScale,
        f.currPos.z
      );
      shadowRef.current.scale.setScalar(f.currScale * 2.55);
    }
    invalidate();
  }, [viewport, refreshFraming, invalidate]);

  const targetOpacity = useMemo(() => {
    const width = typeof window !== "undefined" ? window.innerWidth : 1280;
    const height = typeof window !== "undefined" ? window.innerHeight : 720;
    return computeRobotFraming(path, viewport, width, height).opacity;
  }, [path, viewport]);

  const _tmpPos = useRef(new THREE.Vector3());
  const _tmpCamTarget = useRef(new THREE.Vector3());
  const _tmpAccentColor = useRef(new THREE.Color());

  useFrame((state, delta) => {
    if (!groupRef.current || tabHiddenRef.current) return;

    const nowMs = performance.now();
    const wallDeltaMs =
      lastFrameWallMsRef.current !== null ? nowMs - lastFrameWallMsRef.current : null;
    lastFrameWallMsRef.current = nowMs;

    // Apply pending renderer quality changes atomically inside the frame loop.
    const preset = presetRef.current;
    if (qualityDirtyRef.current) {
      qualityDirtyRef.current = false;
      const targetDpr = Math.min(window.devicePixelRatio || 1, preset.dprMax);
      if (Math.abs(state.gl.getPixelRatio() - targetDpr) > 0.01) {
        state.gl.setPixelRatio(targetDpr);
      }
      state.gl.shadowMap.autoUpdate = false;
      state.gl.shadowMap.enabled = Boolean(preset.shadowsEnabled);
    }

    // Keep the robot group hidden (visible=false) until precompilation completes so R3F's
    // automatic render pass never issues the 137 model draws before shaders are prepared.
    // Three.js compile(group, camera, targetScene) uses traverse() (not traverseVisible),
    // compiling against the live lights/fog/Environment even while group.visible === false.
    if (robotMountedRef.current && !readyStateRef.current.notified) {
      const rs = readyStateRef.current;
      if (rs.compiling) {
        return;
      }
      if (!rs.compiled) {
        rs.compiling = true;
        const token = ++compileTokenRef.current;
        const { gl: renderer, scene: threeScene, camera: threeCamera } = state;
        const robotGroup = groupRef.current;

        const finishCompile = () => {
          if (!mountedRef.current || compileTokenRef.current !== token) return;
          if (groupRef.current) {
            groupRef.current.visible = true;
          }
          if (shadowRef.current) {
            shadowRef.current.visible = true;
          }
          rs.compiling = false;
          rs.compiled = true;
          if (preset.shadowsEnabled) {
            shadowDirtyRef.current = true;
          }
          wake(900, 3);
        };

        yieldToMain()
          .then(() => {
            if (!mountedRef.current || compileTokenRef.current !== token) return null;
            if (!robotGroup) return null;
            const supportsParallel = Boolean(
              renderer.extensions?.has?.("KHR_parallel_shader_compile")
            );
            if (supportsParallel && typeof renderer.compileAsync === "function") {
              return renderer.compileAsync(robotGroup, threeCamera, threeScene);
            }
            renderer.compile(robotGroup, threeCamera, threeScene);
            return null;
          })
          .catch(() => {
            if (!mountedRef.current || compileTokenRef.current !== token) return;
            try {
              if (robotGroup) {
                renderer.compile(robotGroup, threeCamera, threeScene);
              }
            } catch {
              // continue rendering normally if precompile fails on a quirky driver
            }
          })
          .finally(finishCompile);
        return;
      }
      rs.frames += 1;
      if (rs.frames >= 2) {
        rs.notified = true;
        activationStartRef.current = nowMs;
        pointerWeightRef.current = reducedMotionRef.current ? 0 : 0.01;
        wake(1100, 2);
        onSceneReadyRef.current?.();
      }
    }

    const activePath = pathRef.current;
    const activeRoute = getRouteKind(activePath);
    const target =
      !cachedFramingRef.current || resizeDirtyRef.current
        ? refreshFraming(activePath, state.viewport)
        : cachedFramingRef.current;

    _tmpPos.current.set(target.pos[0], target.pos[1], target.pos[2]);

    const dt = Math.min(delta, 0.05);
    const damp = 1 - Math.exp(-5.5 * dt);
    const f = flightRef.current;
    const isPhoneWidth =
      typeof window !== "undefined" && getBreakpoint(window.innerWidth) === "phone";
    let currentLift = 0;

    if (reducedMotionRef.current) {
      if (f.rmRoute !== activeRoute && f.rmPhase !== "out") {
        f.rmPhase = "out";
        f.rmElapsed = 0;
        f.rmStartOpacity = flightOpacityRef.current;
      }

      if (f.rmPhase === "out") {
        f.rmElapsed += dt;
        const u = Math.min(f.rmElapsed / REDUCED_FADE_OUT_S, 1);
        flightOpacityRef.current = f.rmStartOpacity * (1 - u);
        if (u >= 1) {
          f.currPos.copy(_tmpPos.current);
          f.currScale = target.scale;
          f.currRotY = target.rotY;
          f.route = activeRoute;
          f.rmRoute = activeRoute;
          f.rmPhase = "in";
          f.rmElapsed = 0;
        }
      } else if (f.rmPhase === "in") {
        f.rmElapsed += dt;
        const u = Math.min(f.rmElapsed / REDUCED_FADE_IN_S, 1);
        flightOpacityRef.current = target.opacity * u;
        f.currPos.copy(_tmpPos.current);
        f.currScale = target.scale;
        f.currRotY = target.rotY;
        if (u >= 1) {
          f.rmPhase = "idle";
        }
      } else {
        f.currPos.copy(_tmpPos.current);
        f.currScale = target.scale;
        f.currRotY = target.rotY;
        flightOpacityRef.current = target.opacity;
        f.rmRoute = activeRoute;
      }

      f.active = false;
      f.currVelPos.set(0, 0, 0);
      f.currVelScale = 0;
      f.currVelRotY = 0;
      f.currVelOpacity = 0;
      f.bank = 0;
      f.turnOffset = 0;
      f.pitchOffset = 0;
      f.idleBlend = 0;

      groupRef.current.position.copy(f.currPos);
      groupRef.current.scale.setScalar(f.currScale);
      groupRef.current.rotation.set(0, f.currRotY, 0);

      state.camera.position.copy(BASE_CAMERA_POS);
      state.camera.lookAt(0, 0, 0);
    } else {
      if (f.route !== activeRoute) {
        f.startPos.copy(f.currPos);
        f.startVelPos.copy(f.currVelPos);
        clampVelVec(f.startVelPos, 6.5);

        f.startScale = f.currScale;
        f.startVelScale = THREE.MathUtils.clamp(f.currVelScale, -2.5, 2.5);

        f.startRotY = f.currRotY;
        f.startVelRotY = THREE.MathUtils.clamp(f.currVelRotY, -3.5, 3.5);

        f.startOpacity = flightOpacityRef.current;
        f.startVelOpacity = THREE.MathUtils.clamp(f.currVelOpacity, -2.5, 2.5);
        f.startIdleBlend = f.idleBlend;

        const dist = f.startPos.distanceTo(_tmpPos.current);
        const dx = _tmpPos.current.x - f.startPos.x;
        const duration = THREE.MathUtils.clamp(
          MIN_FLIGHT_DURATION + dist * 0.08,
          MIN_FLIGHT_DURATION,
          MAX_FLIGHT_DURATION
        );

        f.route = activeRoute;
        f.rmRoute = activeRoute;
        f.rmPhase = "idle";
        f.active = true;
        f.elapsed = 0;
        f.duration = duration;

        const liftCap = isPhoneWidth ? 0.3 : 0.5;
        f.arcLiftY = THREE.MathUtils.clamp(dist * 0.16 + 0.1, 0.16, liftCap);
        f.arcDepthZ = -THREE.MathUtils.clamp(
          dist * 0.12,
          0.08,
          isPhoneWidth ? 0.22 : 0.38
        );

        if (Math.abs(dx) < 0.35) {
          const swaySign =
            activeRoute === "skills" || activeRoute === "contact" ? -1 : 1;
          f.arcSideX =
            swaySign *
            THREE.MathUtils.clamp(dist * 0.22 + 0.1, 0.12, isPhoneWidth ? 0.24 : 0.38);
        } else {
          f.arcSideX = 0;
        }
      }

      if (f.active) {
        f.elapsed += dt;
        const T = f.duration;
        const u = Math.min(f.elapsed / T, 1);

        const baseX = hermiteValue(f.startPos.x, f.startVelPos.x, _tmpPos.current.x, T, u);
        const baseY = hermiteValue(f.startPos.y, f.startVelPos.y, _tmpPos.current.y, T, u);
        const baseZ = hermiteValue(f.startPos.z, f.startVelPos.z, _tmpPos.current.z, T, u);

        const baseVx = hermiteVelocity(f.startPos.x, f.startVelPos.x, _tmpPos.current.x, T, u);
        const baseVy = hermiteVelocity(f.startPos.y, f.startVelPos.y, _tmpPos.current.y, T, u);
        const baseVz = hermiteVelocity(f.startPos.z, f.startVelPos.z, _tmpPos.current.z, T, u);

        const s = Math.sin(Math.PI * u);
        const arc = s * s;
        const dArc = (Math.PI / T) * Math.sin(2 * Math.PI * u);

        currentLift = f.arcLiftY * arc;
        f.currPos.set(
          baseX + f.arcSideX * arc,
          baseY + currentLift,
          baseZ + f.arcDepthZ * arc
        );
        f.currVelPos.set(
          baseVx + f.arcSideX * dArc,
          baseVy + f.arcLiftY * dArc,
          baseVz + f.arcDepthZ * dArc
        );

        f.currScale = hermiteValue(f.startScale, f.startVelScale, target.scale, T, u);
        f.currVelScale = hermiteVelocity(f.startScale, f.startVelScale, target.scale, T, u);

        f.currRotY = hermiteValue(f.startRotY, f.startVelRotY, target.rotY, T, u);
        f.currVelRotY = hermiteVelocity(f.startRotY, f.startVelRotY, target.rotY, T, u);

        flightOpacityRef.current = THREE.MathUtils.clamp(
          hermiteValue(f.startOpacity, f.startVelOpacity, target.opacity, T, u),
          0,
          1
        );
        f.currVelOpacity = hermiteVelocity(
          f.startOpacity,
          f.startVelOpacity,
          target.opacity,
          T,
          u
        );

        const takeoffFade = 1 - THREE.MathUtils.smoothstep(u, 0.0, 0.22);
        const landFade = THREE.MathUtils.smoothstep(u, 0.65, 1.0);
        f.idleBlend = Math.max(f.startIdleBlend * takeoffFade, landFade);

        if (u >= 1) {
          f.active = false;
          f.currVelPos.set(0, 0, 0);
          f.currVelScale = 0;
          f.currVelRotY = 0;
          f.currVelOpacity = 0;
          f.idleBlend = 1;
        }
      } else {
        const resizeDamp = 1 - Math.exp(-8 * dt);
        f.currPos.lerp(_tmpPos.current, resizeDamp);
        f.currScale = THREE.MathUtils.lerp(f.currScale, target.scale, resizeDamp);
        f.currRotY = THREE.MathUtils.lerp(f.currRotY, target.rotY, resizeDamp);
        flightOpacityRef.current = THREE.MathUtils.lerp(
          flightOpacityRef.current,
          target.opacity,
          resizeDamp
        );
        f.idleBlend = THREE.MathUtils.lerp(f.idleBlend, 1, 1 - Math.exp(-3.5 * dt));
      }

      const normX = Math.tanh(f.currVelPos.x / 2.2);
      const normY = Math.tanh(f.currVelPos.y / 2.4);
      const targetBank = -normX * 0.16;
      const targetTurn = normX * 0.44;
      const targetPitch = -normY * 0.06;
      const attitudeDamp = 1 - Math.exp(-7.5 * dt);

      f.bank = THREE.MathUtils.lerp(f.bank, targetBank, attitudeDamp);
      f.turnOffset = THREE.MathUtils.lerp(f.turnOffset, targetTurn, attitudeDamp);
      f.pitchOffset = THREE.MathUtils.lerp(f.pitchOffset, targetPitch, attitudeDamp);

      // Smooth activation ramp: zero vertical/pointer snap on poster-to-live handoff.
      const wakeElapsedSec =
        activationStartRef.current !== null
          ? Math.max(0, (nowMs - activationStartRef.current) / 1000)
          : 0;
      const activationWeight =
        activationStartRef.current !== null
          ? THREE.MathUtils.smoothstep(wakeElapsedSec, 0, 0.95)
          : 0;
      pointerWeightRef.current = activationWeight;

      const idleBobY = Math.sin(wakeElapsedSec * 1.1) * 0.075 * f.idleBlend * activationWeight;
      const idleRoll = Math.sin(wakeElapsedSec * 0.72) * 0.015 * f.idleBlend * activationWeight;

      groupRef.current.position.set(
        f.currPos.x,
        f.currPos.y + idleBobY,
        f.currPos.z
      );
      groupRef.current.scale.setScalar(Math.max(0.1, f.currScale));
      groupRef.current.rotation.set(
        f.pitchOffset,
        f.currRotY + f.turnOffset,
        f.bank + idleRoll
      );

      const scrollP =
        activeRoute === "projects"
          ? THREE.MathUtils.clamp(projectScrollRef.current || 0, 0, 1)
          : 0;

      const restX = activeRoute === "projects" ? -Math.sin(scrollP * Math.PI) * 0.22 : 0;
      const restY = activeRoute === "projects" ? (0.5 - scrollP) * 0.34 : 0;
      const restZ = activeRoute === "projects" ? 5 - Math.sin(scrollP * Math.PI) * 0.26 : 5;

      _tmpCamTarget.current.set(restX, restY, restZ);
      state.camera.position.lerp(_tmpCamTarget.current, 1 - Math.exp(-3.6 * dt));
      state.camera.lookAt(0, 0, 0);
    }

    if (shadowRef.current) {
      const s = f.currScale;
      const floorY = f.currPos.y - currentLift - 0.04 * s;
      const liftFade = 1 - THREE.MathUtils.clamp(currentLift * 0.75, 0, 0.45);
      const liftSpread = 1 + THREE.MathUtils.clamp(currentLift * 0.35, 0, 0.22);
      shadowRef.current.position.set(f.currPos.x, floorY, f.currPos.z);
      shadowRef.current.scale.setScalar(s * 2.55 * liftSpread);
      const baseAlpha = isDarkRef.current ? 0.52 : 0.2;
      shadowRef.current.material.opacity =
        baseAlpha * flightOpacityRef.current * liftFade;
    }

    if (accentLightRef.current) {
      const desiredHex =
        activeRoute === "projects" && projectAccentRef.current
          ? projectAccentRef.current
          : null;
      if (desiredHex) {
        _tmpAccentColor.current.set(desiredHex);
      } else {
        _tmpAccentColor.current.copy(
          isDarkRef.current ? DEFAULT_ACCENT_DARK : DEFAULT_ACCENT_LIGHT
        );
      }
      if (reducedMotionRef.current) {
        accentLightRef.current.color.copy(_tmpAccentColor.current);
      } else {
        accentLightRef.current.color.lerp(
          _tmpAccentColor.current,
          1 - Math.exp(-3.2 * dt)
        );
      }
      const targetIntensity =
        activeRoute === "projects"
          ? isDarkRef.current
            ? 2.8
            : 1.4
          : isDarkRef.current
            ? 1.65
            : 0.9;
      accentLightRef.current.intensity = reducedMotionRef.current
        ? targetIntensity
        : THREE.MathUtils.lerp(accentLightRef.current.intensity, targetIntensity, damp);
    }

    // Demand-mode scheduling: full refresh when active, calm throttled cadence when idle, 0 FPS under reduced motion.
    const isInitializing = !readyStateRef.current.notified;
    const isActive =
      isInitializing ||
      f.active ||
      f.rmPhase !== "idle" ||
      nowMs < activeUntilRef.current;

    // Update shadow map only when enabled and dirty or actively animating (saves ~50 draw calls/frame while idle).
    if (preset.shadowsEnabled && state.gl.shadowMap.enabled) {
      if (shadowDirtyRef.current) {
        shadowDirtyRef.current = false;
        shadowFrameCounterRef.current = 0;
        state.gl.shadowMap.needsUpdate = true;
      } else if (isActive && preset.shadowUpdateEvery > 0) {
        shadowFrameCounterRef.current += 1;
        if (shadowFrameCounterRef.current >= preset.shadowUpdateEvery) {
          shadowFrameCounterRef.current = 0;
          state.gl.shadowMap.needsUpdate = true;
        }
      }
    }

    // Sample active-mode frame duration for adaptive quality controller with hysteresis.
    if (
      !isInitializing &&
      isActive &&
      !reducedMotionRef.current &&
      wallDeltaMs !== null
    ) {
      const nextTier = qualityControllerRef.current.recordFrame(wallDeltaMs);
      if (nextTier) {
        onQualityChangeRef.current?.(nextTier);
      }
    }

    clearIdleTimer();
    if (reducedMotionRef.current) {
      if (isInitializing || f.rmPhase !== "idle" || reducedFramesLeftRef.current > 0) {
        reducedFramesLeftRef.current = Math.max(0, reducedFramesLeftRef.current - 1);
        invalidate();
      }
    } else if (isActive) {
      invalidate();
    } else {
      const idleDelayMs = Math.max(33, Math.round(1000 / (preset.idleFps || 20)));
      idleTimerRef.current = window.setTimeout(() => {
        idleTimerRef.current = null;
        if (!tabHiddenRef.current) {
          invalidate();
        }
      }, idleDelayMs);
    }
  });

  const sparkleCount =
    route === "home" ? qualityPreset.sparklesHome : qualityPreset.sparklesSub;

  return (
    <>
      <fog attach="fog" args={[isDark ? "#070b12" : "#e9edf2", 9.5, 26]} />

      {/* Procedural studio softbox environment (baked once at initial tier resolution) */}
      <Environment resolution={envResolution} frames={1} environmentIntensity={0.45}>
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#f0f6fc"
          scale={[10, 4, 1]}
          position={[0, 6, 4]}
          rotation={[Math.PI / 2.4, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#67e8f9"
          scale={[6, 6, 1]}
          position={[6, 1.5, -2]}
          rotation={[0, -Math.PI / 2.4, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#94a3b8"
          scale={[6, 5, 1]}
          position={[-6, 1.5, -3]}
          rotation={[0, Math.PI / 2.2, 0]}
        />
      </Environment>

      {/* Calm studio 3-point lighting */}
      <hemisphereLight
        args={[
          isDark ? "#bfd6ec" : "#f8fafc",
          isDark ? "#0d1626" : "#9aa8ba",
          isDark ? 0.58 : 0.98,
        ]}
      />
      <directionalLight
        ref={keyLightRef}
        position={[5, 8, 6]}
        intensity={isDark ? 1.85 : 2.15}
        color={isDark ? "#e6f2ff" : "#fffaf5"}
        castShadow={qualityPreset.shadowsEnabled}
        shadow-mapSize={[qualityPreset.shadowMapSize, qualityPreset.shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      {/* Subtle cool opposite fill */}
      <pointLight
        position={[-7, 2.2, -3.5]}
        intensity={isDark ? 1.05 : 0.45}
        color="#7c93b8"
      />
      {/* Dynamic cyan / Projects accent rim light */}
      <pointLight
        ref={accentLightRef}
        position={[4.2, 2.6, -2.1]}
        intensity={isDark ? 1.65 : 0.9}
        color={isDark ? "#22d3ee" : "#0e7490"}
      />

      {/* Sparse calm ambient studio dust (scales with quality tier, frozen for reduced motion) */}
      {sparkleCount > 0 && (
        <Sparkles
          count={sparkleCount}
          scale={9}
          size={1.4}
          speed={reducedMotion ? 0 : qualityPreset.tier === "low" ? 0.14 : 0.22}
          opacity={isDark ? 0.2 : 0.26}
          color={isDark ? "#67e8f9" : "#0e7490"}
        />
      )}

      {/* Soft grounded floor shadow disc tracking the robot and softening during flight lift */}
      {shadowTexture && (
        <mesh
          ref={shadowRef}
          visible={false}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={-1}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={shadowTexture}
            transparent
            opacity={isDark ? 0.52 : 0.2}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Keep hidden until precompilation completes so R3F never emits premature model draws. */}
      {/* Never add dynamic position/scale/rotation JSX props here — useFrame owns flight & idle */}
      <group ref={groupRef} visible={false}>
        <Robot
          targetOpacity={targetOpacity}
          getOpacity={getFlightOpacity}
          isDark={isDark}
          lookAtCta={lookAtCta}
          isHome={route === "home"}
          reducedMotion={reducedMotion}
          pointerRef={pointerRef}
          pointerWeightRef={pointerWeightRef}
          onReady={handleRobotReady}
        />
      </group>
    </>
  );
}
