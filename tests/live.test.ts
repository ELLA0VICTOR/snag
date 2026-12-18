import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { shoppingRequest, liveCandidates, liveProgress, createLiveSession, readLiveSession, startEvidence, type LiveSession } from "../lib/live";
import { situationFixture } from "../lib/fixtures";
import { demoBoard } from "../lib/demo";
import { axessoReviewsTool } from "../lib/review-source";
import { candidates, linkedProduct } from "../scripts/amazon";

const state = vi.hoisted(() => ({ files: new Map<string, unknown>(), calls: [] as string[] }));
vi.mock("../lib/spend", async importOriginal => ({
  ...await importOriginal<typeof import("../lib/spend")>(),
  readJson: async (path: string) => structuredClone(state.files.get(path)),
  saveJson: async (path: string, value: unknown) => { state.files.set(path, structuredClone(value)); },
  readSpend: async () => ({ runs: {}, ...state.files.get("ledger") as object }),
}));
vi.mock("node:fs/promises", async importOriginal => ({
  ...await importOriginal<typeof import("node:fs/promises")>(),
  open: async () => ({ close: async () => {} }),
  unlink: async () => {},
}));
vi.mock("../lib/monid", async importOriginal => ({
  ...await importOriginal<typeof import("../lib/monid")>(),
  Monid: class {
    async inspect(tool: { endpoint: string }) {
      const review = tool.endpoint === axessoReviewsTool.endpoint;
      return { ...tool, input: { body: { properties: { input: {} } }, queryParams: { properties: { k: {}, asin: {}, amazon_domain: {} } } },
        price: { type: review ? "PER_RESULT" : "PER_CALL", amount: review ? 0.0009 : 0.015 } };
    }
    async checkBudget() { return 500_000; }
    async run(tool: { endpoint: string }, input: { body?: { input: { asin: string; sortBy: string }[] }; queryParams?: { asin: string } }, expected: number,
      receive: (receipt: unknown) => Promise<void>) {
      const args = input.body?.input[0];
      if (tool.endpoint === "/amazon/product") {
        const asin = input.queryParams?.asin;
        state.calls.push("product:" + asin);
        await receive({ runId: "detail", actualCostUsd: 0.00015, cached: false });
        return { output: { product_results: { asin, title: "Air Fryer", price: "$79.99", rating: "4.7 out of 5", reviews: "(1,420)" } } };
      }
      const ref = args ? args.asin + ":" + args.sortBy : "search";
      state.calls.push(ref);
      if (state.files.has("block") && args) {
        state.files.set("ledger", { stopped: "Monid returned BLOCKED" });
        throw new Error("Monid returned BLOCKED");
      }
      await receive({ runId: ref, actualCostUsd: args ? 0.045 : 0.015, cached: false });
      if (!args) return { output: { organic_results: ["B000000001", "B000000002", "B000000003"].map(asin =>
        ({ asin, title: "Wireless earbuds " + asin, extracted_price: 25, rating: 4.5, reviews: 2000 })) } };
      const n = expected === 50 && args.asin.endsWith("1") && args.sortBy === "recent" ? 25 : expected;
      return { receipt: { runId: ref }, output: Array.from({ length: n }, (_, index) => ({
        asin: args.asin, reviewId: "R" + index, text: "Stopped charging", rating: "1.0 out of 5 stars",
        reviewSummary: Object.fromEntries(["oneStar", "twoStar", "threeStar", "fourStar", "fiveStar"].map((star, i) =>
          [star, { percentage: i < 4 ? 5 : 80 }])),
      })) };
    }
  },
}));
vi.mock("../lib/label", () => ({
  GeminiLabeler: class {
    async selectModel() {}
    async taxonomy() { return [{ id: "charging", label: "Charging", description: "Charge fails" }]; }
    async label(_themes: unknown, reviews: { id: string }[]) { return reviews.map(review => ({ reviewId: review.id, themeIds: ["charging"] })); }
    report() { return { model: "fixture" }; }
  },
}));

beforeEach(() => {
  state.files.clear();
  state.calls.length = 0;
  vi.stubEnv("MONID_API_KEY", "fixture");
  vi.stubEnv("GEMINI_API_KEY", "fixture");
});
afterEach(() => vi.unstubAllEnvs());

it("resolves the second category, an explicit budget and the pasted product ASIN", () => {
  expect(shoppingRequest("Best budget wireless earbuds")).toMatchObject({ category: "wireless earbuds", budgetUsd: 100 });
  expect(shoppingRequest("robot vacuum under $200")).toMatchObject({ category: "robot vacuums", budgetUsd: 200 });
  expect(shoppingRequest("https://www.amazon.com/dp/B0C33CHG99")).toMatchObject({ asin: "B0C33CHG99" });
  expect(() => shoppingRequest("https://example.org/dp/B0C33CHG99")).toThrow("Amazon.com");
  expect(() => shoppingRequest("https://[invalid")).toThrow("valid Amazon.com");
});

it("reads the product detail format without misrepresenting an overseas listing price as USD", () => {
  const product = { asin: "B0CSZ7WBYW", title: "Ninja Air Fryer Pro", price: "EUR84.40",
    rating: "4.7 out of 5 stars", reviews: "(11,420)" };
  expect(linkedProduct({ product_results: product }, product.asin))
    .toMatchObject({ role: "chosen", priceUsd: null, stars: 4.7, ratingsTotal: 11420 });
  expect(linkedProduct({ product_results: { ...product, price: "$84.40" } }, product.asin).priceUsd).toBe(84.4);
});

it("filters accessories and color variants while allowing an unspecified product budget", () => {
  const products = ["Ninja Blast Portable Blender, Black", "Ninja Blast Portable Blender, Pink",
    "Ninja Blast Max Portable Blender, Grey", "Cover for Portable Blender", "Vitamix Personal Blender"];
  const output = { organic_results: products.map((title,index) => ({ asin:"B00000000" + index, title, extracted_price:120 + index, rating:4, reviews:2_000 })) };
  expect(candidates(output,"portable blender").map(row => row.title)).toEqual([products[0],products[2],products[4]]);
  expect(candidates(output,"portable blender",100)).toHaveLength(0);
});

it("opens a pasted link as a single shortlisted product and waits for Fetch", async () => {
  const session = await createLiveSession("https://www.amazon.com/dp/B0CSZ7WBYW");
  expect(state.calls).toEqual(["product:B0CSZ7WBYW"]);
  expect(session.products).toEqual([expect.objectContaining({ asin: "B0CSZ7WBYW", role: "chosen" })]);
  expect(liveCandidates(session).plan).toMatchObject({ expectedResults: 50, estimatedCostUsd: 0.045, costUsd: 0.00015 });
});

it("prices first, starts reviews on request, gives thin products a second pass, and persists completed evidence", async () => {
  const session = await createLiveSession("Best budget wireless earbuds");
  expect(state.calls).toEqual(["search"]);
  expect(liveCandidates(session).plan).toMatchObject({ cached: false, pricePerResult: 0.0009, estimatedCostUsd: 0.135 });
  await Promise.all([startEvidence(session.sid), startEvidence(session.sid)]);
  await vi.waitFor(async () => expect((await readLiveSession(session.sid))?.stage).toBe("ready"));
  const finished = (await readLiveSession(session.sid)) as LiveSession;
  expect(state.calls).toEqual(["search", "B000000001:recent", "B000000002:recent", "B000000003:recent", "B000000001:helpful"]);
  expect(finished.labels).toHaveLength(150);
  expect(liveProgress(finished).reviewsRead).toEqual({ B000000001: 50, B000000002: 50, B000000003: 50 });
  expect(liveProgress(finished).costUsd).toBe(0.195);
  expect(demoBoard(finished, false).receipts[0].cached).toBe(false);
  await startEvidence(session.sid);
  expect(state.calls).toHaveLength(5);
});

it("halts a blocked collection without starting the next product or retrying", async () => {
  const session = await createLiveSession("Best budget wireless earbuds");
  state.files.set("block", true);
  await startEvidence(session.sid);
  await vi.waitFor(async () => expect((await readLiveSession(session.sid))?.halted).toBe(true));
  expect(state.calls).toEqual(["search", "B000000001:recent"]);
  await expect(startEvidence(session.sid)).rejects.toThrow("BLOCKED");
});

it("quotes and collects 20 reviews per product in lean mode without a second pass", async () => {
  vi.stubEnv("MONID_LEAN_MODE","1");
  const session = await createLiveSession("Wireless earbuds");
  expect(liveCandidates(session).plan).toMatchObject({ lean:true, expectedResults:60, estimatedCostUsd:0.054 });
  await startEvidence(session.sid);
  await vi.waitFor(async () => expect((await readLiveSession(session.sid))?.stage).toBe("ready"));
  expect((await readLiveSession(session.sid))?.labels).toHaveLength(60);
  expect(state.calls).toEqual(["search","B000000001:recent","B000000002:recent","B000000003:recent"]);
});

it("builds opt-in situation fixtures from recorded evidence", async () => {
  expect(await situationFixture("fixture-single")).toBeUndefined();
  vi.stubEnv("SNAG_FIXTURES", "1");
  const single = await situationFixture("fixture-single");
  expect(demoBoard(single!).situation).toBe("single");
  expect(demoBoard((await situationFixture("fixture-close"))!).situation).toBe("close");
  expect(demoBoard((await situationFixture("fixture-thin"))!).situation).toBe("thin");
});
