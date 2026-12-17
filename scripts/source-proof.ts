import { readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import type { Receipt } from "../lib/monid.js";
import type { Product, Review } from "../lib/rates.js";
import { dollars, readJson, readSpend, saveJson, spendTotals } from "../lib/spend.js";
import { axessoHistogram, axessoReviewsTool } from "./amazon.js";

const dir = "data/proof/source-check";
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";
type RecordedRun = {
  receipt?: Receipt;
  response?: { responses: { body: { output: unknown } }[] };
};

function normalize(row: Record<string, unknown>, asin: string, receipt: Receipt): Review | undefined {
  const rating = Number(String(row.rating ?? row.stars).match(/^\s*([1-5](?:\.0+)?)(?:\s|$)/)?.[1]);
  const text = string(row.reviewText ?? row.text ?? row.body);
  if (!text || (rating !== 1 && rating !== 2 && rating !== 3)) return;
  const rowAsin = string(row.asin ?? row.product_asin);
  if (rowAsin && rowAsin !== asin) return;
  const title = string(row.reviewTitle ?? row.title);
  const url = string(row.reviewUrl ?? row.url);
  const nativeId = string(row.reviewId ?? row.review_id) ||
    url.match(/(?:customer-reviews|product-reviews)\/(R[A-Z0-9]{5,})/i)?.[1] || "";
  const id = nativeId.toUpperCase() || `text-${signature({ rating, title, text })}`;
  return {
    id, asin, rating, title, text, date: string(row.reviewDate ?? row.date ?? row.posted_at),
    verified: (row.verifiedPurchase ?? row.verified ?? row.is_verified_purchase) === true,
    helpfulVotes: Number(row.helpfulVoteCount ?? row.numberOfHelpful ?? row.helpful_votes ?? row.helpful_count) || 0,
    url: url || (nativeId ? `https://www.amazon.com/gp/customer-reviews/${nativeId}` : undefined),
    variant: string(row.variant) || undefined, runId: receipt.runId ?? undefined,
  };
}

function signature(review: Pick<Review, "title" | "text" | "rating">) {
  const normalized = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return createHash("sha256").update(JSON.stringify([review.rating, normalized(review.title), normalized(review.text)])).digest("hex");
}

function requestedAsin(receipt: Receipt) {
  const body = object(receipt.input.body);
  const batch = Array.isArray(body.input) ? object(body.input[0]).asin : undefined;
  const products = Array.isArray(body.products) ? body.products[0] : undefined;
  const identifier = string(batch ?? body.product ?? body.url ?? products ?? object(receipt.input.queryParams).asin);
  return identifier.match(/(?:^|\/(?:dp|product-reviews)\/)([A-Z0-9]{10})(?:$|[/?#])/)?.[1];
}

async function collect(category: string) {
  const previous = await readJson<{ products: Product[]; category: string; query: string }>(`data/sessions/demo-${category}.json`);
  if (!previous || previous.products.length !== 3) throw new Error("Expected three original candidate products");
  const products = previous.products;
  const merged = new Map(products.map(product => [product.asin, new Map<string, Review>()]));
  const receipts = new Map<string, Receipt>();
  const counts: { probe: string; asin?: string; rows: number; critical: number; added: number; ratingCounts: number[]; cost: number | null }[] = [];
  for (const file of (await readdir(dir)).sort()) {
    if (!file.endsWith(".json")) continue;
    const data = await readJson<RecordedRun>(`${dir}/${file}`);
    const receipt = data?.receipt;
    if (!receipt || !data.response || !receipt.runId || receipts.has(receipt.runId)) continue;
    const asin = requestedAsin(receipt);
    const product = products.find(item => item.asin === asin);
    if (!product) continue;
    const axesso = receipt.endpoint === axessoReviewsTool.endpoint;
    receipts.set(receipt.runId, axesso ? { ...receipt, label: axessoReviewsTool.label } : receipt);
    const output = data.response.responses.at(-1)?.body.output;
    const rows = Array.isArray(output) ? output : object(output).rows ?? object(output).results ?? object(output).reviews;
    const items = Array.isArray(rows) ? rows.map(object) : [];
    const byId = merged.get(product.asin)!;
    const exactText = new Set([...byId.values()].map(signature));
    const local = new Set<string>();
    const ratingCounts = [0, 0, 0, 0, 0];
    let added = 0;
    for (const item of items) {
      if (axesso) product.ratingHistogram ??= axessoHistogram(item);
      const review = normalize(item, product.asin, receipt);
      if (!review || local.has(review.id)) continue;
      local.add(review.id);
      ratingCounts[review.rating - 1]++;
      const key = signature(review);
      if (byId.has(review.id) || exactText.has(key)) continue;
      byId.set(review.id, review);
      exactText.add(key);
      added++;
    }
    counts.push({ probe: file.slice(0, -5), asin, rows: items.length, critical: local.size, added, ratingCounts, cost: receipt.actualCostUsd });
  }
  const criticalCounts = Object.fromEntries([...merged].map(([asin, reviews]) => [asin, reviews.size]));
  const reviews = Object.fromEntries([...merged.values()].flatMap(group => [...group].map(([id, review]) => [`${review.asin}/${id}`, review])));
  const totals = spendTotals(await readSpend());
  return { products, criticalCounts, reviews, receipts: [...receipts.values()], counts, extraMonidSpendUsd: dollars(totals.actual - 45_000), query: previous.query, category: previous.category };
}

async function main() {
  const [category = "airfryer", command] = process.argv.slice(2);
  if (!["airfryer", "wireless-earbuds"].includes(category)) throw new Error("Unknown proof category");
  if (command === "label" || command === "label-small" || command === "finalize") {
    if (category !== "airfryer") throw new Error("The relabeling proof uses the saved air-fryer corpus");
    await import("./relabel-proof.js");
    return;
  }
  const collected = await collect(category);
  await saveJson(dir + "/counts-" + category + ".json", collected);
  console.table(collected.counts);
  console.log("Unique critical reviews per product:", collected.criticalCounts);
  console.log("Extra Monid spend:", collected.extraMonidSpendUsd);
}

await main().catch(error => {
  console.error((error as Error).message);
  process.exitCode = 1;
});
