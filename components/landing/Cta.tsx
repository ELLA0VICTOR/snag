import { ButtonLink } from "../ui/Button";
import { Icon } from "../ui/Icons";
import { SnagMark } from "../ui/SnagMark";
import { Reveal } from "./Reveal";

export function Cta() {
  return <section id="open" className="border-y border-hairline bg-surface py-section">
    <div className="mx-auto grid max-w-wrap items-center gap-14 px-page nav:grid-cols-[1.35fr_1fr]">
      <Reveal>
        <h2 className="text-cta leading-none tracking-[-.045em]">Shop like you<br/>read every review.</h2>
        <p className="mt-6 max-w-[420px] text-lede text-body">Ask for anything sold on Amazon. Snag does the reading, you make the call.</p>
        <div className="mt-8 flex flex-wrap gap-3"><ButtonLink href="/app" size="large" arrow>Open Snag</ButtonLink><ButtonLink href="/app?demo=1" tone="dark" size="large">Watch the demo</ButtonLink></div>
      </Reveal>
      <Reveal delay={.2} className="relative flex justify-between gap-2" >
        <div className="absolute inset-x-6 top-8 h-px overflow-hidden bg-line"><i className="absolute top-0 h-px w-[16%] animate-pipeline bg-[linear-gradient(90deg,transparent,var(--color-lime),transparent)]"/></div>
        {["Search","Read","Rank"].map((label,i) => <div key={label} className="relative grid justify-items-center gap-3 font-mono text-xs text-body">
          {i === 1 ? <SnagMark className="size-16"/> : <span className="grid size-16 place-items-center rounded-[11px] border border-line bg-card"><Icon name={i ? "layers" : "search"} className="size-6"/></span>}
          {label}
        </div>)}
      </Reveal>
    </div>
  </section>;
}
