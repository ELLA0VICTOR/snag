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
  const { board, rank, prefs, loadEvidence, busy, openEvidence } = useOpenState();
  const reduced = useClientMotion();
  if (!board || !rank) return null;
  const best = rank.products[0]?.penalty ?? 0;
  const price = board.receipts.find(receipt => receipt.provider === "apify" && receipt.priceType === "PER_RESULT");
  return <Card name="RankBoard" title="Ranked by the problems you care about" id="rank-board">
    <ol className="grid gap-2.5" data-testid="ranked-products">
      {rank.products.map((row,i) => {
        const product = board.products.find(item => item.asin === row.asin)!;
        const problem = topProblem(board.stats, row.asin);
        const theme = board.themes.find(item => item.id === problem?.themeId);
        const blockers = board.stats.filter(stat => stat.asin === row.asin && stat.ratePer100 >= 3 && prefs[stat.themeId] === "dealbreaker")
          .map(stat => board.themes.find(item => item.id === stat.themeId)?.label).filter(Boolean);
        const thin = board.stats.find(stat => stat.asin === row.asin && stat.thin);
        const more = thin && board.allowExtraRead && !board.receipts.some(receipt =>
          (receipt.input.body as { input?: { asin: string; maxPages: number }[] } | undefined)?.input?.some(value => value.asin === row.asin && value.maxPages === 10));
        return <motion.li layout={!reduced} transition={reduced ? { duration: 0 } : springs.layout} key={row.asin} data-product={row.asin} tabIndex={0}
          onKeyDown={event => {
            if (event.key !== "Enter" || event.target !== event.currentTarget || !problem) return;
            event.preventDefault();
            openEvidence(problem.themeId,row.asin);
          }}
          className={"group relative grid min-h-[76px] grid-cols-[30px_40px_minmax(0,1fr)] items-center gap-3 rounded-[18px] border p-3.5 nav:grid-cols-[40px_40px_minmax(0,1fr)_minmax(105px,200px)_auto] nav:gap-4 nav:px-[18px] nav:py-4 "
            + (!i && !row.blocked ? "border-lime/40" : "border-hairline") + (row.blocked ? " opacity-[.62]" : "")}>
          <span className={"text-[22px] leading-[34px] tracking-[-.04em] nav:text-[28px] " + (!i && !row.blocked ? "text-lime" : "text-body")}>{i + 1}</span>
          <ProductPhoto product={product}/>
          <div className="min-w-0"><div className={"text-base font-medium tracking-[-.015em] " + (row.blocked ? "text-secondary line-through" : "")}><ProductLink product={product}/></div>
            <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs text-secondary">{usd(product.priceUsd)}</span><Stars value={product.stars} count={product.ratingsTotal}/></div>
            {thin && <p className="mt-1 text-xs text-amber">Only {thin.criticalSampled} bad reviews to go on</p>}
            {more && price && <Button tone="ghost" size="small" disabled={busy} onClick={() => loadEvidence(row.asin)}>Read 10 helpful pages · {usd(price.priceAmount * 100 + (price.flatFee ?? 0),3)}</Button>}
          </div>
          <div className="col-start-3 grid min-w-0 gap-[7px] nav:col-start-auto">
            <p className="flex justify-between gap-2 text-[12.5px] text-body"><span>Problems you care about</span><span className="font-medium text-secondary">{row.penalty.toFixed(1)}</span></p>
            <progress title="Problems you care about, against the best" aria-label="Problems you care about, against the best" value={best ? best / Math.max(best,row.penalty) : 1} max={1}
              className={"block h-1 w-full overflow-hidden rounded-full appearance-none [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-current [&::-webkit-progress-value]:transition-all " + (row.blocked ? "text-coral" : i ? "text-faint" : "text-lime")}/>
          </div>
          <div className={"col-start-3 text-sm nav:col-start-auto " + (row.blocked ? "text-coral" : i ? "text-body" : "text-lime")}>
            {row.blocked ? "Ruled out: " + blockers.join(", ") : !i ? "Best match" : best && row.penalty >= best * 1.05 ? Math.round((row.penalty / best - 1) * 100) + "% more problems" : "About the same"}
          </div>
          {problem && theme && <p className="pointer-events-none absolute right-3 bottom-full z-10 hidden rounded border border-hairline bg-panel px-2 py-1 text-xs text-secondary group-hover:block group-focus-within:block">{theme.label} · {hitRate(problem.ratePer100)} · {frequency(problem.ratePer100)}</p>}
        </motion.li>;
      })}
    </ol>
  </Card>;
}
