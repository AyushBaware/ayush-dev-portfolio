import { useRef } from "react";
import { useReducedMotion } from "framer-motion";

export default function Card({
  as = "div",
  interactive = true,
  className = "",
  children,
  onMouseMove,
  onMouseLeave,
  ...props
}) {
  const Tag = as;
  const cardRef = useRef(null);
  const spotlightRef = useRef(null);
  const prefersReduced = useReducedMotion();

  const enableTilt = interactive && !prefersReduced;

  const handleMove = (e) => {
    onMouseMove?.(e);
    if (!enableTilt || !cardRef.current) return;
    if (
      window.matchMedia &&
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;
    const rx = (0.5 - py) * 3.5;
    const ry = (px - 0.5) * 3.5;

    cardRef.current.style.transition = "transform 120ms ease-out";
    cardRef.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;

    if (spotlightRef.current) {
      spotlightRef.current.style.background = `radial-gradient(280px circle at ${x}px ${y}px, var(--spotlight), transparent 70%)`;
      spotlightRef.current.style.opacity = "1";
    }
  };

  const handleLeave = (e) => {
    onMouseLeave?.(e);
    if (!enableTilt) return;
    if (cardRef.current) {
      cardRef.current.style.transition = "transform 300ms ease-out";
      cardRef.current.style.transform = "";
    }
    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = "0";
    }
  };

  return (
    <Tag
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors duration-200 ${
        interactive ? "hover:border-[var(--border-hover)]" : ""
      } ${className}`}
      {...props}
    >
      {enableTilt && (
        <span
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200"
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </Tag>
  );
}
