import type { Pref } from "./rank";
import type { Product, ThemeStat } from "./rates";

export const exampleQuestion = "Best air fryer under $100 that won't fall apart";
export const searchHints = [exampleQuestion, "A quiet blender for early mornings", "Paste any Amazon link to check it", "Running shoes that don't fall apart in a year"];
export const followUpHints = ["Which one is quietest?", "Show me the worst reviews", "Will this one last?", "Paste an Amazon product link to compare"];
export const examples = [exampleQuestion, "Quietest air fryer for a small apartment", "Is this one any good? amazon.com/dp/B0FZF445YL"];
export const scores = ["annoying", "dealbreaker", "dontcare"] as const;
export const preferenceLabels = { annoying: "Annoying", dealbreaker: "Deal-breaker", dontcare: "Don't care" } as const;
export const nextPreference = (value: Pref) => scores[(scores.indexOf(value) + 1) % scores.length];
export const totalReviews = (counts: Record<string, number>) => Object.values(counts).reduce((total, count) => total + count, 0);
export const usd = (number: number | null, places = 2) => number === null ? "Unavailable" : "$" + number.toFixed(places);
export const hitRate = (rate: number) => rate > 0 ? "1 in " + Math.max(1, Math.round(100 / rate)) : "None seen";
export const frequency = (rate: number) => rate >= 3 ? "Common" : rate >= 1 ? "Sometimes" : "Rare";
export const dateLabel = (date: string) => Number.isFinite(Date.parse(date))
  ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date)) : date;
export const elapsedLabel = (ms: number) => ms < .1 ? "under 0.1 ms" : ms.toFixed(1) + " ms";
export const topProblem = (stats: ThemeStat[], asin: string) => stats.filter(row => row.asin === asin)
  .toSorted((a,b) => b.ratePer100 - a.ratePer100)[0];

export function productName(product: Pick<Product, "title" | "asin">) {
  const { title, asin } = product;
  const clean = title.trim();
  const brand = clean.split(/\s+/, 1)[0];
  if (/^(wireless|bluetooth|earbuds|headphones)$/i.test(brand)) return "Earbuds · " + asin;
  const model = clean.match(/\b[A-Z]{1,4}[- ]?\d{1,4}[A-Z]?\b/g)?.find(part => !/^\d/.test(part));
  const type = /air\s*fryer/i.test(clean) ? " Air Fryer" : /earbuds/i.test(clean) ? " Earbuds" : "";
  if (model && model !== brand) return (brand + " " + model + type).slice(0, 28);
  const first = clean.split(/[,|–]/)[0].replace(/\s+/g, " ").trim();
  if (first.length <= 28) return first;
  return first.slice(0, 29).replace(/\s+\S*$/, "") + "…";
}

export function appHref(question = "", values: Record<string, string> = {}) {
  const params = new URLSearchParams(values);
  if (question.trim()) params.set("q", question.trim());
  return "/app" + (params.size ? "?" + params : "");
}

export function readPreferences(values: string[]) {
  const result: Record<string, Pref> = {};
  for (const value of values) {
    const [id, pref] = value.split(":");
    if (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && scores.includes(pref as Pref)) result[id] = pref as Pref;
  }
  return result;
}

export function preferenceHref(href: string, prefs: Record<string, Pref>) {
  const url = new URL(href, "http://localhost");
  url.searchParams.delete("p");
  for (const [id, pref] of Object.entries(prefs)) if (pref !== "annoying") url.searchParams.append("p", id + ":" + pref);
  return url.pathname + url.search + url.hash;
}

export function normalizeQuestion(question: string) {
  return question.replace(/(^|\s)((?:www\.)?amazon\.com\/dp\/\w{10})\b/i, "$1https://$2");
}
