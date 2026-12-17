"use client";
import { Answered } from "./Answered";
import { Card } from "./Card";
import { QuoteCard } from "./QuoteCard";
import { useOpenState } from "./state";

export function QuoteWall() {
  const { board } = useOpenState();
  if (!board) return null;
  const reviewIds = [...new Set(board.stats.flatMap(row => row.quoteIds))];
  const worst = reviewIds.map(id => board.reviews[id]).filter(Boolean)
    .toSorted((a,b) => a.rating - b.rating || b.helpfulVotes - a.helpfulVotes).slice(0,6);
  return <Card name="QuoteWall" title="Worst reviews">
    <h3 className="mb-[18px] text-[22px] leading-[1.25] font-medium tracking-[-.025em]">What reviewers actually said</h3>
    <div className="gap-3 sm:columns-2 [&>article]:mb-3">{worst.map(review => <QuoteCard key={review.id} review={review} product={board.products.find(product => product.asin === review.asin)}/>)}</div>
    <Answered counts={board.reviewsRead}/>
  </Card>;
}
