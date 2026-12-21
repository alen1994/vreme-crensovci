export default function MoonPhase({ fraction, size = 56 }) {
  const waxing = fraction <= 0.5;
  const f = waxing ? fraction : 1 - fraction;
  const rx = 10 * Math.abs(Math.cos(2 * Math.PI * f));
  const sweep = f < 0.25 ? 0 : 1;
  const d = `M12 2 A10 10 0 0 1 12 22 A${rx} 10 0 0 ${sweep} 12 2 Z`;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="var(--moon-dark)" />
      <path d={d} fill="#e2e8f0" transform={waxing ? undefined : "translate(24 0) scale(-1 1)"} />
      <circle cx="12" cy="12" r="10" fill="none" stroke="var(--card-border)" strokeWidth="0.6" />
    </svg>
  );
}
