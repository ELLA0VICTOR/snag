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
  return <div className="mt-[70px] w-full max-w-[880px]" id="live-ranking">
    <Hairline/>
    <div className="py-7" aria-live="polite"><p className="mb-3 font-mono text-xs tracking-[.14em] text-body uppercase">Snag says</p>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p key={pick?.asin ?? "wait"} className="text-mini-verdict leading-none tracking-[-.04em]"
          initial={reduced ? false : { opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={reduced ? undefined : { opacity: 0 }} transition={{ duration: reduced ? 0 : duration.swap }}>
          {pick ? <>Buy the <span className="text-lime">{productName(pick)}</span></> : "Wait"}
        </motion.p>
      </AnimatePresence>
    </div>
    <div className="grid grid-cols-[72px_1fr_140px] border-b border-hairline py-3 font-mono text-[11px] tracking-[.1em] text-body uppercase max-sm:grid-cols-[45px_1fr]">
      <span>Rank</span><span>Product</span><span className="hidden sm:block">Against the best</span>
    </div>
    <ol>{ranking.products.map((row,i) => {
      const product = products.find(item => item.asin === row.asin)!;
      const problem = topProblem(stats, row.asin);
      const reasoning = problem && (themes.find(theme => theme.id === problem.themeId)?.label + " · " + hitRate(problem.ratePer100) + " · " + frequency(problem.ratePer100));
      return <motion.li layout={!reduced} transition={reduced ? { duration: 0 } : springs.layout} key={row.asin} tabIndex={0} data-product={row.asin}
        className={"group relative grid min-h-[72px] grid-cols-[72px_1fr_140px] items-center border-b border-hairline py-2 max-sm:grid-cols-[45px_1fr] " + (row.blocked ? "opacity-55" : "")}>
        <span className={"font-mono text-2xl " + (!i ? "text-lime" : "text-body")}>{String(i + 1).padStart(2,"0")}</span>
        <div className="flex items-center gap-3"><ProductPhoto product={product}/><div><div className={row.blocked ? "line-through" : ""}><ProductLink product={product}/></div><Stars value={product.stars} count={product.ratingsTotal}/></div></div>
        <div className={"relative py-1 text-sm max-sm:col-start-2 " + (row.blocked ? "text-coral" : i ? "text-secondary" : "text-lime")}>
          {row.blocked ? "Ruled out" : !i ? "Best match" : best && row.penalty >= best * 1.05 ? Math.round((row.penalty / best - 1) * 100) + "% more problems" : "About the same"}
          <progress aria-label="Against the best" className="block h-px w-full appearance-none bg-hairline [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:bg-current [&::-webkit-progress-value]:transition-all" value={best ? best / Math.max(best, row.penalty) : 1} max={1}/>
          {reasoning && <p className="absolute left-0 top-full z-10 hidden w-max max-w-[240px] border border-hairline bg-card p-1.5 text-xs text-secondary group-hover:block group-focus-within:block">{reasoning}</p>}
        </div>
      </motion.li>;
    })}</ol>
    <p className="mt-4 flex flex-wrap justify-between gap-3 text-[13px] text-body"><span>Tap a problem above to change what matters.</span><span className="font-mono">Re-ranked in {elapsedLabel(ready ? elapsed : 0)}</span></p>
  </div>;
}
