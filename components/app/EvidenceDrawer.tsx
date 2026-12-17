"use client";
import { frequency, hitRate, usd } from "../../lib/presentation";
import { MonoTag } from "../ui/MonoTag";
import { ProductPhoto } from "../ui/ProductIdentity";
import { Icon } from "../ui/Icons";
import { Stars } from "../ui/Stars";
import { StateWord } from "../ui/StateWord";
import { QuoteCard } from "./QuoteCard";
import { useOpenState } from "./state";

export function EvidenceDrawer() {
  const { board, selection } = useOpenState();
  if (!board || !selection) return null;
  const product = board.products.find(row => row.asin === selection.asin);
  const theme = board.themes.find(row => row.id === selection.id);
  const row = board.stats.find(stat => stat.asin === selection.asin && stat.themeId === selection.id);
  if (!product || !theme || !row) return null;
  const quotes = row.quoteIds.map(id => board.reviews[id]).filter(Boolean);
  const receipts = board.receipts.filter(receipt => quotes.some(quote => quote.runId === receipt.runId));
  const grade = frequency(row.ratePer100);
  return <div data-component="EvidenceDrawer" className="space-y-4">
    <MonoTag name="EvidenceDrawer"/>
    <div className="flex items-center gap-3"><ProductPhoto product={product} large/><div><p className="pr-6 text-sm">{product.title}</p><Stars value={product.stars} count={product.ratingsTotal}/><p className="text-xs text-body">{board.reviewsRead[product.asin]} critical reviews read</p></div></div>
    <div className="border-b border-hairline pb-4"><h2 id="drawer-title" className="text-2xl tracking-tight">{theme.label}</h2>
      <p className={"my-2 text-[48px] leading-none tracking-[-.05em] " + (grade === "Common" ? "text-coral" : grade === "Sometimes" ? "text-amber" : "text-secondary")}>{hitRate(row.ratePer100)}</p>
      <StateWord tone={grade === "Common" ? "bad" : grade === "Sometimes" ? "warn" : "neutral"}>{grade}</StateWord>
      <p className="mt-2 text-sm text-body">{row.mentions} mentions in {row.criticalSampled} labeled critical reviews.</p></div>
    <div className="grid gap-2.5">{quotes.length ? quotes.map(review => <QuoteCard key={review.id} review={review}/>) : <p className="text-sm text-body">No sampled reviews mentioned this problem.</p>}</div>
    {receipts.length > 0 && <section className="border-t border-hairline pt-3"><h3 className="mb-2 text-sm">Monid receipt</h3>
      {receipts.map(receipt => <p key={receipt.runId} className="font-mono text-[11px] break-all text-body">{receipt.label} · {receipt.runId} · {usd(receipt.actualCostUsd,4)}</p>)}</section>}
    <a className="inline-flex items-center gap-1 text-sm text-lime" href={"https://www.amazon.com/dp/" + product.asin + "#customerReviews"}
      target="_blank" rel="noopener noreferrer">All reviews on Amazon <Icon name="external" className="size-3"/></a>
  </div>;
}
