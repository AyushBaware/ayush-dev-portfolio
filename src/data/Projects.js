/**
 * Projects data — single source of truth for Home, Projects, and Skills links.
 * Facts verified strictly against each repository's README and public/Ayush_Baware_Resume.pdf.
 *
 * Fields:
 * - id            — stable anchor slug used in /projects#<id> and skill links
 * - title         — display name
 * - shortSummary  — concise 1-2 sentence overview (Home featured cards)
 * - problem       — problem statement (Projects case-study row)
 * - keyDecision   — core engineering decision & tradeoff
 * - highlight     — optional verified fact from README / resume
 * - tags          — tech stack (JetBrains Mono badges)
 * - skillKeys     — skills linked from Skills page
 * - github        — GitHub URL (hidden when null)
 * - live          — deployed URL (hidden when null)
 * - image         — image path in /public (null renders typographic cover)
 * - imageType     — "screenshot" | "concept" | "phone" | null
 * - imageAlt      — accessible alt text
 * - gallery       — placeholder array for future screenshots
 * - status        — "featured" | "other" | "building"
 * - accentColor   — subtle 3D rim accent hex used on Projects scroll in Step 4
 */
export const projects = [
  {
    id: "documind-ai",
    title: "DocuMind AI",
    shortSummary:
      "Full-stack RAG document assistant for PDFs, DOCX, PPTX, TXT, and images. Generates summaries, notes, and explanations alongside grounded chat with source citations.",
    problem:
      "Simple upload-and-summarize tools lose context on long files and answer outside the source material when asked follow-up questions.",
    keyDecision:
      "Content-hash deduplication skips redundant Gemini embedding calls on re-uploads, and anonymous usage is bounded by both device cookie and IP address. Chat retrieves top-k chunks per selected document via MongoDB Atlas Vector Search so no file gets starved out.",
    highlight: "Deployed on Vercel with Google OAuth session history and encrypted BYOK keys.",
    tags: ["React", "Node.js", "Express.js", "MongoDB Atlas", "Gemini API", "RAG"],
    skillKeys: ["JavaScript", "React", "Tailwind CSS", "Node.js", "Express.js", "REST APIs", "MongoDB", "Gemini API", "RAG", "Vector search", "Prompt engineering", "Vercel"],
    github: "https://github.com/AyushBaware/ai-document-assistant",
    live: "https://documind-ai-brown.vercel.app",
    image: "/DocuMindAI.webp",
    imageThumb: "/DocuMindAI-800.webp",
    imageType: "screenshot",
    imageWidth: 1376,
    imageHeight: 768,
    imageAlt: "DocuMind AI landing page screenshot",
    gallery: [],
    status: "featured",
    featured: true,
    accentColor: "#22d3ee",
  },
  {
    id: "evidence-first-research-agent",
    title: "Evidence-First Research Agent",
    shortSummary:
      "Python and FastAPI research pipeline without an agent framework. Plans sub-tasks, searches via Tavily, fetches web pages, and checks every quote against its fetched source in code.",
    problem:
      "LLM answers to research questions frequently cite sources they never read or stretch a quote past what it actually supports.",
    keyDecision:
      "Every finding must carry a verbatim quote that plain code verifies against the normalised fetched source text, followed by a separate claim-support judge. Confidence is computed from evidence signals rather than self-reported by the model.",
    highlight: "In a 5-query evaluation run, 21 of 21 drafted quotes matched source pages verbatim (baseline: 0 of 5).",
    tags: ["Python", "FastAPI", "Pydantic", "Groq", "Tavily", "Structured outputs"],
    skillKeys: ["REST APIs", "Prompt engineering", "Tool calling", "Structured outputs"],
    github: "https://github.com/AyushBaware/evidence-first-research-agent",
    live: null,
    image: "/evidence-research-agent.webp",
    imageThumb: "/evidence-research-agent-800.webp",
    imageType: "concept",
    imageWidth: 1600,
    imageHeight: 900,
    imageAlt: "Concept diagram showing the Plan, Search, Draft, and Verify pipeline for Evidence-First Research Agent",
    gallery: [],
    status: "featured",
    featured: true,
    accentColor: "#38bdf8",
  },
  {
    id: "leetflow",
    title: "LeetFlow",
    shortSummary:
      "Chrome extension that detects accepted LeetCode submissions from network responses and lets you review the filename, folder, and commit message before pushing to GitHub.",
    problem:
      "Sync extensions often auto-commit blindly to fixed paths or silently overwrite an earlier solution when you revisit a problem with a new approach.",
    keyDecision:
      "Reads acceptance straight from LeetCode's network responses instead of fragile DOM scraping, and holds every push behind an explicit review step with second-click overwrite protection. Optional approach comments generate distinct filenames.",
    highlight: "Used by 10+ regular users. No backend required — talks directly to the GitHub REST API.",
    tags: ["TypeScript", "React", "WXT", "Octokit", "Chrome Extension"],
    skillKeys: ["TypeScript", "React", "REST APIs", "Git", "GitHub"],
    github: "https://github.com/AyushBaware/leetflow",
    live: null,
    image: "/leetflow.webp",
    imageThumb: "/leetflow-800.webp",
    imageType: "screenshot",
    imageWidth: 1600,
    imageHeight: 900,
    imageAlt: "LeetFlow Chrome extension popup showing filename, commit message, and folder review before pushing an accepted LeetCode Java solution to GitHub",
    gallery: [],
    status: "featured",
    featured: true,
    accentColor: "#818cf8",
  },
  {
    id: "finsight",
    title: "FinSight",
    shortSummary:
      "AI-powered personal finance PWA with manual and voice expense capture, auto-categorization, analytics dashboards, and offline Firestore persistence via IndexedDB.",
    problem:
      "Logging daily expenses quickly on mobile is tedious, and budgets break down when a web app stops working offline.",
    keyDecision:
      "Built as an installable PWA backed by Firestore offline persistence and a natural-language voice parsing hook.",
    highlight: null,
    tags: ["React", "Tailwind CSS", "Firebase", "Recharts", "PWA"],
    skillKeys: ["JavaScript", "React", "Tailwind CSS", "Firebase", "Vercel"],
    github: "https://github.com/AyushBaware/finsight-ai-finance-manager",
    live: "https://finsight-ai-finance-manager.vercel.app/",
    image: "/FinSight.webp",
    imageType: "phone",
    imageWidth: 705,
    imageHeight: 1475,
    imageAlt: "FinSight mobile app screenshot",
    gallery: [],
    status: "other",
    featured: false,
    accentColor: "#22d3ee",
  },
  {
    id: "immersive-task-interface",
    title: "Immersive Task Interface",
    shortSummary:
      "Task dashboard combining React state management with a real-time React Three Fiber scene, event-driven 3D feedback, and localStorage persistence.",
    problem:
      "Standard task lists feel flat when exploring how UI actions and WebGL rendering can share state cleanly.",
    keyDecision:
      "Connects task CRUD events to synchronized 3D pulse animations while keeping persistent state in localStorage.",
    highlight: null,
    tags: ["React", "Tailwind CSS", "Three.js", "R3F", "Drei"],
    skillKeys: ["JavaScript", "React", "Tailwind CSS", "Vercel"],
    github: "https://github.com/AyushBaware/Immersive-Task-Interface",
    live: "https://task-orbiter-3d.vercel.app",
    image: "/OrbiterImg.webp",
    imageType: "screenshot",
    imageWidth: 1380,
    imageHeight: 768,
    imageAlt: "Immersive Task Interface 3D dashboard screenshot",
    gallery: [],
    status: "other",
    featured: false,
    accentColor: "#6366f1",
  },
  {
    id: "preproom",
    title: "PrepRoom",
    shortSummary:
      "AI interview preparation tailored to a specific company and role. Currently in early build: local Docker lab with Redis and Nginx failover, Spring Boot engine calling Groq, MongoDB Atlas connection, and initial Render deploy are done.",
    problem:
      "Pasting a job description and resume into a generic chatbot repeats setup every session and lacks source tracking or structured progress.",
    keyDecision:
      "Separating company-pack caching and daily AI budgets into Redis with MongoDB Atlas persistence before layering on the interviewer and quiz flows.",
    highlight: "Currently building — early infrastructure and initial extraction tests complete.",
    tags: ["Java", "Spring Boot", "React", "MongoDB Atlas", "Redis", "Docker"],
    skillKeys: ["Java", "React", "MongoDB", "Render", "Docker"],
    github: "https://github.com/AyushBaware/preproom",
    live: null,
    image: "/preproom.webp",
    imageType: "concept",
    imageWidth: 1600,
    imageHeight: 900,
    imageAlt: "Concept diagram showing the Job details, Gap report, Interview, and Group quiz plan for PrepRoom",
    gallery: [],
    status: "building",
    featured: false,
    accentColor: "#8b5cf6",
  },
];

export const featuredProjects = projects.filter((p) => p.status === "featured");
export const otherProjects = projects.filter((p) => p.status === "other");
export const buildingProjects = projects.filter((p) => p.status === "building");
