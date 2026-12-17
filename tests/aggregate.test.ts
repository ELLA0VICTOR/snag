import { expect, it } from "vitest";
import { aggregateEvidence } from "../lib/aggregate.js";
import { loadDemoSession } from "../lib/store.js";

it("rebuilds the recorded rates and preserves links to reviews and receipts", async () => {
  const session = await loadDemoSession();
  const { stats, reviewsRead } = aggregateEvidence(session);
  expect(reviewsRead).toEqual({ B0FZF445YL: 49, B0CSZ7WBYW: 50, B0C33CHG99: 50 });
  expect(stats).toHaveLength(30);
  const row = stats.find(item => item.asin === "B0C33CHG99" && item.themeId === "awkward-controls")!;
  expect(row).toMatchObject({ ratePer100: 0.6, criticalSampled: 50, criticalShare: 0.04, thin: false });
  expect(row.quoteIds.length).toBeGreaterThan(0);
  expect(row.quoteIds.length).toBeLessThanOrEqual(5);
  for (const id of row.quoteIds) {
    expect(session.reviews[id].asin).toBe(row.asin);
    expect(session.labels.find(label => label.reviewId === id)?.themeIds).toContain(row.themeId);
    expect(session.receipts.some(receipt => receipt.runId === session.reviews[id].runId)).toBe(true);
  }
});

it("excludes unlabeled reviews from the rate denominator", async () => {
  const session = await loadDemoSession();
  const reviewId = Object.keys(session.reviews).find(id => session.reviews[id].asin === "B0C33CHG99");
  const { stats } = aggregateEvidence({ ...session, labels: session.labels.filter(label => label.reviewId !== reviewId) });
  expect(stats.find(row => row.asin === "B0C33CHG99")?.criticalSampled).toBe(49);
});
