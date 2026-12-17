"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { Receipt } from "../lib/monid";
import type { Product } from "../lib/rates";
import { rank, type Pref } from "../lib/rank";
import { getSituation } from "../lib/situation";
import type { BoardData, CandidateData } from "../lib/ui-composition";

export type Ranking = ReturnType<typeof rank>;
export const money = (amount: number | null, digits = 2) => amount === null ? "Unavailable" : "$" + amount.toFixed(digits);
export const shortName = (product: Product) => product.title.split(/[|,]/, 1)[0].trim();
const brand = (product: Product) => product.title.split(" ", 1)[0];
const productLabel = (product: Product, products: Product[]) =>
  products.some(other => other.asin !== product.asin && brand(other) === brand(product))
    ? shortName(product).split(/\s+/).slice(0, 2).join(" ") : brand(product);
const tone = (products: Product[], asin: string) => "tone-" + (products.findIndex(item => item.asin === asin) % 3);
const preferences = [
  ["dealbreaker", "Dealbreaker"],
  ["annoying", "Annoying"],
  ["dontcare", "Don’t care"],
] as const;

export function ProductTile({ product, products, position, board, ranking }: {
  product: Product; products: Product[]; position?: number; board?: BoardData; ranking?: Ranking;
}) {
  const failures = board?.stats.filter(row => row.asin === product.asin && row.ratePer100 > 0)
    .toSorted((a, b) => b.ratePer100 - a.ratePer100).slice(0, 2);
  const blocked = ranking?.products.find(item => item.asin === product.asin)?.blocked;
  return <article className={"product-card " + tone(products, product.asin)} data-product={product.asin}>
    <div className="product-photo">
      {position !== undefined && <span className="rank-chip">{blocked ? "Blocked" : position === 1 ? "Top pick" : "#" + position}</span>}
      {product.imageUrl && <img src={["B0FZF445YL", "B0CSZ7WBYW", "B0C33CHG99"].includes(product.asin)
        ? `/products/${product.asin}.jpg` : product.imageUrl} alt="" width="144" height="144" />}
    </div>
    <div className="product-info">
      <h3>{shortName(product)}</h3>
      <div className="product-meta"><strong>{money(product.priceUsd)}</strong>
        <span><span className="star" aria-hidden="true">★</span> {product.stars} <span className="muted">({product.ratingsTotal?.toLocaleString("en-US")})</span></span>
      </div>
      {failures && failures.length > 0 && <ul className="top-failures">{failures.map(failure =>
        <li key={failure.themeId}>{board?.themes.find(theme => theme.id === failure.themeId)?.label}<b>{failure.ratePer100.toFixed(1)}</b></li>
      )}</ul>}
      {position === undefined && <a className="out-link" href={product.url} target="_blank" rel="noreferrer">View on Amazon ↗</a>}
    </div>
  </article>;
}

export function CandidateCardsView({ data }: { data: CandidateData }) {
  return <section aria-labelledby="options-title">
    <div className="section-heading"><div><h2 id="options-title">The shortlist</h2><p>{data.demo ? "Compare these products using recorded Amazon reviews." : "Compare the complaints behind these Amazon listings."}</p></div>
      <span className="subtle-tag">{data.products.length} options</span></div>
    <div className="product-grid">{data.products.map(product =>
      <ProductTile key={product.asin} product={product} products={data.products} />
    )}</div>
  </section>;
}

export function CostPlanView({ data, fetchEvidence, pending }: {
  data: CandidateData; fetchEvidence: () => void; pending: boolean;
}) {
  return <section className="cost-plan" aria-labelledby="plan-title">
    <div className="plan-icon" aria-hidden="true">≡</div>
    <div className="plan-body">
      <h2 id="plan-title">Fetch evidence</h2>
      <p>{data.plan.label} · {money(data.plan.pricePerResult, 4)} per review</p>
      <p className="mono">{data.plan.endpoint}</p>
    </div>
    <div className="plan-action">
      <button className="primary" disabled={pending} onClick={fetchEvidence}>{pending ? "Loading evidence…" : data.demo ? "Fetch cached evidence →" : "Fetch evidence →"}</button>
      <small>{data.demo ? `${money(data.plan.costUsd)} now · ${money(data.plan.estimatedCostUsd, 3)} estimated live`
        : `${money(data.plan.estimatedCostUsd, 3)} estimated · ${money(data.plan.costUsd, 3)} spent so far`}</small>
    </div>
  </section>;
}

export function ProgressView({ progress }: { progress: {
  stage: string; reviewsRead: Record<string, number>; costUsd: number; error?: string; halted?: boolean;
  activeRun?: { asin: string; runId: string | null; status: string; resultCount: number }; products?: { asin: string; title: string }[];
} }) {
  const total = Object.values(progress.reviewsRead).reduce((sum, count) => sum + count, 0);
  const stage = progress.stage === "ready" ? "Evidence ready" : progress.stage === "labeling" ? "Labeling critical reviews" : "Fetching reviews from Amazon";
  return <div className="loading" role="status" data-testid="fetch-progress">
    <p>{stage} · {total} critical reviews · {money(progress.costUsd, 4)} new spend</p>
    {progress.products?.map(product => <p key={product.asin}>
      {product.title.split(/[|,]/, 1)[0]} · {progress.reviewsRead[product.asin]} read
      {progress.activeRun?.asin === product.asin && ` · ${progress.activeRun.status.toLowerCase()} (${progress.activeRun.resultCount} results reported)${progress.activeRun.runId ? ` · ${progress.activeRun.runId}` : ""}`}
    </p>)}
  </div>;
}

export function CompareTwoView({ board, ranking, asins }: { board: BoardData; ranking: Ranking; asins?: string[] }) {
  const ids = asins ?? ranking.order.slice(0, 2);
  const active = ranking.dealbreakers.length ? ranking.dealbreakers : board.themes.map(theme => theme.id);
  const pick = board.themes.filter(theme => active.includes(theme.id));
  return <details className="compare"><summary>Compare the leading products</summary>
    <div className="compare-grid">{ids.map(asin => {
      const product = board.products.find(item => item.asin === asin);
      if (!product) return null;
      return <div key={asin}><strong>{shortName(product)}</strong>
        <ul className="top-failures">{pick.map(theme => <li key={theme.id}>
          {theme.label}<b>{board.stats.find(row => row.asin === asin && row.themeId === theme.id)?.ratePer100.toFixed(1) ?? "—"}</b>
        </li>)}</ul>
      </div>;
    })}</div>
  </details>;
}

export function ThinNoticeView({ board, asin, moreEvidence, pending }: { board: BoardData; asin: string; moreEvidence?: (id: string) => void; pending?: boolean }) {
  const product = board.products.find(item => item.asin === asin);
  if (!product) return null;
  const sample = board.stats.find(row => row.asin === asin)?.criticalSampled ?? 0;
  const prices = board.receipts.filter(receipt => receipt.provider === "apify" && receipt.priceType === "PER_RESULT");
  const receivedMore = prices.some(receipt => (receipt.input.body as { input?: { asin: string; maxPages: number }[] } | undefined)?.input?.some(input => input.asin === asin && input.maxPages === 10));
  const last = prices.at(-1);
  const canRead = !board.demo && last && !receivedMore && (board.reviewsRead[asin] ?? 0) < 40 && moreEvidence;
  return <div className="thin-note">
    <p>{shortName(product)} has {sample} labeled critical reviews. Estimates may change with more evidence.</p>
    {canRead && <button className="primary" disabled={pending} onClick={() => moreEvidence(asin)}>
      Read 10 helpful pages · {money(last.priceAmount * 100 + (last.flatFee ?? 0), 3)} estimated
    </button>}
  </div>;
}

export function VerdictView({ board, ranking, moreEvidence, pending, searchAgain }: {
  board: BoardData; ranking: Ranking; moreEvidence?: (asin: string) => void; pending?: boolean; searchAgain?: () => void;
}) {
  const top = board.products.find(product => product.asin === ranking.verdict.asin);
  const situation = getSituation(board.products, board.stats, Object.fromEntries(ranking.dealbreakers.map(id => [id, "dealbreaker" as const])));
  const selected = board.themes.filter(theme => ranking.dealbreakers.includes(theme.id));
  const reason = ranking.verdict.reason;
  const explanation = reason === "all_blocked" ? "Every option crosses the cutoff on at least one selected dealbreaker."
    : reason === "thin" ? "The leading product needs more review evidence."
    : selected.length ? "This option has the lowest combined rate on your dealbreakers among eligible products."
    : "This option has the lowest weighted penalty across the reported failures.";
  return <section className="verdict" aria-label="Verdict" aria-live="polite" data-situation={situation}>
    <div className="verdict-mark" aria-hidden="true">↗</div>
    <div>
      <span className="verdict-status">{ranking.verdict.kind === "Wait" ? "Hold off" : "Current recommendation"}</span>
      <h2 key={ranking.verdict.asin} data-testid="top-pick">{ranking.verdict.kind === "Wait"
        ? board.products.length === 1 && reason === "all_blocked" ? "Skip " + shortName(board.products[0]) : "Wait"
        : `${ranking.verdict.kind === "Switch" ? "Switch to" : "Buy"} ${top ? shortName(top) : ""}`}</h2>
      <p>{explanation}</p>
      {selected.length > 0 && <p>Dealbreakers · {selected.map(theme => theme.label).join(", ")}</p>}
      {situation === "all_blocked" && searchAgain && <p><button className="primary" onClick={searchAgain}>Search for another option</button></p>}
      <small>Re-ranked in your browser · No AI call on preference changes</small>
      {situation === "close" && <CompareTwoView board={board} ranking={ranking} />}
      {situation === "thin" && board.products.filter(product => board.stats.some(row => row.asin === product.asin && row.thin))
        .map(product => <ThinNoticeView key={product.asin} board={board} asin={product.asin} moreEvidence={moreEvidence} pending={pending} />)}
    </div>
  </section>;
}

export function RankedProductsView({ board, ranking }: { board: BoardData; ranking: Ranking }) {
  const grid = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, DOMRect>());
  const order = ranking.order.join(" ");
  useLayoutEffect(() => {
    const nodes = grid.current?.querySelectorAll<HTMLElement>("[data-product]");
    if (!nodes) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, DOMRect>();
    for (const node of nodes) {
      const id = node.dataset.product!;
      const current = node.getBoundingClientRect();
      next.set(id, current);
      const prior = previous.current.get(id);
      if (!prior || reducedMotion) continue;
      const x = prior.left - current.left;
      const y = prior.top - current.top;
      if (x || y) node.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }], { duration: 200, easing: "ease-out" });
    }
    previous.current = next;
  }, [order]);
  return <section aria-labelledby="ranked-title">
    <div className="section-heading"><div><h2 id="ranked-title">Ranked products</h2><p>Ordered by what matters to you.</p></div></div>
    <div className="product-grid" ref={grid} data-testid="ranked-products">{ranking.order.map((asin, index) => {
      const product = board.products.find(item => item.asin === asin);
      return product && <ProductTile key={asin} product={product} products={board.products} position={index + 1} board={board} ranking={ranking} />;
    })}</div>
  </section>;
}

export function PreferenceControl({ label, value, setValue }: { label: string; value: Pref; setValue: (next: Pref) => void }) {
  return <div className="segments" role="radiogroup" aria-label={label + " preference"}>
    {preferences.map(([id, caption], index) => <button key={id} type="button" role="radio" aria-checked={id === value}
      tabIndex={id === value ? 0 : -1} onClick={() => setValue(id)} onKeyDown={event => {
        const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        const next = (index + step + preferences.length) % preferences.length;
        setValue(preferences[next][0]);
        event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
      }}>{caption}</button>)}
  </div>;
}

export function FailureListView({ board, children }: { board: BoardData; children: ReactNode }) {
  return <section className="failure-section" aria-labelledby="failure-heading">
    <div className="section-heading"><div><h2 id="failure-heading">How they fail</h2><p>Estimated reports per 100 reviews. Select a number to read the evidence.</p></div></div>
    <div className="failure-table">
      <div className="failure-header"><span>Reported issue</span><div className="rates">
        {board.products.map(product => <span className={"legend " + tone(board.products, product.asin)} key={product.asin}>{productLabel(product, board.products)}</span>)}
      </div><span>Your preference</span></div>
      {children}
    </div>
  </section>;
}

export function FailureView({ board, themeId, openEvidence, children }: {
  board: BoardData; themeId: string; openEvidence: (themeId: string, asin: string) => void; children: ReactNode;
}) {
  const theme = board.themes.find(item => item.id === themeId);
  if (!theme) return null;
  const maxRate = Math.max(1, ...board.stats.map(stat => stat.ratePer100));
  return <div className="failure-row" data-theme={themeId}>
    <div><h3>{theme.label}</h3><p>{theme.description}</p></div>
    <div className="rates">{board.products.map(product => {
      const stat = board.stats.find(item => item.asin === product.asin && item.themeId === themeId);
      if (!stat) return <span key={product.asin}>—</span>;
      return <button type="button" key={product.asin} className={"rate " + tone(board.products, product.asin)} data-brand={productLabel(product, board.products)}
        aria-label={`${theme.label}, ${shortName(product)}, ${stat.ratePer100.toFixed(1)} per 100. View evidence`}
        title={`Estimated from ${stat.criticalSampled} labeled critical reviews and the product’s rating histogram.`}
        onClick={() => openEvidence(themeId, product.asin)}>
        <span>{stat.ratePer100.toFixed(1)}</span><span className="meter" aria-hidden="true"><i style={{ width: `${100 * stat.ratePer100 / maxRate}%` }} /></span>
      </button>;
    })}</div>
    {children}
  </div>;
}

export function ReceiptDetails({ receipt }: { receipt: Receipt }) {
  return <div className="receipt-detail">
    <strong>{receipt.label}</strong>
    <p className="mono">{receipt.endpoint}</p>
    <dl>
      <div><dt>Run ID</dt><dd className="mono">{receipt.runId ?? "Unavailable"}</dd></div>
      <div><dt>Price</dt><dd>{money(receipt.priceAmount, 4)} per {receipt.priceType === "PER_RESULT" ? "review" : "call"}</dd></div>
      <div><dt>Recorded cost</dt><dd>{money(receipt.actualCostUsd, 4)}</dd></div>
      <div><dt>Results</dt><dd>{receipt.resultCount ?? "Unavailable"}</dd></div>
      <div><dt>Started</dt><dd>{new Date(receipt.startedAt).toLocaleString("en-US", { timeZone: "UTC" })} UTC</dd></div>
      {receipt.finishedAt && <div><dt>Finished</dt><dd>{new Date(receipt.finishedAt).toLocaleString("en-US", { timeZone: "UTC" })} UTC</dd></div>}
    </dl>
  </div>;
}

export function ReceiptsView({ board }: { board: BoardData }) {
  return <details className="receipts">
    <summary>Monid run receipts <span>{money(board.historicalCostUsd, 4)} billed · {money(board.costUsd, 4)} new</span></summary>
    <div className="receipt-grid">{board.receipts.map(receipt => <ReceiptDetails key={receipt.runId} receipt={receipt} />)}</div>
  </details>;
}

export function EvidenceView({ board, themeId, asin }: { board: BoardData; themeId: string; asin: string }) {
  const theme = board.themes.find(item => item.id === themeId);
  const product = board.products.find(item => item.asin === asin);
  const stat = board.stats.find(item => item.themeId === themeId && item.asin === asin);
  if (!theme || !product || !stat) return null;
  const reviews = stat.quoteIds.map(id => board.reviews[id]).filter(Boolean);
  const receipts = board.receipts.filter(receipt => reviews.some(review => review.runId === receipt.runId));
  return <>
    <p className="drawer-product">{shortName(product)}</p>
    <h2 id="evidence-title">{theme.label}</h2>
    <p className="drawer-rate"><b>{stat.ratePer100.toFixed(1)}</b> estimated reports per 100 reviews</p>
    <p className="muted">{stat.mentions} mentions in {stat.criticalSampled} labeled critical reviews.</p>
    {reviews.length === 0 && <p className="empty-quotes">No sampled reviews mentioned this issue.</p>}
    {receipts.length > 0 && <section className="drawer-receipts"><h3>Monid receipt</h3>
      {receipts.map(receipt => <ReceiptDetails key={receipt.runId} receipt={receipt} />)}
    </section>}
    <div className="quotes">{reviews.map(review => <article className="quote" key={review.id}>
      <p className="quote-meta">{review.rating} {review.rating === 1 ? "star" : "stars"} · {review.date.replace(/^Reviewed .*? on /, "")}
        {review.verified ? " · Verified purchase" : ""}</p>
      <h3>{review.title}</h3>
      <blockquote>“{review.text.length > 280 ? review.text.slice(0, 277).trimEnd() + "…" : review.text}”</blockquote>
      {review.url && <a className="out-link" href={review.url} target="_blank" rel="noreferrer">Read on Amazon ↗</a>}
    </article>)}</div>
  </>;
}
