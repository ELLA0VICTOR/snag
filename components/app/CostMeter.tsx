"use client";
import { totalReviews, usd } from "../../lib/presentation";
import { NumberTicker } from "../ui/NumberTicker";
import { Card } from "./Card";
import { useOpenState } from "./state";
import { searchCapUsd } from "../../lib/review-source";

export function CostMeter() {
  const { board, newSpend } = useOpenState();
  if (!board) return null;
  return <Card name="CostMeter" title="This search" className="hidden rail:block sm:p-5">
    <p className="flex justify-between gap-2 text-sm text-secondary"><span><NumberTicker value={totalReviews(board.reviewsRead)}/> reviews read</span><span>{usd(newSpend,4)}</span></p>
    <progress aria-label={"Spend against " + usd(searchCapUsd) + " cap"} max={searchCapUsd} value={newSpend}
      className="mt-3 block h-[3px] w-full appearance-none [&::-webkit-progress-bar]:bg-hairline [&::-webkit-progress-value]:bg-lime"/>
    <p className="mt-2 font-mono text-[10px] text-body">{usd(searchCapUsd)} limit</p>
  </Card>;
}
