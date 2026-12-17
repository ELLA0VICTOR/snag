import { expect, it } from "vitest";
import { appHref, dateLabel, elapsedLabel, frequency, hitRate, normalizeQuestion, preferenceHref, productName, readPreferences } from "../lib/presentation";
import { followUpIntent } from "../lib/follow-ups";
import { answerProgram, v4Schema } from "../lib/openui-v4";
import { demoBoard } from "../lib/demo";
import { loadDemoSession } from "../lib/store";
import { getWorkspaceInitial } from "../lib/workspace-preview";

it("hands a question off to /app and decodes it without losing punctuation", async () => {
  const question = "Quietest air fryer under $100? + no smoke";
  const href = new URL(appHref("  " + question + " "), "https://snag.test");
  expect(href.pathname).toBe("/app");
  const state = await getWorkspaceInitial({ q: href.searchParams.get("q") ?? "" });
  expect(state.question).toBe(question);
  expect(state.prefs).toEqual({ "loud-operation": "dealbreaker" });
  expect(appHref(" ")).toBe("/app");
  expect(normalizeQuestion("Is amazon.com/dp/B0FZF445YL good?")).toContain("https://amazon.com/dp/B0FZF445YL");
});

it("round-trips saved priority state without replacing the search question", () => {
  const share = preferenceHref("/app?q=earbuds&s=close&p=old:annoying", { "loud-operation": "dealbreaker", charging: "dontcare", comfort: "annoying" });
  const url = new URL(share,"https://snag.test");
  expect(url.searchParams.get("q")).toBe("earbuds");
  expect(url.searchParams.get("s")).toBe("close");
  expect(readPreferences([...url.searchParams.getAll("p"), "wrong:bad"])).toEqual({ "loud-operation": "dealbreaker", charging: "dontcare" });
});

it.each([
  ["Which is quietest?", { kind: "ThemeFocus", id: "loud-operation" }],
  ["Which is easiest to clean?", { kind: "ThemeFocus", id: "basket-and-tray-design" }],
  ["Show me the worst reviews", { kind: "QuoteWall" }],
  ["Will the Ninja last?", { kind: "ProductDossier", id: "B0CSZ7WBYW" }],
  ["Which of these should I buy?", { kind: "results" }],
])("selects the recorded-data view for %s", async (question,wanted) => {
  const board = demoBoard(await loadDemoSession());
  const selected = followUpIntent(question,board.themes,board.products);
  expect(selected).toEqual(wanted);
  const schema = v4Schema("followup",board,selected);
  expect(schema.safeParse({ lang: answerProgram(selected) }).success).toBe(true);
  if (selected.kind !== "results") expect(schema.safeParse({ lang: answerProgram() }).success).toBe(false);
});

it("formats real listing names and frequencies without inventing a model or a rate", () => {
  expect(productName({ title: "TOZO A1 Wireless Earbuds Bluetooth 5.3", asin: "B09FT58QQP" })).toBe("TOZO A1 Earbuds");
  expect(productName({ title: "Wireless Earbuds, Bluetooth 5.4 Headphones Bass Stereo/Clear Call,Rose Gold", asin: "B0FHWLZLCV" })).toBe("Wireless Earbuds, Rose Gold");
  expect(productName({ title: "Wireless Earbuds Bluetooth 5.4 Headphones", asin: "B0FHWLZLCV" })).toBe("Wireless Earbuds Bluetooth…");
  expect(productName({ title: "B0FHWLZLCV", asin: "B0FHWLZLCV" })).toBe("Amazon product");
  expect([hitRate(0),hitRate(3.7),frequency(3.7),frequency(1.4),frequency(.7)]).toEqual(["None seen","1 in 27","Common","Sometimes","Rare"]);
  expect(elapsedLabel(.03)).toBe("under 0.1 ms");
  expect(dateLabel("2026-12-17T23:55:00-01:00")).toBe("Dec 18");
});
