"use client";
import { frequency, hitRate, productName } from "../../lib/presentation";
import { ProductLink } from "../ui/ProductIdentity";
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
  return <Card name="ThemeFocus" title={theme.label}>
    <div className="mt-1.5 mb-5 flex flex-wrap items-baseline gap-3.5">
      <h3 className="text-[40px] leading-none tracking-[-.04em] max-sm:text-[32px]">{/loud|noise/i.test(theme.label) ? "Quietest" : "Fewest reports"}{leader && <> · <span title={leader.title} className="text-lime">{productName(leader)}</span></>}</h3>
      {rows[0] && <p className="text-sm text-body">{hitRate(rows[0].ratePer100)}</p>}
    </div>
    <div className="grid gap-3.5">{rows.map(row => {
      const item = board.products.find(product => product.asin === row.asin)!;
      return <div key={item.asin} className={"grid grid-cols-[76px_minmax(0,1fr)_70px] items-center gap-2.5 text-[13.5px] sm:grid-cols-[110px_minmax(0,1fr)_86px] sm:gap-3.5 sm:text-[14.5px] " + (leader?.asin === row.asin ? "text-lime" : "text-secondary")}>
        <ProductLink product={item}/>
        <progress aria-label={productName(item) + " failure rate"} max={cap} value={row.ratePer100}
          className="block h-2.5 w-full appearance-none overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-current"/>
        <button className="ml-auto text-right text-secondary underline decoration-line underline-offset-3" onClick={() => openEvidence(id,item.asin)}>{hitRate(row.ratePer100)}<small className="block text-body">{frequency(row.ratePer100)}</small></button>
      </div>;
    })}</div><p className="mt-[18px] text-[15px] text-body">{theme.description}</p><Answered counts={board.reviewsRead}/>
  </Card>;
}
