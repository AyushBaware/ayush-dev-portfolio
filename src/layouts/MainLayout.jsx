import { useLocation, useOutlet } from "react-router-dom";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ClickRipple from "../components/ClickRipple";
import RobotPoster from "../components/RobotPoster";
import RouteErrorBoundary from "../components/RouteErrorBoundary";
import CanvasErrorBoundary from "../components/3d/CanvasErrorBoundary";
import { shouldSkip3DForDataSaver } from "../components/3d/qualityManager";
import { useTheme } from "../context/ThemeContext";
import { PAGE_TRANSITION } from "../lib/motion";
import { CANVAS_FADE_EASE, SCENE_CROSSFADE_MS } from "../lib/robotFraming";

const CanvasStage = lazy(() => import("../components/3d/CanvasStage"));

function useReducedMotionPreference() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReduced(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export default function MainLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotionPreference();

  const [skip3DForDataSaver] = useState(() => shouldSkip3DForDataSaver());
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  // "loading" | "ready" | "fallback"
  const [sceneState, setSceneState] = useState(() =>
    shouldSkip3DForDataSaver() ? "fallback" : "loading"
  );

  // Let initial hero text and active-theme poster paint before starting heavy 3D chunk work.
  useEffect(() => {
    if (skip3DForDataSaver) return undefined;
    let cancelled = false;
    let idleId = null;
    let timerId = null;
    let innerRaf = null;

    const start3D = () => {
      if (!cancelled) setShouldLoad3D(true);
    };

    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        if (cancelled) return;
        if (typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(start3D, { timeout: 250 });
        } else {
          timerId = window.setTimeout(start3D, 0);
        }
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(outerRaf);
      if (innerRaf !== null) window.cancelAnimationFrame(innerRaf);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [skip3DForDataSaver]);

  // Attach before CanvasStage (and its module-level useGLTF.preload) evaluates so early
  // DRACOLoader fetch rejections never race ahead of CanvasStage's useEffect or flood console.
  useEffect(() => {
    if (!shouldLoad3D || skip3DForDataSaver || sceneState !== "loading") return undefined;
    let reported = false;
    const vendorThreePrefix = `${window.location.origin}/assets/vendor-three-`;

    const onUnhandledRejection = (event) => {
      const reason = event?.reason;
      const targetUrl = String(
        reason?.target?.src || reason?.target?.responseURL || ""
      );
      const message = String(reason?.message || (typeof reason === "string" ? reason : ""));
      const stack = String(reason?.stack || "");
      const combined = `${message} ${targetUrl}`;

      const matchesSceneAsset =
        /draco_decoder|draco_wasm_wrapper|\/draco\/|robot_playground-transformed\.glb|DRACOLoader|_loadLibrary/i.test(
          `${combined} ${stack}`
        ) ||
        (reason instanceof Event && /\/draco\/|robot_playground/i.test(targetUrl));

      const isVendorThreeStartupFetch =
        /failed to fetch|networkerror/i.test(message) &&
        stack.includes(vendorThreePrefix);

      if (!matchesSceneAsset && !isVendorThreeStartupFetch) return;
      event.preventDefault();
      if (!reported) {
        reported = true;
        if (typeof console !== "undefined" && typeof console.warn === "function") {
          console.warn("[3d] Falling back to static poster: decoder or model asset failed.");
        }
        setSceneState("fallback");
      }
    };

    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => window.removeEventListener("unhandledrejection", onUnhandledRejection);
  }, [shouldLoad3D, skip3DForDataSaver, sceneState]);

  const handleSceneReady = useCallback(() => {
    setSceneState("ready");
  }, []);

  const handleScenePending = useCallback(() => {
    setSceneState((prev) => (prev === "fallback" ? prev : "loading"));
  }, []);

  const handleCanvasFallback = useCallback(() => {
    setSceneState("fallback");
  }, []);

  const handleExitComplete = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const pageKey = location.pathname.startsWith("/projects")
    ? "/projects"
    : location.pathname;

  const isDark = theme === "dark";
  const canvasReady = sceneState === "ready";
  const showPoster = !canvasReady;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full overflow-x-clip bg-[var(--bg)] text-[var(--text)] transition-colors duration-200">
        <ClickRipple />

        {/* Persistent studio backdrop: poster renders immediately; live 3D crossfades in once a model frame is painted */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 h-screen w-full overflow-hidden"
          style={{
            background: isDark
              ? "radial-gradient(circle at 74% 46%, rgba(34, 211, 238, 0.08), transparent 44%), radial-gradient(circle at 24% 58%, rgba(99, 102, 241, 0.06), transparent 48%), var(--bg)"
              : "radial-gradient(circle at 74% 46%, rgba(14, 116, 144, 0.08), transparent 44%), radial-gradient(circle at 24% 58%, rgba(99, 102, 241, 0.05), transparent 48%), var(--bg)",
          }}
        >
          <RobotPoster
            isDark={isDark}
            pathname={location.pathname}
            visible={showPoster}
            reducedMotion={reducedMotion}
            animateFloat={!reducedMotion && !skip3DForDataSaver && sceneState !== "fallback"}
          />

          {!skip3DForDataSaver && shouldLoad3D && sceneState !== "fallback" && (
            <div
              data-canvas-ready={canvasReady ? "true" : "false"}
              className="absolute inset-0 h-full w-full"
              style={{
                opacity: canvasReady ? 1 : 0,
                transition: reducedMotion
                  ? "none"
                  : `opacity ${SCENE_CROSSFADE_MS}ms ${CANVAS_FADE_EASE}`,
              }}
            >
              <CanvasErrorBoundary onError={handleCanvasFallback} fallback={null}>
                <Suspense fallback={null}>
                  <CanvasStage
                    onSceneReady={handleSceneReady}
                    onScenePending={handleScenePending}
                    onFallback={handleCanvasFallback}
                    reducedMotion={reducedMotion}
                  />
                </Suspense>
              </CanvasErrorBoundary>
            </div>
          )}
        </div>

        {/* Soft vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{ background: "var(--vignette)" }}
        />

        {/* Main UI layer — immediately interactive independent of WebGL readiness */}
        <div className="relative z-20 flex min-h-screen flex-col pointer-events-none">
          <Navbar />

          <main className="flex-1">
            <AnimatePresence
              mode="wait"
              initial={false}
              onExitComplete={handleExitComplete}
            >
              <motion.div
                key={pageKey}
                initial={PAGE_TRANSITION.initial}
                animate={PAGE_TRANSITION.animate}
                exit={PAGE_TRANSITION.exit}
                className="w-full"
              >
                <RouteErrorBoundary resetKey={location.pathname}>
                  <Suspense
                    fallback={<div className="min-h-[60vh]" aria-hidden="true" />}
                  >
                    {outlet}
                  </Suspense>
                </RouteErrorBoundary>
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer />
        </div>
      </div>
    </MotionConfig>
  );
}
