import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="pointer-events-auto mx-auto flex min-h-[70vh] max-w-2xl flex-col items-start justify-center px-6 py-20">
      <p className="font-mono text-sm font-medium text-cyan-600 dark:text-cyan-400">
        404
      </p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-4 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-400">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
      >
        Back to home
      </Link>
    </section>
  );
}
