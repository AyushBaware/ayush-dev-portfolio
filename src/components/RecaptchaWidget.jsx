import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";

const RECAPTCHA_SCRIPT_SRC = "https://www.google.com/recaptcha/api.js?render=explicit";
const NORMAL_MIN_WIDTH = 304;
let scriptPromise = null;

function loadRecaptchaScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.grecaptcha && typeof window.grecaptcha.render === "function") {
    return Promise.resolve(window.grecaptcha);
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${RECAPTCHA_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.grecaptcha));
      existing.addEventListener("error", () => reject(new Error("reCAPTCHA load failed")));
      return;
    }

    const script = document.createElement("script");
    script.src = RECAPTCHA_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.grecaptcha) {
        window.grecaptcha.ready(() => resolve(window.grecaptcha));
      } else {
        reject(new Error("reCAPTCHA unavailable"));
      }
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("reCAPTCHA load failed"));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

function measureAvailableWidth(el) {
  if (!el) return 0;
  const styles = window.getComputedStyle(el);
  const padX =
    (parseFloat(styles.paddingLeft) || 0) +
    (parseFloat(styles.paddingRight) || 0) +
    (parseFloat(styles.borderLeftWidth) || 0) +
    (parseFloat(styles.borderRightWidth) || 0);
  return Math.max(0, el.getBoundingClientRect().width - padX);
}

const RecaptchaWidget = forwardRef(function RecaptchaWidget(
  { siteKey, theme = "dark", onVerify, onExpire, onError },
  ref
) {
  const boxRef = useRef(null);
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const callbacksRef = useRef({ onVerify, onExpire, onError });
  const [widgetSize, setWidgetSize] = useState(null);

  useEffect(() => {
    callbacksRef.current = { onVerify, onExpire, onError };
  }, [onVerify, onExpire, onError]);

  useImperativeHandle(ref, () => ({
    reset() {
      if (
        widgetIdRef.current !== null &&
        window.grecaptcha &&
        typeof window.grecaptcha.reset === "function"
      ) {
        window.grecaptcha.reset(widgetIdRef.current);
      }
    },
  }));

  // Measure real inner content width of the rounded container and pick normal (304x78) vs compact (164x144)
  useLayoutEffect(() => {
    if (!siteKey) return undefined;
    const box = boxRef.current;
    if (!box) return undefined;

    const updateSize = () => {
      const available = measureAvailableWidth(box);
      const nextSize = available >= NORMAL_MIN_WIDTH ? "normal" : "compact";
      setWidgetSize((prev) => (prev === nextSize ? prev : nextSize));
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(box);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize, { passive: true });
    return () => window.removeEventListener("resize", updateSize);
  }, [siteKey]);

  useEffect(() => {
    if (!siteKey || !widgetSize) return undefined;
    let cancelled = false;
    const container = containerRef.current;

    loadRecaptchaScript()
      .then((grecaptcha) => {
        if (cancelled || !container) return;
        // Mount into a fresh child node so theme/size changes never reuse a rendered host
        const mount = document.createElement("div");
        container.innerHTML = "";
        container.appendChild(mount);
        widgetIdRef.current = grecaptcha.render(mount, {
          sitekey: siteKey,
          theme: theme === "light" ? "light" : "dark",
          size: widgetSize,
          callback: (token) => callbacksRef.current.onVerify?.(token),
          "expired-callback": () => callbacksRef.current.onExpire?.(),
          "error-callback": () => callbacksRef.current.onError?.(),
        });
      })
      .catch(() => {
        if (!cancelled) callbacksRef.current.onError?.();
      });

    return () => {
      cancelled = true;
      const hadWidget = widgetIdRef.current !== null;
      widgetIdRef.current = null;
      if (container) container.innerHTML = "";
      if (hadWidget) {
        callbacksRef.current.onExpire?.();
      }
    };
  }, [siteKey, theme, widgetSize]);

  if (!siteKey) return null;

  return (
    <div
      ref={boxRef}
      className="recaptcha-field-box"
      data-recaptcha-size={widgetSize || "pending"}
      aria-label="reCAPTCHA verification"
    >
      <div ref={containerRef} className="recaptcha-widget-shell" />
    </div>
  );
});

export default RecaptchaWidget;
