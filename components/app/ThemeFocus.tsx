"use client";
import { frequency, hitRate, productName } from "../../lib/presentation";
import { ProductLink, ProductPhoto } from "../ui/ProductIdentity";
import { Answered } from "./Answered";
import { Card } from "./Card";
import { useOpenState } from "./state";

export function ThemeFocus({ id }: { id: string }) {
  const { board, openEvidence } = useOpenState();
  const theme = board?.themes.find(item => item.id === id);
  if (!board || !theme) return null;
  const rows = board.stats.filter(stat => stat.themeId === id).toSorted((a,b) => a.ratePer100-b.ratePer100);
  const leader = rows[0] && board.products.find(product => product.asin === rows[0].asin);
  const cap = Math.max(1,...rows.map(row => row.ratePer100));
  return <Card name="ThemeFocus" title="One problem, compared">
    <h3 className="text-[28px] leading-tight tracking-tight">{/loud|noise/i.test(theme.label) ? "Quietest" : theme.label}{leader && <> · <span className="text-lime">{productName(leader)}</span></>}</h3>
    <p className="mt-2 text-sm text-body">{theme.description}</p>
    <div className="mt-4 grid gap-2">{rows.map(row => {
      const item = board.products.find(product => product.asin === row.asin)!;
      return <div key={item.asin} className="flex items-center gap-3 rounded-cell border border-hairline bg-raised p-3 text-sm">
        <ProductPhoto product={item}/><ProductLink product={item}/>
        <progress aria-label={productName(item) + " failure rate"} max={cap} value={row.ratePer100}
          className="ml-auto hidden h-[3px] w-1/5 appearance-none sm:block [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:bg-lime"/>
        <button className="ml-auto text-right text-lime" onClick={() => openEvidence(id,item.asin)}>{hitRate(row.ratePer100)}<small className="block text-body">{frequency(row.ratePer100)}</small></button>
      </div>;
    })}</div><Answered counts={board.reviewsRead}/>
  </Card>;
}
