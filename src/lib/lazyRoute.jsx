import { createContext, lazy, useContext } from "react";

const RELOAD_GUARD_KEY = "portfolio_route_reload_guard";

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
 * Wraps a dynamic route import keyed strictly by retryVersion.
 * - Never recreates a rejected React.lazy wrapper on the same retryVersion (avoids retry loops).
 * - Creates a fresh React.lazy wrapper whenever RouteErrorBoundary increments retryVersion.
 * - Caches resolved components permanently for instant repeat navigation.
 */
export function createLazyRoute(loader) {
  let resolvedComponent = null;
  let lastVersion = -1;
  let lastLazy = null;

  function getLazyForVersion(version) {
    if (resolvedComponent) {
      return resolvedComponent;
    }
    if (version !== lastVersion || !lastLazy) {
      lastVersion = version;
      lastLazy = lazy(() =>
        loader().then((mod) => {
          resolvedComponent = mod.default;
          clearRouteReloadGuard();
          return mod;
        })
      );
    }
    return lastLazy;
  }

  return function LazyRouteComponent(props) {
    const retryVersion = useContext(RouteRetryContext);
    const Component = resolvedComponent || getLazyForVersion(retryVersion);
    return <Component {...props} />;
  };
}
