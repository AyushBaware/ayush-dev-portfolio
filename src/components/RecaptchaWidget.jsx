import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const RECAPTCHA_SCRIPT_SRC = "https://www.google.com/recaptcha/api.js?render=explicit";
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

const RecaptchaWidget = forwardRef(function RecaptchaWidget(
  { siteKey, theme = "dark", onVerify, onExpire, onError },
  ref
) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const callbacksRef = useRef({ onVerify, onExpire, onError });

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

  useEffect(() => {
    if (!siteKey) return undefined;
    let cancelled = false;
    const container = containerRef.current;

    loadRecaptchaScript()
      .then((grecaptcha) => {
        if (cancelled || !container) return;
        // Mount into a fresh child node so theme toggles never reuse a rendered host
        const mount = document.createElement("div");
        container.innerHTML = "";
        container.appendChild(mount);
        widgetIdRef.current = grecaptcha.render(mount, {
          sitekey: siteKey,
          theme: theme === "light" ? "light" : "dark",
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
      widgetIdRef.current = null;
      if (container) container.innerHTML = "";
    };
  }, [siteKey, theme]);

  if (!siteKey) return null;

  return (
    <div className="recaptcha-field-box" aria-label="reCAPTCHA verification">
      <div className="recaptcha-scale-wrap">
        <div ref={containerRef} className="recaptcha-widget-shell" />
      </div>
    </div>
  );
});

export default RecaptchaWidget;
