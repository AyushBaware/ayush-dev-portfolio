import { useLocation, useOutlet } from "react-router-dom";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";
import ClickRipple from "../components/ClickRipple";
import { useTheme } from "../context/ThemeContext";
import { PAGE_TRANSITION } from "../lib/motion";

const CanvasStage = lazy(() => import("../components/3d/CanvasStage"));

// Loader stays up at least this long so it never flashes on fast/cached loads
const MIN_LOADER_TIME = 1800;
// Hard ceiling — if loading isn't done by now, stop blocking the user
const MAX_LOADER_TIME = 6000;
// If progress hasn't moved at all for this long, treat it as stalled
const STALL_TIMEOUT = 3000;

export default function MainLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const { theme } = useTheme();
  const [sceneProgress, setSceneProgress] = useState(0);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [forceHide, setForceHide] = useState(false);

  const showLoader = !forceHide && !hasLoaded;

  const handleSceneProgress = useCallback((value) => {
    setSceneProgress((prev) => (value > prev ? value : prev));
  }, []);

  const handleCanvasFallback = useCallback(() => {
    setForceHide(true);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_LOADER_TIME);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (sceneProgress === 100 && minTimeElapsed && !hasLoaded) {
      const doneTimer = setTimeout(() => setHasLoaded(true), 0);
      return () => clearTimeout(doneTimer);
    }
    return undefined;
  }, [sceneProgress, minTimeElapsed, hasLoaded]);

  useEffect(() => {
    if (sceneProgress === 100) return undefined;
    const stallTimer = setTimeout(() => setForceHide(true), STALL_TIMEOUT);
    return () => clearTimeout(stallTimer);
  }, [sceneProgress]);

  useEffect(() => {
    const hardTimer = setTimeout(() => setForceHide(true), MAX_LOADER_TIME);
    return () => clearTimeout(hardTimer);
  }, []);

  useEffect(() => {
    document.body.style.overflow = showLoader ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showLoader]);

  const handleExitComplete = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const pageKey = location.pathname.startsWith("/projects")
    ? "/projects"
    : location.pathname;

  const isDark = theme === "dark";

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full overflow-x-clip bg-[var(--bg)] text-[var(--text)] transition-colors duration-200">
        <AnimatePresence>
          {showLoader && <Loader progress={sceneProgress} />}
        </AnimatePresence>

        <ClickRipple />

        {/* Background 3D canvas (lazy chunk, persistent across all routes, never remounted) */}
        <div
          className="pointer-events-none fixed inset-0 z-0 h-screen w-full"
          style={{
            background: isDark
              ? "radial-gradient(circle at 74% 46%, rgba(34, 211, 238, 0.08), transparent 44%), radial-gradient(circle at 24% 58%, rgba(99, 102, 241, 0.06), transparent 48%), var(--bg)"
              : "radial-gradient(circle at 74% 46%, rgba(14, 116, 144, 0.08), transparent 44%), radial-gradient(circle at 24% 58%, rgba(99, 102, 241, 0.05), transparent 48%), var(--bg)",
          }}
        >
          <Suspense fallback={null}>
            <CanvasStage
              onProgress={handleSceneProgress}
              onFallback={handleCanvasFallback}
              introReady={!showLoader}
            />
          </Suspense>
        </div>

        {/* Soft vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{ background: "var(--vignette)" }}
        />

        {/* Main UI layer */}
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
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer />
        </div>
      </div>
    </MotionConfig>
  );
}
