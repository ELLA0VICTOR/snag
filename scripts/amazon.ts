import { inspectedInput, type Inspection } from "../lib/monid";
import type { Histogram, Product, Review } from "../lib/rates.js";
import { categories } from "../lib/shopping";

export { axessoReviewsTool } from "../lib/review-source";

export function axessoReviewInput(tool: Inspection, asin: string, sortBy: "recent" | "helpful" = "recent", maxPages = 5) {
  return inspectedInput(tool, "body", {
    input: [{ asin, domainCode: "com", maxPages, sortBy, filterByStar: "critical" }],
  });
}

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const string = (value: unknown) => typeof value === "string" ? value.trim() : "";
function number(value: unknown) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const cleaned = string(value).replace(/[,\s$%]/g, "");
  return cleaned && Number.isFinite(Number(cleaned)) ? Number(cleaned) : null;
}

export function candidates(output: unknown, category: string, budgetUsd?: number): Product[] {
  const results = object(output).organic_results;
  if (!Array.isArray(results)) throw new Error("SerpApi output omitted organic_results");
  const matches = categories[category as keyof typeof categories];
  const accessory = /^(?:replacement|accessor(?:y|ies)|case|liner|filter)|\b(?:replacement (?:heads?|parts?|blade|cup)|(?:case|cover|filter|charger|protector|liner|cushion|mat|kit) (?:for|compatible with)|compatible with)\b/i;
  const products = new Map<string, Product>();
  for (const result of results.map(object)) {
    const asin = string(result.asin);
    const title = string(result.title);
    const priceUsd = number(result.extracted_price ?? result.price);
    const stars = number(result.rating);
    const ratingsTotal = number(result.reviews);
    if (!/^[A-Z0-9]{10}$/.test(asin) || products.has(asin) || !matches?.test(title) || accessory.test(title) ||
        priceUsd === null || priceUsd <= 0 || (budgetUsd !== undefined && priceUsd >= budgetUsd) ||
        stars === null || ratingsTotal === null || ratingsTotal < 100) continue;
    products.set(asin, {
      asin, title, priceUsd, stars, ratingsTotal, role: "alternative", ratingHistogram: null,
      url: `https://www.amazon.com/dp/${asin}`, imageUrl: string(result.thumbnail) || undefined,
    });
  }
  const sorted = [...products.values()].sort((a,b) => Number((b.ratingsTotal ?? 0) >= 1000) - Number((a.ratingsTotal ?? 0) >= 1000));
  const unique = new Set<string>();
  return sorted.filter(product => {
    const listing = product.title.toLowerCase().split(/[,|–]/,1)[0].trim();
    const model = listing.match(/^ninja blast(?: max)?\b/)?.[0];
    const identity = model ?? `${listing}:${product.ratingsTotal}`;
    if (unique.has(identity)) return false;
    unique.add(identity);
    return true;
  }).slice(0,3);
}

export function criticalReviews(output: unknown, asin: string, runId: string | null) {
  const envelope = object(output);
  const rows = Array.isArray(output) ? output : envelope.items ?? envelope.reviews ?? envelope.data;
  if (!Array.isArray(rows)) throw new Error("Axesso output omitted the review array");
  const reviews = new Map<string, Review>();
  let ratingHistogram: Histogram | null = null;
  for (const item of rows.map(object)) {
    if (item.asin !== asin) continue;
    ratingHistogram ??= axessoHistogram(item);
    const id = string(item.reviewId);
    const rating = Number(string(item.rating).match(/^([1-5](?:\.0+)?)(?:\s|$)/)?.[1] ?? item.rating);
    const text = string(item.text);
    if (!id || (rating !== 1 && rating !== 2 && rating !== 3) || !text) continue;
    reviews.set(id, {
      id, asin, title: string(item.title), text, rating, date: string(item.date),
      verified: item.verified === true, helpfulVotes: number(item.numberOfHelpful) ?? 0,
      url: `https://www.amazon.com/gp/customer-reviews/${id}`,
      variant: Array.isArray(item.variationList) ? item.variationList.filter(value => typeof value === "string").join(", ") : undefined,
      runId: runId ?? undefined,
    });
  }
  return { reviews: [...reviews.values()], histogram: ratingHistogram };
}

export function axessoHistogram(item: Record<string, unknown>): Histogram | null {
  const row = object(item.reviewSummary);
  const percentages = ["oneStar", "twoStar", "threeStar", "fourStar", "fiveStar"].map(key =>
    number(object(row[key]).percentage));
  if (percentages.some(percentage => percentage === null || percentage < 0 || percentage > 100)) return null;
  const [one, two, three, four, five] = percentages as number[];
  if (Math.abs(one + two + three + four + five - 100) > 3) return null;
  return { 1: one / 100, 2: two / 100, 3: three / 100, 4: four / 100, 5: five / 100 };
}

export function linkedProduct(output: unknown, asin: string): Product {
  const row = object(object(output).product_results);
  const title = string(row.title);
  if (!title || row.asin !== asin) throw new Error("Amazon did not return details for that product.");
  const price = typeof row.price === "number" ? row.price : string(row.price).replace(/^USD\s*/i, "");
  const ratingCount = string(row.reviews).match(/[\d,]+/)?.[0];
  return {
    asin, title, url: `https://www.amazon.com/dp/${asin}`, role: "chosen",
    priceUsd: number(price), stars: number(row.rating) ?? (Number.parseFloat(string(row.rating)) || null),
    ratingsTotal: number(row.reviews) ?? number(ratingCount),
    imageUrl: string(row.thumbnail) || undefined, ratingHistogram: null,
  };
}
