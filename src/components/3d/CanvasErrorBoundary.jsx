import { Component } from "react";

export default class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.reported = false;
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (this.reported) return;
    this.reported = true;
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn(
        "[3d] Falling back to static poster:",
        error?.message || "Scene initialization failed"
      );
    }
    this.props.onError?.(error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}
