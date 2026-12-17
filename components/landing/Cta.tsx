import { ButtonLink } from "../ui/Button";
import { SnagMark } from "../ui/SnagMark";
import { Reveal } from "./Reveal";

export function Cta() {
  return <section id="open" className="relative overflow-hidden pt-[clamp(90px,10vw,150px)] pb-[clamp(80px,9vw,130px)] before:absolute before:inset-x-[8%] before:top-0 before:h-px before:bg-hairline">
    <div className="mx-auto grid max-w-wrap items-center gap-12 px-page nav:grid-cols-2">
      <Reveal>
        <h2 className="text-cta leading-none tracking-[-.045em] max-sm:text-[52px]">Shop like you<br/>read every review.</h2>
        <p className="mt-[22px] max-w-[460px] text-lg leading-[1.55] text-body">Ask for anything sold on Amazon. Snag does the reading, you make the call.</p>
        <div className="mt-8 flex flex-wrap gap-3 max-sm:flex-col max-sm:items-start"><ButtonLink href="/app" size="large" arrow>Open Snag</ButtonLink><ButtonLink href="/app?demo=1" tone="dark" size="large">Watch the demo</ButtonLink></div>
      </Reveal>
      <Reveal delay={.2} className="relative h-[200px] max-sm:mt-2.5 max-sm:h-[180px]" >
        <div className="absolute inset-x-[6%] top-1/2 h-px bg-line"><i className="absolute -top-px h-[3px] w-[90px] animate-pipeline rounded-full bg-[linear-gradient(90deg,transparent,var(--color-lime),transparent)] blur-[.5px]"/></div>
        {["Search","Rank"].map((label,i) => <div key={label} className={"absolute top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center " + (i ? "left-[94%]" : "left-[6%]")}>
          <i className="size-[11px] rounded-full bg-ink ring-6 ring-ink/5"/>
          <span className="absolute bottom-[26px] font-mono text-xs tracking-[.16em] text-body uppercase">{label}</span>
        </div>)}
        <div className="absolute top-1/2 left-1/2 grid size-[104px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[30px] border border-line bg-black ring-[12px] ring-black">
          <SnagMark className="size-[70px] rounded-[20px] border-lime/50"/>
          <span className="absolute top-[126px] font-mono text-xs tracking-[.16em] text-lime uppercase">Read</span>
        </div>
      </Reveal>
    </div>
  </section>;
}
