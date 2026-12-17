"use client";
import { frequency, hitRate, productName, usd } from "../../lib/presentation";
import { MonoTag } from "../ui/MonoTag";
import { ProductPhoto } from "../ui/ProductIdentity";
import { Icon } from "../ui/Icons";
import { Stars } from "../ui/Stars";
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
  return <div data-component="EvidenceDrawer" className="absolute inset-0 grid grid-rows-[auto_auto_minmax(0,1fr)_auto]">
    <header data-drawer-header className="flex items-start gap-4 border-b border-hairline pt-6 pr-[78px] pb-[18px] pl-6 [&>span]:size-11">
      <ProductPhoto product={product}/>
      <div className="min-w-0">
        <h2 id="drawer-title" title={product.title} className="line-clamp-2 text-[22px] leading-[1.2] font-medium tracking-[-.025em]">
          {theme.label} · {productName(product)}
        </h2>
        <p title={theme.description} className="mt-1 line-clamp-2 text-[14.5px] leading-[1.55] text-body">{theme.description}</p>
      </div>
    </header>
    <div data-drawer-rate className="flex items-baseline gap-2.5 border-b border-hairline px-6 py-5">
      <p className={"shrink-0 text-[44px] leading-none tracking-[-.045em] whitespace-nowrap " + (grade === "Common" ? "text-coral" : grade === "Sometimes" ? "text-amber" : "text-ink")}>{hitRate(row.ratePer100)}</p>
      <p className="text-[14.5px] leading-[1.55] text-body">
        {row.ratePer100 > 0 && <>reviewers report this.<br/></>}{row.mentions} of {row.criticalSampled} labeled critical reviews mention it.
      </p>
    </div>
    <div data-drawer-scroll className="flex flex-col gap-2.5 overflow-auto overscroll-contain px-6 pt-[18px] pb-6 [&>article]:mb-3">
      {quotes.length ? quotes.map(review => <QuoteCard key={review.id} review={review}/>) : <p className="text-sm text-body">No sampled reviews mentioned this problem.</p>}
      <details className="border-t border-hairline pt-2.5 text-xs text-body">
        <summary className="py-1 text-secondary">Listing details</summary>
        <p className="mb-2 text-sm text-ink">{product.title}</p>
        <Stars value={product.stars} count={product.ratingsTotal}/>
        <p>{board.reviewsRead[product.asin]} critical reviews read · ASIN {product.asin}</p>
        <p className="mt-2">{theme.description}</p>
      </details>
      {receipts.length > 0 && <section className="border-t border-hairline pt-2.5"><h3 className="mb-1 text-xs text-secondary">Monid receipt</h3>
        {receipts.map(receipt => <p key={receipt.runId} className="font-mono text-[11px] break-all text-body">{receipt.label} · {receipt.runId} · {usd(receipt.actualCostUsd,4)}</p>)}</section>}
    </div>
    <footer data-drawer-footer className="flex items-center justify-between gap-3 border-t border-hairline px-6 py-4">
      <div className="max-sm:sr-only"><MonoTag name="EvidenceDrawer"/></div>
      <a className="inline-flex h-[38px] items-center gap-1.5 rounded-full border border-hairline bg-dark-button px-4 text-[13px] text-ink hover:bg-panel"
        href={"https://www.amazon.com/product-reviews/" + product.asin} target="_blank" rel="noopener noreferrer">
        All reviews on Amazon <Icon name="external" className="size-3"/>
      </a>
    </footer>
  </div>;
}
