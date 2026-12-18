import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import { saveJson } from "../lib/spend";

const base = process.env.SNAG_JUDGE_URL;
assert.ok(base,"Set SNAG_JUDGE_URL to the target under test");
const out = "data/proof/final-upgrade";
const prefix = new URL(base).hostname === "127.0.0.1" ? "local" : "live";
const browser = await chromium.launch({ channel:"msedge", headless:true });
const screenshots: { name:string; width:number; path:string; warnings:string[] }[] = [];
await mkdir(out,{ recursive:true });

async function proof(name: string, width: number, action: (page: Page) => Promise<void>) {
  const page = await browser.newPage({ viewport:{ width,height:width === 390 ? 844 : 900 },reducedMotion:"reduce" });
  const warnings: string[] = [];
  page.on("pageerror",error => warnings.push(error.name + ": " + error.message));
  page.on("console",message => { if (["error","warning"].includes(message.type())) warnings.push(message.text()); });
  try {
    await action(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),name + " page overflow");
    const path = `${prefix}-${name}-${width}.png`;
    await page.screenshot({ path:`${out}/${path}` });
    screenshots.push({name,width,path,warnings});
  } finally { await page.close(); }
}

try {
  for (const width of [1440,390]) {
    for (const [name,sid] of [["saved-airfryer","demo-airfryer-axesso"],["saved-running-shoes","demo-running-shoes-lean"]]) {
      await proof(name,width,async page => {
        await page.goto(base + "/app?sid=" + sid);
        await page.getByTestId("verdict-sentence").waitFor();
        const rank = page.getByTestId("ranked-products");
        assert.equal(await rank.locator("[data-product]").count(),3);
        assert.equal(await page.getByText(/Only .* bad reviews to go on/).count(),0);
        const calls: string[] = [];
        page.on("request",request => { if (new URL(request.url()).pathname === "/api/chat") calls.push(request.url()); });
        if (name === "saved-airfryer") {
          const group = page.getByRole("group",{ name:"Awkward controls preference" });
          await group.getByRole("button",{ name:"Annoying" }).focus();
          await page.keyboard.press("ArrowRight");
          assert.equal(await group.getByRole("button",{ name:"Deal-breaker" }).getAttribute("aria-pressed"),"true");
          assert.equal(await rank.locator("[data-product]").first().getAttribute("data-product"),"B0CSZ7WBYW");
          await group.getByRole("button",{ name:"Deal-breaker" }).press("ArrowLeft");
        }
        const row = rank.locator("[data-product]").first();
        await row.focus();
        await page.keyboard.press("Enter");
        await page.getByRole("dialog").locator("blockquote").first().waitFor();
        await page.keyboard.press("Escape");
        await page.getByRole("dialog").waitFor({ state:"hidden" });
        assert.equal(await row.evaluate(el => el === document.activeElement),true);
        assert.equal(calls.length,0);
        await page.locator('[data-component="Verdict"]').evaluate(el => el.scrollIntoView({block:"start",behavior:"instant"}));
      });
    }
    await proof("clarify",width,async page => {
      await page.goto(base + "/app?q=Something+for+my+kitchen");
      await page.getByRole("heading",{name:"What kind of product are you looking for?"}).waitFor();
      assert.equal(await page.getByText("Instant results",{exact:true}).count(),3);
    });
    if (process.env.SNAG_PROOF_PREVIEW === "1") {
      await proof("saved-link",width,async page => {
        await page.goto(base + "/app?q=" + encodeURIComponent("https://www.amazon.com/dp/B0C33CHG99"));
        await page.getByTestId("verdict-sentence").waitFor();
        assert.equal(await page.getByTestId("ranked-products").locator("[data-product]").count(),1);
      });
      await proof("fresh-paused",width,async page => {
        await page.goto(base + "/app?q=air+fryer+under+%24100");
        await page.getByText("Fresh review reads are paused.").waitFor();
        await page.getByTestId("verdict-sentence").waitFor();
      });
    }
    if (process.env.SNAG_PROOF_LINK_SESSION) {
      await proof("pasted-link",width,async page => {
        await page.goto((process.env.SNAG_PROOF_LINK_URL || base) + "/app?sid=" + process.env.SNAG_PROOF_LINK_SESSION);
        await page.getByTestId("verdict-sentence").waitFor();
        assert.equal(await page.getByTestId("ranked-products").locator("[data-product]").count(),1);
      });
    }
    if (process.env.SNAG_PROOF_LIMIT === "1") {
      await proof("limit",width,async page => {
        await page.goto(base + "/app?q=running+shoes");
        await page.getByText(/Today’s fresh searches have been used|used today’s two fresh searches/).waitFor();
        await page.getByTestId("verdict-sentence").waitFor();
      });
    }
    if (process.env.SNAG_PROOF_FRESH_GUARD_URL) {
      await proof("fresh-budget",width,async page => {
        await page.goto(process.env.SNAG_PROOF_FRESH_GUARD_URL + "/app?q=air+fryer+under+%24100");
        await page.getByText(/spend guard refused|keeping the \$0\.15 reserve/).waitFor();
        await page.getByTestId("verdict-sentence").waitFor();
      });
    }
  }
} finally {
  await browser.close();
  await saveJson(`${out}/${prefix}-browser.json`,screenshots);
}
