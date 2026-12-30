import { useLocation } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { useRef, useState, useEffect, useLayoutEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ContactShadows, Float, Sparkles, Stars } from "@react-three/drei";
import Robot from "./Robot";

function getBreakpoint(width) {
  if (width < 640) return "phone";
  if (width < 1024) return "tablet";
  return "desktop";
}

function getRouteKind(path) {
  if (path === "/") return "home";
  if (path === "/about") return "about";
  if (path === "/skills") return "skills";
  if (path === "/projects" || path.startsWith("/projects/")) return "projects";
  if (path === "/contact") return "contact";
  return "notfound";
}

/**
 * Pure framing calculation using live window dimensions + route path.
 * Never pass position/scale/rotation as dynamic JSX props on <group ref={groupRef}>.
 */
function computeFraming(path, viewport) {
  const width = typeof window !== "undefined" ? window.innerWidth : 1280;
  const height = typeof window !== "undefined" ? window.innerHeight : 720;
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
      return { pos: [0, -1.9, -1.5], scale: 0.7, rotY: -0.18, opacity: 0.82 };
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
      return { pos: [-1.25, -1.55, -2.2], scale: 0.9, rotY: 0.34, opacity: 0.28 };
    }
    if (route === "notfound") {
      return { pos: [0, -1.8, -1.1], scale: 0.95, rotY: -0.2, opacity: 0.85 };
    }
    // Home tablet (640–1023px): always fully below the glass panel
    if (height < 780) {
      return { pos: [0, -2.62, -1.6], scale: 0.56, rotY: -0.18, opacity: 1 };
    }
    if (height < 920) {
      return { pos: [0, -2.35, -1.1], scale: 0.78, rotY: -0.18, opacity: 1 };
    }
    return { pos: [0, -2.02, -0.8], scale: 0.88, rotY: -0.2, opacity: 1 };
  }

  // Desktop (1024px+): robot visible on ALL routes — hero on Home, free space / dimmed on sub-pages
  if (route === "about") {
    const z = -1.9;
    const d = (5 - z) / 5;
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
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    return {
      pos: [vW * 0.32, -1.15, z],
      scale: 1.18,
      rotY: -0.46,
      opacity: 0.28,
    };
  }

  if (route === "contact") {
    // Left lower free space on Contact (under email + GitHub/LinkedIn)
    const z = -1.5;
    const d = (5 - z) / 5;
    const vW = viewport.width * d;
    return {
      pos: [-vW * 0.28, -1.65, z],
      scale: 0.92,
      rotY: 0.36,
      opacity: 0.56,
    };
  }

  if (route === "notfound") {
    const z = -0.8;
    const d = (5 - z) / 5;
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

  // Home desktop: ~65–75% of viewport height from 1280px upwards, zero overlap or clipping
  const z = -0.35;
  const depthRatio = (5 - z) / 5;
  const vW = viewport.width * depthRatio;
  const vH = viewport.height * depthRatio;
  const maxScaleH = (vH * 0.7) / 2.12;
  const maxScaleW = (vW * 0.45) / 2.34;
  const scale = Math.max(1.08, Math.min(1.62, maxScaleH, maxScaleW));

  const visualHalfWidth = scale * 1.17;
  const rightMargin = Math.max(0.22, vW * 0.03);
  const maxX = vW * 0.5 - visualHalfWidth - rightMargin;
  const preferredX = Math.max(visualHalfWidth + 0.08, vW * 0.255);
  const x = Math.min(preferredX, maxX);
  const y = -scale * 1.07;

  return { pos: [x, y, z], scale, rotY: -0.22, opacity: 1 };
}

export default function Scene() {
  const { theme } = useTheme();
  const location = useLocation();
  const path = location.pathname;
  const groupRef = useRef(null);
  const { viewport } = useThree();

  const pathRef = useRef(path);
  useEffect(() => {
    pathRef.current = path;
  }, [path]);

  const reducedMotionRef = useRef(false);
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mql.matches;
    const onChange = (e) => {
      reducedMotionRef.current = e.matches;
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const [isMobileLayout, setIsMobileLayout] = useState(
    () => window.innerWidth < 1024
  );
  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1023px)");
    const handler = (e) => setIsMobileLayout(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  const initializedRef = useRef(false);
  useLayoutEffect(() => {
    if (initializedRef.current || !groupRef.current) return;
    initializedRef.current = true;
    const initial = computeFraming(pathRef.current, viewport);
    groupRef.current.position.set(initial.pos[0], initial.pos[1], initial.pos[2]);
    groupRef.current.scale.setScalar(initial.scale);
    groupRef.current.rotation.y = initial.rotY;
  }, [viewport]);

  const isDark = theme === "dark";
  const route = getRouteKind(path);
  const targetOpacity = computeFraming(path, viewport).opacity;

  const _tmpPos = useRef(new THREE.Vector3());
  const _tmpScale = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    const target = computeFraming(pathRef.current, state.viewport);
    _tmpPos.current.set(target.pos[0], target.pos[1], target.pos[2]);
    _tmpScale.current.setScalar(target.scale);

    if (reducedMotionRef.current) {
      groupRef.current.position.copy(_tmpPos.current);
      groupRef.current.scale.copy(_tmpScale.current);
      groupRef.current.rotation.y = target.rotY;
      return;
    }

    const dt = Math.min(delta, 0.1);
    const t = 1 - Math.exp(-5.5 * dt);

    groupRef.current.position.lerp(_tmpPos.current, t);
    groupRef.current.scale.lerp(_tmpScale.current, t);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      target.rotY,
      t
    );
  });

  return (
    <>
      <Stars
        radius={100}
        depth={50}
        count={isDark ? 3500 : 600}
        factor={3.5}
        fade
        speed={0.6}
      />
      <Sparkles
        count={route === "home" ? 28 : 16}
        scale={10}
        size={1.6}
        speed={0.3}
        opacity={isDark ? 0.25 : 0.35}
        color={isDark ? "#38bdf8" : "#0e7490"}
      />

      <ambientLight intensity={isDark ? 0.5 : 1.1} />
      <spotLight
        position={[10, 10, 10]}
        angle={0.25}
        penumbra={1}
        intensity={isDark ? 2.5 : 3.2}
        color="#0ea5e9"
        castShadow
      />
      <pointLight position={[-10, 2, -5]} intensity={isDark ? 1.8 : 0.9} color="#8b5cf6" />

      <Float speed={1.6} rotationIntensity={0.14} floatIntensity={0.24}>
        {/* Never add dynamic position/scale/rotation JSX props here — useFrame owns damping */}
        <group ref={groupRef}>
          <Robot targetOpacity={targetOpacity} />
        </group>
      </Float>

      {(route === "home" || route === "notfound" || route === "contact") && (
        <ContactShadows
          position={[0, isMobileLayout ? -2.85 : -2.2, 0]}
          opacity={isDark ? 0.35 : 0.12}
          scale={20}
          blur={2.5}
          far={4.5}
        />
      )}
    </>
  );
}
