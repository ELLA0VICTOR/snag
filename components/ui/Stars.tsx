export function Stars({ value, count }: { value: number | null; count?: number | null }) {
  if (value === null) return null;
  return <span role="img" className="inline-flex flex-wrap items-center gap-1.5 text-xs text-body" aria-label={value.toFixed(1) + " out of 5 stars" + (count ? ", " + count.toLocaleString("en-US") + " ratings" : "")}>
    <span className="flex gap-px" aria-hidden="true">{Array.from({ length: 5 }, (_, index) =>
      <svg key={index} className="size-3 shrink-0" viewBox="0 0 16 16">
        <path className="fill-faint" d="m8 0 2.47 5.1L16 6.1l-4 3.95L13 16l-5-2.8L3 16l1-5.95-4-3.95 5.53-1z" />
        <svg width={Math.max(0, Math.min(16, (value - index) * 16))} height="16" overflow="hidden">
          <path className="fill-ink" d="m8 0 2.47 5.1L16 6.1l-4 3.95L13 16l-5-2.8L3 16l1-5.95-4-3.95 5.53-1z" />
        </svg>
      </svg>)}</span>
    <span aria-hidden="true" className="font-mono">{value.toFixed(1)}{count ? " (" + count.toLocaleString("en-US") + ")" : ""}</span>
  </span>;
}
