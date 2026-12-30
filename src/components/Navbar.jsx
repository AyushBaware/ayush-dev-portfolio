import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FiFileText,
  FiGithub,
  FiLinkedin,
  FiMail,
  FiMenu,
  FiMoon,
  FiSun,
  FiX,
} from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import Container from "./ui/Container";
import Button from "./ui/Button";
import { STUDIO_EASE } from "../lib/motion";
import { CONTACT_EMAIL, copyEmailWithToast } from "../lib/email";

const NAV_LINKS = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Skills", path: "/skills" },
  { name: "Projects", path: "/projects" },
  { name: "Contact", path: "/contact" },
];

const SOCIAL_LINKS = [
  {
    label: "GitHub",
    href: "https://github.com/AyushBaware",
    icon: FiGithub,
    external: true,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/ayushbaware/",
    icon: FiLinkedin,
    external: true,
  },
  {
    label: "Email",
    href: `mailto:${CONTACT_EMAIL}`,
    icon: FiMail,
    external: false,
    isEmail: true,
  },
];

function getFocusableElements(containers) {
  const selector =
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const result = [];
  for (const el of containers) {
    if (!el) continue;
    result.push(...Array.from(el.querySelectorAll(selector)));
  }
  return result.filter(
    (el) => el.offsetParent !== null || el.getClientRects().length > 0
  );
}

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const prefersReduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);

  const menuButtonRef = useRef(null);
  const mobileControlsRef = useRef(null);
  const overlayRef = useRef(null);
  const wasOpenRef = useRef(false);

  // Close mobile menu on route change
  useEffect(() => {
    const t = window.setTimeout(() => setMenuOpen(false), 0);
    return () => window.clearTimeout(t);
  }, [location.pathname]);

  // Close on resize to desktop (>=768px)
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 768px)");
    const handleChange = (e) => {
      if (e.matches) setMenuOpen(false);
    };
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  // Scroll lock, Escape key, focus trap, and focus restoration
  useEffect(() => {
    if (!menuOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        menuButtonRef.current?.focus();
      }
      return undefined;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus to first link inside overlay when opened
    const focusTimer = window.setTimeout(() => {
      const firstLink = overlayRef.current?.querySelector("a[href]");
      firstLink?.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (e.key !== "Tab") return;

      const focusables = getFocusableElements([
        mobileControlsRef.current,
        overlayRef.current,
      ]);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !focusables.includes(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !focusables.includes(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const listVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReduced ? 0 : 0.045,
        delayChildren: prefersReduced ? 0 : 0.04,
      },
    },
  };

  const linkVariants = {
    hidden: prefersReduced ? { opacity: 1 } : { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReduced ? 0 : 0.24,
        ease: STUDIO_EASE,
      },
    },
  };

  return (
    <>
      <header className="pointer-events-auto sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--nav-bg)] backdrop-blur-md transition-colors duration-200">
        <Container className="flex h-16 items-center justify-between gap-4">
          {/* Brand / Name */}
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="font-heading text-base font-semibold tracking-tight text-[var(--text)] transition-colors hover:text-[var(--accent)] whitespace-nowrap shrink-0"
          >
            Ayush Baware
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                className={({ isActive }) =>
                  `relative rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{link.name}</span>
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-indicator"
                        transition={{ duration: 0.25, ease: STUDIO_EASE }}
                        className="absolute inset-x-3 -bottom-[14px] h-[2px] rounded-full bg-[var(--accent)]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex shrink-0">
            <Button
              href="/Ayush_Baware_Resume.pdf"
              target="_blank"
              rel="noopener noreferrer"
              variant="secondary"
              size="sm"
              className="px-3.5"
            >
              <FiFileText size={14} aria-hidden="true" />
              <span>Resume</span>
            </Button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)] cursor-pointer"
            >
              {theme === "dark" ? (
                <FiSun size={16} aria-hidden="true" />
              ) : (
                <FiMoon size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Mobile controls (<768px) — 44px tap targets */}
          <div
            ref={mobileControlsRef}
            className="flex items-center gap-2 md:hidden shrink-0"
          >
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
            >
              {theme === "dark" ? (
                <FiSun size={18} aria-hidden="true" />
              ) : (
                <FiMoon size={18} aria-hidden="true" />
              )}
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-overlay"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
            >
              {menuOpen ? (
                <FiX size={20} aria-hidden="true" />
              ) : (
                <FiMenu size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </Container>
      </header>

      {/* Full-screen mobile overlay portaled to body so backdrop-blur on header never clips fixed positioning */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                ref={overlayRef}
                id="mobile-nav-overlay"
                role="dialog"
                aria-modal="true"
                aria-label="Site navigation"
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0 }}
                transition={{
                  duration: prefersReduced ? 0 : 0.2,
                  ease: STUDIO_EASE,
                }}
                className="fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col overflow-y-auto bg-[var(--bg)] md:hidden"
              >
                <Container className="flex min-h-full flex-col py-8">
                  <motion.nav
                    aria-label="Mobile"
                    variants={listVariants}
                    initial="hidden"
                    animate="visible"
                    className="flex flex-col gap-1"
                  >
                    {NAV_LINKS.map((link) => (
                      <motion.div key={link.path} variants={linkVariants}>
                        <NavLink
                          to={link.path}
                          end={link.path === "/"}
                          onClick={() => setMenuOpen(false)}
                          className={({ isActive }) =>
                            `relative flex min-h-[56px] items-center gap-3.5 py-2.5 font-heading text-3xl font-semibold tracking-tight transition-colors ${
                              isActive
                                ? "text-[var(--text)]"
                                : "text-[var(--text-muted)] hover:text-[var(--text)]"
                            }`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              <span
                                aria-hidden="true"
                                className={`h-7 w-1 shrink-0 rounded-full transition-opacity ${
                                  isActive
                                    ? "bg-[var(--accent)] opacity-100"
                                    : "bg-transparent opacity-0"
                                }`}
                              />
                              <span>{link.name}</span>
                            </>
                          )}
                        </NavLink>
                      </motion.div>
                    ))}
                  </motion.nav>

                  {/* Bottom-pinned Resume and real links */}
                  <div className="mt-auto pt-8">
                    <div className="border-t border-[var(--border)] pt-6">
                      <Button
                        href="/Ayush_Baware_Resume.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="primary"
                        size="lg"
                        className="w-full"
                        onClick={() => setMenuOpen(false)}
                      >
                        <FiFileText size={16} aria-hidden="true" />
                        <span>Resume</span>
                      </Button>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                        {SOCIAL_LINKS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <a
                              key={item.label}
                              href={item.href}
                              {...(item.external
                                ? {
                                    target: "_blank",
                                    rel: "noopener noreferrer",
                                  }
                                : {})}
                              onClick={() => {
                                if (item.isEmail) copyEmailWithToast();
                                setMenuOpen(false);
                              }}
                              className="inline-flex min-h-[44px] items-center gap-2 px-1 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]"
                            >
                              <Icon size={17} aria-hidden="true" />
                              <span>{item.label}</span>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </Container>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
