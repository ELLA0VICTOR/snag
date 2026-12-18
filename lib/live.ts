import { randomUUID } from "node:crypto";
import { mkdir, open, unlink } from "node:fs/promises";
import { axessoReviewInput, candidates, criticalReviews, linkedProduct } from "../scripts/amazon";
import { GeminiLabeler } from "./label";
import { keywordThemes } from "./keyword-label";
import { Monid, inspectedInput, type Inspection, type Receipt } from "./monid";
import { axessoReviewsTool } from "./review-source";
import { cap, dollars, estimate, readJson, readSpend, saveJson, storagePath } from "./spend";
import { dirname } from "node:path";
import { claimFreshSearch, verifyFreshSearch } from "./public-usage";
import type { DemoSession } from "./store";
import { asinFrom, budgetFor, categoryFor } from "./shopping";

type Stage = "candidates" | "fetching" | "labeling" | "ready" | "error";
export type LiveSession = DemoSession & {
  createdAt: string;
  stage: Stage;
  reviewTool: Inspection;
  activeRun?: { asin: string; runId: string | null; status: string; resultCount: number };
  passes: string[];
  error?: string;
  halted?: boolean;
  gemini?: ReturnType<GeminiLabeler["report"]>;
  reviewLimit?: number;
};

export class SessionError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

const path = (sid: string) => `data/sessions/${sid}.json`;
const save = (session: LiveSession) => saveJson(path(session.sid), session);
const searchEndpoint = { provider: "serpapi", endpoint: "/amazon/search" };
const detailEndpoint = { provider: "litescrape", endpoint: "/amazon/product" };
const resultCost = (receipt: Receipt) => receipt.cached ? 0 : Math.round((receipt.actualCostUsd ?? 0) * 1e6);
export const liveCost = (session: LiveSession) => dollars(session.receipts.reduce((sum, receipt) => sum + resultCost(receipt), 0));

function monidClient() {
  const key = process.env.MONID_API_KEY;
  if (!key) throw new SessionError("Live shopping needs your Monid API key.", 503);
  return new Monid(key, fetch, true);
}

export function shoppingRequest(question: string) {
  let asin: string | undefined;
  const link = question.match(/(?:https?:\/\/|(?:www\.)?amazon\.com\/)[^\s]+/i)?.[0];
  if (link) {
    const url = URL.parse(/^https?:\/\//i.test(link) ? link : "https://" + link);
    if (!url) throw new SessionError("Paste a valid Amazon.com product link.", 400);
    if (!/^(www\.)?amazon\.com$/i.test(url.hostname)) throw new SessionError("Paste a product link from Amazon.com.", 400);
    asin = asinFrom(url.pathname);
    if (!asin) throw new SessionError("That Amazon link is missing a product ASIN.", 400);
  }
  const category = categoryFor(question);
  if (!category && !asin) throw new SessionError("Name a product category or paste an Amazon product link.", 400);
  return { asin, category: category ?? "Amazon product", budgetUsd: budgetFor(question) };
}

const expectedReviewSpend = (tool: Inspection, products: number, count: number) => products * estimate(tool.price,count);

export function reviewDepth(availableMicros: number, fullCostMicros: number, reserveMicros = 150_000) {
  return availableMicros + reserveMicros > 500_000 && availableMicros >= fullCostMicros ? 40 : 20;
}

export async function createLiveSession(question: string, visitor?: string) {
  const selection = shoppingRequest(question);
  if (visitor) await verifyFreshSearch(visitor);
  const monid = monidClient();
  const reviewTool = { ...await monid.inspect(axessoReviewsTool, true), providerName: axessoReviewsTool.label };
  const session: LiveSession = {
    sid: "live-" + randomUUID(), query: question, category: selection.category, budgetUsd: selection.budgetUsd,
    products: [], reviews: {}, themes: [], labels: [], receipts: [], stage: "candidates", reviewTool,
    passes: [], createdAt: new Date().toISOString(),
  };
  const receipt = (row: Receipt) => recordReceipt(session, row);
  const tool = await monid.inspect(selection.asin ? detailEndpoint : searchEndpoint, true);
  try {
    const slots = selection.asin ? 1 : 3;
    const searchCost = estimate(tool.price,1);
    const available = await monid.checkBudget(0);
    const fullCost = searchCost + expectedReviewSpend(reviewTool,slots,40);
    session.reviewLimit = process.env.MONID_LEAN_MODE === "1" ? 20
      : reviewDepth(available,fullCost,process.env.MONID_ALLOW_RESERVE === "1" ? 0 : 150_000);
    const planned = searchCost + expectedReviewSpend(reviewTool,slots,session.reviewLimit);
    if (planned > cap) throw new SessionError("The estimate exceeds the $0.50 limit for one search.", 409);
    await monid.checkBudget(planned);
    if (visitor) await claimFreshSearch(visitor);
    if (selection.asin) {
      const input = inspectedInput(tool, "queryParams", { asin: selection.asin, amazon_domain: "amazon.com" });
      const result = await monid.run(tool, input, 1, receipt);
      session.products = [linkedProduct(result.output, selection.asin)];
    } else {
      const input = inspectedInput(tool, "queryParams", { k: question, amazon_domain: "amazon.com" });
      const result = await monid.run(tool, input, 1, receipt);
      session.products = candidates(result.output, selection.category, selection.budgetUsd);
      if (!session.products.length) throw new SessionError("The Amazon search found no qualifying products. Try a higher budget.", 404);
    }
    await save(session);
    return session;
  } catch (error) {
    await markError(session, error);
    throw error;
  }
}

async function recordReceipt(session: LiveSession, receipt: Receipt) {
  if (!session.receipts.some(row => receipt.runId !== null && row.runId === receipt.runId)) session.receipts.push(receipt);
  await save(session);
}

export async function readLiveSession(sid: string) {
  if (!/^live-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(sid)) return;
  const session = await readJson<LiveSession>(path(sid));
  if (session?.sid === sid) return session;
}

export function liveCandidates(session: LiveSession) {
  const perProduct = session.reviewLimit ?? axessoReviewsTool.expectedResults;
  const expectedResults = session.products.length * perProduct;
  return {
    sid: session.sid, query: session.query, category: session.category, products: session.products, demo: false, recordedAt: "",
    plan: {
      ...axessoReviewsTool, expectedResults, pricePerResult: session.reviewTool.price.amount,
      estimatedCostUsd: dollars(expectedReviewSpend(session.reviewTool,session.products.length,perProduct)),
      lean: perProduct === 20,
      costUsd: liveCost(session), cached: false,
    },
  };
}

const count = (session: LiveSession, asin: string) => Object.values(session.reviews).filter(review => review.asin === asin).length;

export function liveProgress(session: LiveSession) {
  return {
    sid: session.sid, stage: session.stage, costUsd: liveCost(session), activeRun: session.activeRun,
    reviewsRead: Object.fromEntries(session.products.map(product => [product.asin, count(session, product.asin)])),
    products: session.products.map(({ asin, title }) => ({ asin, title })),
    error: session.error, halted: session.halted, gemini: session.gemini, simplerLayout: session.simplerLayout,
  };
}

async function markError(session: LiveSession, error: unknown) {
  const message = error instanceof Error ? error.message : "The evidence collection failed.";
  session.halted = Boolean((await readSpend()).stopped) || /reserve|spend guard|wallet|limit for one search/.test(message);
  session.error = message;
  session.activeRun = undefined;
  session.stage = "error";
  await save(session);
}

const jobs = globalThis as typeof globalThis & { snagEvidenceJobs?: Set<string> };
const activeJobs = jobs.snagEvidenceJobs ??= new Set();

export async function startEvidence(sid: string, extraAsin?: string) {
  if (extraAsin && process.env.SNAG_PUBLIC_MODE === "1") throw new SessionError("This comparison already has its planned review read.",409);
  if (activeJobs.has(sid)) {
    const session = await readLiveSession(sid);
    if (session?.halted) throw new SessionError(session.error ?? "Monid stopped live calls.", 409);
    return;
  }
  activeJobs.add(sid);
  let launched = false;
  try {
    const session = await readLiveSession(sid);
    if (!session) throw new SessionError("Session not found.", 404);
    if (session.halted) throw new SessionError(session.error ?? "Monid stopped live calls.", 409);
    if (session.stage === "ready" && !extraAsin) return;
    if (process.env.SNAG_SAVED_ONLY === "1") throw new SessionError("Fresh review reads are paused.",409);
    if (extraAsin && (!session.products.some(product => product.asin === extraAsin) || !session.passes.includes(extraAsin + ":helpful"))) {
      throw new SessionError("That product has no additional planned review pass.", 400);
    }
    const key = process.env.GEMINI_API_KEY ?? "";
    const lockPath = storagePath(path(sid) + ".lock");
    await mkdir(dirname(lockPath), { recursive: true });
    const lock = await open(lockPath, "wx").catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "EEXIST") throw error;
    });
    if (!lock) throw new SessionError("Evidence is already running for this session.", 409);
    try {
      session.stage = "fetching";
      session.error = undefined;
      await save(session);
    } catch (error) {
      await lock.close();
      await unlink(lockPath);
      throw error;
    }
    launched = true;
    void collectEvidence(session, key, extraAsin).catch(error => markError(session, error))
      .finally(async () => {
        try {
          await lock.close();
          await unlink(lockPath);
        } finally {
          activeJobs.delete(sid);
        }
      }).catch(() => { console.error("Could not save live evidence state"); });
  } finally {
    if (!launched) activeJobs.delete(sid);
  }
}

async function collectEvidence(session: LiveSession, apiKey: string, extraAsin?: string) {
  const monid = monidClient();
  const products = extraAsin ? session.products.filter(product => product.asin === extraAsin) : session.products;
  const tool = session.reviewTool;
  async function pass(sort: "recent" | "helpful", targets: typeof products, pages = 5) {
    const suffix = pages === 10 ? ":more" : "";
    const pending = targets.filter(product => !session.passes.includes(`${product.asin}:${sort}${suffix}`));
    if (!pending.length) return;
    const quoted = expectedReviewSpend(tool,pending.length,pages * 10);
    if (Math.round(liveCost(session) * 1e6) + quoted > cap) throw new SessionError("The estimate exceeds the $0.50 limit for one search.",409);
    await monid.checkBudget(quoted);
    for (const product of pending) {
      const input = axessoReviewInput(tool, product.asin, sort, pages);
      session.activeRun = { asin: product.asin, runId: null, status: "STARTING", resultCount: 0 };
      await save(session);
      const result = await monid.run(tool, input, pages * 10, receipt => recordReceipt(session, receipt), async update => {
        session.activeRun = { asin: product.asin, ...update };
        await save(session);
      });
      const parsed = criticalReviews(result.output, product.asin, result.receipt.runId);
      product.ratingHistogram ??= parsed.histogram;
      for (const row of parsed.reviews) {
        const id = `${product.asin}/${row.id}`;
        session.reviews[id] ??= { ...row, id };
      }
      session.passes.push(`${product.asin}:${sort}${suffix}`);
      session.activeRun = undefined;
      await save(session);
    }
  }
  if (extraAsin) await pass("helpful", products, 10);
  else if (session.reviewLimit === 20 || session.reviewLimit === 40) await pass("recent", products, session.reviewLimit / 10);
  else {
    await pass("recent", products);
    // A low wallet after the approved read still permits a board with the evidence already collected.
    const thin = products.filter(product => count(session, product.asin) < 40);
    const extra = expectedReviewSpend(tool,thin.length,50);
    const canReadMore = thin.length && Math.round(liveCost(session) * 1e6) + extra <= cap && await monid.checkBudget(extra).then(() => true, () => false);
    if (canReadMore) await pass("helpful", thin);
  }
  if (session.products.some(product => !product.ratingHistogram)) {
    throw new Error("Axesso did not return a rating histogram for every product. The review rates cannot be calculated.");
  }
  const reviews = Object.values(session.reviews);
  if (!reviews.length) throw new Error("Amazon returned no critical reviews for these products.");
  session.stage = "labeling";
  await save(session);
  const gemini = new GeminiLabeler(apiKey, 2);
  try {
    const result = await gemini.taxonomy(session.products.map(product => product.asin), reviews).catch(() => undefined);
    const themes = result ?? keywordThemes;
    session.themes = themes;
    session.labels = await gemini.label(themes, reviews, !result);
    session.simplerLayout = !result || Boolean(gemini.report().labeledByModel?.keywords);
    session.stage = "ready";
  } finally {
    session.gemini = gemini.report();
    await save(session);
  }
}
