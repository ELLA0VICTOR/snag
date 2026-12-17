import { demoBoard, demoCandidates } from "./demo";
import { situationFixture } from "./fixtures";
import { readLiveSession } from "./live";
import { demoSid, loadDemoSession } from "./store";
import { productName, readPreferences } from "./presentation";
import { rank, type Pref } from "./rank";
import type { Preview } from "./workspace-types";
import { readSavedSession } from "./saved";

export async function getPreview(sid: string, variant: string, question = ""): Promise<Preview | undefined> {
  const fixture = ["thin","blocked","close","single"].includes(variant);
  const fixtureId = variant === "blocked" ? "all_blocked" : variant;
  let session = fixture ? await situationFixture("fixture-" + fixtureId, true) :
    sid && sid !== demoSid ? await readSavedSession(sid) ?? await readLiveSession(sid) : await loadDemoSession();
  if (session && variant === "single-plan") {
    const asin = question.match(/\/dp\/([a-z0-9]{10})\b/i)?.[1]?.toUpperCase();
    const product = session.products.find(item => item.asin === asin);
    if (!product) return;
    const reviews = Object.fromEntries(Object.entries(session.reviews).filter(([,row]) => row.asin === asin));
    session = { ...session, sid: "fixture-single-plan", products: [{ ...product, role: "chosen" }], reviews,
      labels: session.labels.filter(row => reviews[row.reviewId]) };
  }
  if (!session?.products.length || !session.labels.length) return;
  const priority: Record<string, Pref> = variant === "blocked" ? { "stops-working": "dealbreaker" } : {};
  return { board: demoBoard(session), candidates: demoCandidates(session), variant: variant || "saved", priority };
}

export function queryPreferences(question: string, source: Record<string, Pref>) {
  return /quietest|small apartment/i.test(question) && !source["loud-operation"] ? { ...source, "loud-operation": "dealbreaker" as const } : source;
}

export async function getWorkspaceInitial(params: Record<string, string | string[] | undefined>) {
  const first = (key: string) => Array.isArray(params[key]) ? params[key][0] ?? "" : params[key] ?? "";
  const fallback = await loadDemoSession();
  const board = demoBoard(fallback);
  const lead = rank(board.products,board.stats,{}).order[0];
  const recent = [{ sid: fallback.sid, question: fallback.query, date: board.recordedAt, winner: productName(board.products.find(item => item.asin === lead)!), prefs: {} }];
  const sid = first("sid");
  const variant = first("s") || (first("demo") === "1" ? "tour" : "");
  const preview = sid || variant ? await getPreview(sid,variant,first("q")) : undefined;
  const question = first("q") || preview?.board.query || (sid ? "Saved comparison" : "");
  const prefs = queryPreferences(question, { ...preview?.priority, ...readPreferences([params.p ?? []].flat()) });
  return { question, prefs, preview, recent, missingSession: Boolean(sid && !preview), demoMode: process.env.DEMO_MODE === "1" };
}
