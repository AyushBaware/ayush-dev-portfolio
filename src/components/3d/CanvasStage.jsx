import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import * as THREE from "three";
import { useTheme } from "../../context/ThemeContext";
import CanvasErrorBoundary from "./CanvasErrorBoundary";
import Scene from "./Scene";

function detectWebGLSupport() {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

function StudioFallback({ isDark }) {
  return (
    <div
      aria-hidden="true"
      className="h-full w-full"
      style={{
        background: isDark
          ? "radial-gradient(circle at 72% 48%, rgba(34, 211, 238, 0.14), transparent 44%), radial-gradient(circle at 26% 62%, rgba(99, 102, 241, 0.10), transparent 50%), var(--bg)"
          : "radial-gradient(circle at 72% 48%, rgba(14, 116, 144, 0.12), transparent 44%), radial-gradient(circle at 26% 62%, rgba(99, 102, 241, 0.08), transparent 50%), var(--bg)",
      }}
    />
  );
}

function ProgressBridge({ onProgress }) {
  const { progress } = useProgress();
  useEffect(() => {
    onProgress?.(progress);
  }, [progress, onProgress]);
  return null;
}

export default function CanvasStage({ onProgress, onFallback, introReady }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [webglSupported] = useState(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== "undefined" && document.hidden
  );
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [isPhone, setIsPhone] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640
  );
  const [isLowCore] = useState(() => {
    if (typeof navigator === "undefined") return false;
    return (navigator.hardwareConcurrency || 8) <= 4;
  });

  const canvasElRef = useRef(null);
  const rendererRef = useRef(null);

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
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 639px)");
    const onChange = (e) => setIsPhone(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const handleContextLost = useCallback(
    (event) => {
      event.preventDefault();
      setContextLost(true);
      onFallback?.();
    },
    [onFallback]
  );

  const handleContextRestored = useCallback(() => {
    setContextLost(false);
  }, []);

  useEffect(() => {
    return () => {
      const el = canvasElRef.current;
      if (el) {
        el.removeEventListener("webglcontextlost", handleContextLost);
        el.removeEventListener("webglcontextrestored", handleContextRestored);
      }
    };
  }, [handleContextLost, handleContextRestored]);

  const handleCreated = useCallback(
    ({ gl }) => {
      rendererRef.current = gl;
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

  if (!webglSupported || contextLost) {
    return <StudioFallback isDark={isDark} />;
  }

  // Cap DPR to keep GPU load low on HiDPI displays and phones.
  const dpr = isPhone || isLowCore ? [1, 1] : [1, 1.5];

  return (
    <CanvasErrorBoundary
      onError={onFallback}
      fallback={<StudioFallback isDark={isDark} />}
    >
      <Canvas
        shadows="soft"
        dpr={dpr}
        frameloop={tabHidden ? "never" : "always"}
        camera={{ position: [0, 0, 5], fov: 50, near: 0.1, far: 60 }}
        gl={{
          antialias: !isPhone,
          powerPreference: isPhone ? "default" : "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: isDark ? 1.0 : 0.94,
          alpha: true,
        }}
        onCreated={handleCreated}
      >
        <ProgressBridge onProgress={onProgress} />
        <Suspense fallback={null}>
          <Scene
            introReady={introReady}
            reducedMotion={reducedMotion}
            isPhone={isPhone}
          />
        </Suspense>
      </Canvas>
    </CanvasErrorBoundary>
  );
}
