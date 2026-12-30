import { useLocation } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useStudio } from "../../context/StudioContext";
import { useCallback, useRef, useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import Robot from "./Robot";

const INTRO_DURATION_MS = 2000;
const INTRO_STORAGE_KEY = "studio_intro_done";
const BASE_CAMERA_POS = new THREE.Vector3(0, 0, 5);
const DEFAULT_ACCENT_DARK = new THREE.Color("#22d3ee");
const DEFAULT_ACCENT_LIGHT = new THREE.Color("#0e7490");

// Flight & reduced-motion fade durations (seconds)
const MIN_FLIGHT_DURATION = 1.45;
const MAX_FLIGHT_DURATION = 1.78;
const REDUCED_FADE_OUT_S = 0.16;
const REDUCED_FADE_IN_S = 0.2;

function getBreakpoint(width) {
  if (width < 640) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}

function getRouteKind(path) {
  if (path === "/") return "home";
  if (path === "/about") return "about";
  if (path === "/skills") return "skills";
  if (path === "/projects" || path.startsWith("/projects/")) return "projects";
  if (path === "/contact") return "contact";
  return "notfound";
}

function hasPlayedIntro() {
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markIntroPlayed() {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch {
    // ignore storage errors in private browsing
  }
}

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

/**
 * Pure framing calculation using live window dimensions + route path.
 * Never pass position/scale/rotation as dynamic JSX props on <group ref={groupRef}>.
 */
function computeFraming(path, viewport) {
  const width = typeof window !== "undefined" ? window.innerWidth : 1280;
  const height = typeof window !== "undefined" ? window.innerHeight : 720;
  const bp = getBreakpoint(width);
  const route = getRouteKind(path);

  if (bp === "phone") {
    if (route === "about") {
      return { pos: [0, -1.55, -2.5], scale: 0.78, rotY: -0.22, opacity: 0.22 };
    }
    if (route === "skills") {
      return { pos: [0, -1.35, -2.8], scale: 0.85, rotY: 0.2, opacity: 0.2 };
    }
    if (route === "projects") {
      return { pos: [0, -1.55, -2.6], scale: 0.8, rotY: -0.32, opacity: 0.22 };
    }
    if (route === "contact") {
      return { pos: [0, -1.75, -2.4], scale: 0.74, rotY: 0.28, opacity: 0.22 };
    }
    if (route === "notfound") {
      return { pos: [0, -1.9, -1.5], scale: 0.7, rotY: -0.18, opacity: 0.84 };
    }
    // Home phone: cleanly below text, CTAs, 3-column facts, and availability note
    return { pos: [0, -2.42, -1.4], scale: 0.62, rotY: -0.18, opacity: 1 };
  }

  if (bp === "tablet") {
    if (route === "about") {
      return { pos: [1.3, -1.4, -2.4], scale: 0.92, rotY: -0.38, opacity: 0.24 };
    }
    if (route === "skills") {
      return { pos: [0, -1.5, -2.7], scale: 1.05, rotY: 0.22, opacity: 0.22 };
    }
    if (route === "projects") {
      return { pos: [1.4, -1.45, -2.5], scale: 0.95, rotY: -0.4, opacity: 0.22 };
    }
    if (route === "contact") {
      return { pos: [-1.25, -1.65, -2.2], scale: 0.88, rotY: 0.34, opacity: 0.28 };
    }
    if (route === "notfound") {
      return { pos: [0, -1.8, -1.1], scale: 0.95, rotY: -0.2, opacity: 0.86 };
    }
    // Home tablet (640–1023px): exact measured model bounds (top +2.15*s, bottom -0.22*s)
    // keep the entire robot + antenna + floor disc cleanly below the centered glass panel.
    const z = -0.75;
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    const vH = viewport.height * d;
    const extraWrap = width < 720 ? 18 : 0;
    const panelBottomPx = (height <= 720 ? 458 : 518) + extraWrap;
    const topEdgeFrac = (panelBottomPx + 14) / height;
    const availFrac = Math.max(0.26, 0.98 - topEdgeFrac);
    const maxScaleH = (availFrac * vH) / 2.37;
    const maxScaleW = (vW * 0.9) / 3.04;
    const scale = THREE.MathUtils.clamp(Math.min(maxScaleH, maxScaleW), 0.58, 1.08);
    const topWorldY = (0.5 - topEdgeFrac) * vH;
    const y = topWorldY - 2.15 * scale;
    return { pos: [0, y, z], scale, rotY: -0.18, opacity: 1 };
  }

  // Desktop (1024px+): robot visible on ALL routes — hero on Home, free space / dimmed on sub-pages
  if (route === "about") {
    const z = -1.9;
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    return {
      pos: [vW * 0.31, -1.25, z],
      scale: 1.08,
      rotY: -0.48,
      opacity: 0.28,
    };
  }

  if (route === "skills") {
    return { pos: [0, -1.45, -3.4], scale: 1.65, rotY: 0.24, opacity: 0.24 };
  }

  if (route === "projects") {
    const z = -2.2;
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    return {
      pos: [vW * 0.32, -1.15, z],
      scale: 1.18,
      rotY: -0.46,
      opacity: 0.28,
    };
  }

  if (route === "contact") {
    // Lower-left free space below email and social buttons on Contact
    const z = -1.5;
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    return {
      pos: [-vW * 0.28, -1.95, z],
      scale: 0.86,
      rotY: 0.36,
      opacity: 0.42,
    };
  }

  if (route === "notfound") {
    const z = -0.8;
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    const vH = viewport.height * d;
    const scale = Math.max(1.05, Math.min(1.42, (vH * 0.6) / 2.12));
    return {
      pos: [Math.min(vW * 0.24, vW * 0.5 - scale * 1.2 - 0.3), -scale * 1.02, z],
      scale,
      rotY: -0.28,
      opacity: 0.9,
    };
  }

  // Home desktop: full robot, floating shapes, and floor disc visible without clipping or panel overlap
  const z = -0.35;
  const depthRatio = (5 - z) / 5;
  const vW = viewport.width * depthRatio;
  const vH = viewport.height * depthRatio;
  const maxScaleH = (vH * 0.68) / 2.28;
  const maxScaleW = (vW * 0.48) / 3.04;
  const scale = Math.max(1.04, Math.min(1.52, maxScaleH, maxScaleW));

  const visualHalfWidth = scale * 1.5;
  const rightMargin = Math.max(0.28, vW * 0.035);
  const maxX = vW * 0.5 - visualHalfWidth - rightMargin;
  const preferredX = Math.max(visualHalfWidth + 0.08, vW * 0.255);
  const x = Math.min(preferredX, maxX);
  const y = -scale * 0.92;

  return { pos: [x, y, z], scale, rotY: -0.22, opacity: 1 };
}

export default function Scene({
  introReady = false,
  reducedMotion = false,
  isPhone = false,
}) {
  const { theme } = useTheme();
  const { lookAtCta, projectAccent, projectScrollRef } = useStudio();
  const location = useLocation();
  const path = location.pathname;
  const groupRef = useRef(null);
  const shadowRef = useRef(null);
  const accentLightRef = useRef(null);
  const { viewport } = useThree();

  const isDark = theme === "dark";
  const route = getRouteKind(path);

  const pathRef = useRef(path);
  const isDarkRef = useRef(isDark);
  const reducedMotionRef = useRef(reducedMotion);
  const projectAccentRef = useRef(projectAccent);
  const introReadyRef = useRef(introReady);
  const isPhoneRef = useRef(isPhone);

  useEffect(() => {
    pathRef.current = path;
  }, [path]);
  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);
  useEffect(() => {
    projectAccentRef.current = projectAccent;
  }, [projectAccent]);
  useEffect(() => {
    introReadyRef.current = introReady;
  }, [introReady]);
  useEffect(() => {
    isPhoneRef.current = isPhone;
  }, [isPhone]);

  const shadowTexture = useMemo(() => createFloorShadowTexture(), []);
  useEffect(() => {
    return () => {
      if (shadowTexture) shadowTexture.dispose();
    };
  }, [shadowTexture]);

  const introPendingRef = useRef(!reducedMotion && !hasPlayedIntro());
  const introStartMsRef = useRef(null);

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
    // Reduced-motion fade-out -> instant reposition -> fade-in state
    rmPhase: "idle",
    rmElapsed: 0,
    rmRoute: null,
    rmStartOpacity: 1,
  });

  const initializedRef = useRef(false);
  useLayoutEffect(() => {
    if (initializedRef.current || !groupRef.current) return;
    initializedRef.current = true;
    const initial = computeFraming(pathRef.current, viewport);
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
  }, [viewport]);

  const targetOpacity = computeFraming(path, viewport).opacity;

  const _tmpPos = useRef(new THREE.Vector3());
  const _tmpCamTarget = useRef(new THREE.Vector3());
  const _tmpAccentColor = useRef(new THREE.Color());

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const activePath = pathRef.current;
    const activeRoute = getRouteKind(activePath);
    const target = computeFraming(activePath, state.viewport);
    _tmpPos.current.set(target.pos[0], target.pos[1], target.pos[2]);

    const dt = Math.min(delta, 0.05);
    const damp = 1 - Math.exp(-5.5 * dt);
    const f = flightRef.current;
    let currentLift = 0;

    if (reducedMotionRef.current) {
      // Reduced motion: simple fade-out at old spot -> snap while hidden -> fade-in at new spot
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
      // Detect route transition and start (or smoothly retarget mid-flight) a 1.45-1.78s curved flight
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

        // Gentle curved path: slight lift + subtle depth arc + small lateral sway on vertical hops
        const liftCap = isPhoneRef.current ? 0.3 : 0.5;
        f.arcLiftY = THREE.MathUtils.clamp(dist * 0.16 + 0.1, 0.16, liftCap);
        f.arcDepthZ = -THREE.MathUtils.clamp(dist * 0.12, 0.08, isPhoneRef.current ? 0.22 : 0.38);

        if (Math.abs(dx) < 0.35) {
          const swaySign = activeRoute === "skills" || activeRoute === "contact" ? -1 : 1;
          f.arcSideX = swaySign * THREE.MathUtils.clamp(dist * 0.22 + 0.1, 0.12, isPhoneRef.current ? 0.24 : 0.38);
        } else {
          f.arcSideX = 0;
        }
      }

      if (f.active) {
        f.elapsed += dt;
        const T = f.duration;
        const u = Math.min(f.elapsed / T, 1);

        // C1-continuous Cubic Hermite base path (start pos & vel preserved on mid-flight clicks)
        const baseX = hermiteValue(f.startPos.x, f.startVelPos.x, _tmpPos.current.x, T, u);
        const baseY = hermiteValue(f.startPos.y, f.startVelPos.y, _tmpPos.current.y, T, u);
        const baseZ = hermiteValue(f.startPos.z, f.startVelPos.z, _tmpPos.current.z, T, u);

        const baseVx = hermiteVelocity(f.startPos.x, f.startVelPos.x, _tmpPos.current.x, T, u);
        const baseVy = hermiteVelocity(f.startPos.y, f.startVelPos.y, _tmpPos.current.y, T, u);
        const baseVz = hermiteVelocity(f.startPos.z, f.startVelPos.z, _tmpPos.current.z, T, u);

        // Smooth bell curve sin^2(pi*u): zero value and zero slope at both ends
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

        // Scale, base rotation, and opacity travel in lockstep with the exact same flight curve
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

        // Fade idle floating out smoothly on takeoff and back in gently on landing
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
        // Resting / window resize tracking: crisp without launching a full route flight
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

      // Bank (roll Z), turn toward travel heading (Y), and tiny pitch (X) driven by velocity
      const normX = Math.tanh(f.currVelPos.x / 2.2);
      const normY = Math.tanh(f.currVelPos.y / 2.4);
      const targetBank = -normX * 0.16;
      const targetTurn = normX * 0.44;
      const targetPitch = -normY * 0.06;
      const attitudeDamp = 1 - Math.exp(-7.5 * dt);

      f.bank = THREE.MathUtils.lerp(f.bank, targetBank, attitudeDamp);
      f.turnOffset = THREE.MathUtils.lerp(f.turnOffset, targetTurn, attitudeDamp);
      f.pitchOffset = THREE.MathUtils.lerp(f.pitchOffset, targetPitch, attitudeDamp);

      // Gentle idle floating blended softly back in after landing
      const t = state.clock.elapsedTime;
      const idleBobY = Math.sin(t * 1.1) * 0.075 * f.idleBlend;
      const idleRoll = Math.sin(t * 0.72) * 0.015 * f.idleBlend;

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

      // Gentle scroll-linked camera movement on Projects
      const scrollP =
        activeRoute === "projects"
          ? THREE.MathUtils.clamp(projectScrollRef.current || 0, 0, 1)
          : 0;

      const restX = activeRoute === "projects" ? -Math.sin(scrollP * Math.PI) * 0.22 : 0;
      const restY = activeRoute === "projects" ? (0.5 - scrollP) * 0.34 : 0;
      const restZ = activeRoute === "projects" ? 5 - Math.sin(scrollP * Math.PI) * 0.26 : 5;

      // One-time 2-second studio camera reveal when loader clears
      if (introPendingRef.current && introReadyRef.current) {
        if (introStartMsRef.current === null) {
          introStartMsRef.current = performance.now();
          markIntroPlayed();
        }
        const elapsed = performance.now() - introStartMsRef.current;
        const progress = Math.min(elapsed / INTRO_DURATION_MS, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const offset = 1 - eased;
        state.camera.position.set(
          restX + 0.52 * offset,
          restY + 0.3 * offset,
          restZ - 1.05 * offset
        );
        state.camera.lookAt(0, 0, 0);
        if (progress >= 1) {
          introPendingRef.current = false;
        }
      } else {
        _tmpCamTarget.current.set(restX, restY, restZ);
        state.camera.position.lerp(_tmpCamTarget.current, 1 - Math.exp(-3.6 * dt));
        state.camera.lookAt(0, 0, 0);
      }
    }

    // Keep soft floor shadow grounded on the flight floor plane and soften it during lift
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

    // Smoothly shift accent rim light across Projects (calmer cyan everywhere else)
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
  });

  const sparkleCount = isPhone
    ? route === "home"
      ? 10
      : 6
    : route === "home"
      ? 24
      : 12;

  return (
    <>
      <fog attach="fog" args={[isDark ? "#070b12" : "#e9edf2", 9.5, 26]} />

      {/* Procedural studio softbox environment (baked once, zero external HDR requests) */}
      <Environment resolution={isPhone ? 128 : 256} frames={1} environmentIntensity={0.45}>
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
        position={[5, 8, 6]}
        intensity={isDark ? 1.85 : 2.15}
        color={isDark ? "#e6f2ff" : "#fffaf5"}
        castShadow
        shadow-mapSize={isPhone ? [512, 512] : [1024, 1024]}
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

      {/* Sparse calm ambient studio dust (heavily reduced on phones, frozen for reduced motion) */}
      <Sparkles
        count={sparkleCount}
        scale={9}
        size={1.4}
        speed={reducedMotion ? 0 : isPhone ? 0.14 : 0.22}
        opacity={isDark ? 0.2 : 0.26}
        color={isDark ? "#67e8f9" : "#0e7490"}
      />

      {/* Soft grounded floor shadow disc tracking the robot and softening during flight lift */}
      {shadowTexture && (
        <mesh
          ref={shadowRef}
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

      {/* Never add dynamic position/scale/rotation JSX props here — useFrame owns flight & idle */}
      <group ref={groupRef}>
        <Robot
          targetOpacity={targetOpacity}
          getOpacity={getFlightOpacity}
          isDark={isDark}
          lookAtCta={lookAtCta}
          isHome={route === "home"}
          reducedMotion={reducedMotion}
        />
      </group>
    </>
  );
}
