import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Receipt } from "./monid.js";
import type { Label, Product, Review, Theme } from "./rates.js";

export const demoSid = "demo-airfryer-axesso";

export type DemoSession = {
  sid: string;
  category: string;
  query: string;
  products: Product[];
  themes: Theme[];
  reviews: Record<string, Review>;
  labels: Label[];
  receipts: Receipt[];
  budgetUsd?: number;
  recordedAt?: string;
  simplerLayout?: boolean;
};

export async function loadDemoSession(): Promise<DemoSession> {
  const file = join(process.cwd(), "data", "sessions", `${demoSid}.json`);
  const session = JSON.parse(await readFile(file, "utf8")) as DemoSession;
  if (session.sid !== demoSid || !session.products?.length || !session.themes?.length ||
      !Object.keys(session.reviews ?? {}).length || !session.labels?.length || !session.receipts?.length) {
    throw new Error("Incomplete recorded demo");
  }
  return session;
}
