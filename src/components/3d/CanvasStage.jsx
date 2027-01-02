import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "../../context/ThemeContext";
import CanvasErrorBoundary from "./CanvasErrorBoundary";
import Scene from "./Scene";
import {
  QUALITY_PRESETS,
  detectInitialQuality,
  probeWebGLCapabilities,
} from "./qualityManager";

const MAX_CONTEXT_LOSS_RETRIES = 2;
const CONTEXT_RESTORE_TIMEOUT_MS = 4000;

function StudioFallback() {
  // MainLayout renders the aligned theme-matched RobotPoster underneath whenever fallback is active.
  return null;
}

export default function CanvasStage({
  onSceneReady,
  onScenePending,
  onFallback,
  reducedMotion: reducedMotionProp,
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [webglCaps] = useState(() => probeWebGLCapabilities());
  const webglSupported = webglCaps.supported;
  const [permanentlyFailed, setPermanentlyFailed] = useState(false);
  const [restoreEpoch, setRestoreEpoch] = useState(0);
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== "undefined" && document.hidden
  );
  const [localReducedMotion, setLocalReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const reducedMotion =
    typeof reducedMotionProp === "boolean" ? reducedMotionProp : localReducedMotion;
  const [isPhone, setIsPhone] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640
  );
  const [initialQuality] = useState(() =>
    detectInitialQuality({
      reducedMotion,
      isPhone: typeof window !== "undefined" && window.innerWidth < 640,
      caps: webglCaps,
    })
  );
  const [qualityTier, setQualityTier] = useState(initialQuality);
  const activePreset = QUALITY_PRESETS[qualityTier] || QUALITY_PRESETS.medium;
  const initialPreset = QUALITY_PRESETS[initialQuality] || QUALITY_PRESETS.medium;

  const canvasElRef = useRef(null);
  const rendererRef = useRef(null);
  const lossCountRef = useRef(0);
  const restoreTimerRef = useRef(null);
  const onFallbackRef = useRef(onFallback);
  const onScenePendingRef = useRef(onScenePending);
  const onSceneReadyRef = useRef(onSceneReady);

  useEffect(() => {
    onSceneReadyRef.current = onSceneReady;
  }, [onSceneReady]);

  const handleSceneReady = useCallback(() => {
    onSceneReadyRef.current?.();
  }, []);

  useEffect(() => {
    onFallbackRef.current = onFallback;
  }, [onFallback]);
  useEffect(() => {
    onScenePendingRef.current = onScenePending;
  }, [onScenePending]);

  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = isDark ? 1.0 : 0.94;
    }
  }, [isDark]);

  useEffect(() => {
    if (!webglSupported) {
      onFallback?.();
    }
  }, [webglSupported, onFallback]);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (typeof reducedMotionProp === "boolean") return undefined;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setLocalReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [reducedMotionProp]);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 639px)");
    const onChange = (e) => setIsPhone(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const clearRestoreTimer = useCallback(() => {
    if (restoreTimerRef.current !== null) {
      window.clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = null;
    }
  }, []);

  const failPermanently = useCallback(() => {
    clearRestoreTimer();
    setPermanentlyFailed(true);
    onFallbackRef.current?.();
  }, [clearRestoreTimer]);

  const handleContextLost = useCallback(
    (event) => {
      event.preventDefault();
      lossCountRef.current += 1;
      // Show poster immediately while keeping <Canvas> mounted for bounded restoration.
      onScenePendingRef.current?.();
      clearRestoreTimer();

      if (lossCountRef.current > MAX_CONTEXT_LOSS_RETRIES) {
        failPermanently();
        return;
      }

      restoreTimerRef.current = window.setTimeout(() => {
        failPermanently();
      }, CONTEXT_RESTORE_TIMEOUT_MS);
    },
    [clearRestoreTimer, failPermanently]
  );

  const handleContextRestored = useCallback(() => {
    clearRestoreTimer();
    setRestoreEpoch((prev) => prev + 1);
  }, [clearRestoreTimer]);

  useEffect(() => {
    return () => {
      clearRestoreTimer();
      const el = canvasElRef.current;
      if (el) {
        el.removeEventListener("webglcontextlost", handleContextLost);
        el.removeEventListener("webglcontextrestored", handleContextRestored);
      }
    };
  }, [clearRestoreTimer, handleContextLost, handleContextRestored]);

  const handleCreated = useCallback(
    ({ gl }) => {
      rendererRef.current = gl;
      gl.shadowMap.autoUpdate = false;
      gl.shadowMap.needsUpdate = true;
      const el = gl.domElement;
      if (canvasElRef.current && canvasElRef.current !== el) {
        canvasElRef.current.removeEventListener("webglcontextlost", handleContextLost);
        canvasElRef.current.removeEventListener(
          "webglcontextrestored",
          handleContextRestored
        );
      }
      canvasElRef.current = el;
      el.addEventListener("webglcontextlost", handleContextLost, false);
      el.addEventListener("webglcontextrestored", handleContextRestored, false);
    },
    [handleContextLost, handleContextRestored]
  );

  const handleQualityChange = useCallback((nextTier) => {
    if (QUALITY_PRESETS[nextTier]) {
      setQualityTier(nextTier);
    }
  }, []);

  if (!webglSupported || permanentlyFailed) {
    return <StudioFallback />;
  }

  return (
    <CanvasErrorBoundary
      onError={failPermanently}
      fallback={<StudioFallback />}
    >
      <Canvas
        shadows="percentage"
        dpr={[1, initialPreset.dprMax]}
        frameloop={tabHidden ? "never" : "demand"}
        camera={{ position: [0, 0, 5], fov: 50, near: 0.1, far: 60 }}
        gl={{
          antialias: !isPhone && initialPreset.tier !== "low",
          powerPreference: isPhone ? "default" : "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isDark ? 1.0 : 0.94,
          alpha: true,
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={handleCreated}
      >
        <Suspense fallback={null}>
          <Scene
            onSceneReady={handleSceneReady}
            restoreEpoch={restoreEpoch}
            reducedMotion={reducedMotion}
            tabHidden={tabHidden}
            initialQualityTier={initialQuality}
            qualityPreset={activePreset}
            envResolution={initialPreset.envResolution}
            onQualityChange={handleQualityChange}
          />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
