export default function AimReticle({ pressed }: { pressed: boolean }) {
  return <div className={`aim-reticle${pressed ? " aim-reticle-pressed" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 80 80" focusable="false">
      <circle cx="40" cy="40" r="28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 8" opacity=".48" />
      <path d="M40 4v12M40 64v12M4 40h12M64 40h12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="m30 13 10-6 10 6M30 67l10 6 10-6M13 30l-6 10 6 10M67 30l6 10-6 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23 23 31 28M57 23 49 28M23 57l8-5M57 57l-8-5" fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".82" />
      <circle cx="40" cy="40" r="2.6" fill="currentColor" />
    </svg>
  </div>;
}
