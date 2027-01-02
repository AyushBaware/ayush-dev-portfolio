import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  POSTER_FADE_EASE,
  POSTER_META,
  POSTER_PATHS,
  POSTER_PATHS_SM,
  POSTER_SIZES,
  SCENE_CROSSFADE_MS,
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
 * Coordinates a simultaneous opacity crossfade with the live canvas (ease-in fade-out
 * paired with canvas ease-out fade-in) and unmounts only after the transition finishes.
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
  const visibleRef = useRef(visible);
  const unmountTimerRef = useRef(null);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  const clearUnmountTimer = useCallback(() => {
    if (unmountTimerRef.current !== null) {
      window.clearTimeout(unmountTimerRef.current);
      unmountTimerRef.current = null;
    }
  }, []);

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
    if (visible) {
      clearUnmountTimer();
      return undefined;
    }
    if (!mounted) return undefined;

    if (reducedMotion) {
      const id = window.setTimeout(() => {
        if (!visibleRef.current) setMounted(false);
      }, 0);
      unmountTimerRef.current = id;
      return clearUnmountTimer;
    }

    // Fallback cleanup in case transitionend is skipped (e.g. background tab or interrupted transition).
    unmountTimerRef.current = window.setTimeout(() => {
      unmountTimerRef.current = null;
      if (!visibleRef.current) setMounted(false);
    }, SCENE_CROSSFADE_MS + 140);

    return clearUnmountTimer;
  }, [visible, mounted, reducedMotion, clearUnmountTimer]);

  const handleTransitionEnd = useCallback(
    (e) => {
      if (e.target !== e.currentTarget || e.propertyName !== "opacity") return;
      if (!visibleRef.current) {
        clearUnmountTimer();
        setMounted(false);
      }
    },
    [clearUnmountTimer]
  );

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

  const targetOpacity = visible ? box.opacity : 0;

  return (
    <div
      aria-hidden="true"
      onTransitionEnd={handleTransitionEnd}
      className="pointer-events-none absolute top-0 left-0 select-none will-change-transform"
      style={{
        width: `${box.width.toFixed(1)}px`,
        height: `${box.height.toFixed(1)}px`,
        transform: `translate3d(${box.left.toFixed(1)}px, ${box.top.toFixed(1)}px, 0)`,
        opacity: targetOpacity,
        transition: reducedMotion
          ? "none"
          : `opacity ${SCENE_CROSSFADE_MS}ms ${POSTER_FADE_EASE}`,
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
