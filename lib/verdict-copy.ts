import type { Pref, rank } from "./rank";
import type { Product, Theme, ThemeStat } from "./rates";
import { productName, usd } from "./presentation";

export function verdictSentence(result: ReturnType<typeof rank>, products: Product[], stats: ThemeStat[], themes: Theme[], prefs: Record<string,Pref>) {
  const { verdict } = result;
  const winner = products.find(product => product.asin === verdict.asin);
  if (verdict.kind === "Wait") {
    if (verdict.reason === "all_blocked") return "Wait: Every option crosses the cutoff on a deal-breaker you selected.";
    const sample = stats.find(stat => stat.asin === verdict.asin)?.criticalSampled;
    return winner && sample !== undefined ? `Wait: Only ${sample} critical reviews support the leading option.` : "Wait: There’s no eligible product to compare yet.";
  }
  if (!winner) return "Wait: There’s no eligible product to compare yet.";
  const subject = `${verdict.kind === "Switch" ? "Switch to" : "Buy"} ${productName(winner)}`;
  const other = products.find(product => product.role === "chosen" && product.asin !== winner.asin)
    ?? products.find(product => product.asin === result.order[1]);
  if (!other) return `${subject}: The sampled reviews don’t put it over your deal-breaker cutoff.`;
  const differences = stats.filter(row => row.asin === winner.asin && prefs[row.themeId] !== "dontcare")
    .map(row => ({ row, other:stats.find(item => item.themeId === row.themeId && item.asin === other.asin) }))
    .filter(item => item.other && item.other.ratePer100 > item.row.ratePer100)
    .sort((a,b) => Number(prefs[b.row.themeId] === "dealbreaker") - Number(prefs[a.row.themeId] === "dealbreaker") ||
      (b.other!.ratePer100-b.row.ratePer100) - (a.other!.ratePer100-a.row.ratePer100));
  const strongest = differences[0];
  const theme = themes.find(item => item.id === strongest?.row.themeId);
  if (!strongest?.other || !theme) return `${subject}: It ranks first after applying your priorities.`;
  const { ratePer100:low } = strongest.row;
  const { ratePer100:high } = strongest.other;
  const delta = winner.priceUsd !== null && other.priceUsd !== null ? Math.round((winner.priceUsd-other.priceUsd)*100)/100 : 0;
  const savings = delta ? `, for ${usd(Math.abs(delta))} ${delta > 0 ? "more" : "less"}` : "";
  const ratio = low > 0 ? high / low : 0;
  const difference = ratio >= 2 ? `about ${Math.round(ratio)}× fewer reports of ${theme.label.toLowerCase()}`
    : `${(high-low).toFixed(1)} fewer reports of ${theme.label.toLowerCase()} per 100`;
  return `${subject}: ${difference} than ${productName(other)}${savings}.`;
}
