import type { Review, Product } from "../../lib/rates";
import { dateLabel, productName } from "../../lib/presentation";
import { Icon } from "../ui/Icons";

export function QuoteCard({ review, product }: { review: Review; product?: Product }) {
  return <article className="break-inside-avoid rounded-card border border-hairline bg-ink/[.022] px-[18px] py-4">
    <p role="img" className="text-[13px] tracking-[2px] text-coral" aria-label={review.rating + " out of 5 stars"}>
      <span aria-hidden="true">{"★".repeat(review.rating)}<span className="text-faint">{"★".repeat(5 - review.rating)}</span></span>
    </p>
    {review.title && <h3 className="mt-2 mb-1.5 text-[15px] font-medium tracking-[-.01em]">{review.title}</h3>}
    <blockquote className="text-[14.5px] leading-[1.55] wrap-anywhere text-secondary">{review.text.slice(0,277)}{review.text.length > 277 ? "…" : ""}</blockquote>
    <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-body">
      <span>{dateLabel(review.date)}</span>{review.verified && <span>Verified purchase</span>}
      {product && <span title={product.title}>{productName(product)}</span>}
      {review.url && <a href={review.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-lime">Read on Amazon <Icon name="external" className="size-3"/></a>}
    </p>
  </article>;
}
