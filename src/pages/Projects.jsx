import { useEffect, useState } from "react";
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

function MobileProjectCard({ project }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      data-accent-color={project.accentColor}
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
              className="h-full w-auto rounded-[4px] object-cover object-top"
            />
          </div>
        ) : (
          <img
            src={project.image}
            alt={project.imageAlt || project.title}
            width={project.imageWidth}
            height={project.imageHeight}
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

  const selectedProject = slug
    ? projects.find((p) => p.id === slug) || null
    : null;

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

  // Scroll to anchored project (#id or desktop/tablet direct /projects/:slug)
  useEffect(() => {
    const targetId =
      location.hash?.replace("#", "") || (!isPhone && slug ? slug : "");
    if (!targetId) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [location.hash, slug, isPhone]);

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
              <MobileProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold text-[var(--text)]">
            More work
          </h2>
          <div className="flex flex-col gap-3">
            {otherProjects.map((project) => (
              <MobileProjectCard key={project.id} project={project} />
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-heading text-lg font-semibold text-[var(--text)]">
            Currently building
          </h2>
          <div className="flex flex-col gap-3">
            {buildingProjects.map((project) => (
              <MobileProjectCard key={project.id} project={project} />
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
            onClose={() => navigate("/projects")}
          />
        )}
      </AnimatePresence>
    </Container>
  );
}
