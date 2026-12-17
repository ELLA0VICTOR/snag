import type { Product, ThemeStat } from "./rates.js";

export type Pref = "dealbreaker" | "annoying" | "dontcare";
type Reason = "top" | "lower_penalty" | "close_call" | "all_blocked" | "thin" | "no_products";
type Verdict = { kind: "Buy" | "Switch" | "Wait"; asin: string | null; reason: Reason };
const weights = { dealbreaker: 10, annoying: 2, dontcare: 0 } as const;

export function rank(products: Product[], stats: ThemeStat[], prefs: Record<string, Pref>) {
  const ranked = products.map(product => {
    const rows = stats.filter(stat => stat.asin === product.asin);
    const dealbreakers = rows.filter(stat => prefs[stat.themeId] === "dealbreaker");
    const blocked = dealbreakers.some(stat => stat.ratePer100 >= 3);
    const dealbreakerTenths = dealbreakers.reduce((total, stat) => total + Math.round(stat.ratePer100 * 10), 0);
    const penaltyTenths = rows.reduce((total, stat) =>
      total + Math.round(stat.ratePer100 * 10) * weights[prefs[stat.themeId] ?? "annoying"], 0);
    return { product, blocked, dealbreakerTenths, penaltyTenths, thin: rows.some(stat => stat.thin) };
  }).sort((a, b) =>
    Number(a.blocked) - Number(b.blocked) ||
    (!a.blocked && !b.blocked ? a.dealbreakerTenths - b.dealbreakerTenths : 0) ||
    a.penaltyTenths - b.penaltyTenths ||
    (b.product.stars ?? 0) - (a.product.stars ?? 0) ||
    (b.product.ratingsTotal ?? 0) - (a.product.ratingsTotal ?? 0));

  const top = ranked[0];
  const chosen = ranked.find(item => item.product.role === "chosen");
  let verdict: Verdict;
  if (!top) verdict = { kind: "Wait", asin: null, reason: "no_products" };
  else if (top.blocked) verdict = { kind: "Wait", asin: null, reason: "all_blocked" };
  else if (top.thin) verdict = { kind: "Wait", asin: top.product.asin, reason: "thin" };
  else if (!chosen || top === chosen) verdict = { kind: "Buy", asin: top.product.asin, reason: "top" };
  else if (top.penaltyTenths < chosen.penaltyTenths && 4 * top.penaltyTenths <= 3 * chosen.penaltyTenths) {
    verdict = { kind: "Switch", asin: top.product.asin, reason: "lower_penalty" };
  } else verdict = { kind: "Buy", asin: top.product.asin, reason: "close_call" };

  return {
    order: ranked.map(item => item.product.asin),
    dealbreakers: Object.keys(prefs).filter(id => prefs[id] === "dealbreaker"),
    products: ranked.map(({ product, dealbreakerTenths, penaltyTenths, blocked }) => ({
      asin: product.asin, dealbreakerRate: dealbreakerTenths / 10, penalty: penaltyTenths / 10, blocked,
    })),
    verdict,
  };
}
