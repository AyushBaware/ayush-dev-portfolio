import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { FiArrowRight, FiExternalLink, FiGithub } from "react-icons/fi";
import Container from "../components/ui/Container";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import ProjectSheet from "../components/ProjectSheet";
import NotFound from "./NotFound";
import { useStudio } from "../context/StudioContext";
import {
  buildingProjects,
  featuredProjects,
  otherProjects,
  projects,
} from "../data/Projects";

function useIsPhone() {
  const [isPhone, setIsPhone] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640
  );
  useEffect(() => {
    const mql = window.matchMedia("(max-width: 639px)");
    const handler = (e) => setIsPhone(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);
  return isPhone;
}

function ProjectMedia({ project }) {
  if (!project.image) {
    return (
      <div className="flex aspect-video w-full flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-6">
        <span className="font-mono text-xs text-[var(--accent)]">
          Chrome Extension
        </span>
        <div>
          <p className="font-heading text-3xl font-semibold tracking-tight text-[var(--text)]">
            {project.title}
          </p>
          <p className="mt-1.5 text-sm text-[var(--text-subtle)]">
            Review before push · Overwrite protection
          </p>
        </div>
      </div>
    );
  }

  if (project.imageType === "phone") {
    return (
      <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] py-4">
        <div className="h-full max-h-[250px] overflow-hidden rounded-[22px] border-[5px] border-slate-800 bg-slate-900 shadow-lg dark:border-slate-700">
          <img
            src={project.image}
            alt={project.imageAlt || project.title}
            width={project.imageWidth}
            height={project.imageHeight}
            loading="lazy"
            decoding="async"
            className="h-full w-auto object-cover object-top"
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
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
      {project.imageType === "concept" && (
        <span className="absolute bottom-3 right-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface-solid)]/95 px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-muted)]">
          Concept diagram
        </span>
      )}
    </div>
  );
}

function MobileProjectCard({ project, onOpen }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      data-project-card={project.id}
      data-accent-color={project.accentColor}
      onClick={(e) => {
        if (
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          e.button !== 0
        ) {
          return;
        }
        e.preventDefault();
        onOpen(project.id);
      }}
      className="glass-panel flex items-start gap-3.5 rounded-xl p-3.5 transition-colors hover:border-[var(--border-hover)]"
    >
      <div className="w-[104px] shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)]">
        {!project.image ? (
          <div className="flex aspect-video w-full flex-col justify-end p-2">
            <span className="font-heading text-[11px] font-semibold leading-tight text-[var(--text)]">
              {project.title}
            </span>
          </div>
        ) : project.imageType === "phone" ? (
          <div className="flex aspect-video w-full items-center justify-center py-1">
            <img
              src={project.image}
              alt={project.imageAlt || project.title}
              width={project.imageWidth}
              height={project.imageHeight}
              loading="lazy"
              decoding="async"
              className="h-full w-auto rounded-[4px] object-cover object-top"
            />
          </div>
        ) : (
          <img
            src={project.image}
            alt={project.imageAlt || project.title}
            width={project.imageWidth}
            height={project.imageHeight}
            loading="lazy"
            decoding="async"
            className="aspect-video w-full object-cover"
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="font-heading text-[15px] font-semibold leading-snug text-[var(--text)]">
          {project.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
          {project.shortSummary}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {project.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface-solid)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <FiArrowRight
        size={15}
        aria-hidden="true"
        className="mt-1 shrink-0 text-[var(--text-subtle)]"
      />
    </Link>
  );
}

export default function Projects() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const { setProjectAccent, projectScrollRef } = useStudio();
  const lastMobileStateRef = useRef({ openerId: null, scrollY: 0, openedFromList: false });
  const prevSlugRef = useRef(slug || null);
  const wasPhoneRef = useRef(isPhone);

  const hashId = location.hash ? location.hash.replace(/^#/, "").trim() : "";
  const hashMatchedProject =
    !slug && hashId ? projects.find((p) => p.id === hashId) || null : null;

  const selectedProject = slug
    ? projects.find((p) => p.id === slug) || null
    : hashMatchedProject;

  // Canonicalize legacy /projects#<id> URLs to /projects/<id> without adding a dead history entry.
  useEffect(() => {
    if (!slug && hashMatchedProject) {
      navigate(`/projects/${hashMatchedProject.id}`, {
        replace: true,
        state: location.state,
      });
    }
  }, [slug, hashMatchedProject, location.state, navigate]);

  const handleOpenMobileProject = useCallback(
    (projectId) => {
      const scrollY = window.scrollY;
      lastMobileStateRef.current = {
        openerId: projectId,
        scrollY,
        openedFromList: true,
      };
      navigate(`/projects/${projectId}`, {
        state: {
          openedFromList: true,
          openerId: projectId,
          scrollY,
        },
      });
    },
    [navigate]
  );

  const handleCloseSheet = useCallback(() => {
    const navState = location.state || {};
    const openerId = navState.openerId || lastMobileStateRef.current.openerId || slug || null;
    const scrollY =
      typeof navState.scrollY === "number"
        ? navState.scrollY
        : lastMobileStateRef.current.scrollY || 0;
    const openedFromList = Boolean(
      navState.openedFromList || lastMobileStateRef.current.openedFromList
    );

    lastMobileStateRef.current = {
      openerId,
      scrollY,
      openedFromList: false,
    };

    if (openedFromList) {
      navigate(-1);
    } else {
      navigate("/projects", {
        replace: true,
        state: { restoreFocusId: openerId, restoreScrollY: scrollY },
      });
    }
  }, [location.state, navigate, slug]);

  // Restore focus & scroll position after closing the mobile sheet (including browser Back).
  useEffect(() => {
    const prevSlug = prevSlugRef.current;
    prevSlugRef.current = slug || null;
    if (!isPhone || slug || !prevSlug) return undefined;

    const restoreId =
      lastMobileStateRef.current.openerId ||
      prevSlug ||
      location.state?.restoreFocusId;
    const restoreScrollY =
      typeof location.state?.restoreScrollY === "number"
        ? location.state.restoreScrollY
        : lastMobileStateRef.current.scrollY;

    const rafId = window.requestAnimationFrame(() => {
      if (typeof restoreScrollY === "number" && restoreScrollY > 0) {
        window.scrollTo({ top: restoreScrollY, left: 0, behavior: "instant" });
      }
      if (restoreId) {
        const card = document.querySelector(`[data-project-card="${restoreId}"]`);
        if (card instanceof HTMLElement) {
          card.focus({ preventScroll: true });
        }
      }
      lastMobileStateRef.current.openerId = null;
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isPhone, slug, location.state]);

  // Scroll to anchored project on tablet/desktop once the target element is actually laid out.
  useEffect(() => {
    const becameDesktop = wasPhoneRef.current && !isPhone;
    wasPhoneRef.current = isPhone;

    const targetId = !isPhone ? selectedProject?.id || "" : "";
    if (!targetId) return undefined;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let innerRaf = null;
    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (!el) return;
        el.scrollIntoView({
          behavior: prefersReduced || becameDesktop ? "auto" : "smooth",
          block: "start",
        });
      });
    });

    return () => {
      window.cancelAnimationFrame(outerRaf);
      if (innerRaf !== null) window.cancelAnimationFrame(innerRaf);
    };
  }, [selectedProject?.id, isPhone]);

  // Drive gentle camera parallax & accent light shifts from scroll without re-rendering
  useEffect(() => {
    let rafId = null;
    const updateScroll = () => {
      rafId = null;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      projectScrollRef.current =
        maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
    };
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    let activeAccent = null;
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              let best = null;
              for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                if (!best || entry.intersectionRatio > best.intersectionRatio) {
                  best = entry;
                }
              }
              const nextAccent = best?.target?.getAttribute("data-accent-color") || null;
              if (nextAccent && nextAccent !== activeAccent) {
                activeAccent = nextAccent;
                setProjectAccent(nextAccent);
              }
            },
            {
              rootMargin: "-25% 0px -35% 0px",
              threshold: [0.15, 0.4, 0.65],
            }
          )
        : null;

    if (observer) {
      document
        .querySelectorAll("[data-accent-color]")
        .forEach((node) => observer.observe(node));
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (observer) observer.disconnect();
      projectScrollRef.current = 0;
      setProjectAccent(null);
    };
  }, [isPhone, projectScrollRef, setProjectAccent]);

  // Keep scroll-linked camera & accent observer active across project cards.
  // (Anchor scrolling is handled in the effect above once the element is laid out.)

  // Unknown slug → clean 404
  if (slug && !selectedProject) {
    return <NotFound />;
  }

  return (
    <Container as="section" className="pointer-events-auto py-10 sm:py-14 lg:py-16">
      <PageHeader
        title="Projects"
        description="Selected full stack and AI projects, including the problem each solves and the engineering tradeoff behind it."
      />

      {/* ── Mobile compact cards (<640px) — tapping opens /projects/<slug> sheet ── */}
      <div className="mt-8 space-y-8 sm:hidden">
        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold text-[var(--text)]">
            Featured
          </h2>
          <div className="flex flex-col gap-3">
            {featuredProjects.map((project) => (
              <MobileProjectCard
                key={project.id}
                project={project}
                onOpen={handleOpenMobileProject}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold text-[var(--text)]">
            More work
          </h2>
          <div className="flex flex-col gap-3">
            {otherProjects.map((project) => (
              <MobileProjectCard
                key={project.id}
                project={project}
                onOpen={handleOpenMobileProject}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold text-[var(--text)]">
            Currently building
          </h2>
          <div className="flex flex-col gap-3">
            {buildingProjects.map((project) => (
              <MobileProjectCard
                key={project.id}
                project={project}
                onOpen={handleOpenMobileProject}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Tablet & Desktop layout (>=640px): full alternating case-study rows ── */}
      <div className="mt-10 hidden sm:block">
        <div className="space-y-8">
          {featuredProjects.map((project, index) => (
            <div
              key={project.id}
              id={project.id}
              data-accent-color={project.accentColor}
              className="relative scroll-mt-24"
            >
              <div
                aria-hidden="true"
                className="ambient-glass-glow pointer-events-none absolute -inset-3 rounded-2xl blur-2xl"
              />
              <article className="glass-panel relative z-10 grid items-center gap-7 rounded-xl p-6 md:grid-cols-12 md:gap-8 lg:p-8">
                <div
                  className={`md:col-span-5 ${
                    index % 2 === 1 ? "md:order-2" : ""
                  }`}
                >
                  <ProjectMedia project={project} />
                </div>

                <div
                  className={`md:col-span-7 ${
                    index % 2 === 1 ? "md:order-1" : ""
                  }`}
                >
                  <h2 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)]">
                    {project.title}
                  </h2>

                  <div className="mt-4 space-y-3">
                    <div>
                      <h3 className="text-xs font-semibold text-[var(--text-subtle)]">
                        Problem
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                        {project.problem}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-[var(--text-subtle)]">
                        Key decision
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                        {project.keyDecision}
                      </p>
                    </div>
                  </div>

                  {project.highlight && (
                    <p className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-solid)]/85 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text)]">
                      {project.highlight}
                    </p>
                  )}

                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <li key={tag} className="tech-tag">
                        {tag}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {project.github && (
                      <Button
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="secondary"
                        size="sm"
                      >
                        <FiGithub size={15} aria-hidden="true" />
                        <span>Code</span>
                      </Button>
                    )}
                    {project.live && (
                      <Button
                        href={project.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="primary"
                        size="sm"
                      >
                        <FiExternalLink size={14} aria-hidden="true" />
                        <span>Live</span>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>

        {/* More work (FinSight in phone device frame + Immersive Task Interface) */}
        <section className="mt-16">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)]">
            More projects
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {otherProjects.map((project) => (
              <article
                key={project.id}
                id={project.id}
                data-accent-color={project.accentColor}
                className="glass-panel flex scroll-mt-24 flex-col rounded-xl p-6"
              >
                <ProjectMedia project={project} />
                <h3 className="mt-5 font-heading text-xl font-semibold text-[var(--text)]">
                  {project.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {project.shortSummary}
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <li key={tag} className="tech-tag">
                      {tag}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                  {project.github && (
                    <Button
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="sm"
                    >
                      <FiGithub size={15} aria-hidden="true" />
                      <span>Code</span>
                    </Button>
                  )}
                  {project.live && (
                    <Button
                      href={project.live}
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="primary"
                      size="sm"
                    >
                      <FiExternalLink size={14} aria-hidden="true" />
                      <span>Live</span>
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Currently building (PrepRoom) */}
        <section className="mt-16">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)]">
            Currently building
          </h2>
          <div className="mt-6 space-y-6">
            {buildingProjects.map((project) => (
              <article
                key={project.id}
                id={project.id}
                data-accent-color={project.accentColor}
                className="glass-panel grid scroll-mt-24 items-center gap-7 rounded-xl p-6 md:grid-cols-12 md:gap-8 lg:p-8"
              >
                <div className="md:col-span-5">
                  <ProjectMedia project={project} />
                </div>
                <div className="md:col-span-7">
                  <span className="inline-flex rounded-md border border-[var(--border-strong)] bg-[var(--surface-solid)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--accent)]">
                    In progress
                  </span>
                  <h3 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-[var(--text)]">
                    {project.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                    {project.shortSummary}
                  </p>
                  <ul className="mt-5 flex flex-wrap gap-1.5">
                    {project.tags.map((tag) => (
                      <li key={tag} className="tech-tag">
                        {tag}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {project.github && (
                      <Button
                        href={project.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="secondary"
                        size="sm"
                      >
                        <FiGithub size={15} aria-hidden="true" />
                        <span>Code</span>
                      </Button>
                    )}
                    {project.live && (
                      <Button
                        href={project.live}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="primary"
                        size="sm"
                      >
                        <FiExternalLink size={14} aria-hidden="true" />
                        <span>Live</span>
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Near full-screen sheet on phones when /projects/<slug> is active */}
      <AnimatePresence>
        {isPhone && selectedProject && (
          <ProjectSheet
            project={selectedProject}
            onClose={handleCloseSheet}
          />
        )}
      </AnimatePresence>
    </Container>
  );
}
