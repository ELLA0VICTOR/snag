import { aggregateEvidence } from "./aggregate";
import { getSituation } from "./situation";
import { axessoReviewsTool } from "./review-source";
import { demoSid, loadDemoSession, type DemoSession } from "./store";

export function demoEvidence(session: DemoSession) {
  const receipts = session.receipts.map(receipt => ({ ...receipt, cached: true }));
  const recordedAt = receipts.reduce((latest, item) => {
    const time = Date.parse(item.finishedAt ?? item.startedAt);
    return Number.isFinite(time) ? Math.max(latest, time) : latest;
  }, 0);
  const historicalCostUsd = receipts.reduce((total, item) => total + Math.round((item.actualCostUsd ?? 0) * 1e6), 0) / 1e6;
  return { receipts, historicalCostUsd, recordedAt: session.recordedAt ?? new Date(recordedAt).toISOString() };
}

export function demoBoard(session: DemoSession, demo = true, createdAt?: string) {
  const evidence = demoEvidence(session);
  const { stats, reviewsRead } = aggregateEvidence(session);
  return {
    sid: session.sid, query: session.query, category: session.category, budgetUsd: session.budgetUsd ?? 100,
    products: session.products, themes: session.themes.filter(theme => theme.id !== "other"),
    stats, reviewsRead, reviews: session.reviews, ...evidence,
    receipts: demo ? evidence.receipts : session.receipts,
    situation: getSituation(session.products, stats),
    createdAt: createdAt ?? evidence.recordedAt, demo,
    costUsd: demo ? 0 : Math.round(session.receipts.filter(receipt => !receipt.cached).reduce((sum, receipt) => sum + (receipt.actualCostUsd ?? 0), 0) * 1e6) / 1e6,
    simplerLayout: session.simplerLayout,
    allowExtraRead: !demo && process.env.SNAG_PUBLIC_MODE !== "1",
  };
}

export function demoCandidates(session: DemoSession) {
  const expectedResults = session.products.length * axessoReviewsTool.expectedResults;
  return {
    sid: session.sid, query: session.query, category: session.category, products: session.products,
    demo: true, recordedAt: demoEvidence(session).recordedAt,
    plan: {
      ...axessoReviewsTool, expectedResults,
      estimatedCostUsd: Math.round(expectedResults * axessoReviewsTool.pricePerResult * 1e6) / 1e6,
      costUsd: 0, cached: true, lean: false,
    },
  };
}

export type SessionContext = { params: Promise<{ sid: string }> };

export async function demoResponse(sid: string, respond: (data: DemoSession) => Response | Promise<Response>) {
  if (process.env.DEMO_MODE !== "1") {
    return Response.json({ error: "This build serves the recorded session with DEMO_MODE=1." }, { status: 503 });
  }
  if (sid !== demoSid) return Response.json({ error: "Session not found." }, { status: 404 });
  try {
    return await respond(await loadDemoSession());
  } catch {
    return Response.json({ error: "Recorded demo data is unavailable." }, { status: 500 });
  }
}
