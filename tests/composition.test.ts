import { createParser } from "@openuidev/react-lang";
import { afterEach, expect, it, vi } from "vitest";
import { POST as chat } from "../app/api/chat/route";
import { snagLibrary } from "../components/snag-library";
import { demoBoard } from "../lib/demo";
import { loadDemoSession } from "../lib/store";
import { layoutSchema, openUIProgram } from "../lib/ui-composition";

vi.mock("node:timers/promises", () => ({ setTimeout: vi.fn(async () => {}) }));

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
    if (url.pathname.includes("3.8-flash")) return Response.json({}, { status: 429 });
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
  expect(calls.slice(0, 5).every(path => path.includes("3.8-flash"))).toBe(true);
  expect(events.some(event => event.type === "delta")).toBe(fallbackWorks);
});

it("compiles the recorded ASINs and preferences into OpenUI programs the renderer can parse", async () => {
  const board = demoBoard(await loadDemoSession());
  for (const showBoard of [false, true]) {
    const sections = layoutSchema(showBoard).parse({ sections: showBoard
      ? ["VerdictCard", "RankedProducts", "FailureList", "ReceiptsPanel"] : ["CandidateCards", "CostPlan"] }).sections;
    const result = createParser(snagLibrary.toJSONSchema(), "Stack").parse(openUIProgram(sections, board, showBoard).join("\n") + "\n");
    expect(result.root?.type).toBe("element");
    expect(result.meta.errors).toEqual([]);
  }
});
