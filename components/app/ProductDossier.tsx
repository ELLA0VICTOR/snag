"use client";
import { hitRate, usd } from "../../lib/presentation";
import { ProductLink, ProductPhoto } from "../ui/ProductIdentity";
import { Stars } from "../ui/Stars";
import { Answered } from "./Answered";
import { Card } from "./Card";
import { QuoteCard } from "./QuoteCard";
import { useOpenState } from "./state";

export function ProductDossier({ asin }: { asin: string }) {
  const { board, openEvidence } = useOpenState();
  const product = board?.products.find(item => item.asin === asin);
  if (!board || !product) return null;
  const stats = board.stats.filter(stat => stat.asin === asin).toSorted((a,b) => b.ratePer100-a.ratePer100);
  const standout = stats[0];
  const quote = standout?.quoteIds[0] ? board.reviews[standout.quoteIds[0]] : undefined;
  return <Card name="ProductDossier" title="Product dossier">
    <div className="mb-5 flex gap-3"><ProductPhoto product={product} large/><div className="min-w-0">
      <h3 className="text-xl leading-tight" title={product.title}><ProductLink product={product}/></h3>
      <Stars value={product.stars} count={product.ratingsTotal}/>
      <p className="mt-1 text-xs text-body">{usd(product.priceUsd)} · {board.reviewsRead[asin]} critical reviews read</p></div></div>
    <ul>{stats.slice(0,3).map(row => <li key={row.themeId} className="border-t border-hairline">
      <button className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm hover:text-lime" onClick={() => openEvidence(row.themeId,asin)}>
        <span>{board.themes.find(item => item.id === row.themeId)?.label}</span><span className="shrink-0 text-body">{hitRate(row.ratePer100)}</span>
      </button>
    </li>)}</ul>{quote && <QuoteCard review={quote}/>}<Answered counts={board.reviewsRead}/>
  </Card>;
}
