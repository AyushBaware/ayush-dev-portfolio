import { useEffect, useRef, useState } from "react";
import emailjs from "@emailjs/browser";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FiMail } from "react-icons/fi";
import RecaptchaWidget from "../components/RecaptchaWidget";
import { useTheme } from "../context/ThemeContext";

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

const Contact = () => {
  const { theme } = useTheme();
  const formRef = useRef(null);
  const recaptchaRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(() => getRemainingCooldown());

  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";

  useEffect(() => {
    if (cooldownSec <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldownSec(getRemainingCooldown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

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
    <section className="pointer-events-auto relative isolate mx-auto flex min-h-[90vh] max-w-7xl flex-col justify-start px-6 pt-12 pb-12 md:pt-20 lg:flex-row lg:items-center lg:justify-between">
      {/* Contact Form Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-30 w-full max-w-xl rounded-[1.5rem] border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/5 p-6 backdrop-blur-xl shadow-2xl md:p-10 transition-colors duration-500"
      >
        <div className="mb-6 md:mb-8 text-center lg:text-left">
          <h2 className="text-[10px] font-bold tracking-[0.4em] text-cyan-500 dark:text-cyan-400 uppercase">
            Contact
          </h2>
          <h3 className="mt-1 text-4xl font-black text-slate-900 dark:text-white md:text-6xl">
            Let&apos;s <span className="text-slate-400 dark:text-slate-500">Connect.</span>
          </h3>
          <a
            href="mailto:ayush.baware.dev@gmail.com"
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-cyan-600 dark:text-slate-300 dark:hover:text-cyan-400"
          >
            <FiMail aria-hidden="true" />
            <span>ayush.baware.dev@gmail.com</span>
          </a>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4 md:space-y-5" noValidate={false}>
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

          {/* Full Name */}
          <div className="group relative">
            <label
              htmlFor="contact-name"
              className="text-[10px] font-bold uppercase text-slate-500 group-focus-within:text-cyan-500 transition-colors"
            >
              Full Name
            </label>
            <input
              id="contact-name"
              type="text"
              name="from_name"
              placeholder="Your name"
              autoComplete="name"
              maxLength={MAX_NAME_LENGTH}
              required
              className="mt-1.5 w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-4 py-3 text-slate-900 dark:text-white outline-none transition-all focus:border-cyan-500/50 focus-visible:ring-2 focus-visible:ring-cyan-500/40"
            />
          </div>

          {/* Email Address */}
          <div className="group relative">
            <label
              htmlFor="contact-email"
              className="text-[10px] font-bold uppercase text-slate-500 group-focus-within:text-cyan-500 transition-colors"
            >
              Email Address
            </label>
            <input
              id="contact-email"
              type="email"
              name="reply_to"
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={MAX_EMAIL_LENGTH}
              required
              className="mt-1.5 w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-4 py-3 text-slate-900 dark:text-white outline-none transition-all focus:border-cyan-500/50 focus-visible:ring-2 focus-visible:ring-cyan-500/40"
            />
          </div>

          {/* Message */}
          <div className="group relative">
            <label
              htmlFor="contact-message"
              className="text-[10px] font-bold uppercase text-slate-500 group-focus-within:text-cyan-500 transition-colors"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              name="message"
              placeholder="Tell me about the role or project."
              rows="3"
              maxLength={MAX_MESSAGE_LENGTH}
              required
              className="mt-1.5 w-full rounded-xl border border-black/10 dark:border-white/10 bg-black/5 dark:bg-white/5 px-4 py-3 text-slate-900 dark:text-white outline-none transition-all focus:border-cyan-500/50 focus-visible:ring-2 focus-visible:ring-cyan-500/40 resize-none"
            />
          </div>

          {/* reCAPTCHA v2 (active when VITE_RECAPTCHA_SITE_KEY is configured) */}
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

          {/* Submit Button */}
          <motion.button
            whileHover={{ scale: isDisabled ? 1 : 1.01 }}
            whileTap={{ scale: isDisabled ? 1 : 0.99 }}
            disabled={isDisabled}
            type="submit"
            className="w-full rounded-xl bg-cyan-500 py-4 font-bold text-slate-950 transition-all hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500"
          >
            {isSending
              ? "SENDING..."
              : cooldownSec > 0
                ? `WAIT ${cooldownSec}S`
                : "SEND MESSAGE"}
          </motion.button>
        </form>
      </motion.div>

      {/* 3D Model Placeholder Spacing */}
      <div className="hidden lg:block lg:w-1/3" />
    </section>
  );
};

export default Contact;
