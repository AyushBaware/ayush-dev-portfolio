import { createContext, lazy, useContext, useState } from "react";

const RELOAD_GUARD_KEY = "portfolio_route_reload_guard";

// eslint-disable-next-line react-refresh/only-export-components
export const RouteRetryContext = createContext(0);

export function clearRouteReloadGuard() {
  try {
    window.sessionStorage.removeItem(RELOAD_GUARD_KEY);
  } catch {
    // ignore storage errors
  }
}

export function canPerformOneShotReload(pathname) {
  try {
    const raw = window.sessionStorage.getItem(RELOAD_GUARD_KEY);
    if (!raw) return true;
    const [savedPath, savedTs] = raw.split("@");
    const elapsed = Date.now() - Number(savedTs || 0);
    // Prevent repeated reload loops for the same route within a short window.
    return savedPath !== pathname || !Number.isFinite(elapsed) || elapsed > 15_000;
  } catch {
    return false;
  }
}

export function markOneShotReload(pathname) {
  try {
    window.sessionStorage.setItem(RELOAD_GUARD_KEY, `${pathname}@${Date.now()}`);
  } catch {
    // ignore storage errors
  }
}

/**
 * Wraps a dynamic route import so a rejected promise is never permanently cached.
 * Successful imports are cached normally for instant subsequent visits.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function createLazyRoute(loader) {
  let resolvedComponent = null;
  let lastVersion = -1;
  let lastFailed = false;
  let currentLazy = null;

  function getLazy(retryVersion) {
    if (resolvedComponent) {
      return resolvedComponent;
    }
    if (!currentLazy || lastFailed || lastVersion !== retryVersion) {
      lastVersion = retryVersion;
      lastFailed = false;
      currentLazy = lazy(() =>
        loader()
          .then((mod) => {
            resolvedComponent = mod.default;
            clearRouteReloadGuard();
            return mod;
          })
          .catch((err) => {
            lastFailed = true;
            throw err;
          })
      );
    }
    return currentLazy;
  }

  return function LazyRouteComponent(props) {
    const retryVersion = useContext(RouteRetryContext);
    const [LazyTarget] = useState(() => getLazy(retryVersion));
    // Track retry version changes on remount cleanly without mutating during render.
    const Component = resolvedComponent || LazyTarget;
    return <Component {...props} />;
  };
}
