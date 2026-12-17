import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as chat } from "../app/api/chat/route.js";
import { GET as candidates } from "../app/api/session/[sid]/candidates/route.js";
import { POST as evidence } from "../app/api/session/[sid]/evidence/route.js";
import { GET as progress } from "../app/api/session/[sid]/progress/route.js";
import { GET as board } from "../app/api/session/[sid]/board/route.js";
import { demoSid } from "../lib/store.js";

const context = { params: Promise.resolve({ sid: demoSid }) };
const request = new Request("http://localhost");
const chatRequest = (sid?: string) => new Request("http://localhost/api/chat", {
  method: "POST", body: JSON.stringify({ sid, messages: [{ role: "user", content: "Which air fryer?" }] }),
});

beforeEach(() => {
  vi.stubEnv("DEMO_MODE", "1");
  vi.stubEnv("MONID_API_KEY", "");
  vi.stubEnv("GEMINI_API_KEY", "");
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("External network disabled"); }));
});

afterEach(() => {
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("serves the saved review data with neither API key nor outbound fetch", async () => {
  const start = await chat(chatRequest());
  expect(start.status).toBe(503);
  expect((await start.json()).error).toContain("try again");

  const options = await (await candidates(request, context)).json();
  expect(options.products).toHaveLength(3);
  expect(options.plan).toMatchObject({
    label: "Amazon Reviews Scraper (Axesso)", expectedResults: 150, pricePerResult: 0.0009,
    estimatedCostUsd: 0.135, costUsd: 0, cached: true,
  });

  const first = await (await evidence(request, context)).json();
  expect(first).toMatchObject({ status: "ready", cached: true, costUsd: 0 });
  expect(await (await evidence(request, context)).json()).toEqual(first);

  const status = await (await progress(request, context)).json();
  expect(status).toMatchObject({ stage: "ready", costUsd: 0, reviewsRead: { B0FZF445YL: 49, B0CSZ7WBYW: 50, B0C33CHG99: 50 } });

  const response = await board(request, context);
  expect(response.status).toBe(200);
  const data = await response.json();
  expect(data.situation).toBe("clear");
  expect(data.themes).toHaveLength(10);
  expect(data.stats).toHaveLength(30);
  expect(Object.keys(data.reviews)).toHaveLength(149);
  expect(data.receipts.every((receipt: { cached: boolean }) => receipt.cached)).toBe(true);
});

it("rejects invalid chat and unknown sessions and reopens recorded evidence in live mode", async () => {
  expect((await chat(new Request("http://localhost", { method: "POST", body: "{}" }))).status).toBe(400);
  expect((await board(request, { params: Promise.resolve({ sid: "../spend" }) })).status).toBe(404);
  vi.stubEnv("DEMO_MODE", "0");
  expect((await evidence(request, context)).status).toBe(200);
});
