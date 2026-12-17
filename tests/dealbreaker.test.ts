import { expect, it } from "vitest";
import { aggregateEvidence } from "../lib/aggregate.js";
import { rank } from "../lib/rank.js";
import { loadDemoSession } from "../lib/store.js";

const cosori = "B0C33CHG99";
const ninja = "B0CSZ7WBYW";
const chefman = "B0FZF445YL";

it("uses the selected dealbreaker rates before the weighted penalty", async () => {
  const session = await loadDemoSession();
  const { stats } = aggregateEvidence(session);
  expect(rank(session.products, stats, {}).order).toEqual([cosori, ninja, chefman]);

  const awkward = rank(session.products, stats, { "awkward-controls": "dealbreaker" });
  expect(awkward.order).toEqual([ninja, cosori, chefman]);
  expect(awkward.products[0]).toMatchObject({ dealbreakerRate: 0.1, penalty: 18.4, blocked: false });

  const missing = rank(session.products, stats, { "missing-promised-contents": "dealbreaker" });
  expect(missing.order).toEqual([cosori, chefman, ninja]);
  expect(missing.products[2]).toMatchObject({ dealbreakerRate: 1.3, penalty: 28, blocked: false });
});
