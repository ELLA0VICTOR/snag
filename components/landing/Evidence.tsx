import { dateLabel, productName, usd } from "../../lib/presentation";
import type { Product, Review } from "../../lib/rates";
import { Reveal } from "./Reveal";

function Illustration({ coins = false }: { coins?: boolean }) {
  return <div aria-hidden="true" className="relative grid h-[200px] place-items-center overflow-hidden border-b border-hairline bg-surface sm:h-[240px]">
    <svg viewBox="-120 -120 240 240" className="absolute size-[320px] text-edge opacity-65 transition group-hover:opacity-100" fill="none" stroke="currentColor">
      {Array.from({length:40},(_,i) => {
        const a = i * Math.PI / 20;
        return <line key={i} x1={Math.cos(a)*50} y1={Math.sin(a)*50} x2={Math.cos(a)*120} y2={Math.sin(a)*120}/>;
      })}
    </svg>
    <svg viewBox="0 0 180 150" className="relative w-36 text-secondary sm:w-44" fill="var(--color-surface)" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
      {coins ? <>
        {[98,87,76,65].map(y => <g key={y}><path d={"M40 " + y + "v10c0 14 100 14 100 0v-10"}/><ellipse cx="90" cy={y} rx="50" ry="15"/></g>)}
        <path d="M82 65c4-6 19-6 21 0s-22 4-23 8 18 5 22-1M93 55v25" className="stroke-lime"/>
      </> : <>
        <path d="m23 64 85-41 50 27-84 44zM23 64v17l51 31 84-45V50M74 94v18"/>
        <path d="m47 66 61-30 27 15-62 32z" className="stroke-lime"/><path d="m64 65 24-12m-16 17 35-17m-28 21 40-20"/>
      </>}
    </svg>
  </div>;
}
export function Evidence({ product, review, rate, calls, reviews, billed }: { product: Product; review?: Review; rate: string; calls: number; reviews: number; billed: number }) {
  return <section id="proof" className="mx-auto max-w-wrap px-page pt-[clamp(40px,6vw,90px)] pb-section">
    <Reveal className="mb-[clamp(40px,6vw,80px)] grid justify-items-center gap-5 text-center">
      <p className="flex items-center gap-3 font-mono text-xs tracking-[.14em] text-body uppercase before:h-px before:w-[18px] before:bg-faint">Evidence, not vibes</p>
      <h2 className="text-section leading-[1.1] tracking-[-.02em] text-balance">Every claim comes with a receipt</h2>
      <p className="max-w-[560px] text-lede leading-[1.8] text-body">Snag never asks you to trust a score. Tap any number to read the reviews behind it, and see exactly what the search cost.</p>
    </Reveal>
    <div className="grid gap-5 nav:grid-cols-2">
      <Reveal><article className="group h-full border border-hairline bg-card transition-transform hover:-translate-y-1">
        <Illustration/><div className="p-6 sm:p-8"><h3 className="mb-3 text-[23px] tracking-tight">Tap a number, read the reviews</h3>
        <p className="text-body">“{rate}” opens the actual complaints, with star rating and date, so you can judge them yourself.</p>
        {review && <blockquote className="mt-5 border-l border-line pl-4 text-sm"><span className="mb-2 block font-mono text-xs text-body">{productName(product)} · {review.rating} star{review.rating === 1 ? "" : "s"} · {dateLabel(review.date)}</span><q>{review.text.slice(0,150)}{review.text.length > 150 ? "…" : ""}</q></blockquote>}</div>
      </article></Reveal>
      <Reveal delay={.12}><article className="group h-full border border-hairline bg-card transition-transform hover:-translate-y-1">
        <Illustration coins/><div className="p-6 sm:p-8"><h3 className="mb-3 text-[23px] tracking-tight">See the cost before it runs</h3>
        <p className="text-body">Snag shows how many reviews it will read and what that costs, then a receipt of every call. It refuses anything over $0.50.</p>
        <p className="mt-5 border-l border-line pl-4 text-sm"><span className="mb-2 block font-mono text-xs text-body">Last search · {calls} calls · {reviews} reviews</span><span className="text-lime">{usd(billed,4)}</span> total at $0.0009 per Axesso review.</p></div>
      </article></Reveal>
    </div>
    <div className="mt-[clamp(60px,7vw,100px)] grid gap-7 nav:grid-cols-3">
      {[
        ["Search", "Find the top three", "Snag finds the best-selling products that match what you asked for, inside your budget."],
        ["Read", "Read only the bad reviews", "About 50 critical reviews per product, sorted into the problems people actually report."],
        ["Rank", "Rank by your deal-breakers", "You say what you can't live with. The ranking updates instantly, with the evidence one tap away."],
      ].map(([label,title,copy],i) => <Reveal delay={i*.1} key={label} className="border-t border-line pt-5">
        <span className="font-mono text-xs text-body uppercase">0{i+1} · {label}</span><h3 className="mt-2 text-xl tracking-tight">{title}</h3><p className="mt-2 text-sm text-body">{copy}</p>
      </Reveal>)}
    </div>
  </section>;
}
