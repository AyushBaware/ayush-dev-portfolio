import { useRef, useState } from "react";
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
  const prefersReduced = useReducedMotion();
  const [spotlight, setSpotlight] = useState(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const enableTilt = interactive && !prefersReduced;

  const handleMove = (e) => {
    onMouseMove?.(e);
    if (!enableTilt || !cardRef.current) return;
    if (window.matchMedia && !window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;
    setSpotlight({ x, y });
    setTilt({
      rx: (0.5 - py) * 3.5,
      ry: (px - 0.5) * 3.5,
    });
  };

  const handleLeave = (e) => {
    onMouseLeave?.(e);
    if (!enableTilt) return;
    setSpotlight(null);
    setTilt({ rx: 0, ry: 0 });
  };

  const transform =
    enableTilt && (tilt.rx !== 0 || tilt.ry !== 0)
      ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
      : undefined;

  return (
    <Tag
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform,
        transition: spotlight ? "transform 120ms ease-out" : "transform 300ms ease-out",
      }}
      className={`relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] backdrop-blur-md transition-colors duration-200 ${
        interactive ? "hover:border-[var(--border-hover)]" : ""
      } ${className}`}
      {...props}
    >
      {enableTilt && spotlight && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-100 transition-opacity duration-200"
          style={{
            background: `radial-gradient(280px circle at ${spotlight.x}px ${spotlight.y}px, var(--spotlight), transparent 70%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </Tag>
  );
}
