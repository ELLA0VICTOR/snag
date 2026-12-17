export function SnagMark({ className = "" }: { className?: string }) {
  return <span className={"inline-grid size-9 shrink-0 place-items-center rounded-[11px] border border-line bg-black text-lime " + className} aria-hidden="true">
    <svg className="size-[58%]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H9.5" /><circle cx="5.6" cy="18" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  </span>;
}
