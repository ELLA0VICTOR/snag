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
  const target = candidates.products.length ? candidates.plan.expectedResults / candidates.products.length : 1;
  const active = progress.stage === "ready" ? 4 : progress.stage === "labeling" ? 2 : 1;
  if (active === 4) return <Card name="ReadingProgress">
    <p className="flex flex-wrap items-center gap-2 text-sm text-secondary" role="status"><Icon name="check" className="size-4 text-lime"/>{totalReviews(progress.reviewsRead)} critical reviews read · {usd(progress.costUsd,4)}
      {progress.elapsedMs !== undefined && <span className="ml-auto font-mono text-body">{(progress.elapsedMs / 1000).toFixed(1)} s</span>}</p>
  </Card>;
  return <Card name="ReadingProgress" title={progress.stage === "labeling" ? "Sorting reviews..." : "Reading reviews"}>
    <ol className="mt-1.5 mb-[22px] flex items-center text-[13.5px] max-sm:text-xs">
      {["Find products","Read bad reviews","Sort problems","Rank"].map((label,i) => <li key={label} aria-label={label}
        className={"flex min-w-0 items-center gap-2 whitespace-nowrap " + (i < 3 ? "flex-1 " : "") + (i <= active ? "text-ink" : "text-body")}>
        <i className={"size-[9px] shrink-0 rounded-full border " + (i <= active ? "border-lime bg-lime" : "border-faint")}/>
        <span className={i === active || i === 3 ? "" : "max-sm:hidden"}>{label}</span>
        {i < 3 && <i className={"mx-1 h-px min-w-2 flex-1 sm:mx-1.5 sm:min-w-4 " + (i < active ? "bg-lime/60" : "bg-line")}/>}
      </li>)}
    </ol>
    <div className="grid gap-2.5">{candidates.products.map(product => {
      const count = progress.reviewsRead[product.asin] ?? 0;
      const fail = progress.failedAsin === product.asin;
      return <div key={product.asin} className={"grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 rounded-card border px-3.5 py-3 max-sm:px-3 max-sm:py-2.5 " + (fail ? "border-coral/40 bg-coral/10" : "border-hairline bg-ink/[.02]")}>
        <ProductPhoto product={product}/><div className="min-w-0"><p className="truncate text-sm" title={product.title}>{productName(product)}</p>
        <progress value={Math.max(count, progress.activeRun?.asin === product.asin ? progress.activeRun.resultCount : 0)} max={target}
          aria-label={productName(product) + " review progress"} className={"mt-2 block h-[3px] w-full overflow-hidden rounded-full appearance-none [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-current " + (fail ? "text-coral" : "text-lime")}/></div>
        {fail ? <div className="text-xs text-coral">Couldn't reach Amazon <Button size="small" tone="ghost" onClick={retry}>Try again</Button></div>
          : <p className="text-right text-[13.5px] whitespace-nowrap text-body"><NumberTicker value={count}/> read</p>}
      </div>;
    })}</div>
    <p className="mt-3 text-xs text-body" role="status">{usd(progress.costUsd,4)} billed so far</p>
    {!progress.failedAsin && progress.error && <p role="alert" className="mt-3 text-sm text-coral">{progress.error}</p>}
  </Card>;
}
