import { useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import toast from "react-hot-toast";
import { FiCheck, FiCopy, FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import Container from "../components/ui/Container";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import RecaptchaWidget from "../components/RecaptchaWidget";
import { useTheme } from "../context/ThemeContext";

import { CONTACT_EMAIL, copyEmailWithToast } from "../lib/email";

const EMAIL = CONTACT_EMAIL;
const COOLDOWN_MS = 60_000;
const COOLDOWN_STORAGE_KEY = "contact_last_sent_at";
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 2000;

function getRemainingCooldown() {
  try {
    const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);
    if (!raw) return 0;
    const elapsed = Date.now() - Number(raw);
    return elapsed >= 0 && elapsed < COOLDOWN_MS
      ? Math.ceil((COOLDOWN_MS - elapsed) / 1000)
      : 0;
  } catch {
    return 0;
  }
}

export default function Contact() {
  const { theme } = useTheme();
  const formRef = useRef(null);
  const recaptchaRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(() => getRemainingCooldown());
  const [copied, setCopied] = useState(false);

  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";

  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldownSec(getRemainingCooldown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      toast.success("Email copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy email. Please copy it manually.");
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;

    // Honeypot: silently discard bot submissions
    const honeypot = form.elements.namedItem("website")?.value?.trim();
    if (honeypot) {
      form.reset();
      toast.success("Message received!");
      return;
    }

    const remaining = getRemainingCooldown();
    if (remaining > 0) {
      setCooldownSec(remaining);
      toast.error(`Please wait ${remaining}s before sending another message.`);
      return;
    }

    const name = form.elements.namedItem("from_name")?.value?.trim() || "";
    const email = form.elements.namedItem("reply_to")?.value?.trim() || "";
    const message = form.elements.namedItem("message")?.value?.trim() || "";

    if (!name || !email || !message) {
      toast.error("Please fill in all fields.");
      return;
    }
    if (
      name.length > MAX_NAME_LENGTH ||
      email.length > MAX_EMAIL_LENGTH ||
      message.length > MAX_MESSAGE_LENGTH
    ) {
      toast.error("One or more fields exceed the allowed length.");
      return;
    }

    if (recaptchaSiteKey && !captchaToken) {
      toast.error("Please complete the CAPTCHA verification.");
      return;
    }

    const serviceId = import.meta.env.VITE_EMAIL_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAIL_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAIL_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      toast.error("Contact form is temporarily unavailable.");
      return;
    }

    setIsSending(true);

    emailjs
      .sendForm(serviceId, templateId, form, { publicKey })
      .then(() => {
        try {
          window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
        } catch {
          // ignore storage errors
        }
        setCooldownSec(Math.ceil(COOLDOWN_MS / 1000));
        toast.success("Message received! I will reply soon.");
        form.reset();
        setCaptchaToken("");
        recaptchaRef.current?.reset();
      })
      .catch(() => {
        toast.error("Unable to send your message right now. Please try again later.");
        setCaptchaToken("");
        recaptchaRef.current?.reset();
      })
      .finally(() => setIsSending(false));
  };

  const isDisabled = isSending || cooldownSec > 0;

  return (
    <Container as="section" className="pointer-events-auto py-10 sm:py-14 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        {/* Left column: email with copy button + real links only */}
        <div className="lg:col-span-5">
          <PageHeader
            title="Contact"
            description="Open to software engineering internships, entry-level roles, and technical conversations."
          />

          <div className="mt-8 space-y-5">
            <div>
              <p className="text-xs font-medium text-[var(--text-subtle)]">
                Email
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${EMAIL}`}
                  onClick={copyEmailWithToast}
                  className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--text)] transition-colors hover:text-[var(--accent)] sm:text-base"
                >
                  <FiMail size={17} aria-hidden="true" className="text-[var(--accent)]" />
                  <span className="break-all">{EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-solid)] px-3 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                >
                  {copied ? (
                    <>
                      <FiCheck size={14} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <FiCopy size={14} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <span className="sr-only" aria-live="polite">
                {copied ? "Email address copied to clipboard" : ""}
              </span>
            </div>

            <div className="border-t border-[var(--border)] pt-5">
              <p className="text-xs font-medium text-[var(--text-subtle)]">
                Profiles
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button
                  href="https://github.com/AyushBaware"
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                  size="md"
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
                >
                  <FiLinkedin size={16} aria-hidden="true" />
                  <span>LinkedIn</span>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: frosted glass contact form */}
        <div className="relative lg:col-span-7">
          <div
            aria-hidden="true"
            className="ambient-glass-glow pointer-events-none absolute -inset-4 rounded-3xl blur-2xl"
          />
          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="glass-panel relative z-10 space-y-5 rounded-xl p-6 sm:p-8"
          >
            {/* Honeypot field — hidden from humans & screen readers */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div>
              <label
                htmlFor="contact-name"
                className="block text-sm font-medium text-[var(--text)]"
              >
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                name="from_name"
                placeholder="Your name"
                autoComplete="name"
                maxLength={MAX_NAME_LENGTH}
                required
                className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-sm font-medium text-[var(--text)]"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                name="reply_to"
                placeholder="you@example.com"
                autoComplete="email"
                maxLength={MAX_EMAIL_LENGTH}
                required
                className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-sm font-medium text-[var(--text)]"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                placeholder="Tell me about the role or project."
                rows={4}
                maxLength={MAX_MESSAGE_LENGTH}
                required
                className="mt-1.5 w-full resize-y rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none transition-colors focus:border-[var(--accent)]"
              />
            </div>

            {recaptchaSiteKey && (
              <div>
                <RecaptchaWidget
                  ref={recaptchaRef}
                  siteKey={recaptchaSiteKey}
                  theme={theme}
                  onVerify={(token) => {
                    setCaptchaToken(token);
                    setCaptchaError(false);
                  }}
                  onExpire={() => setCaptchaToken("")}
                  onError={() => {
                    setCaptchaToken("");
                    setCaptchaError(true);
                  }}
                />
                {captchaError && (
                  <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                    Verification widget failed to load. Please refresh or email directly.
                  </p>
                )}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isDisabled}
              className="w-full"
            >
              {isSending
                ? "Sending..."
                : cooldownSec > 0
                  ? `Wait ${cooldownSec}s`
                  : "Send message"}
            </Button>
          </form>
        </div>
      </div>
    </Container>
  );
}
