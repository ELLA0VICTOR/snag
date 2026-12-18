import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { readLiveSession } from "../lib/live";
import { dollars,readSpend,saveJson,spendTotals } from "../lib/spend";
import type { CompositionEvent,CompositionUsage } from "../lib/ui-composition";

const proof = "data/proof/hardening";
const mode = process.argv[2];
assert.ok(mode === "live" || mode === "edges","Use live or edges mode");
const live = mode === "live";
const base = process.env.SNAG_HARDENING_URL;
assert.ok(base && new URL(base).hostname === "127.0.0.1","Set the localhost proof URL");
const allQuestions = live ? ["robot vacuum under $300", "electric toothbrush", "portable blender", "office chair under $200", "kids tablet", "running shoes"] :
  ["https://www.amazon.com/dp/B0C33CHG99", "something for my kitchen", "Which air fryer should I buy?"];
const names = live ? ["robot-vacuums","electric-toothbrush","portable-blender","office-chair","kids-tablet","running-shoes"] :
  ["saved-link","vague","no-budget"];
const browser = await chromium.launch({ channel:"msedge",headless:true });
const selected = process.argv[3];
const filename = `${proof}/${mode}${selected ? `-${selected}-retry` : ""}-browser.json`;
const rows: unknown[] = [];
await mkdir(proof,{ recursive:true });
try {
  for (const [index,question] of allQuestions.entries()) {
    const name = names[index];
    if (selected && selected !== name) continue;
    const page = await browser.newPage({ viewport:{ width:1440,height:900 },reducedMotion:"reduce" });
    const calls: CompositionUsage[] = [];
    const waits: Promise<void>[] = [];
    page.on("response",response => {
      if (new URL(response.url()).pathname !== "/api/chat") return;
      waits.push(response.text().then(body => {
        const done = body.trim().split("\n").map(line => JSON.parse(line) as CompositionEvent).find(event => event.type === "done");
        if (done?.type === "done") calls.push(done.usage);
      }).catch(() => {}));
    });
    try {
      const previous = spendTotals(await readSpend()).actual;
      const started = performance.now();
      await page.goto(`${base}/app?q=${encodeURIComponent(question)}`);
      const plan = page.locator('[data-component="CostPlan"]');
      const verdict = page.locator('[data-component="Verdict"]');
      const savedNotice = page.getByText(/Showing saved results from|No close saved comparison for this question/);
      await plan.or(savedNotice).first().waitFor({ timeout:120_000 });
      const firstScreenMs = Math.round(performance.now() - started);
      const initial = await page.getByTestId("snag-stream").innerText();
      let liveSid: string | undefined;
      if (await plan.count()) {
        assert.ok(live,"An edge case must not request a paid fetch");
        assert.match(initial,/Up to 20 critical reviews per product/);
        const during = page.waitForResponse(response => /\/evidence$/.test(new URL(response.url()).pathname));
        await page.getByRole("button",{ name:"Read the reviews",exact:true }).click();
        liveSid = new URL((await during).url()).pathname.split("/")[3];
      }
      const outcome = verdict.or(page.getByText("No close saved comparison for this question.")).first();
      await outcome.waitFor({ timeout:12 * 60_000 });
      if (await verdict.count()) await verdict.evaluate(element => element.scrollIntoView({ block:"center",behavior:"instant" }));
      await page.screenshot({ path:`${proof}/${name}.png`,animations:"disabled" });
      await Promise.all(waits);
      const session = liveSid ? await readLiveSession(liveSid) : undefined;
      const spent = spendTotals(await readSpend()).actual - previous;
      if (!live) assert.equal(spent,0);
      const rankings = await page.locator('[data-testid="ranked-products"] [data-product]').evaluateAll(nodes => nodes.map(node => node.getAttribute("data-product")));
      rows.push({ question, firstScreenMs, totalMs:Math.round(performance.now()-started),
        screen:await outcome.innerText(), notice:await savedNotice.allTextContents(), calls, spent:dollars(spent), rankings,
        sid:liveSid, stage:session?.stage, sourceError:session?.error, products:session?.products ?? [],
        reviewCounts:session?.products.map(product => Object.values(session.reviews).filter(review => review.asin === product.asin).length),
        gemini:session?.gemini, receipts:session?.receipts, screenshot:`${name}.png` });
      if (session?.stage === "ready") {
        const { sid:_sid, stage:_stage, reviewTool:_reviewTool, passes:_passes, activeRun:_activeRun, error:_error, halted:_halted, gemini:_gemini, reviewLimit:_reviewLimit, createdAt, ...portable } = session;
        await saveJson(`data/sessions/demo-${name}-lean.json`,{ ...portable, sid:`demo-${name}-lean`, recordedAt:createdAt });
      }
      console.log(`${name} · first screen ${firstScreenMs} ms · Monid $${dollars(spent).toFixed(4)} · ${session?.stage ?? "saved screen"}`);
    } catch (error) {
      rows.push({ question, error:error instanceof Error ? error.message.split("\n")[0] : "Browser check failed" });
      await page.screenshot({ path:`${proof}/${name}-error.png`,animations:"disabled" }).catch(() => {});
      throw error;
    } finally {
      await saveJson(filename,rows);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
