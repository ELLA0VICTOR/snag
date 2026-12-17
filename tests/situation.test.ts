import { describe, expect, it } from "vitest";
import { getSituation } from "../lib/situation.js";
import type { Product, ThemeStat } from "../lib/rates.js";

const products: Product[] = ["a", "b"].map(asin => ({
  asin, title: asin, url: "", priceUsd: 50, stars: 4, ratingsTotal: 1_000, ratingHistogram: null, role: "alternative",
}));
const row = (asin: string, ratePer100: number, thin = false): ThemeStat => ({
  asin, themeId: "breaks", mentions: 1, criticalShare: 0.1, criticalSampled: thin ? 39 : 40, ratePer100, thin, quoteIds: [],
});

describe("board situation", () => {
  it.each([
    ["clear", [row("a", 1), row("b", 2)]],
    ["close", [row("a", 1.9), row("b", 2)]],
    ["thin", [row("a", 1), row("b", 2, true)]],
  ] as const)("classifies %s comparisons", (situation, stats) => {
    expect(getSituation(products, [...stats])).toBe(situation);
  });

  it("detects a single product or an all-blocked board", () => {
    expect(getSituation(products.slice(0, 1), [row("a", 1)])).toBe("single");
    expect(getSituation(products, [row("a", 3), row("b", 4)], { breaks: "dealbreaker" })).toBe("all_blocked");
  });
});
