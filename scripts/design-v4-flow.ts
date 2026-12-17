import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import { exampleQuestion } from "../lib/presentation";
import type { CompositionEvent } from "../lib/ui-composition";

const base = process.env.SNAG_V4_URL ?? "http://127.0.0.1:3431";
const mode = process.argv[2] ?? "lite";
const folder = process.env.SNAG_V4_PROOF_DIR ?? "data/proof/design-v4";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const events: unknown[] = [];
const requests: { path: string; phase: string; method: string; question?: string }[] = [];
const phases = new WeakMap<object,string>();
let phase = "landing";
await mkdir(folder,{ recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  page.on("request", request => {
    phases.set(request,phase);
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/")) requests.push({ phase, path, method: request.method(),
      question: path === "/api/chat" ? request.postDataJSON()?.messages?.at(-1)?.content : undefined });
  });
  page.on("response", async response => {
    if (!response.url().endsWith("/api/chat")) return;
    try {
      const lines = (await response.text()).trim().split("\n").map(line => JSON.parse(line) as CompositionEvent);
      events.push({ phase: phases.get(response.request()) ?? phase, status: response.status(), entries: lines });
    } catch {}
  });
  const component = (name: string) => page.locator('[data-component="' + name + '"]').first();
  const shot = (name: string) => page.screenshot({ path: folder + "/" + name + ".png", animations: "disabled" });
  const outcome = async (name: string) => {
    const error = page.getByTestId("snag-stream").getByRole("alert");
    await component(name).or(error).waitFor({ timeout: 240_000 });
    if (await component(name).count() === 0) throw new Error(await error.innerText());
  };
  if (mode === "flash") {
    phase = "forced Flash";
    await page.goto(base + "/app?s=clear");
    await ask(page,"How should I choose between these products?");
    try {
      await outcome("Verdict");
      await page.getByText("See what the model wrote").click();
    } finally { await shot("flash-results-1440"); }
  } else {
    await page.goto(base);
    assert.equal(await component("Verdict").count(),0);
    await page.getByRole("textbox",{ name: "What are you shopping for?" }).fill(exampleQuestion);
    phase = "hero hand-off";
    await page.getByRole("button",{ name: "Snag it" }).click();
    await page.waitForURL(url => url.pathname === "/app" && url.searchParams.get("q") === exampleQuestion);
    await outcome("CostPlan");
    assert.equal(requests.filter(item => item.path.endsWith("/evidence")).length,0);
    await shot("gemini-cost-plan-1440");
    phase = "reload";
    await page.reload();
    await outcome("CostPlan");
    phase = "approved evidence";
    await page.getByRole("button",{ name: "Read the reviews" }).click();
    await outcome("Verdict");
    const measured = await page.evaluate(() => performance.getEntriesByName("snag-layout-to-render").map(entry => entry.duration));
    events.push({ phase, renderedMs: measured });
    await shot("flash-lite-results-1440");
    await page.getByText("See what the model wrote").click();
    await page.getByRole("heading",{ name:"What the model wrote" }).waitFor();
    assert.match(await page.locator("dialog code").first().innerText(), /Workspace.*Verdict/);
    await shot("model-wrote-results-1440");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    const order = () => page.getByTestId("ranked-products").locator("[data-product]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-product")));
    const before = await order();
    phase = "offline toggle";
    await page.context().setOffline(true);
    await page.getByRole("group",{ name: "Awkward controls preference", exact: true }).getByRole("button",{ name: "Deal-breaker", exact: true }).click();
    await page.waitForFunction(asin => document.querySelector('[data-testid="ranked-products"] [data-product]')?.getAttribute("data-product") !== asin,before[0]);
    const after = await order();
    events.push({ phase, before, after, url: page.url() });
    assert.equal(after[0],"B0CSZ7WBYW");
    assert.equal(requests.filter(item => item.phase === phase).length,0);
    const shared = page.url();
    await page.context().setOffline(false);
    phase = "share reopened";
    await page.goto(shared);
    await outcome("CostPlan");
    await page.getByRole("button",{ name: "Read the reviews" }).click();
    await outcome("Verdict");
    assert.deepEqual(await order(),after);
    const query = new URL(page.url()).searchParams.get("q");
    for (const [question,name] of [["Which is quietest?","ThemeFocus"],["Show me the worst reviews","QuoteWall"],["Will the Ninja last?","ProductDossier"]]) {
      phase = name;
      await ask(page,question);
      await outcome(name);
      await page.getByText("See what the model wrote",{ exact:true }).or(page.getByTestId("snag-stream").getByRole("alert")).waitFor({ timeout: 120_000 });
      assert.ok(await component(name).count(), question + " rendered " + await page.locator("[data-component]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-component")).join(", ")));
      assert.equal(await component("RankBoard").count(),0);
      assert.match(await component(name).innerText(), /No new reads, \$0\.0000/);
      assert.equal(new URL(page.url()).searchParams.get("q"),query);
      for (const [width,height] of [[1440,900],[1920,1080],[390,844]]) {
        await page.setViewportSize({ width,height });
        await component(name).evaluate(element => element.scrollIntoView({ block: "center", behavior: "instant" }));
        await shot(name + "-" + width);
      }
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByText("See what the model wrote").click();
      await page.getByRole("heading",{ name:"What the model wrote" }).waitFor();
      assert.match(await page.locator("dialog code").first().innerText(),new RegExp(name));
      await shot("model-wrote-" + name + "-1440");
      await page.getByRole("button",{ name:"Close drawer" }).click();
      await page.getByRole("dialog").waitFor({ state:"hidden" });
    }
    phase = "recent reopened";
    await page.getByRole("button",{ name: "New search", exact: true }).click();
    await page.getByRole("heading",{ name:"Recent searches" }).waitFor();
    await page.locator("section > div").filter({ has: page.getByRole("heading",{ name:"Recent searches" }) }).first().getByRole("button").first().click();
    await outcome("Verdict");
    assert.equal(requests.filter(item => item.phase === phase).length,0);
    await page.getByRole("link",{ name: "Snag home" }).click();
    await page.waitForURL(base + "/");
    assert.equal(await component("Verdict").count(),0);
  }
} finally {
  await writeFile(folder + "/flow-" + mode + ".json",JSON.stringify({ requests,events,chatDuringToggle:requests.filter(request => request.phase === "offline toggle" && request.path === "/api/chat").length },null,2)+"\n");
  await browser.close();
}

async function ask(page: Page, question: string) {
  const input = page.getByRole("textbox",{ name:"What are you shopping for?" });
  await input.fill(question);
  await input.press("Enter");
}
