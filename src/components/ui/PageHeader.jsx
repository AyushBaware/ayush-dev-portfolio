export default function PageHeader({ title, description, className = "" }) {
  return (
    <header className={`max-w-2xl ${className}`}>
      <h1 className="font-heading text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl lg:text-5xl">
        {title}
      </h1>
      {description && (
        <p className="mt-3 text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
          {description}
        </p>
      )}
    </header>
  );
}
