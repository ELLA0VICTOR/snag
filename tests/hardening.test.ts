import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createParser } from "@openuidev/react-lang";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { POST } from "../app/api/chat/route";
import { GET as board } from "../app/api/session/[sid]/board/route";
import { v4Library } from "../components/openui/registry";
import { WorkspaceNotice } from "../components/app/WorkspaceNotice";
import { GeminiLabeler } from "../lib/label";
import { keywordThemes } from "../lib/keyword-label";
import type { Review } from "../lib/rates";
import type { CompositionEvent } from "../lib/ui-composition";

const files = vi.hoisted(() => new Map<string,unknown>());
vi.mock("../lib/spend", async original => {
  const lib = await original<typeof import("../lib/spend")>();
  return { ...lib,
    readSpend:async () => structuredClone(files.get("spend") ?? { runs:{} }),
    saveSpend:async (value:unknown) => { files.set("spend",structuredClone(value)); },
    readJson:async (path:string) => path.includes("data/sessions/demo-") ? lib.readJson(path) : structuredClone(files.get(path)),
    saveJson:async (path:string,value:unknown) => { files.set(path,structuredClone(value)); },
  };
});
vi.mock("node:fs/promises", async original => ({ ...await original<typeof import("node:fs/promises")>(),
  mkdir:async () => {}, open:async () => ({ writeFile:async () => {}, close:async () => {} }), unlink:async () => {},
}));
vi.mock("node:timers/promises", () => ({ setTimeout:async () => {} }));

beforeEach(() => {
  files.clear();
  vi.stubEnv("DEMO_MODE","0");
  vi.stubEnv("SNAG_SAVED_ONLY","0");
  vi.stubEnv("MONID_ALLOW_RESERVE","0");
  vi.stubEnv("MONID_API_KEY","test");
  vi.stubEnv("GEMINI_API_KEY","test");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function ask(question:string, sid?:string) {
  const request = new Request("http://localhost/api/chat",{ method:"POST",body:JSON.stringify({
    design:4, view:sid ? "board" : "candidates",sid,messages:[{ role:"user",content:question }],
  }) });
  const response = await POST(request);
  expect(response.ok).toBe(true);
  const events:CompositionEvent[] = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
  const saved = events.find(event => event.type === "saved");
  const done = events.find(event => event.type === "done");
  const lang = events.filter(event => event.type === "delta").map(event => event.text).join("");
  const notice = renderToStaticMarkup(createElement(WorkspaceNotice,{ notice:saved?.notice, simpler:done?.usage.model === "template" }));
  return { notice,lang,usage:done?.usage, sid:response.headers.get("x-snag-session") };
}

function usableLayout(lang:string) {
  const parsed = createParser(v4Library.toJSONSchema(),"Workspace").parse(lang + "\n");
  expect(parsed.root?.type).toBe("element");
  expect(parsed.meta.errors).toEqual([]);
}

it("renders the fixed OpenUI board and caches it when every available free Gemini model returns 429", async () => {
  const calls:string[] = [];
  const fetcher = vi.fn(async (value:RequestInfo | URL) => {
    const path = new URL(String(value)).pathname;
    if (path.endsWith("/openai/models")) return Response.json({ data:[
      { id:"gemini-3.5-flash-lite" },{ id:"gemini-3.8-flash" },{ id:"gemini-3.1-flash-lite" },{ id:"gemini-3.1-pro-preview" },
    ] });
    calls.push(path.split("/").at(-1)!.split(":")[0]);
    return Response.json({}, { status:429 });
  });
  vi.stubGlobal("fetch",fetcher);
  const first = await ask("Compare faults","demo-airfryer-axesso");
  usableLayout(first.lang);
  expect(first.lang).toContain("RankBoard()");
  expect(first.notice).toContain("Model busy, showing a simpler layout.");
  expect(first.usage).toMatchObject({ calls:6,http429:6,model:"template" });
  expect(calls).toEqual(["gemini-3.5-flash-lite","gemini-3.5-flash-lite","gemini-3.8-flash","gemini-3.8-flash","gemini-3.1-flash-lite","gemini-3.1-flash-lite"]);
  fetcher.mockClear();
  expect((await ask("Compare faults","demo-airfryer-axesso")).usage).toMatchObject({ cached:true,calls:0 });
  const reviews: Review[] = [{ id:"R1",asin:"B0C33CHG99",title:"Stopped working",text:"After two days it died.",rating:1,date:"",verified:true,helpfulVotes:0 }];
  const labels = await new GeminiLabeler("test",1).label(keywordThemes,reviews);
  expect(labels).toEqual([{ reviewId:"R1",themeIds:["power-failure"] }]);
  fetcher.mockClear();
  expect(await new GeminiLabeler("test",1).label(keywordThemes,reviews)).toEqual(labels);
  expect(fetcher).not.toHaveBeenCalled();
});

it.each(["BLOCKED","reserve"])("renders dated saved evidence when Monid stops on %s",async cause => {
  const requested:string[] = [];
  vi.stubGlobal("fetch",vi.fn(async (input:RequestInfo | URL, init?:RequestInit) => {
    const path = new URL(String(input)).pathname;
    requested.push(path);
    if (path.endsWith("/wallet/balance")) return Response.json({ balance:{ value:cause === "reserve" ? 0.149 : 1,currency:"USD" } });
    if (path.endsWith("/inspect")) {
      const endpoint = JSON.parse(String(init?.body)).endpoint;
      return Response.json({ provider:"test",endpoint,input:{ queryParams:{ properties:{ k:{}, amazon_domain:{} } } },price:{ type:"PER_CALL",amount:0.015 } });
    }
    if (path.endsWith("/run")) return Response.json({ runId:"fixture",status:"BLOCKED" });
    throw new Error("Unexpected outbound request");
  }));
  const result = await ask("air fryer under $150");
  expect(result.notice).toContain("Showing saved results from");
  expect(result.notice).toContain(cause);
  usableLayout(result.lang);
  expect(requested.filter(path => path.endsWith("/run"))).toHaveLength(cause === "BLOCKED" ? 1 : 0);
  if (cause === "BLOCKED") expect((files.get("spend") as { stopped?:string }).stopped).toContain("BLOCKED");
  expect((await board(new Request("http://localhost"),{ params:Promise.resolve({ sid:result.sid! }) })).status).toBe(200);
});

it("offers navigable saved categories when a question has no close comparison",async () => {
  const fetcher = vi.fn();
  vi.stubGlobal("fetch",fetcher);
  vi.stubEnv("SNAG_SAVED_ONLY","1");
  const result = await ask("https://www.amazon.com/dp/B000000000");
  expect(result.notice).toContain("No close saved comparison");
  expect(result.notice).toContain('/app?sid=demo-airfryer-axesso');
  expect(result.notice).toContain("Saved categories");
  expect(fetcher).not.toHaveBeenCalled();
});
