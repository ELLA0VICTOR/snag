import { MonoTag } from "../ui/MonoTag";

export function Card({ name, title, children, className = "", id }: { name: string; title?: string; children: React.ReactNode; className?: string; id?: string }) {
  const railCard = name === "Priorities" || name === "CostMeter";
  return <section id={id} data-component={name} className={"relative min-w-0 rounded-card border border-hairline bg-card p-6 max-sm:rounded-[20px] max-sm:px-[18px] max-sm:py-5 " + className}>
    <header className={title ? "mb-4" : undefined}>
      <div className={railCard ? "mb-3.5" : "mb-3 sm:absolute sm:top-3.5 sm:right-4 sm:mb-0"}><MonoTag name={name}/></div>
      {title && <h2 className="font-mono text-[13px] tracking-[.1em] text-body uppercase">{title}</h2>}
    </header>
    {children}
  </section>;
}
