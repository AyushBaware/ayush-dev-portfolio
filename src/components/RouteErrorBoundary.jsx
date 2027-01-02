import { Component } from "react";
import { FiRefreshCw, FiHome } from "react-icons/fi";
import Container from "./ui/Container";
import Button from "./ui/Button";
import {
  RouteRetryContext,
  canPerformOneShotReload,
  markOneShotReload,
} from "../lib/lazyRoute";

function extractSameOriginChunkUrl(error) {
  if (typeof window === "undefined") return null;
  const message = String(error?.message || "");
  const origin = window.location.origin;

  const candidates = [];
  const absMatch = message.match(/https?:\/\/[^\s"'()]+?\.js(?:\?[^\s"'()]*)?/i);
  if (absMatch) candidates.push(absMatch[0]);
  const relMatch = message.match(/(\/assets\/[^\s"'()]+?\.js(?:\?[^\s"'()]*)?)/i);
  if (relMatch) candidates.push(relMatch[1]);

  for (const raw of candidates) {
    try {
      const parsed = new URL(raw, origin);
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        parsed.origin === origin &&
        parsed.pathname.startsWith("/assets/") &&
        parsed.pathname.endsWith(".js")
      ) {
        return parsed.href;
      }
    } catch {
      // ignore malformed URL fragments inside error messages
    }
  }

  return null;
}

function isJavaScriptContentType(header) {
  const ct = String(header || "").toLowerCase();
  return ct.includes("javascript") || ct.includes("ecmascript");
}

function getCurrentPath() {
  return typeof window !== "undefined" ? window.location.pathname : "/";
}

function getCurrentFullUrl() {
  return typeof window !== "undefined" ? window.location.href : "/";
}

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      prevResetKey: props.resetKey,
      retryVersion: 0,
      retrying: false,
      retryHint: "",
      failedChunkUrl: null,
      probeConfirmedOk: false,
    };
    this.mounted = false;
  }

  static getDerivedStateFromError() {
    return { hasError: true, retrying: false };
  }

  static getDerivedStateFromProps(nextProps, prevState) {
    if (nextProps.resetKey !== prevState.prevResetKey) {
      if (prevState.hasError) {
        return {
          hasError: false,
          prevResetKey: nextProps.resetKey,
          retryVersion: prevState.retryVersion + 1,
          retrying: false,
          retryHint: "",
          failedChunkUrl: null,
          probeConfirmedOk: false,
        };
      }
      return { prevResetKey: nextProps.resetKey };
    }
    return null;
  }

  componentDidMount() {
    this.mounted = true;
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  componentDidCatch(error) {
    const chunkUrl = extractSameOriginChunkUrl(error);
    const currentPath = getCurrentPath();

    // If a user-initiated retry already verified the chunk is live on the server yet
    // the browser's ES module map still threw a cached rejection, perform one guarded navigation.
    if (this.state.probeConfirmedOk && canPerformOneShotReload(currentPath)) {
      markOneShotReload(currentPath);
      window.location.assign(getCurrentFullUrl());
      return;
    }

    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[routing] Page chunk failed to load; showing recovery UI.");
    }

    if (this.mounted) {
      this.setState({
        failedChunkUrl: chunkUrl,
        probeConfirmedOk: false,
        retrying: false,
      });
    }
  }

  handleRetry = async () => {
    if (this.state.retrying) return;
    const chunkUrl = this.state.failedChunkUrl;
    const currentPath = getCurrentPath();

    if (!chunkUrl || typeof window === "undefined" || typeof fetch !== "function") {
      this.setState((prev) => ({
        hasError: false,
        retryVersion: prev.retryVersion + 1,
        retryHint: "",
        retrying: false,
        probeConfirmedOk: false,
      }));
      return;
    }

    this.setState({ retrying: true, retryHint: "" });

    try {
      const res = await fetch(chunkUrl, {
        cache: "reload",
        credentials: "same-origin",
      });

      if (!this.mounted) return;

      const isJs = isJavaScriptContentType(res.headers.get("content-type"));

      if (res.status === 404 || (res.ok && !isJs)) {
        // Likely a stale chunk hash from an older deployment; verify app root then do one guarded reload.
        try {
          const rootRes = await fetch("/", { cache: "no-store", credentials: "same-origin" });
          if (rootRes.ok && canPerformOneShotReload(currentPath)) {
            markOneShotReload(currentPath);
            window.location.assign(getCurrentFullUrl());
            return;
          }
        } catch {
          // fall through to inline hint
        }
        this.setState({
          retrying: false,
          retryHint: "This page may have been updated. Please refresh the browser tab to continue.",
        });
        return;
      }

      if (!res.ok) {
        this.setState({
          retrying: false,
          retryHint: "Still unable to load this page. Please check your connection and try again.",
        });
        return;
      }

      // Chunk is reachable again: attempt in-place retry via fresh lazy wrapper.
      // If the browser's ES module map still serves a cached rejection, componentDidCatch handles one guarded reload.
      this.setState((prev) => ({
        hasError: false,
        retryVersion: prev.retryVersion + 1,
        retryHint: "",
        retrying: false,
        probeConfirmedOk: true,
      }));
    } catch {
      if (!this.mounted) return;
      this.setState({
        retrying: false,
        retryHint: "Still unable to load this page. Please check your connection and try again.",
      });
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <Container
          as="section"
          className="pointer-events-auto flex min-h-[60vh] items-center justify-center py-16"
        >
          <div
            role="alert"
            className="glass-panel w-full max-w-lg rounded-2xl p-6 text-center sm:p-8"
          >
            <p className="font-mono text-xs font-medium text-[var(--accent)]">
              Page unavailable
            </p>
            <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
              Couldn&apos;t load this page
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
              A connection interruption prevented this section from loading. Check
              your network and try again, or head back to the homepage.
            </p>

            {this.state.retryHint && (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-solid)] px-3.5 py-2 text-xs text-[var(--text-muted)]"
              >
                {this.state.retryHint}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={this.handleRetry}
                disabled={this.state.retrying}
              >
                <FiRefreshCw size={15} aria-hidden="true" />
                <span>{this.state.retrying ? "Retrying..." : "Try again"}</span>
              </Button>
              <Button to="/" variant="secondary" size="md">
                <FiHome size={15} aria-hidden="true" />
                <span>Back to home</span>
              </Button>
            </div>
          </div>
        </Container>
      );
    }

    return (
      <RouteRetryContext.Provider value={this.state.retryVersion}>
        <div key={this.state.retryVersion} className="w-full">
          {this.props.children}
        </div>
      </RouteRetryContext.Provider>
    );
  }
}
