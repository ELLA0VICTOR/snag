"use client";
import { usd } from "../../lib/presentation";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icons";
import { Skeleton } from "../ui/Skeleton";
import { Card } from "./Card";
import { useOpenState } from "./state";
import { searchCapUsd } from "../../lib/review-source";

export function CostPlan() {
  const { candidates, approved, busy, loadEvidence, cancel } = useOpenState();
  if (!candidates) return <Skeleton/>;
  const { products, plan } = candidates;
  return <Card name="CostPlan" title="Before I start">
    <h3 className="text-[22px] leading-[1.25] font-medium tracking-[-.025em]">I’ll read the bad reviews of {products.length === 1 ? "this product" : "the top " + products.length + " matches"}.</h3>
    <p className="mt-1.5 text-[15px] text-body">Only critical Amazon reviews. I’ll count how often each problem comes up.</p>
    {plan.lean && products.length > 0 && <p className="mt-1.5 text-sm text-body">Lean read · Up to {plan.expectedResults / products.length} critical reviews per product.</p>}
    <dl className="my-5 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-hairline bg-hairline">
      {[[products.length, "Products"],[plan.expectedResults,"Bad reviews"],[usd(plan.estimatedCostUsd,3),"Estimated cost"]].map(([value,label]) =>
        <div className="bg-surface px-3 py-3 sm:px-[18px] sm:py-4" key={label}><dd className="text-2xl leading-[1.1] tracking-[-.035em] sm:text-[30px]">{value}</dd><dt className="mt-1 text-[13px] text-body">{label}</dt></div>)}
    </dl>
    <div className="flex flex-wrap items-center gap-2.5">
      {approved ? <span className="inline-flex items-center gap-2 text-sm text-lime"><Icon name="check"/>Approved, reading now</span> : <>
        <Button disabled={busy} onClick={() => loadEvidence()} arrow>Read the reviews</Button><Button tone="ghost" onClick={cancel}>Cancel</Button>
      </>}
      <span className="flex items-center gap-1.5 text-[13px] text-body max-sm:w-full sm:ml-auto"><Icon name="shield" className="size-3.5 text-lime"/>Snag refuses any search over {usd(searchCapUsd)}</span>
    </div>
    <p className="mt-3 font-mono text-[11px] text-body">{plan.label} · {usd(plan.pricePerResult,4)} per review{plan.cached && " · $0.0000 new spend"}</p>
  </Card>;
}
