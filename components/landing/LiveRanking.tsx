"use client";
import { AnimatePresence, motion } from "motion/react";
import { useClientMotion, useClientReady } from "../ui/useClientMotion";
import { duration, springs } from "../../lib/motion";
import { elapsedLabel, frequency, hitRate, productName, topProblem } from "../../lib/presentation";
import type { rank } from "../../lib/rank";
import type { Product, Theme, ThemeStat } from "../../lib/rates";
import { Stars } from "../ui/Stars";
import { ProductLink, ProductPhoto } from "../ui/ProductIdentity";
import { Hairline } from "../ui/Hairline";

export function LiveRanking({ ranking, elapsed, products, themes, stats }: {
  ranking: ReturnType<typeof rank>; elapsed: number; products: Product[]; themes: Theme[]; stats: ThemeStat[];
}) {
  const reduced = useClientMotion();
  const ready = useClientReady();
  const pick = products.find(product => product.asin === ranking.verdict.asin);
  const best = ranking.products[0]?.penalty ?? 0;
  const columns = "grid grid-cols-[72px_minmax(0,1fr)_minmax(150px,auto)] items-center gap-4 max-sm:grid-cols-[34px_minmax(0,1fr)_auto] max-sm:gap-2.5";
  return <div className="mt-[clamp(36px,4vw,64px)] w-full max-w-[880px]" id="live-ranking">
    <Hairline/>
    <div className="py-[clamp(26px,3vw,40px)]" aria-live="polite"><p className="mb-2.5 font-mono text-xs tracking-[.14em] text-body uppercase">Snag says</p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={pick?.asin ?? "wait"} className="text-mini-verdict leading-none tracking-[-.04em]"
          initial={reduced ? false : { opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: reduced ? 0 : duration.swap }}>
          {pick ? <>Buy the <span className="text-lime">{productName(pick)}</span></> : "Wait"}
        </motion.p>
      </AnimatePresence>
    </div>
    <div className={columns + " border-b border-hairline pb-3 font-mono text-[11px] tracking-[.12em] text-body uppercase"}>
      <span>Rank</span><span>Product</span><span className="hidden text-right sm:block">Against the best</span>
    </div>
    <ol>{ranking.products.map((row,i) => {
      const product = products.find(item => item.asin === row.asin)!;
      const problem = topProblem(stats, row.asin);
      const reasoning = problem && (themes.find(theme => theme.id === problem.themeId)?.label + " · " + hitRate(problem.ratePer100) + " · " + frequency(problem.ratePer100));
      return <motion.li layout={!reduced} transition={reduced ? { duration: 0 } : springs.layout} key={row.asin} tabIndex={0} data-product={row.asin}
        className={columns + " group relative min-h-[72px] border-b border-hairline py-2 max-sm:min-h-16 " + (row.blocked ? "opacity-55" : "")}>
        <span className={"font-mono text-sm " + (!i ? "text-lime" : "text-body")}>{i + 1}</span>
        <div className="flex min-w-0 items-center gap-3"><span className="hidden sm:block"><ProductPhoto product={product}/></span><div className="min-w-0"><div className={row.blocked ? "line-through" : ""}><ProductLink product={product}/></div><Stars value={product.stars} count={product.ratingsTotal}/></div></div>
        <div className={"relative max-w-[112px] py-1 text-right text-[15px] max-sm:text-[13.5px] sm:max-w-none " + (row.blocked ? "text-coral" : i ? "text-secondary" : "text-lime")}>
          {row.blocked ? "Ruled out" : !i ? "Best match" : best && row.penalty >= best * 1.05 ? Math.round((row.penalty / best - 1) * 100) + "% more problems" : "About the same"}
          <progress aria-label="Against the best" className="block h-px w-full appearance-none bg-hairline [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:bg-current [&::-webkit-progress-value]:transition-all" value={best ? best / Math.max(best, row.penalty) : 1} max={1}/>
          {reasoning && <p className="absolute right-0 top-full z-10 hidden w-max max-w-[240px] border border-hairline bg-card p-1.5 text-xs text-secondary group-hover:block group-focus-within:block">{reasoning}</p>}
        </div>
      </motion.li>;
    })}</ol>
    <p className="mt-[18px] flex flex-wrap justify-between gap-x-5 gap-y-1.5 text-sm text-body max-sm:flex-col"><span>Tap a problem above to change what matters.</span><span className="font-mono text-xs">Re-ranked in {elapsedLabel(ready ? elapsed : 0)}</span></p>
  </div>;
}
