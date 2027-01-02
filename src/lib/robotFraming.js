// Shared pure-JS robot framing and screen projection helpers.
// Zero Three.js imports so the initial bundle stays lightweight while matching Scene.jsx exactly.

export const BASE_CAMERA_Z = 5;
export const CAMERA_FOV_DEG = 50;
const HALF_FOV_TAN = Math.tan(((CAMERA_FOV_DEG * Math.PI) / 180) * 0.5);

export const POSTER_PATHS = {
  dark: "/robot-poster-dark.webp",
  light: "/robot-poster-light.webp",
};

export const POSTER_PATHS_SM = {
  dark: "/robot-poster-dark-sm.webp",
  light: "/robot-poster-light-sm.webp",
};

export const POSTER_SIZES = "(max-width: 639px) 320px, (max-width: 1023px) 420px, 560px";

// Shared crossfade timing and complementary easing curves:
// canvas eases out while poster eases in over the same duration so combined alpha stays >= 0.96.
export const SCENE_CROSSFADE_MS = 360;
export const CANVAS_FADE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
export const POSTER_FADE_EASE = "cubic-bezier(0.55, 0, 1, 0.45)";

export const POSTER_META = {
  dark: {
    width: 560,
    height: 517,
    unitsW: 2.4762,
    unitsH: 2.287,
    anchorX: 0.4768,
    anchorY: 0.8427,
  },
  light: {
    width: 560,
    height: 517,
    unitsW: 2.4762,
    unitsH: 2.287,
    anchorX: 0.4768,
    anchorY: 0.8427,
  },
};

export function getBreakpoint(width) {
  if (width < 640) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}

export function getRouteKind(path) {
  if (path === "/") return "home";
  if (path === "/about") return "about";
  if (path === "/skills") return "skills";
  if (path === "/projects" || path.startsWith("/projects/")) return "projects";
  if (path === "/contact") return "contact";
  return "notfound";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function computeViewportAtZ0(width, height) {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const vh = 2 * BASE_CAMERA_Z * HALF_FOV_TAN;
  return { width: vh * (safeW / safeH), height: vh };
}

/**
 * Pure framing calculation using live viewport dimensions + route path.
 * Never pass position/scale/rotation as dynamic JSX props on Scene's <group ref={groupRef}>.
 */
export function computeRobotFraming(
  path,
  viewport,
  screenWidth = typeof window !== "undefined" ? window.innerWidth : 1280,
  screenHeight = typeof window !== "undefined" ? window.innerHeight : 720
) {
  const width = screenWidth;
  const height = screenHeight;
  const bp = getBreakpoint(width);
  const route = getRouteKind(path);

  if (bp === "phone") {
    if (route === "about") {
      return { pos: [0, -1.55, -2.5], scale: 0.78, rotY: -0.22, opacity: 0.22 };
    }
    if (route === "skills") {
      return { pos: [0, -1.35, -2.8], scale: 0.85, rotY: 0.2, opacity: 0.2 };
    }
    if (route === "projects") {
      return { pos: [0, -1.55, -2.6], scale: 0.8, rotY: -0.32, opacity: 0.22 };
    }
    if (route === "contact") {
      return { pos: [0, -1.75, -2.4], scale: 0.74, rotY: 0.28, opacity: 0.22 };
    }
    if (route === "notfound") {
      return { pos: [0, -1.9, -1.5], scale: 0.7, rotY: -0.18, opacity: 0.84 };
    }
    // Home phone: cleanly below text, CTAs, 3-column facts, and availability note
    return { pos: [0, -2.42, -1.4], scale: 0.62, rotY: -0.18, opacity: 1 };
  }

  if (bp === "tablet") {
    if (route === "about") {
      return { pos: [1.3, -1.4, -2.4], scale: 0.92, rotY: -0.38, opacity: 0.24 };
    }
    if (route === "skills") {
      return { pos: [0, -1.5, -2.7], scale: 1.05, rotY: 0.22, opacity: 0.22 };
    }
    if (route === "projects") {
      return { pos: [1.4, -1.45, -2.5], scale: 0.95, rotY: -0.4, opacity: 0.22 };
    }
    if (route === "contact") {
      return { pos: [-1.25, -1.65, -2.2], scale: 0.88, rotY: 0.34, opacity: 0.28 };
    }
    if (route === "notfound") {
      return { pos: [0, -1.8, -1.1], scale: 0.95, rotY: -0.2, opacity: 0.86 };
    }
    // Home tablet (640-1023px): exact measured model bounds keep robot cleanly below glass panel
    const z = -0.75;
    const d = (BASE_CAMERA_Z - z) / BASE_CAMERA_Z;
    const vW = viewport.width * d;
    const vH = viewport.height * d;
    const extraWrap = width < 720 ? 18 : 0;
    const panelBottomPx = (height <= 720 ? 458 : 518) + extraWrap;
    const topEdgeFrac = (panelBottomPx + 14) / height;
    const availFrac = Math.max(0.26, 0.98 - topEdgeFrac);
    const maxScaleH = (availFrac * vH) / 2.37;
    const maxScaleW = (vW * 0.9) / 3.04;
    const scale = clamp(Math.min(maxScaleH, maxScaleW), 0.58, 1.08);
    const topWorldY = (0.5 - topEdgeFrac) * vH;
    const y = topWorldY - 2.15 * scale;
    return { pos: [0, y, z], scale, rotY: -0.18, opacity: 1 };
  }

  // Desktop (1024px+): robot visible on ALL routes
  if (route === "about") {
    const z = -1.9;
    const d = (BASE_CAMERA_Z - z) / BASE_CAMERA_Z;
    const vW = viewport.width * d;
    return {
      pos: [vW * 0.31, -1.25, z],
      scale: 1.08,
      rotY: -0.48,
      opacity: 0.28,
    };
  }

  if (route === "skills") {
    return { pos: [0, -1.45, -3.4], scale: 1.65, rotY: 0.24, opacity: 0.24 };
  }

  if (route === "projects") {
    const z = -2.2;
    const d = (BASE_CAMERA_Z - z) / BASE_CAMERA_Z;
    const vW = viewport.width * d;
    return {
      pos: [vW * 0.32, -1.15, z],
      scale: 1.18,
      rotY: -0.46,
      opacity: 0.28,
    };
  }

  if (route === "contact") {
    const z = -1.5;
    const d = (BASE_CAMERA_Z - z) / BASE_CAMERA_Z;
    const vW = viewport.width * d;
    return {
      pos: [-vW * 0.28, -1.95, z],
      scale: 0.86,
      rotY: 0.36,
      opacity: 0.42,
    };
  }

  if (route === "notfound") {
    const z = -0.8;
    const d = (BASE_CAMERA_Z - z) / BASE_CAMERA_Z;
    const vW = viewport.width * d;
    const vH = viewport.height * d;
    const scale = Math.max(1.05, Math.min(1.42, (vH * 0.6) / 2.12));
    return {
      pos: [Math.min(vW * 0.24, vW * 0.5 - scale * 1.2 - 0.3), -scale * 1.02, z],
      scale,
      rotY: -0.28,
      opacity: 0.9,
    };
  }

  // Home desktop: full robot, floating shapes, and floor disc visible without clipping or overlap
  const z = -0.35;
  const depthRatio = (BASE_CAMERA_Z - z) / BASE_CAMERA_Z;
  const vW = viewport.width * depthRatio;
  const vH = viewport.height * depthRatio;
  const maxScaleH = (vH * 0.68) / 2.28;
  const maxScaleW = (vW * 0.48) / 3.04;
  const scale = Math.max(1.04, Math.min(1.52, maxScaleH, maxScaleW));

  const visualHalfWidth = scale * 1.5;
  const rightMargin = Math.max(0.28, vW * 0.035);
  const maxX = vW * 0.5 - visualHalfWidth - rightMargin;
  const preferredX = Math.max(visualHalfWidth + 0.08, vW * 0.255);
  const x = Math.min(preferredX, maxX);
  const y = -scale * 0.92;

  return { pos: [x, y, z], scale, rotY: -0.22, opacity: 1 };
}

/**
 * Projects a 3D robot framing pose into CSS pixel coordinates matching the Three.js camera.
 */
export function projectFramingToScreen(framing, width, height, meta) {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const [x, y, z] = framing.pos;
  const dist = BASE_CAMERA_Z - z;
  const vHz = 2 * dist * HALF_FOV_TAN;
  const vWz = vHz * (safeW / safeH);

  const screenX = (0.5 + x / vWz) * safeW;
  const screenY = (0.5 - y / vHz) * safeH;
  const pxPerModelUnit = (safeH / vHz) * framing.scale;

  const displayW = meta.unitsW * pxPerModelUnit;
  const displayH = meta.unitsH * pxPerModelUnit;

  return {
    left: screenX - meta.anchorX * displayW,
    top: screenY - meta.anchorY * displayH,
    width: displayW,
    height: displayH,
    opacity: framing.opacity,
  };
}
