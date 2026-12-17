"use client";
import { AnimatePresence, motion } from "motion/react";
import { useClientMotion, useClientReady } from "../ui/useClientMotion";
import { getSituation } from "../../lib/situation";
import { dateLabel, elapsedLabel, hitRate, productName, topProblem, usd } from "../../lib/presentation";
import { duration } from "../../lib/motion";
import { Button } from "../ui/Button";
import { ProductLink, ProductPhoto } from "../ui/ProductIdentity";
import { Stars } from "../ui/Stars";
import { StateWord } from "../ui/StateWord";
import { Card } from "./Card";
import { useOpenState } from "./state";

export function Verdict() {
  const { board, rank, prefs, elapsed, cancel } = useOpenState();
  const reduced = useClientMotion();
  const ready = useClientReady();
  if (!board || !rank) return null;
  const state = getSituation(board.products,board.stats,prefs);
  const product = board.products.find(item => item.asin === rank.verdict.asin);
  const worst = product && topProblem(board.stats,product.asin);
  const failure = worst && board.themes.find(theme => theme.id === worst.themeId);
  const word = state === "single" && rank.verdict.kind === "Wait" ? "Skip" : rank.verdict.kind;
  const title = word === "Skip" ? "Skip the " + productName(board.products[0]) : product && word !== "Wait" ? word + " the " + productName(product) : "Wait";
  const reason = rank.verdict.reason === "all_blocked" ? "Every option crosses the cutoff on a selected deal-breaker."
    : rank.verdict.reason === "thin" ? "The leading product needs more review evidence."
    : state === "close" ? "The leading products are close. The problems you care about can change the order."
    : rank.dealbreakers.length ? "This has the lowest combined rate on the deal-breakers you selected." : "This option has the lowest weighted penalty across the reported failures.";
  return <Card name="Verdict" className="sm:p-[30px]">
    <div data-situation={state}>
      <StateWord tone={word === "Buy" ? "good" : "bad"}>{word}</StateWord>
      <div className="my-3 flex items-center gap-3">
        {product && <ProductPhoto product={product} large/>}
        <AnimatePresence mode="wait" initial={false}><motion.h3 key={title} data-testid="top-pick" aria-live="polite"
          initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: reduced ? 0 : duration.swap }} className="text-[clamp(28px,3vw,48px)] leading-[1.05] tracking-[-.04em]">{title}</motion.h3></AnimatePresence>
      </div>
      <p className="mb-5 text-[15px] text-secondary">{reason}</p>
      {product && <dl className="mb-5 grid gap-px overflow-hidden rounded-cell border border-hairline bg-hairline sm:grid-cols-3">
        <div className="bg-surface p-3"><dt className="mb-1 text-xs text-body">Price</dt><dd>{usd(product.priceUsd)}</dd></div>
        <div className="bg-surface p-3"><dt className="mb-1 text-xs text-body">Listing says</dt><dd><Stars value={product.stars} count={product.ratingsTotal}/></dd></div>
        <div className="bg-surface p-3"><dt className="mb-1 text-xs text-body">Its most common problem</dt><dd className="text-sm">{failure?.label ?? "None seen"}{worst && " · " + hitRate(worst.ratePer100)}</dd></div>
      </dl>}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        {product && <ProductLink product={product} full/>}<a className="text-body hover:text-lime" href="#rank-board">See why</a>
        {state === "all_blocked" && <Button tone="dark" size="small" onClick={cancel}>Search for another option</Button>}
      </div>
      {state === "close" && <details className="mt-4 rounded-cell border border-hairline bg-surface p-3 text-sm">
        <summary className="font-medium">Compare the leading products</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {rank.order.slice(0,2).map(asin => {
            const item = board.products.find(product => product.asin === asin)!;
            const problem = topProblem(board.stats,asin);
            return <div key={asin} className="border-t border-hairline pt-2"><ProductLink product={item}/>
              {problem && <p className="mt-1 text-xs text-body">{board.themes.find(theme => theme.id === problem.themeId)?.label} · {hitRate(problem.ratePer100)}</p>}</div>;
          })}
        </div>
      </details>}
      <p className="mt-5 border-t border-hairline pt-3 font-mono text-[11px] text-body">Reviews read {dateLabel(board.recordedAt)} · Re-ranked in {elapsedLabel(ready ? elapsed : 0)}, with no AI call</p>
    </div>
  </Card>;
}
