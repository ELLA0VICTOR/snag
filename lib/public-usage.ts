import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { readJson, saveJson } from "./spend";

type Day = { date: string; total: number; visitors: Record<string,number> };
const file = "data/public-usage.json";
const gate = globalThis as typeof globalThis & { snagPublicQueue?: Promise<unknown> };
export const visitorLimit = 2;

export function visitorId(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "";
  const ip = process.env.SNAG_TRUST_PROXY === "1" && isIP(forwarded) ? forwarded : "shared";
  return createHash("sha256").update(ip).digest("hex");
}

export function admitSearch(day: Day, visitor: string, globalLimit: number, date: string): Day {
  const state = day.date === date ? day : { date, total:0, visitors:{} };
  const used = state.visitors[visitor] ?? 0;
  if (used >= visitorLimit) throw new Error("You’ve used today’s two fresh searches. Saved comparisons are still available.");
  if (state.total >= globalLimit) throw new Error("Today’s fresh searches have been used. Saved comparisons are still available.");
  return { date,total:state.total+1,visitors:{ ...state.visitors,[visitor]:used+1 } };
}

function dailyLimit() {
  const limit = Number(process.env.SNAG_DAILY_SEARCH_LIMIT ?? "2");
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("Fresh searches are paused. Saved comparisons are still available.");
  return limit;
}

export async function verifyFreshSearch(visitor: string) {
  if (process.env.SNAG_PUBLIC_MODE !== "1") return;
  const date = new Date().toISOString().slice(0,10);
  admitSearch(await readJson<Day>(file) ?? { date,total:0,visitors:{} },visitor,dailyLimit(),date);
}

export async function claimFreshSearch(visitor: string) {
  if (process.env.SNAG_PUBLIC_MODE !== "1") return;
  const work = (gate.snagPublicQueue ?? Promise.resolve()).then(async () => {
    const date = new Date().toISOString().slice(0,10);
    const previous = await readJson<Day>(file) ?? { date,total:0,visitors:{} };
    await saveJson(file,admitSearch(previous,visitor,dailyLimit(),date));
  });
  gate.snagPublicQueue = work.catch(() => {});
  await work;
}
