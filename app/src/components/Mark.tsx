export default function Mark({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={className}>
      <path
        d="M8 24h10l6-6V8"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="24" r="3.75" fill="var(--color-paper)" stroke="currentColor" strokeWidth="3.5" />
      <circle cx="24" cy="8" r="3.75" fill="var(--color-paper)" stroke="currentColor" strokeWidth="3.5" />
    </svg>
  );
}
