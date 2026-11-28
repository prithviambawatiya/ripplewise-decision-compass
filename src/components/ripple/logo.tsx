export function RippleLogo({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--card)" stroke="var(--border)" />
      <circle cx="16" cy="16" r="3" fill="var(--primary)" />
      <circle cx="16" cy="16" r="7.5" fill="none" stroke="var(--primary)" strokeOpacity="0.7" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="12" fill="none" stroke="var(--secondary)" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="2 3" />
    </svg>
  );
}
