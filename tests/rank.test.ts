import { describe, expect, it } from "vitest";
import { rank } from "../lib/rank.js";
import { ratePer100, type Product, type ThemeStat } from "../lib/rates.js";

const product = (asin: string, stars = 4, ratingsTotal = 1_000): Product => ({
  asin, title: asin, url: "", priceUsd: 50, stars, ratingsTotal, ratingHistogram: null, role: "alternative",
});
const row = (asin: string, ratePer100: number, thin = false): ThemeStat => ({
  asin, ratePer100, themeId: "breaks", thin, mentions: 1, criticalSampled: thin ? 39 : 40, criticalShare: 0.2, quoteIds: [],
});

describe("rank", () => {
  it("blocks at 3.0 and leaves 2.9 unblocked", () => {
    const result = rank([product("a"), product("b")], [row("a", 3), row("b", 2.9)], { breaks: "dealbreaker" });
    expect(result.products.map(item => [item.asin, item.blocked])).toEqual([["b", false], ["a", true]]);
  });

  it("falls back to stars when all failures are don't care", () => {
    const result = rank([product("a"), product("b", 5)], [row("a", 0), row("b", 9)], { breaks: "dontcare" });
    expect(result.order).toEqual(["b", "a"]);
    expect(result.products.map(item => item.penalty)).toEqual([0, 0]);
  });

  it("waits if all products are blocked", () => {
    const result = rank([product("a"), product("b"), product("c")], [row("a", 3), row("b", 4), row("c", 5)], { breaks: "dealbreaker" });
    expect(result.verdict).toEqual({ kind: "Wait", asin: null, reason: "all_blocked" });
  });

  it("breaks penalty and star ties by rating count and preserves input order on full ties", () => {
    expect(rank([product("a"), product("b", 4, 2_000), product("c")], [], {}).order).toEqual(["b", "a", "c"]);
  });

  it("waits when the top product has thin evidence", () => {
    expect(rank([product("a"), product("b")], [row("a", 0.5, true), row("b", 1)], {}).verdict.reason).toBe("thin");
  });

  it("returns a verdict for a single product", () => {
    expect(rank([product("a")], [row("a", 1)], {}).verdict).toEqual({ kind: "Buy", asin: "a", reason: "top" });
    expect(rank([product("a")], [row("a", 3)], { breaks: "dealbreaker" }).verdict.kind).toBe("Wait");
  });

  it("switches at exactly 25% lower penalty and calls a narrower lead close", () => {
    const products = [{ ...product("a"), role: "chosen" as const }, product("b")];
    expect(rank(products, [row("a", 4), row("b", 3)], {}).verdict.kind).toBe("Switch");
    expect(rank(products, [row("a", 4), row("b", 3.1)], {}).verdict.reason).toBe("close_call");
  });
});

describe("ratePer100", () => {
  it("weights by critical share and rounds to one decimal", () => {
    expect(ratePer100(20, 96, 0.2)).toBe(4.2);
    expect(ratePer100(0, 0, 0.2)).toBe(0);
  });
});
