import { useState } from "react";
import Container from "../components/ui/Container";

export default function About({ photo = "/ayush-profile.jpeg", javaUrl, awsUrl }) {
  const [failed, setFailed] = useState(false);

  return (
    <Container as="div" className="pointer-events-auto ay-about">
      <div className="ay-about-intro-wrap">
        <div
          aria-hidden="true"
          className="ambient-glass-glow pointer-events-none absolute -inset-4 rounded-3xl blur-2xl"
        />
        <section className="ay-about-intro glass-panel relative z-10">
          <div className="ay-about-copy">
            <h1>
              About me<span>.</span>
            </h1>
            <p className="ay-about-lead">
              I like finding the small tasks people repeat and building tools that
              make them easier.
            </p>
            <p>
              I studied IT in Nagpur before moving to Mumbai for my MCA. While
              practising coding problems, I built LeetFlow so I could save an
              accepted LeetCode solution to GitHub in one click.
            </p>
            <p>
              Building DocuMind taught me how much work happens before AI can
              summarise a document. A scanned page needs text recognition, while a
              long PDF needs to be split into sections that still make sense on
              their own.
            </p>
          </div>
          <div className="ay-about-art">
            <svg aria-hidden="true" viewBox="0 0 420 366" fill="none">
              <g stroke="var(--ring-cyan)">
                <circle cx="210" cy="183" r="126" strokeDasharray="2 6" />
                <circle cx="210" cy="183" r="146" strokeOpacity="0.4" />
                <ellipse
                  cx="210"
                  cy="183"
                  rx="190"
                  ry="58"
                  transform="rotate(-26 210 183)"
                />
                <ellipse
                  cx="210"
                  cy="183"
                  rx="177"
                  ry="74"
                  stroke="var(--ring-violet)"
                  transform="rotate(34 210 183)"
                />
              </g>
              <g fill="var(--accent)">
                <circle cx="80" cy="117" r="5" />
                <circle cx="359" cy="111" r="3" />
                <circle cx="121" cy="271" r="3" />
                <path d="M321 55l2 9 9 2-9 2-2 9-2-9-9-2 9-2zM55 200l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
              </g>
              <circle cx="310" cy="289" r="6" fill="var(--ring-violet)" />
            </svg>
            <div className="ay-about-face">
              {photo && !failed ? (
                <img
                  src={photo}
                  alt="Ayush Baware"
                  width={1254}
                  height={1254}
                  decoding="async"
                  onError={() => setFailed(true)}
                />
              ) : (
                <span aria-hidden="true">AB</span>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="ay-about-grid">
        <section>
          <h2 className="ay-about-section-heading">
            <svg
              aria-hidden="true"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M2 9l10-5 10 5-10 5z M6 11v6q6 5 12 0v-6 M22 9v7" />
            </svg>
            Education
          </h2>
          <article className="ay-about-study">
            <small>2025 – 2027</small>
            <h3>Master of Computer Applications</h3>
            <p>
              Vivekanand Education Society&apos;s Institute of Technology, Mumbai
            </p>
          </article>
          <article className="ay-about-study">
            <small>2022 – 2025</small>
            <h3>B.Sc. in Information Technology</h3>
            <p>Shri Mathuradas Mohota College of Science, Nagpur</p>
          </article>
        </section>

        <section>
          <h2 className="ay-about-section-heading">
            <svg
              aria-hidden="true"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M9 9l2 2 4-4 M8 15l-1 7 5-3 5 3-1-7" />
            </svg>
            Certifications
          </h2>
          <article className="ay-about-cert">
            <span className="ay-about-logo" aria-hidden="true">
              NPTEL
            </span>
            <div>
              <h3>
                {javaUrl ? (
                  <a href={javaUrl} target="_blank" rel="noopener noreferrer">
                    Programming in Java — Elite ↗
                  </a>
                ) : (
                  "Programming in Java — Elite"
                )}
              </h3>
              <p>NPTEL, IIT Kharagpur · April 2026</p>
            </div>
          </article>
          <article className="ay-about-cert">
            <span className="ay-about-logo" aria-hidden="true">
              AWS
            </span>
            <div>
              <h3>
                {awsUrl ? (
                  <a href={awsUrl} target="_blank" rel="noopener noreferrer">
                    Machine Learning Foundations ↗
                  </a>
                ) : (
                  "Machine Learning Foundations"
                )}
              </h3>
              <p>AWS Academy · April 2026</p>
            </div>
          </article>
        </section>
      </div>

      <section className="ay-about-award glass-panel">
        <svg
          aria-hidden="true"
          width="36"
          height="36"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path d="M6 3h12v5c0 10-12 10-12 0z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 16v5 M7 21h10" />
        </svg>
        <div>
          <h2>Top 25 at the Odoo Hackathon</h2>
          <p>
            I led a team of three building TransitOps. I worked on the interface
            and implemented role-based access control on the backend.
          </p>
        </div>
      </section>
    </Container>
  );
}
