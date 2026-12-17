import type { Review, Product } from "../../lib/rates";
import { dateLabel, productName } from "../../lib/presentation";
import { Icon } from "../ui/Icons";

export function QuoteCard({ review, product }: { review: Review; product?: Product }) {
  return <article className="rounded-cell border border-hairline bg-raised p-4">
    <p className="font-mono text-[11px] text-body">{product && productName(product) + " · "}{review.rating} star{review.rating !== 1 ? "s" : ""} · {dateLabel(review.date)}
      {review.verified && " · Verified purchase"}</p>
    {review.title && <h3 className="mt-2 text-sm font-medium">{review.title}</h3>}
    <blockquote className="mt-2 text-sm wrap-anywhere text-secondary"><q>{review.text.slice(0,277)}{review.text.length > 277 ? "…" : ""}</q></blockquote>
    {review.url && <a href={review.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-body hover:text-lime">Read on Amazon <Icon name="external" className="size-3"/></a>}
  </article>;
}
