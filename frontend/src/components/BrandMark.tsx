export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="22" height="22" rx="5" stroke="#22d3ee" strokeWidth="1.5" />
        <circle cx="14" cy="14" r="4" stroke="#38bdf8" strokeWidth="1.5" />
        <path d="M14 3V10M14 18V25M3 14H10M18 14H25" stroke="#22d3ee" strokeWidth="1.25" />
      </svg>
      <span className="font-semibold tracking-[0.22em] text-sm text-white">DEV LABS</span>
    </span>
  );
}
