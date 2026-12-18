import { afterEach,expect,it,vi } from "vitest";
import { createParser } from "@openuidev/react-lang";
import { POST } from "../app/api/chat/route";
import { v4Library } from "../components/openui/registry";
import { admitSearch } from "../lib/public-usage";
import { reviewDepth } from "../lib/live";
import { rank } from "../lib/rank";
import { verdictSentence } from "../lib/verdict-copy";
import type { Product,ThemeStat } from "../lib/rates";
import type { CompositionEvent } from "../lib/ui-composition";

vi.mock("../lib/spend",async original => ({ ...await original<typeof import("../lib/spend")>(),
  saveJson:async () => {},
}));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("denies third searches per visitor, enforces the global ceiling, and rolls over at UTC midnight",() => {
  const date = "2026-12-18";
  const empty = { date,total:0,visitors:{} };
  const one = admitSearch(empty,"a",3,date);
  const two = admitSearch(one,"a",3,date);
  expect(() => admitSearch(two,"a",3,date)).toThrow("two fresh searches");
  const full = admitSearch(two,"b",3,date);
  expect(() => admitSearch(full,"c",3,date)).toThrow("Today’s fresh searches");
  expect(admitSearch(full,"a",3,"2026-12-19")).toMatchObject({ total:1,visitors:{ a:1 } });
});

it("switches depth at the funded wallet threshold and when a full read cannot be covered",() => {
  expect(reviewDepth(350_001,123_000)).toBe(40);
  expect(reviewDepth(350_000,123_000)).toBe(20);
  expect(reviewDepth(360_000,400_000)).toBe(20);
});

it("composes an actionable kitchen clarification through OpenUI with no Monid calls",async () => {
  vi.stubEnv("GEMINI_API_KEY","");
  const fetcher = vi.fn();
  vi.stubGlobal("fetch",fetcher);
  const reply = await POST(new Request("http://localhost/api/chat",{ method:"POST",body:JSON.stringify({ design:4,
    messages:[{ role:"user",content:"Something for my kitchen" }] }) }));
  const events: CompositionEvent[] = (await reply.text()).trim().split("\n").map(line => JSON.parse(line));
  const prompt = events.find(event => event.type === "clarify");
  expect(prompt?.choices).toEqual([{ category:"air fryer",instant:true },{ category:"portable blender",instant:true },{ category:"robot vacuums",instant:true }]);
  const lang = events.find(event => event.type === "delta")?.text ?? "";
  expect(lang).toContain("Clarify()");
  expect(createParser(v4Library.toJSONSchema(),"Workspace").parse(lang).meta.errors).toEqual([]);
  expect(fetcher).not.toHaveBeenCalled();
});

it("states the locally computed failure ratio and price difference, then explains a thin wait",() => {
  const product = (asin:string,title:string,priceUsd:number,role:Product["role"]):Product => ({ asin,title,priceUsd,role,url:"",ratingHistogram:null,stars:4,ratingsTotal:100 });
  const products = [product("a","Trail Buds",18,"chosen"),product("b","Swift Buds",24,"alternative")];
  const stat = (asin:string, ratePer100:number, thin=false): ThemeStat => ({ asin,themeId:"charging",mentions:1,criticalSampled:thin ? 20 : 40,criticalShare:.2,ratePer100,quoteIds:[],thin });
  const themes = [{ id:"charging",label:"Charging failures",description:"Would not charge" }];
  const rows = [stat("a",3),stat("b",1)];
  expect(verdictSentence(rank(products,rows,{}),products,rows,themes,{})).toBe("Switch to Swift Buds: about 3× fewer reports of charging failures than Trail Buds, for $6.00 more.");
  const thin = [rows[0],stat("b",1,true)];
  expect(verdictSentence(rank(products,thin,{}),products,thin,themes,{})).toBe("Wait: Only 20 critical reviews support the leading option.");
});
