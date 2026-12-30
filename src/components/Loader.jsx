import { motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";
import { STUDIO_EASE } from "../lib/motion";

const CURVE_DURATION_MS = 1900;
const CURVE_CEILING = 96;

export default function Loader({ progress = 0 }) {
  const smoothProgress = useMotionValue(0);
  const width = useTransform(smoothProgress, (v) => `${v}%`);
  const label = useTransform(smoothProgress, (v) => `${Math.round(v)}%`);
  const status = useTransform(smoothProgress, (v) => {
    if (v < 30) return "Preparing studio";
    if (v < 70) return "Loading 3D model";
    if (v < 100) return "Setting lights";
    return "Ready";
  });

  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    const start = performance.now();
    let frameId;

    const tick = () => {
      const elapsed = performance.now() - start;
      const t = Math.min(elapsed / CURVE_DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const timeTarget = eased * CURVE_CEILING;

      const real = progressRef.current;
      const target = real >= 100 ? 100 : Math.max(timeTarget, real);

      const current = smoothProgress.get();
      const next = current + (target - current) * 0.14;
      smoothProgress.set(next);

      if (real >= 100 && target - next < 0.15) {
        smoothProgress.set(100);
        return;
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [smoothProgress]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: STUDIO_EASE } }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[var(--bg)] px-6"
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
    >
      <div className="w-full max-w-xs">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-heading text-base font-semibold tracking-tight text-[var(--text)]">
            Ayush Baware
          </p>
          <motion.span className="font-mono text-xs font-medium text-[var(--accent)]">
            {label}
          </motion.span>
        </div>

        <div className="mt-4 h-[3px] w-full overflow-hidden rounded-full bg-[var(--border)]">
          <motion.div
            className="h-full rounded-full bg-[var(--accent)]"
            style={{ width }}
          />
        </div>

        <motion.p className="mt-3 text-xs text-[var(--text-subtle)]">
          {status}
        </motion.p>
      </div>
    </motion.div>
  );
}
