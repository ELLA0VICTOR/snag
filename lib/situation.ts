import { rank, type Pref } from "./rank";
import type { Product, ThemeStat } from "./rates.js";

export type Situation = "clear" | "close" | "thin" | "all_blocked" | "single";

export function getSituation(products: Product[], stats: ThemeStat[], prefs: Record<string, Pref> = {}): Situation {
  const result = rank(products, stats, prefs);
  if (result.verdict.reason === "all_blocked") return "all_blocked";
  if (!products.length || stats.some(row => row.thin)) return "thin";
  if (products.length === 1) return "single";
  const [first, second] = result.products;
  if (second.blocked || first.dealbreakerRate < second.dealbreakerRate) return "clear";
  return first.penalty < second.penalty && first.penalty <= 0.75 * second.penalty ? "clear" : "close";
}
