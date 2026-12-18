import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { searchCapUsd } from "./review-source";

export const cap = searchCapUsd * 1_000_000;
export const dollars = (micros: number) => micros / 1_000_000;

export type Price = { type: "PER_CALL" | "PER_RESULT"; amount: number; flatFee?: number | null; currency?: string };
type Entry = { estimate: number; actual?: number; runId?: string };
type Ledger = { runs: Record<string, Entry>; stopped?: string };
const path = "data/spend.json";

export function storagePath(file: string) {
  const state = process.env.SNAG_STATE_DIR;
  return state && /^data\/(?:spend\.|public-usage\.|monid-cache\/|proof\/gemini-cache\/|sessions\/live-)/.test(file)
    ? join(state,file.slice(5)) : file;
}

export function estimate(price: Price, expected: number) {
  if (!["PER_CALL", "PER_RESULT"].includes(price.type) ||
      (price.currency && price.currency !== "USD") ||
      !Number.isFinite(price.amount) || price.amount < 0 ||
      !Number.isFinite(price.flatFee ?? 0) || (price.flatFee ?? 0) < 0 ||
      !Number.isSafeInteger(expected) || expected < 0) {
    throw new Error("Monid price or expected result count is invalid");
  }
  return Math.ceil((price.amount * (price.type === "PER_CALL" ? 1 : expected) + (price.flatFee ?? 0)) * 1_000_000);
}

export async function readJson<T>(file: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(storagePath(file), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function saveJson(file: string, value: unknown) {
  file = storagePath(file);
  await mkdir(dirname(file), { recursive: true });
  const temp = `${file}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(value, null, 2) + "\n");
  try {
    for (let attempt = 0; ; attempt++) {
      try { await rename(temp,file); break; }
      catch (error) {
        if (attempt === 5 || !["EPERM","EBUSY","EACCES"].includes((error as NodeJS.ErrnoException).code ?? "")) throw error;
        await delay(25 * 2 ** attempt);
      }
    }
  } finally {
    await unlink(temp).catch(() => {});
  }
}

export async function readSpend(): Promise<Ledger> {
  return await readJson<Ledger>(path) ?? { runs: {} };
}

export async function saveSpend(ledger: Ledger) {
  await saveJson(path, ledger);
}

export function spendTotals(ledger: Ledger) {
  return Object.values(ledger.runs).reduce((totals, run) => {
    if (run.actual === undefined) totals.pending += run.estimate;
    else totals.actual += run.actual;
    return totals;
  }, { actual: 0, pending: 0 });
}

export function assertBudget(ledger: Ledger, estimated: number, ceiling = cap) {
  if (ledger.stopped) throw new Error(ledger.stopped);
  const { actual, pending } = spendTotals(ledger);
  if (actual + pending >= ceiling || actual + pending + estimated > ceiling) {
    throw new Error(`Monid spend guard refused a $${dollars(estimated).toFixed(6)} estimate with $${dollars(actual + pending).toFixed(6)} spent or reserved`);
  }
}

export function reserve(ledger: Ledger, key: string, estimated: number, ceiling = cap) {
  assertBudget(ledger, estimated, ceiling);
  ledger.runs[key] = { estimate: estimated };
}
