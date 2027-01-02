import { useEffect, useMemo, useState } from "react";
import {
  POSTER_META,
  POSTER_PATHS,
  POSTER_PATHS_SM,
  POSTER_SIZES,
  computeRobotFraming,
  computeViewportAtZ0,
  projectFramingToScreen,
} from "../lib/robotFraming";

function readScreenSize() {
  if (typeof window === "undefined") {
    return { width: 1280, height: 720 };
  }
  return { width: window.innerWidth, height: window.innerHeight };
}

/**
 * Lightweight theme-matched robot poster aligned to the exact Three.js camera framing.
 * Renders underneath the live canvas until WebGL paints a verified model frame,
 * and doubles as the complete visual fallback when WebGL is unavailable.
 */
export default function RobotPoster({
  isDark,
  pathname,
  visible,
  reducedMotion = false,
  animateFloat = false,
}) {
  const [size, setSize] = useState(readScreenSize);
  const [mounted, setMounted] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible && !mounted) {
      setMounted(true);
    }
  }

  useEffect(() => {
    let rafId = null;
    const onResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        setSize(readScreenSize());
      });
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  useEffect(() => {
    if (visible || !mounted) return undefined;
    const delayMs = reducedMotion ? 0 : 320;
    const timer = window.setTimeout(() => setMounted(false), delayMs);
    return () => window.clearTimeout(timer);
  }, [visible, mounted, reducedMotion]);

  const themeKey = isDark ? "dark" : "light";
  const src = POSTER_PATHS[themeKey];
  const srcSm = POSTER_PATHS_SM[themeKey];
  const meta = POSTER_META[themeKey];

  const box = useMemo(() => {
    const viewport = computeViewportAtZ0(size.width, size.height);
    const framing = computeRobotFraming(pathname, viewport, size.width, size.height);
    return projectFramingToScreen(framing, size.width, size.height, meta);
  }, [pathname, size.width, size.height, meta]);

  if (!mounted) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 select-none will-change-transform"
      style={{
        width: `${box.width.toFixed(1)}px`,
        height: `${box.height.toFixed(1)}px`,
        transform: `translate3d(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px, 0)`,
        opacity: box.opacity,
        transition: reducedMotion ? "none" : "opacity 220ms ease",
      }}
    >
      <img
        src={src}
        srcSet={`${srcSm} 380w, ${src} ${meta.width}w`}
        sizes={POSTER_SIZES}
        alt=""
        aria-hidden="true"
        data-robot-poster="true"
        width={meta.width}
        height={meta.height}
        fetchPriority="high"
        decoding="async"
        draggable={false}
        className={`h-full w-full max-w-none ${animateFloat && !reducedMotion ? "robot-poster-float" : ""}`}
      />
    </div>
  );
}
