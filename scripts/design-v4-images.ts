import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "playwright-core";

const root = process.env.SNAG_V4_URL ?? "http://127.0.0.1:3431";
const reference = pathToFileURL(resolve("index.html")).href;
const proof = "data/proof/design-v4";
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--disable-background-networking"] });
const kind = process.argv[2] ?? "snag";
const notes: unknown[] = [];
await mkdir(proof + "/" + kind, { recursive: true });
try {
  await Promise.all([[1920,1080],[1440,900],[390,844]].map(async ([width,height]) => {
    const page = await browser.newPage({ viewport: { width,height } });
    const shot = (name: string) => page.screenshot({ path: proof + "/" + kind + "/" + name + "-" + width + ".png", animations: "disabled" });
    const frame = async (selector: string, name: string, block: ScrollLogicalPosition = "center") => {
      const node = page.locator(selector).first();
      await node.waitFor();
      await node.evaluate((el,placement) => el.scrollIntoView({ block: placement }),block);
      await page.waitForTimeout(1100);
      await shot(name);
    };
    try {
      if (kind === "reference") {
        await page.goto(reference + "#/app?q=Best%20air%20fryer");
        await page.getByRole("button",{ name:"Read the reviews" }).click();
        await page.waitForSelector(".rd");
        await frame(".rd","progress");
        await page.waitForSelector("#vd");
        await frame("#vd","results");
        await frame("#mx","matrix");
        await page.locator("#mx .cell").first().click();
        await page.waitForTimeout(800); await shot("drawer");
        await page.keyboard.press("Escape");
        for (const [key,name] of [["quiet","ThemeFocus"],["worst","QuoteWall"],["last","ProductDossier"]]) {
          await page.locator('[data-up="' + key + '"]').click();
          await frame(".cmp:has-text('OpenUI · " + name + "')",name);
        }
        await page.locator("#pi button").filter({ hasText: /deal.breaker/i }).first().click().catch(() => null);
        await frame("#board","results-dealbreaker");
        await page.goto(reference + "#/app?q=test&s=error");
        await page.getByRole("button",{ name:"Read the reviews" }).click();
        await frame(".rd.err","progress-error");
        return;
      }
      const requests: string[] = [];
      page.on("request",request => requests.push(request.url()));
      await page.goto(root + "/");
      await page.waitForTimeout(1450);
      await shot("hero");
      await frame("#how [role=group]","board");
      const before = requests.length;
      const landingBefore = await page.locator("#live-ranking [data-product]").first().getAttribute("data-product");
      await page.locator('#how [data-theme="awkward-controls"]').click();
      await frame("#live-ranking","board-dealbreaker");
      assert.notEqual(await page.locator("#live-ranking [data-product]").first().getAttribute("data-product"),landingBefore);
      assert.equal(requests.length,before,"landing board should not fetch");
      const top = await page.locator("#why").evaluate(el => el.getBoundingClientRect().top + scrollY + el.clientHeight * .31);
      await page.evaluate(y => scrollTo(0,y),top); await page.waitForTimeout(700); await shot("scroll-lit");
      for (const [selector,name] of [["#stat","stat"],["#proof article","evidence"],["#open","cta"]]) await frame(selector,name);
      await page.goto(root + "/app");
      await page.waitForTimeout(650); await shot("empty");
      for (const [variant,name,component] of [["plan","cost-plan","CostPlan"],["progress","progress","ReadingProgress"],["error","progress-error","ReadingProgress"]]) {
        await page.goto(root + "/app?s=" + variant + "&q=Best+air+fryer+under+%24100");
        await frame('[data-component="' + component + '"]',name);
      }
      await page.goto(root + "/app?s=clear");
      await frame('[data-component="Verdict"]',"results");
      await frame('[data-component="ProblemMatrix"]',"matrix");
      await page.locator('[data-component="ProblemMatrix"] button').first().click();
      await page.getByRole("heading",{ name:"Stops working" }).or(page.locator("#drawer-title")).first().waitFor();
      await page.waitForTimeout(750); await shot("drawer");
      await page.getByRole("button",{ name:"Close drawer" }).click();
      await page.getByRole("dialog").waitFor({ state:"hidden" });
      const atToggle = requests.length;
      await page.getByRole("group",{ name:"Awkward controls preference", exact:true }).getByRole("button",{ name:"Deal-breaker",exact:true }).click();
      await page.getByTestId("ranked-products").locator("[data-product]").first().waitFor();
      await frame('[data-component="RankBoard"]',"results-dealbreaker");
      assert.equal(requests.filter((url,index) => index >= atToggle && url.includes("/api/chat")).length,0);
      for (const [variant,name] of [["thin","thin"],["blocked","blocked"],["close","close"],["single","single"]]) {
        await page.goto(root + "/app?s=" + variant);
        await frame('[data-component="' + (variant === "thin" ? "RankBoard" : "Verdict") + '"]',name);
      }
      if (width === 1440) {
        const sid = process.env.SNAG_V4_LIVE ?? "live-67738fac-f818-4fea-ab6d-bfcf5ca91e85";
        await page.goto(root + "/app?sid=" + sid);
        await frame('[data-component="RankBoard"]',"checkpoint-d-live");
        assert.ok((await page.locator('[data-component="RankBoard"]').innerText()).includes("TOZO"));
      }
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.equal(fits,true,"horizontal page overflow at " + width);
      notes.push({ width,height, landingNetwork:0, chatDuringToggle:0, fits });
    } finally { await page.close(); }
  }));
} finally {
  if (kind === "snag") await writeFile(proof + "/visual-network-log.json",JSON.stringify(notes,null,2)+"\n");
  await browser.close();
}
