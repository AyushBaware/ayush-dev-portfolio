// Lightweight adaptive graphics quality & WebGL capability utilities.
// Keeps rendering responsive across integrated GPUs, laptops, phones, and high-DPI desktops.

export const QUALITY_TIERS = ["low", "medium", "high"];

export const QUALITY_PRESETS = {
  low: {
    tier: "low",
    dprMax: 1,
    shadowsEnabled: false,
    shadowMapSize: 512,
    sparklesHome: 0,
    sparklesSub: 0,
    envResolution: 128,
    idleFps: 12,
    shadowUpdateEvery: 0,
  },
  medium: {
    tier: "medium",
    dprMax: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 512,
    sparklesHome: 14,
    sparklesSub: 8,
    envResolution: 128,
    idleFps: 20,
    shadowUpdateEvery: 2,
  },
  high: {
    tier: "high",
    dprMax: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    sparklesHome: 24,
    sparklesSub: 12,
    envResolution: 256,
    idleFps: 24,
    shadowUpdateEvery: 1,
  },
};

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|warp|subzero/i;

/**
 * Probes WebGL support and immediately releases the temporary context so GPU slots never leak.
 */
export function probeWebGLCapabilities() {
  if (typeof document === "undefined") {
    return { supported: false, isSoftware: false, maxTextureSize: 0 };
  }
  let canvas = null;
  let gl = null;
  try {
    canvas = document.createElement("canvas");
    gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("experimental-webgl");

    if (!gl) {
      return { supported: false, isSoftware: false, maxTextureSize: 0 };
    }

    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0;
    let renderer = "";
    try {
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      renderer = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "")
        : String(gl.getParameter(gl.RENDERER) || "");
    } catch {
      renderer = "";
    }

    return {
      supported: true,
      isSoftware: SOFTWARE_RENDERER_RE.test(renderer),
      maxTextureSize,
    };
  } catch {
    return { supported: false, isSoftware: false, maxTextureSize: 0 };
  } finally {
    if (gl) {
      try {
        const lose = gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext();
      } catch {
        // ignore cleanup errors
      }
    }
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

export function shouldSkip3DForDataSaver() {
  if (typeof navigator === "undefined") return false;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return Boolean(conn && conn.saveData);
}

/**
 * Yields control back to the browser main thread between heavy initialization steps.
 */
export function yieldToMain() {
  if (
    typeof globalThis !== "undefined" &&
    globalThis.scheduler &&
    typeof globalThis.scheduler.yield === "function"
  ) {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => {
    window.setTimeout(resolve, 0);
  });
}

/**
 * Chooses a conservative starting quality tier using device signals and WebGL capability
 * without permanently downgrading capable hardware.
 */
export function detectInitialQuality({ reducedMotion = false, isPhone = false, caps = null } = {}) {
  if (reducedMotion || shouldSkip3DForDataSaver()) {
    return "low";
  }
  if (caps?.isSoftware) {
    return "low";
  }

  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 8 : 8;
  const mem = typeof navigator !== "undefined" ? navigator.deviceMemory || 8 : 8;
  const maxTex = caps?.maxTextureSize || 4096;

  if (maxTex < 2048 || mem <= 2 || cores <= 2) {
    return "low";
  }
  if (isPhone || mem <= 4 || cores <= 4 || maxTex < 4096) {
    return "medium";
  }
  return "high";
}

/**
 * Hysteresis-guarded runtime quality controller driven by active-frame durations only.
 */
export class AdaptiveQualityController {
  constructor(initialTier = "high") {
    this.tier = QUALITY_PRESETS[initialTier] ? initialTier : "medium";
    this.samples = [];
    this.windowSize = 48;
    this.warmupRemaining = 14;
    this.activeMsAbove = 0;
    this.activeMsBelow = 0;
    this.cooldownMs = 0;
    this.upgradeCount = 0;
    this.maxUpgrades = 2;
  }

  resetWindow() {
    this.samples.length = 0;
    this.activeMsAbove = 0;
    this.activeMsBelow = 0;
  }

  /**
   * Records a single active (non-idle, non-hidden) frame duration in milliseconds.
   * Returns the new tier string if changed, otherwise null.
   */
  recordFrame(deltaMs) {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > 250) {
      return null;
    }

    if (this.warmupRemaining > 0) {
      this.warmupRemaining -= 1;
      return null;
    }

    if (this.cooldownMs > 0) {
      this.cooldownMs -= deltaMs;
      return null;
    }

    this.samples.push(deltaMs);
    if (this.samples.length > this.windowSize) {
      this.samples.shift();
    }

    if (this.samples.length < 24) {
      return null;
    }

    // Use median-like robust metric by ignoring top/bottom 10% spikes
    const sorted = [...this.samples].sort((a, b) => a - b);
    const trim = Math.floor(sorted.length * 0.1);
    const slice = sorted.slice(trim, sorted.length - trim || sorted.length);
    const avg = slice.reduce((acc, v) => acc + v, 0) / slice.length;

    const downgradeThreshold = this.tier === "high" ? 26 : 38;
    const upgradeThreshold = this.tier === "low" ? 18 : 17.5;

    if (this.tier !== "low" && avg > downgradeThreshold) {
      this.activeMsAbove += deltaMs;
      this.activeMsBelow = 0;
      if (this.activeMsAbove >= 2500) {
        this.tier = this.tier === "high" ? "medium" : "low";
        this.cooldownMs = 6000;
        this.resetWindow();
        return this.tier;
      }
    } else if (
      this.tier !== "high" &&
      this.upgradeCount < this.maxUpgrades &&
      avg < upgradeThreshold
    ) {
      this.activeMsBelow += deltaMs;
      this.activeMsAbove = 0;
      if (this.activeMsBelow >= 5000) {
        this.tier = this.tier === "low" ? "medium" : "high";
        this.upgradeCount += 1;
        this.cooldownMs = 10000;
        this.resetWindow();
        return this.tier;
      }
    } else {
      this.activeMsAbove = Math.max(0, this.activeMsAbove - deltaMs * 0.5);
      this.activeMsBelow = Math.max(0, this.activeMsBelow - deltaMs * 0.5);
    }

    return null;
  }
}
