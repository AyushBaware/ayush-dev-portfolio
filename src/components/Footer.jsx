import { FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import Container from "./ui/Container";
import { CONTACT_EMAIL, copyEmailWithToast } from "../lib/email";

const LINKS = [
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

export default function Footer() {
  return (
    <footer className="pointer-events-auto mt-auto w-full border-t border-[var(--border)] bg-[var(--nav-bg)] backdrop-blur-md transition-colors duration-200">
      <Container className="flex flex-col gap-4 py-6 sm:py-7 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1.5 text-sm text-[var(--text-muted)]">
          <p>
            © {new Date().getFullYear()}{" "}
            <span className="font-medium text-[var(--text)]">Ayush Baware</span>
          </p>
          <p className="text-[11px] leading-snug text-[var(--text-subtle)]/75">
            3D model:{" "}
            <a
              href="https://sketchfab.com/3d-models/robot-playground-59fc99d8dcb146f3a6c16dbbcc4680da"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--border)] underline-offset-2 transition-colors hover:text-[var(--text-muted)]"
            >
              Robot Playground
            </a>{" "}
            by{" "}
            <a
              href="https://sketchfab.com/Hadrien59"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--border)] underline-offset-2 transition-colors hover:text-[var(--text-muted)]"
            >
              Hadrien59
            </a>{" "}
            <span className="whitespace-nowrap">
              (
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--border)] underline-offset-2 transition-colors hover:text-[var(--text-muted)]"
              >
                CC-BY-4.0
              </a>
              )
            </span>
          </p>
        </div>

        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4">
          {LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                href={item.href}
                onClick={item.isEmail ? copyEmailWithToast : undefined}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]"
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>
      </Container>
    </footer>
  );
}
