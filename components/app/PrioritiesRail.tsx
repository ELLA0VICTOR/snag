export function PrioritiesRail({ children }: { children?: React.ReactNode }) {
  return <aside aria-label="Priorities" className="row-start-1 grid min-w-0 gap-3.5 rail:sticky rail:top-[88px] rail:col-start-2 rail:max-h-[calc(100svh-112px)] rail:overflow-y-auto rail:overscroll-contain rail:pb-4 rail:[scrollbar-width:thin]">
    {children}
  </aside>;
}
