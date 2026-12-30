import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiExternalLink,
  FiFileText,
  FiGithub,
  FiLinkedin,
  FiMail,
} from "react-icons/fi";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { useStudio } from "../context/StudioContext";
import { featuredProjects } from "../data/Projects";
import { REVEAL_ITEM, REVEAL_VIEWPORT, STUDIO_EASE } from "../lib/motion";

const HERO_FACTS = [
  { value: "9.35/10", label: "CGPA (first year)" },
  { value: "98.76", label: "MCA-CET percentile" },
  { value: "10+", label: "LeetFlow users" },
];

const WORK_STEPS = [
  {
    step: "01",
    title: "Plan",
    detail: "Break down requirements, data shapes, and failure cases before writing code.",
  },
  {
    step: "02",
    title: "Build",
    detail: "Keep modules focused, APIs explicit, and interfaces accessible across screen sizes.",
  },
  {
    step: "03",
    title: "Verify",
    detail: "Check real outputs, test edge cases, and measure behaviour instead of guessing.",
  },
  {
    step: "04",
    title: "Deploy",
    detail: "Ship working builds with clean security headers, sensible limits, and clear docs.",
  },
];

let hasPlayedHeroIntro = false;

function ProjectCover({ project }) {
  if (!project.image) {
    return (
      <div className="flex aspect-video w-full flex-col justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] p-5">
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

  return (
    <div className="relative aspect-video w-full overflow-hidden border-b border-[var(--border)] bg-[var(--bg-subtle)]">
      <img
        src={project.image}
        alt={project.imageAlt || project.title}
        decoding="async"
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

export default function Home() {
  const { setLookAtCta } = useStudio();
  const prefersReduced = useReducedMotion();
  const panelRef = useRef(null);
  const highlightRef = useRef(null);

  const [shouldFadeHero] = useState(
    () => !prefersReduced && !hasPlayedHeroIntro
  );
  useEffect(() => {
    hasPlayedHeroIntro = true;
  }, []);

  const handlePanelMouseMove = (e) => {
    if (prefersReduced || !panelRef.current || !highlightRef.current) return;
    if (
      window.matchMedia &&
      !window.matchMedia("(min-width: 640px) and (hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const rect = panelRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    highlightRef.current.style.background = `radial-gradient(380px circle at ${x}px ${y}px, var(--glass-highlight), transparent 70%)`;
    highlightRef.current.style.opacity = "1";
  };

  const handlePanelMouseLeave = () => {
    if (!highlightRef.current) return;
    highlightRef.current.style.opacity = "0";
  };

  return (
    <div className="w-full">
      {/* ── Hero: frosted glass panel from 640px upwards (tablet + desktop), frameless on phones ── */}
      <section className="pointer-events-none relative flex min-h-[calc(100svh-4rem)] items-start pt-5 pb-8 sm:pt-7 lg:items-center lg:py-10 [@media(max-height:700px)]:py-5">
        <Container className="relative z-10">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-8">
            <div className="relative mx-auto w-full sm:max-w-[600px] lg:col-span-6 lg:mx-0 lg:max-w-[540px]">
              {/* Soft static cyan & violet light behind the frosted glass panel (640px+) */}
              <div
                aria-hidden="true"
                className="ambient-glass-glow pointer-events-none absolute -inset-6 hidden rounded-[2rem] blur-2xl sm:block"
              />

              <motion.div
                ref={panelRef}
                onMouseMove={handlePanelMouseMove}
                onMouseLeave={handlePanelMouseLeave}
                initial={shouldFadeHero ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, ease: STUDIO_EASE }}
                className="hero-glass-surface pointer-events-auto relative flex flex-col items-center overflow-hidden text-center sm:p-7 lg:items-start lg:p-7 lg:text-left xl:p-10 [@media(max-height:720px)]:sm:p-5"
              >
                {/* Faint cursor-following highlight (640px+ fine pointer, off for reduced motion) */}
                {!prefersReduced && (
                  <span
                    ref={highlightRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 hidden opacity-0 transition-opacity duration-300 sm:block"
                  />
                )}

                <div className="relative z-10 flex w-full flex-col items-center lg:items-start">
                  <h1 className="font-heading text-3xl font-bold tracking-tight text-[var(--text)] sm:text-4xl lg:text-[3.25rem] lg:leading-[1.08] [@media(max-height:720px)]:sm:text-3xl lg:[@media(max-height:720px)]:text-[2.85rem]">
                    Ayush Baware
                  </h1>

                  <p className="mt-2 max-w-xl font-heading text-base font-medium leading-snug text-[var(--text)] sm:mt-2.5 sm:text-lg lg:text-[1.0625rem]">
                    Software Developer | Full Stack &amp; AI
                  </p>

                  <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:mt-3 sm:text-[15px] [@media(max-height:720px)]:mt-2 [@media(max-height:720px)]:text-sm">
                    Final-year MCA student at VESIT, Mumbai, building reliable full
                    stack and AI applications.
                  </p>

                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-[15px] [@media(max-height:720px)]:mt-1.5 [@media(max-height:720px)]:text-sm">
                    I work end to end with Java, React, Node.js and modern AI tools,
                    turning real problems into products people can use.
                  </p>

                  {/* Primary actions: Resume in navbar on tablet/desktop (md+), button on phone (<md) */}
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-5 sm:gap-2.5 lg:mt-6 lg:justify-start [@media(max-height:720px)]:mt-3.5">
                    <Button
                      to="/projects"
                      variant="primary"
                      size="md"
                      className="max-sm:px-3.5 max-sm:text-[13px]"
                      onMouseEnter={() => setLookAtCta(true)}
                      onMouseLeave={() => setLookAtCta(false)}
                      onFocus={() => setLookAtCta(true)}
                      onBlur={() => setLookAtCta(false)}
                    >
                      <span>View projects</span>
                      <FiArrowRight size={15} aria-hidden="true" />
                    </Button>

                    <Button
                      href="/Ayush_Baware_Resume.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="md"
                      className="md:hidden max-sm:px-3.5 max-sm:text-[13px]"
                    >
                      <FiFileText size={15} aria-hidden="true" />
                      <span>Resume</span>
                    </Button>

                    <Button
                      href="https://github.com/AyushBaware"
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="md"
                      className="max-sm:px-3.5 max-sm:text-[13px]"
                    >
                      <FiGithub size={16} aria-hidden="true" />
                      <span>GitHub</span>
                    </Button>

                    <Button
                      href="https://www.linkedin.com/in/ayushbaware/"
                      target="_blank"
                      rel="noopener noreferrer"
                      variant="secondary"
                      size="md"
                      className="max-sm:px-3.5 max-sm:text-[13px]"
                    >
                      <FiLinkedin size={16} aria-hidden="true" />
                      <span>LinkedIn</span>
                    </Button>
                  </div>

                  {/* Three equal columns: plain divided row inside glass panel (640px+); slim card on phone */}
                  <dl
                    aria-label="Highlights"
                    className="mt-4 grid w-full max-w-md grid-cols-3 divide-x divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-1 py-2.5 text-center shadow-[var(--shadow-card)] backdrop-blur-md sm:mt-5 sm:max-w-none sm:rounded-none sm:border-0 sm:border-t sm:border-[var(--glass-border)] sm:bg-transparent sm:px-0 sm:pt-4 sm:pb-0 sm:shadow-none sm:backdrop-blur-none lg:mt-6 lg:pt-5 lg:text-left [@media(max-height:720px)]:mt-3.5 [@media(max-height:720px)]:sm:pt-3"
                  >
                    {HERO_FACTS.map((fact, idx) => (
                      <div
                        key={fact.label}
                        className={`flex flex-col items-center justify-start px-2 sm:px-3 lg:items-start ${
                          idx === 0 ? "lg:pl-0" : "lg:pl-4"
                        } ${idx === HERO_FACTS.length - 1 ? "lg:pr-0" : "lg:pr-4"}`}
                      >
                        <dt className="order-2 mt-0.5 text-[10px] leading-tight text-[var(--text-muted)] sm:text-[11px]">
                          {fact.label}
                        </dt>
                        <dd className="order-1 font-heading text-xs font-semibold leading-tight text-[var(--text)] whitespace-nowrap sm:text-sm">
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {/* Quiet availability note */}
                  <p className="mt-3 text-center text-xs leading-relaxed text-[var(--text-muted)] sm:mt-3.5 sm:text-sm lg:mt-4 lg:text-left [@media(max-height:720px)]:mt-2.5">
                    <span
                      aria-hidden="true"
                      className="mr-2 inline-block h-2 w-2 translate-y-[-1px] rounded-full bg-[var(--accent)] align-middle"
                    />
                    Open to software engineering internships and entry-level roles
                  </p>
                </div>
              </motion.div>
            </div>

            {/* Right column: open studio space for the 3D robot on desktop */}
            <div className="hidden h-[380px] lg:col-span-6 lg:block [@media(max-height:720px)]:h-[320px]" />
          </div>
        </Container>
      </section>

      {/* ── Featured Projects Preview ── */}
      <section className="pointer-events-auto border-t border-[var(--border)] bg-[var(--bg)]/85 py-16 backdrop-blur-sm sm:py-20">
        <Container>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
                Featured projects
              </h2>
              <p className="mt-2 max-w-xl text-base text-[var(--text-muted)]">
                Three shipped projects where reliability and verification shaped the design.
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)] whitespace-nowrap"
            >
              <span>All projects</span>
              <FiArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredProjects.map((project, index) => (
              <motion.div
                key={project.id}
                variants={REVEAL_ITEM}
                initial="hidden"
                whileInView="visible"
                viewport={REVEAL_VIEWPORT}
                transition={{ delay: index * 0.06 }}
                className="flex"
              >
                <Card className="flex w-full flex-col">
                  <ProjectCover project={project} />
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-heading text-xl font-semibold tracking-tight text-[var(--text)]">
                      {project.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {project.shortSummary}
                    </p>
                    {project.highlight && (
                      <p className="mt-3 text-xs leading-relaxed text-[var(--text-subtle)]">
                        {project.highlight}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {project.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="tech-tag">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto flex flex-wrap items-center gap-4 pt-6">
                      <Link
                        to={`/projects#${project.id}`}
                        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[var(--accent)] transition-colors hover:text-[var(--accent-hover)]"
                      >
                        <span>Case study</span>
                        <FiArrowRight size={14} aria-hidden="true" />
                      </Link>
                      {project.github && (
                        <a
                          href={project.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${project.title} on GitHub`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
                        >
                          <FiGithub size={15} aria-hidden="true" />
                          <span>Code</span>
                        </a>
                      )}
                      {project.live && (
                        <a
                          href={project.live}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
                        >
                          <FiExternalLink size={14} aria-hidden="true" />
                          <span>Live</span>
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── How I Work ── */}
      <section className="pointer-events-auto border-t border-[var(--border)] bg-[var(--bg)]/90 py-16 backdrop-blur-sm sm:py-20">
        <Container>
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            How I work
          </h2>
          <p className="mt-2 max-w-xl text-base text-[var(--text-muted)]">
            A straightforward loop I follow on every project from first commit to live link.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORK_STEPS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <span className="font-mono text-xs font-medium text-[var(--accent)]">
                  {item.step}
                </span>
                <h3 className="mt-2 font-heading text-lg font-semibold text-[var(--text)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Contact Call to Action ── */}
      <section className="pointer-events-auto border-t border-[var(--border)] bg-[var(--bg)]/95 py-16 sm:py-20">
        <Container>
          <Card interactive={false} className="p-8 sm:p-10">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
                  Let&apos;s build something useful
                </h2>
                <p className="mt-2 text-base leading-relaxed text-[var(--text-muted)]">
                  Looking for SDE internships and entry-level full stack roles. Reach out
                  about a role, project, or code walkthrough.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Button to="/contact" variant="primary" size="md">
                  <span>Contact me</span>
                  <FiArrowRight size={16} aria-hidden="true" />
                </Button>
                <Button
                  href="mailto:ayush.baware.dev@gmail.com"
                  variant="secondary"
                  size="md"
                >
                  <FiMail size={16} aria-hidden="true" />
                  <span>Email</span>
                </Button>
              </div>
            </div>
          </Card>
        </Container>
      </section>
    </div>
  );
}
