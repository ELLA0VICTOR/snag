"use client";
import { dateLabel, totalReviews, usd } from "../../lib/presentation";
import { Icon } from "../ui/Icons";
import { Card } from "./Card";
import { useOpenState } from "./state";
import { searchCapUsd } from "../../lib/review-source";

export function Receipt() {
  const { board, newSpend } = useOpenState();
  if (!board) return null;
  return <Card name="Receipt">
    <details className="group">
      <summary className="flex list-none flex-wrap items-center gap-x-3 gap-y-1 text-[14.5px] text-body sm:pr-32">
        <span className="font-mono text-[13px] tracking-[.1em] uppercase">Receipt</span>
        <span>{board.receipts.length} calls · {totalReviews(board.reviewsRead)} reviews · <b className="font-medium text-ink">{usd(board.historicalCostUsd,4)}</b></span>
        <Icon name="chevron" className="ml-auto size-4 text-body transition group-open:rotate-90 sm:absolute sm:top-[30px] sm:right-4"/>
      </summary>
      <dl className="mt-4 grid gap-2">{board.receipts.map((receipt,i) => <div key={receipt.runId ?? i} className="grid grid-cols-[1fr_auto] gap-1 border-t border-hairline py-2.5 text-xs">
        <dt className="font-medium">{receipt.label}</dt><dd className="font-mono">{usd(receipt.actualCostUsd,4)}</dd>
        <dd className="col-span-2 font-mono break-all text-body">{receipt.endpoint} · {receipt.runId ?? "Run ID unavailable"}</dd>
        <dd className="col-span-2 text-body">{receipt.resultCount ?? "Unknown"} results · {usd(receipt.priceAmount,4)} per {receipt.priceType === "PER_RESULT" ? "review" : "call"} · {dateLabel(receipt.startedAt)}{receipt.cached && " · Saved"}</dd>
      </div>)}</dl>
      <p className="flex items-center gap-1.5 border-t border-hairline pt-3 text-xs text-body"><Icon name="shield" className="size-3.5 text-lime"/>{usd(searchCapUsd)} request guard · {usd(newSpend,4)} new spend</p>
    </details>
  </Card>;
}
