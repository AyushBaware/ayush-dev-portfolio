import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { FiExternalLink, FiGithub, FiX } from "react-icons/fi";
import Button from "./ui/Button";
import { STUDIO_EASE } from "../lib/motion";

function getFocusables(container) {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
}

function SheetMedia({ project }) {
  if (!project.image) {
    return (
      <div className="flex aspect-video w-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-5">
        <span className="font-mono text-xs text-[var(--accent)]">
          Chrome Extension
        </span>
        <div>
          <p className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)]">
            {project.title}
          </p>
          <p className="mt-1 text-xs text-[var(--text-subtle)]">
            Review before push · Overwrite protection
          </p>
        </div>
      </div>
    );
  }

  if (project.imageType === "phone") {
    return (
      <div className="flex w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] py-6">
        <div className="w-[155px] overflow-hidden rounded-[22px] border-[5px] border-slate-800 bg-slate-900 shadow-xl dark:border-slate-700">
          <img
            src={project.image}
            alt={project.imageAlt || project.title}
            width={project.imageWidth}
            height={project.imageHeight}
            className="aspect-[9/19] w-full object-cover object-top"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)]">
      <img
        src={project.image}
        alt={project.imageAlt || project.title}
        width={project.imageWidth}
        height={project.imageHeight}
        className="h-full w-full object-cover"
      />
      {project.imageType === "concept" && (
        <span className="absolute bottom-2.5 right-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface-solid)]/95 px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)]">
          Concept diagram
        </span>
      )}
    </div>
  );
}

export default function ProjectSheet({ project, onClose }) {
  const prefersReduced = useReducedMotion();
  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);
  const openerRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    openerRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;

      const focusables = getFocusables(sheetRef.current);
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
      const opener = openerRef.current;
      if (opener && opener !== document.body && opener.isConnected && typeof opener.focus === "function") {
        opener.focus();
      }
    };
  }, []);

  if (typeof document === "undefined" || !project) return null;

  const statusLabel =
    project.status === "building"
      ? "Currently building"
      : project.status === "featured"
        ? "Featured project"
        : "Project";

  return createPortal(
    <div className="fixed inset-0 z-[70] sm:hidden">
      {/* Backdrop */}
      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: prefersReduced ? 0 : 0.2 }}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Near full-screen sheet */}
      <motion.div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`sheet-title-${project.id}`}
        initial={prefersReduced ? { y: 0, opacity: 1 } : { y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={prefersReduced ? { opacity: 0 } : { y: 36, opacity: 0 }}
        transition={{ duration: prefersReduced ? 0 : 0.24, ease: STUDIO_EASE }}
        className="absolute inset-x-0 top-10 bottom-0 flex flex-col overflow-hidden rounded-t-2xl border-t border-[var(--border-strong)] bg-[var(--bg)] shadow-2xl"
      >
        {/* Sheet header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-medium text-[var(--accent)]">
              {statusLabel}
            </p>
            <h2
              id={`sheet-title-${project.id}`}
              className="font-heading text-base font-semibold leading-snug text-[var(--text)]"
            >
              {project.title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--text)] transition-colors hover:border-[var(--border-hover)] cursor-pointer"
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable details */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <SheetMedia project={project} />

          <p className="mt-5 text-sm leading-relaxed text-[var(--text-muted)]">
            {project.shortSummary}
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <h3 className="font-heading text-sm font-semibold text-[var(--text)]">
                Problem
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                {project.problem}
              </p>
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-[var(--text)]">
                Key decision
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                {project.keyDecision}
              </p>
            </div>

            {project.highlight && (
              <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-solid)] px-4 py-3 text-xs leading-relaxed text-[var(--text)]">
                {project.highlight}
              </p>
            )}

            <div>
              <h3 className="font-heading text-sm font-semibold text-[var(--text)]">
                Stack
              </h3>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <li key={tag} className="tech-tag">
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Sticky action bar */}
        {(project.github || project.live) && (
          <div className="flex shrink-0 items-center gap-3 border-t border-[var(--border)] bg-[var(--bg)] px-5 py-3.5">
            {project.github && (
              <Button
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                variant="secondary"
                className="flex-1"
              >
                <FiGithub size={16} aria-hidden="true" />
                <span>Code</span>
              </Button>
            )}
            {project.live && (
              <Button
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                className="flex-1"
              >
                <FiExternalLink size={15} aria-hidden="true" />
                <span>Live</span>
              </Button>
            )}
          </div>
        )}
      </motion.div>
    </div>,
    document.body
  );
}
