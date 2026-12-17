"use client";
import { productName, totalReviews, usd } from "../../lib/presentation";
import { NumberTicker } from "../ui/NumberTicker";
import { ProductPhoto } from "../ui/ProductIdentity";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icons";
import { Card } from "./Card";
import { useOpenState } from "./state";

export function ReadingProgress() {
  const { progress, candidates, retry } = useOpenState();
  if (!progress || !candidates) return null;
  const active = progress.stage === "ready" ? 4 : progress.stage === "labeling" ? 2 : 1;
  if (active === 4) return <Card name="ReadingProgress">
    <p className="flex flex-wrap items-center gap-2 text-sm text-secondary" role="status"><Icon name="check" className="size-4 text-lime"/>{totalReviews(progress.reviewsRead)} critical reviews read · {usd(progress.costUsd,4)}
      {progress.elapsedMs !== undefined && <span className="ml-auto font-mono text-body">{(progress.elapsedMs / 1000).toFixed(1)} s</span>}</p>
  </Card>;
  return <Card name="ReadingProgress" title="Reading reviews">
    <ol className="mb-5 grid grid-cols-2 items-center gap-3 text-[13px] sm:flex">
      {["Find products","Read bad reviews","Sort problems","Rank"].map((label,i) => <li key={label} className={"flex items-center gap-2 sm:flex-1 " + (i <= active ? "text-ink" : "text-body")}>
        <i className={"size-[9px] shrink-0 rounded-full border " + (i <= active ? "border-lime bg-lime" : "border-faint")}/>{label}</li>)}
    </ol>
    <div className="grid gap-2.5">{candidates.products.map(product => {
      const count = progress.reviewsRead[product.asin] ?? 0;
      const fail = progress.failedAsin === product.asin;
      return <div key={product.asin} className={"grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-card border bg-raised px-3 py-2.5 " + (fail ? "border-coral/40" : "border-hairline")}>
        <ProductPhoto product={product}/><div className="min-w-0"><p className="truncate text-sm" title={product.title}>{productName(product)}</p>
        <progress value={Math.max(count, progress.activeRun?.asin === product.asin ? progress.activeRun.resultCount : 0)} max={50}
          aria-label={productName(product) + " review progress"} className={"mt-2 block h-[3px] w-full overflow-hidden rounded-full appearance-none [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-current " + (fail ? "text-coral" : "text-lime")}/></div>
        {fail ? <div className="text-xs text-coral">Couldn't reach Amazon <Button size="small" tone="ghost" onClick={retry}>Try again</Button></div>
          : <p className="text-right text-[13px] text-body"><NumberTicker value={count}/> read</p>}
      </div>;
    })}</div>
    {!progress.failedAsin && progress.error && <p role="alert" className="mt-3 text-sm text-coral">{progress.error}</p>}
  </Card>;
}
