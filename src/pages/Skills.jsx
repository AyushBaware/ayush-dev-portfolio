import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiBox,
  FiCode,
  FiCpu,
  FiDatabase,
  FiLayout,
  FiServer,
  FiTool,
} from "react-icons/fi";
import Container from "../components/ui/Container";
import PageHeader from "../components/ui/PageHeader";
import { featuredProjects } from "../data/Projects";

const SKILL_GROUPS = [
  {
    name: "Languages",
    icon: FiCode,
    items: ["Java", "JavaScript", "TypeScript", "SQL", "Python (basics)"],
  },
  {
    name: "Frontend",
    icon: FiLayout,
    items: ["React", "HTML", "CSS", "Tailwind CSS", "PWA"],
  },
  {
    name: "Backend",
    icon: FiServer,
    items: ["Node.js", "Express.js", "REST APIs", "FastAPI (basics)", "Spring Boot (basics)"],
  },
  {
    name: "Databases",
    icon: FiDatabase,
    items: ["PostgreSQL", "MongoDB", "Firebase", "Redis"],
  },
  {
    name: "AI",
    icon: FiCpu,
    items: [
      "Gemini API",
      "RAG",
      "Vector search",
      "Prompt engineering",
      "Tool calling",
      "Structured outputs",
    ],
  },
  {
    name: "Tools",
    icon: FiTool,
    items: ["Git", "GitHub", "Vercel", "Render", "Postman", "Docker (basics)"],
  },
  {
    name: "Concepts",
    icon: FiBox,
    items: ["Data structures and algorithms", "OOP", "RDBMS", "System design"],
  },
];

function getLinkedProjects(groupItems) {
  const matched = new Map();
  for (const project of featuredProjects) {
    for (const key of project.skillKeys || []) {
      const hit = groupItems.some(
        (item) => item.toLowerCase() === key.toLowerCase()
      );
      if (hit) {
        matched.set(project.id, project);
      }
    }
  }
  return Array.from(matched.values());
}

export default function Skills() {
  return (
    <Container as="section" className="pointer-events-auto py-10 sm:py-14 lg:py-16">
      <PageHeader
        title="Skills"
        description="Technologies and fundamentals I use across shipped full stack and AI projects, linked directly to the featured work where they appear."
      />

      <div className="relative mt-10">
        <div
          aria-hidden="true"
          className="ambient-glass-glow pointer-events-none absolute -inset-4 rounded-3xl blur-2xl"
        />
        <div className="glass-panel relative z-10 divide-y divide-[var(--border)] rounded-xl">
          {SKILL_GROUPS.map((group) => {
            const Icon = group.icon;
            const linked = getLinkedProjects(group.items);

            return (
              <div
                key={group.name}
                className="grid gap-4 p-5 sm:p-6 md:grid-cols-12 md:items-start md:gap-6"
              >
                <div className="flex items-center gap-2.5 md:col-span-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-solid)] text-[var(--accent)]">
                    <Icon size={15} aria-hidden="true" />
                  </span>
                  <h2 className="font-heading text-base font-semibold text-[var(--text)]">
                    {group.name}
                  </h2>
                </div>

                <div className="md:col-span-9">
                  <ul className="flex flex-wrap gap-2">
                    {group.items.map((item) => {
                      const direct = featuredProjects.find((p) =>
                        (p.skillKeys || []).some(
                          (k) => k.toLowerCase() === item.toLowerCase()
                        )
                      );
                      if (direct) {
                        return (
                          <li key={item}>
                            <Link
                              to={`/projects/${direct.id}`}
                              title={`See ${direct.title}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              <span>{item}</span>
                              <FiArrowUpRight
                                size={12}
                                aria-hidden="true"
                                className="text-[var(--accent)]"
                              />
                            </Link>
                          </li>
                        );
                      }
                      return (
                        <li
                          key={item}
                          className="inline-flex items-center rounded-md border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--text)]"
                        >
                          {item}
                        </li>
                      );
                    })}
                  </ul>

                  {linked.length > 0 && (
                    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-subtle)]">
                      <span>Used in:</span>
                      {linked.map((project) => (
                        <Link
                          key={project.id}
                          to={`/projects/${project.id}`}
                          className="font-medium text-[var(--accent)] underline decoration-[var(--border-hover)] underline-offset-2 transition-colors hover:text-[var(--accent-hover)]"
                        >
                          {project.title}
                        </Link>
                      ))}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Container>
  );
}
