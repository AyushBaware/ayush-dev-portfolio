import { useEffect, useRef } from "react";

const MAX_BURSTS = 3;
const DRAG_THRESHOLD_PX = 8;
const NON_TEXT_INPUT_TYPES = new Set([
  "button",
  "submit",
  "reset",
  "checkbox",
  "radio",
  "range",
  "color",
  "file",
]);

function isTextField(target) {
  if (!(target instanceof Element)) return false;
  const direct = target.closest(
    'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'
  );
  if (direct) {
    if (direct.tagName === "INPUT") {
      const type = (direct.getAttribute("type") || "text").toLowerCase();
      return !NON_TEXT_INPUT_TYPES.has(type);
    }
    return true;
  }
  const label = target.closest("label");
  if (label && label.control) {
    return isTextField(label.control);
  }
  return false;
}

export default function ClickRipple() {
  const burstRefs = useRef([]);

  useEffect(() => {
    const reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pending = null;
    let nextSlot = 0;

    const bursts = burstRefs.current.filter(Boolean);
    const handleAnimationEnd = (event) => {
      // Only deactivate once the outermost staggered ring completes
      if (event.target.getAttribute("data-ring") === "3") {
        event.currentTarget.classList.remove("is-active");
      }
    };

    for (let i = 0; i < bursts.length; i++) {
      bursts[i].addEventListener("animationend", handleAnimationEnd);
    }

    const triggerRipple = (x, y) => {
      if (reducedMql.matches || bursts.length === 0) return;
      const burst = bursts[nextSlot % bursts.length];
      nextSlot = (nextSlot + 1) % bursts.length;
      burst.classList.remove("is-active");
      burst.style.left = `${x}px`;
      burst.style.top = `${y}px`;
      // Force synchronous style flush once per click to cleanly restart CSS animations
      void burst.offsetWidth;
      burst.classList.add("is-active");
    };

    const onPointerDown = (e) => {
      if (reducedMql.matches) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (isTextField(e.target)) {
        pending = null;
        return;
      }
      pending = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        blocked: false,
      };
    };

    const onPointerMove = (e) => {
      if (!pending || pending.id !== e.pointerId || pending.blocked) return;
      if (
        Math.hypot(e.clientX - pending.x, e.clientY - pending.y) >
        DRAG_THRESHOLD_PX
      ) {
        pending.blocked = true;
      }
    };

    const onScroll = () => {
      if (pending) {
        pending.blocked = true;
      }
    };

    const onPointerCancel = (e) => {
      if (pending && pending.id === e.pointerId) {
        pending = null;
      }
    };

    const onPointerUp = (e) => {
      if (!pending || pending.id !== e.pointerId) return;
      const current = pending;
      pending = null;
      if (reducedMql.matches || current.blocked) return;
      if (
        Math.hypot(e.clientX - current.x, e.clientY - current.y) >
        DRAG_THRESHOLD_PX
      ) {
        return;
      }
      triggerRipple(e.clientX, e.clientY);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("scroll", onScroll, { capture: true });
      for (let i = 0; i < bursts.length; i++) {
        bursts[i].removeEventListener("animationend", handleAnimationEnd);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80] overflow-hidden"
    >
      {Array.from({ length: MAX_BURSTS }, (_, idx) => (
        <span
          key={idx}
          ref={(el) => {
            burstRefs.current[idx] = el;
          }}
          className="click-ripple-burst"
        >
          <span className="click-ripple-ring click-ripple-ring-1" data-ring="1" />
          <span className="click-ripple-ring click-ripple-ring-2" data-ring="2" />
          <span className="click-ripple-ring click-ripple-ring-3" data-ring="3" />
        </span>
      ))}
    </div>
  );
}
