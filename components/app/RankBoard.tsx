"use client";
import { motion } from "motion/react";
import { useClientMotion } from "../ui/useClientMotion";
import { springs } from "../../lib/motion";
import { frequency, hitRate, topProblem, usd } from "../../lib/presentation";
import { ProductLink, ProductPhoto } from "../ui/ProductIdentity";
import { Stars } from "../ui/Stars";
import { Button } from "../ui/Button";
import { Card } from "./Card";
import { useOpenState } from "./state";

export function RankBoard() {
  const { board, rank, prefs, loadEvidence, busy } = useOpenState();
  const reduced = useClientMotion();
  if (!board || !rank) return null;
  const best = rank.products[0]?.penalty ?? 0;
  const price = board.receipts.find(receipt => receipt.provider === "apify" && receipt.priceType === "PER_RESULT");
  return <Card name="RankBoard" title="The ranking" id="rank-board">
    <ol className="grid gap-2.5" data-testid="ranked-products">
      {rank.products.map((row,i) => {
        const product = board.products.find(item => item.asin === row.asin)!;
        const problem = topProblem(board.stats, row.asin);
        const theme = board.themes.find(item => item.id === problem?.themeId);
        const blockers = board.stats.filter(stat => stat.asin === row.asin && stat.ratePer100 >= 3 && prefs[stat.themeId] === "dealbreaker")
          .map(stat => board.themes.find(item => item.id === stat.themeId)?.label).filter(Boolean);
        const thin = board.stats.find(stat => stat.asin === row.asin && stat.thin);
        const more = thin && !board.demo && board.reviewsRead[row.asin] < 40 && !board.receipts.some(receipt =>
          (receipt.input.body as { input?: { asin: string; maxPages: number }[] } | undefined)?.input?.some(value => value.asin === row.asin && value.maxPages === 10));
        return <motion.li layout={!reduced} transition={reduced ? { duration: 0 } : springs.layout} key={row.asin} data-product={row.asin} tabIndex={0}
          className={"group relative grid min-h-[76px] grid-cols-[22px_40px_1fr] items-center gap-3 rounded-cell border px-3 py-2.5 sm:grid-cols-[25px_40px_1fr_minmax(100px,1fr)] " + (!i && !row.blocked ? "border-lime/50" : "border-hairline")}>
          <span className={"font-mono " + (!i && !row.blocked ? "text-lime" : "text-body")}>{i + 1}</span>
          <ProductPhoto product={product}/>
          <div className="min-w-0"><div className={row.blocked ? "text-secondary line-through" : ""}><ProductLink product={product}/></div>
            <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs text-secondary">{usd(product.priceUsd)}</span><Stars value={product.stars} count={product.ratingsTotal}/></div>
            {thin && <p className="mt-1 text-xs text-amber">Only {thin.criticalSampled} bad reviews to go on</p>}
            {more && price && <Button tone="ghost" size="small" disabled={busy} onClick={() => loadEvidence(row.asin)}>Read 10 helpful pages · {usd(price.priceAmount * 100 + (price.flatFee ?? 0),3)}</Button>}
          </div>
          <div className={"col-start-3 pb-1 text-right text-[13px] sm:col-start-auto " + (row.blocked ? "text-coral" : i ? "text-secondary" : "text-lime")}>
            {row.blocked ? "Ruled out: " + blockers.join(", ") : !i ? "Best match" : best && row.penalty >= best * 1.05 ? Math.round((row.penalty / best - 1) * 100) + "% more problems" : "About the same"}
            <progress title="Problems you care about, against the best" aria-label="Problems you care about, against the best" value={best ? best / Math.max(best,row.penalty) : 1} max={1}
              className="mt-2 block h-px w-full appearance-none [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:bg-current [&::-webkit-progress-value]:transition-all"/>
          </div>
          {problem && theme && <p className="pointer-events-none absolute right-3 bottom-full z-10 hidden rounded border border-hairline bg-panel px-2 py-1 text-xs text-secondary group-hover:block group-focus-within:block">{theme.label} · {hitRate(problem.ratePer100)} · {frequency(problem.ratePer100)}</p>}
        </motion.li>;
      })}
    </ol>
  </Card>;
}
