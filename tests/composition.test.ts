import { createParser } from "@openuidev/react-lang";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST as chat } from "../app/api/chat/route";
import { v4Library } from "../components/openui/registry";
import { demoBoard } from "../lib/demo";
import { loadDemoSession } from "../lib/store";
import { layoutSchema } from "../lib/ui-composition";
import { programsFor } from "../lib/openui-v4";

vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn(async () => {}) }));
const cache = vi.hoisted(() => new Map<string,unknown>());
vi.mock("../lib/spend", async original => ({
  ...await original<typeof import("../lib/spend")>(),
  readJson: async (file: string) => structuredClone(cache.get(file)),
  saveJson: async (file: string, value: unknown) => { cache.set(file,structuredClone(value)); },
}));
beforeEach(() => cache.clear());

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("accepts only a complete layout for the current stage", () => {
  expect(layoutSchema(false).safeParse({ sections: ["CandidateCards", "CostPlan"] }).success).toBe(true);
  expect(layoutSchema(true).safeParse({ sections: ["VerdictCard", "CostPlan"] }).success).toBe(false);
});

it.each([true, false])("backs off on 429 and 503 and resolves the layout attempt (fallback works: %s)", async fallbackWorks => {
  vi.stubEnv("DEMO_MODE", "1");
  vi.stubEnv("GEMINI_API_KEY", "fixture");
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (value: string | URL | Request) => {
    const url = new URL(value instanceof Request ? value.url : value);
    expect(url.hostname).toBe("generativelanguage.googleapis.com");
    if (url.pathname.endsWith("/openai/models")) {
      return Response.json({ data: [{ id: "models/gemini-3.8-flash" }, { id: "models/gemini-3.5-flash-lite" }] });
    }
    calls.push(url.pathname);
    if (url.pathname.includes("3.5-flash-lite")) return Response.json({}, { status: 429 });
    if (!fallbackWorks || calls.length === 6) return Response.json({}, { status: 503 });
    return Response.json({ candidates: [{ content: { parts: [{
      text: JSON.stringify({ sections: ["CandidateCards", "CostPlan"] }),
    }] } }] });
  }));
  const response = await chat(new Request("http://localhost/api/chat", {
    method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "Which air fryer?" }] }),
  }));
  const events = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
  expect(events.at(-1)).toMatchObject({
    type: fallbackWorks ? "done" : "error",
    usage: { calls: fallbackWorks ? 7 : 10, http429: 5, http503: fallbackWorks ? 1 : 5 },
  });
  expect(calls.slice(0, 5).every(path => path.includes("3.5-flash-lite"))).toBe(true);
  expect(calls.slice(5).every(path => path.includes("3.8-flash"))).toBe(true);
  expect(events.some(event => event.type === "delta")).toBe(fallbackWorks);
});

it.each([
  [undefined, "gemini-3.5-flash-lite"],
  ["flash", "gemini-3.8-flash"],
] as const)("uses exactly one requested generation model on success (%s)", async (override, expected) => {
  vi.stubEnv("DEMO_MODE", "1");
  vi.stubEnv("GEMINI_API_KEY", "fixture");
  vi.stubEnv("SNAG_LAYOUT_MODEL", override);
  const calls: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (value: string | URL | Request) => {
    const path = new URL(value instanceof Request ? value.url : value).pathname;
    if (path.endsWith("/openai/models")) return Response.json({ data: [{ id: "models/gemini-3.8-flash" }, { id: "models/gemini-3.5-flash-lite" }] });
    calls.push(path);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ lang: programsFor("candidates")[0] }) }] } }] });
  }));
  const response = await chat(new Request("http://localhost/api/chat", {
    method: "POST", body: JSON.stringify({ design: 4, view: "candidates", messages: [{ role: "user", content: "Which air fryer?" }] }),
  }));
  const events = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
  expect(events.at(-1)).toMatchObject({ type: "done", usage: { calls: 1, http429: 0, model: expected } });
  expect(calls).toEqual(["/v1beta/models/" + expected + ":generateContent"]);
});

it("parses each v4 screen and its recorded ASIN and theme options with the OpenUI registry", async () => {
  const board = demoBoard(await loadDemoSession());
  for (const view of ["candidates", "board", "followup"] as const) {
    for (const program of programsFor(view, board)) {
      const result = createParser(v4Library.toJSONSchema(), "Workspace").parse(program + "\n");
      expect(result.root?.type).toBe("element");
      expect(result.meta.errors).toEqual([]);
    }
  }
});

it("composes a question once even when two viewers request it together", async () => {
  vi.stubEnv("DEMO_MODE","1");
  vi.stubEnv("GEMINI_API_KEY","fixture");
  const fetcher = vi.fn(async (value: string | URL | Request) => {
    const path = new URL(value instanceof Request ? value.url : value).pathname;
    return path.endsWith("/openai/models") ? Response.json({ data:[{ id:"models/gemini-3.5-flash-lite" }] }) :
      Response.json({ candidates:[{ content:{ parts:[{ text:JSON.stringify({ lang:programsFor("candidates")[0] }) }] } }] });
  });
  vi.stubGlobal("fetch",fetcher);
  const view = async () => (await chat(new Request("http://localhost/api/chat",{ method:"POST", body:JSON.stringify({ design:4, messages:[{ role:"user",content:"A cached air fryer plan" }] }) }))).text();
  await Promise.all([view(),view()]);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(await view()).toContain('"cached":true');
  expect(fetcher).toHaveBeenCalledTimes(2);
});
