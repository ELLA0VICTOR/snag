import assert from "node:assert/strict";
import { axessoReviewInput, criticalReviews } from "./amazon";
import { GeminiLabeler } from "../lib/label";
import { keywordLabel } from "../lib/keyword-label";
import { Monid } from "../lib/monid";
import { axessoReviewsTool } from "../lib/review-source";
import { estimate, readJson, readSpend, saveJson, spendTotals } from "../lib/spend";
import type { DemoSession } from "../lib/store";

const names = ["robot-vacuums", "running-shoes", "office-chair", "electric-toothbrush", "portable-blender", "kids-tablet"];
const stage = process.argv[2];
assert.ok(stage === "helpful" || stage === "gaps");
const tool = new Monid(process.env.MONID_API_KEY ?? "",fetch,true);
assert.ok(process.env.MONID_API_KEY && Number(process.env.MONID_LEDGER_LIMIT_USD) > 0 && process.env.MONID_ALLOW_RESERVE !== "1", "Set the wallet key and a fixed ledger cap. Keep the reserve on.");
const inspect = { ...await tool.inspect(axessoReviewsTool,true),providerName:axessoReviewsTool.label };
assert.equal(inspect.price.type,"PER_RESULT");
const proof = "data/proof/final-upgrade";
for (const category of names) {
  const path = `data/sessions/demo-${category}-lean.json`;
  const session = await readJson<DemoSession>(path);
  assert.ok(session);
  const newReviews = new Map<string,DemoSession["reviews"][string]>();
  const receipts: NonNullable<DemoSession["receipts"]> = [];
  const counts = Object.fromEntries(session.products.map(product => [product.asin,Object.values(session.reviews).filter(review => review.asin === product.asin).length]));
  for (const product of session.products) {
    const asin = product.asin;
    if (counts[asin] >= 40) continue;
    const filters = stage === "helpful" ? ["critical"] : ["two_star","three_star","one_star"];
    for (const filter of filters) {
      const pages = stage === "helpful" ? Math.ceil((40-counts[asin])/10) : 1;
      const request = axessoReviewInput(inspect,asin,"helpful",pages);
      (request.body as { input:{ filterByStar:string }[] }).input[0].filterByStar = filter;
      try { await tool.checkBudget(estimate(inspect.price,pages*10)); }
      catch (error) {
        console.log("Depth reads paused:",error instanceof Error ? error.message : "wallet unavailable");
        break;
      }
      const result = await tool.run(inspect,request,pages*10);
      if (!session.receipts.some(receipt => receipt.runId === result.receipt.runId)) receipts.push(result.receipt);
      const before = counts[asin];
      for (const review of criticalReviews(result.output,asin,result.receipt.runId).reviews) {
        const id = `${asin}/${review.id}`;
        if (session.reviews[id] || newReviews.has(id)) continue;
        newReviews.set(id,{ ...review,id });
        if (++counts[asin] >= 40) break;
      }
      console.log(category,asin,filter,counts[asin]-before,"new",result.receipt.actualCostUsd,"billed");
      if (counts[asin] >= 40) break;
    }
  }
  const added = [...newReviews.values()];
  const gemini = new GeminiLabeler(process.env.GEMINI_API_KEY ?? "",2);
  if (added.length || receipts.length) {
    const labels = added.length ? await gemini.label(session.themes,added) : [];
    const stats = gemini.report();
    for (const review of added) session.reviews[review.id] = review;
    session.labels.push(...(labels.length === added.length ? labels : added.map(review => keywordLabel(review,session.themes))));
    session.receipts.push(...receipts);
    session.simplerLayout ||= Boolean(stats.labeledByModel.keywords);
    session.recordedAt = session.receipts.reduce((date,row) => (row.finishedAt ?? row.startedAt) > date ? row.finishedAt ?? row.startedAt : date,session.recordedAt ?? "");
    await saveJson(path,session);
    await saveJson(`${proof}/${category}-${stage}.json`,{ category,counts,newReviews:added.length,receipts,gemini:stats,ledger:spendTotals(await readSpend()) });
  }
}
