import { MonoTag } from "../ui/MonoTag";

export function Card({ name, title, children, className = "", id }: { name: string; title?: string; children: React.ReactNode; className?: string; id?: string }) {
  return <section id={id} data-component={name} className={"min-w-0 rounded-card border border-hairline bg-card p-4 sm:p-6 " + className}>
    <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
      {title && <h2 className="font-mono text-[13px] tracking-[.1em] text-body uppercase">{title}</h2>}
      <div className="ml-auto"><MonoTag name={name}/></div>
    </header>
    {children}
  </section>;
}
