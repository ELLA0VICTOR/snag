import { readdir } from "node:fs/promises";
import { demoEvidence } from "./demo";
import { asinFrom, budgetFor, categoryFor } from "./shopping";
import { readJson } from "./spend";
import type { DemoSession } from "./store";

const folder = "data/sessions";
const recordedId = /^demo-[a-z0-9-]+$/;

function complete(row?: DemoSession): row is DemoSession {
  return Boolean(row?.category && row.products?.length && row.products.every(product => product.ratingHistogram) &&
    row.themes?.length && row.labels?.length && Object.keys(row.reviews ?? {}).length && row.receipts?.length);
}

async function savedSessions() {
  const files = await readdir(folder).catch(() => []);
  const sessions = await Promise.all(files.filter(file => file.endsWith(".json") && recordedId.test(file.slice(0,-5)))
    .map(async file => {
      const row = await readJson<DemoSession>(`${folder}/${file}`).catch(() => undefined);
      return complete(row) && row.sid === file.slice(0,-5) ? row : undefined;
    }));
  return sessions.filter(row => row !== undefined).sort((a,b) => demoEvidence(b).recordedAt.localeCompare(demoEvidence(a).recordedAt));
}

function forLink(sessions: DemoSession[], asin: string) {
  for (const session of sessions) {
    const product = session.products.find(item => item.asin === asin);
    if (!product) continue;
    const reviews = Object.fromEntries(Object.entries(session.reviews).filter(([,review]) => review.asin === asin));
    const labels = session.labels.filter(label => reviews[label.reviewId]);
    if (!labels.length) continue;
    const runIds = new Set(Object.values(reviews).map(review => review.runId));
    return { ...session, sid: `saved-link-${asin}`, query: `Is this Amazon product any good?`,
      recordedAt: demoEvidence(session).recordedAt, products: [{ ...product, role: "chosen" as const }], reviews, labels,
      receipts: session.receipts.filter(row => row.runId && runIds.has(row.runId)) };
  }
}

export async function readSavedSession(sid: string) {
  const link = /^saved-link-([A-Z0-9]{10})$/.exec(sid);
  if (link) return forLink(await savedSessions(),link[1]);
  if (!recordedId.test(sid)) return;
  const row = await readJson<DemoSession>(`${folder}/${sid}.json`);
  return complete(row) && row.sid === sid ? row : undefined;
}

export async function findSaved(question: string) {
  const sessions = await savedSessions();
  const asin = /amazon\.com\//i.test(question) ? asinFrom(question) : undefined;
  const category = categoryFor(question);
  const budget = budgetFor(question);
  const session = asin ? forLink(sessions,asin) : sessions.find(row => (categoryFor(row.category) ?? row.category) === category &&
    (budget === undefined || row.products.every(product => product.priceUsd !== null && product.priceUsd < budget)));
  const options = [...new Map(sessions.map(row => [categoryFor(row.category) ?? row.category,{ sid:row.sid, category:categoryFor(row.category) ?? row.category }])).values()];
  return { session, options };
}
