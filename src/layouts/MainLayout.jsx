import { Outlet, useLocation } from "react-router-dom";
import { Suspense, useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Scene from "../components/3d/Scene";
import Loader from "../components/Loader";
import { PAGE_TRANSITION } from "../lib/motion";

// Loader stays up at least this long so it never flashes on fast/cached loads
const MIN_LOADER_TIME = 1800;
// Hard ceiling — if loading isn't done by now, stop blocking the user
const MAX_LOADER_TIME = 6000;
// If progress hasn't moved at all for this long, treat it as stalled
const STALL_TIMEOUT = 3000;

export default function MainLayout() {
  const location = useLocation();
  const { progress } = useProgress();
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [forceHide, setForceHide] = useState(false);

  const showLoader = !forceHide && !hasLoaded;

  useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_LOADER_TIME);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (progress === 100 && minTimeElapsed && !hasLoaded) {
      const doneTimer = setTimeout(() => setHasLoaded(true), 0);
      return () => clearTimeout(doneTimer);
    }
    return undefined;
  }, [progress, minTimeElapsed, hasLoaded]);

  useEffect(() => {
    if (progress === 100) return undefined;
    const stallTimer = setTimeout(() => setForceHide(true), STALL_TIMEOUT);
    return () => clearTimeout(stallTimer);
  }, [progress]);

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

  const pageKey = location.pathname.startsWith("/projects")
    ? "/projects"
    : location.pathname;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full overflow-x-clip bg-[var(--bg)] text-[var(--text)] transition-colors duration-200">
        <AnimatePresence>
          {showLoader && <Loader progress={progress} />}
        </AnimatePresence>

        {/* Background 3D canvas (persistent across all routes, never remounted) */}
        <div className="pointer-events-none fixed inset-0 z-0 h-screen w-full">
          <Canvas shadows="soft" camera={{ position: [0, 0, 5], fov: 50 }}>
            <Suspense fallback={null}>
              <Scene />
            </Suspense>
          </Canvas>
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
            <AnimatePresence mode="wait">
              <motion.div
                key={pageKey}
                initial={PAGE_TRANSITION.initial}
                animate={PAGE_TRANSITION.animate}
                exit={PAGE_TRANSITION.exit}
                transition={PAGE_TRANSITION.transition}
                className="w-full"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>

          <Footer />
        </div>
      </div>
    </MotionConfig>
  );
}
