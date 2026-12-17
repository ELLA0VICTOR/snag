import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "playwright-core";
import type { CompositionEvent } from "../lib/ui-composition";

const root = process.env.SNAG_V4_URL ?? "http://127.0.0.1:3431";
const reference = pathToFileURL(resolve("index.html")).href;
const proof = process.env.SNAG_V4_PROOF_DIR ?? "data/proof/design-v4";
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
      await page.waitForTimeout(500);
      await node.evaluate((el,placement) => el.scrollIntoView({ block: placement, behavior: "instant" }),block);
      await page.waitForTimeout(1200);
      await shot(name);
    };
    try {
      if (kind === "reference") {
        const question = "Best%20air%20fryer%20under%20%24100";
        await page.goto(reference + "#/");
        await page.waitForTimeout(1450);
        await shot("hero");
        await frame("#stage","board");
        await page.locator('#tiles [data-t="awkward-controls"]').click();
        await page.mouse.move(0,0);
        await frame("#mini","board-dealbreaker");
        const top = await page.locator("#why").evaluate(el => el.getBoundingClientRect().top + scrollY + el.clientHeight * .31);
        await page.evaluate(y => scrollTo(0,y),top);
        await page.waitForTimeout(700);
        await shot("scroll-lit");
        for (const [selector,name] of [["#stat","stat"],[".cards2 article","evidence"],[".cta","cta"]]) await frame(selector,name);
        await page.goto(reference + "#/app");
        await page.waitForTimeout(650);
        await shot("empty");
        await page.goto(reference + "#/app?q=" + question);
        await frame("#plan","cost-plan");
        await page.getByRole("button",{ name:"Read the reviews" }).click();
        await page.locator(".rd").first().evaluate(el => el.parentElement?.scrollIntoView({ block:"center", behavior:"instant" }));
        await page.waitForTimeout(420);
        await shot("progress");
        await page.waitForSelector("#vd");
        await frame("#vd","results");
        await frame("#mx","matrix");
        await page.locator('#mx .cell[data-t="awkward-controls"][data-i="0"]').click();
        await page.waitForTimeout(800); await shot("drawer");
        await page.locator("#drawer button").first().click();
        await page.waitForTimeout(480);
        for (const [key,name] of [["quiet","ThemeFocus"],["worst","QuoteWall"],["last","ProductDossier"]]) {
          await page.locator('[data-up="' + key + '"]').click();
          await frame(".cmp:has-text('OpenUI · " + name + "')",name);
        }
        await page.locator('.pi[data-t="awkward-controls"] [data-v="dealbreaker"]').click();
        await frame("#board","results-dealbreaker");
        for (const [scenario,selector,name] of [["thin","#board","thin"],["blocked","#vd","blocked"],["error",".rd.err","progress-error"]]) {
          await page.goto(reference + "?capture=" + scenario + "#/app?q=" + question + "&s=" + scenario);
          await page.getByRole("button",{ name:"Read the reviews" }).click();
          await frame(selector,name);
        }
        await page.goto(reference + "?capture=tour#/");
        await page.locator(".cta [data-demo]").click();
        await frame("#vd","watch-demo");
        return;
      }
      const requests: string[] = [];
      page.on("request",request => requests.push(request.url()));
      await page.goto(root + "/");
      await page.waitForTimeout(1450);
      await shot("hero");
      await frame("#how div:has(> [role=group])","board");
      const boardAngle = await page.locator("#how [role=group]").evaluate(el => {
        const style = getComputedStyle(el);
        const matrix = new DOMMatrixReadOnly(style.transform);
        return { x:Math.atan2(-matrix.m32,matrix.m33) * 180 / Math.PI, z:Math.atan2(-matrix.m21,matrix.m11) * 180 / Math.PI };
      });
      assert.ok(Math.abs(boardAngle.x - (width === 390 ? 38 : 54)) < 1);
      assert.ok(Math.abs(boardAngle.z - (width === 390 ? 0 : -45)) < 1);
      const before = requests.length;
      const landingBefore = await page.locator("#live-ranking [data-product]").first().getAttribute("data-product");
      await page.locator('#how [data-theme="awkward-controls"]').click();
      await page.mouse.move(0,0);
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
      await page.getByRole("button",{ name:/^Awkward controls, Cosori/ }).click();
      await page.locator("#drawer-title").waitFor();
      await page.waitForTimeout(750); await shot("drawer");
      const drawer = await page.getByRole("dialog").boundingBox();
      const drawerBody = await page.locator("[data-drawer-scroll]").boundingBox();
      const drawerFooter = await page.locator("[data-drawer-footer]").boundingBox();
      assert.ok(drawer && drawerBody && drawerFooter);
      assert.ok(drawerBody.height > 250);
      assert.ok(Math.abs(drawerFooter.y + drawerFooter.height - (drawer.y + drawer.height)) < 2);
      await page.getByText("Listing details",{ exact:true }).click();
      assert.match(await page.locator('[data-component="EvidenceDrawer"]').innerText(), /ASIN B0C33CHG99/);
      await page.getByRole("button",{ name:"Close drawer" }).click();
      await page.getByRole("dialog").waitFor({ state:"hidden" });
      const atToggle = requests.length;
      await page.getByRole("group",{ name:"Awkward controls preference", exact:true }).getByRole("button",{ name:"Deal-breaker",exact:true }).click();
      await page.getByTestId("ranked-products").locator("[data-product]").first().waitFor();
      await frame('[data-component="RankBoard"]',"results-dealbreaker");
      assert.equal(requests.filter((url,index) => index >= atToggle && url.includes("/api/chat")).length,0);
      for (const [variant,name] of [["thin","thin"],["blocked","blocked"]]) {
        await page.goto(root + "/app?s=" + variant);
        await frame('[data-component="' + (variant === "thin" ? "RankBoard" : "Verdict") + '"]',name);
      }
      await page.goto(root + "/");
      const [tourResponse] = await Promise.all([
        page.waitForResponse(response => new URL(response.url()).pathname === "/api/chat"),
        page.getByRole("link",{ name:"Watch the demo", exact:true }).click(),
      ]);
      await frame('[data-component="Verdict"]',"watch-demo");
      const tour = (await tourResponse.text()).trim().split("\n").map(line => JSON.parse(line) as CompositionEvent).at(-1);
      if (width === 1440) {
        const sid = process.env.SNAG_V4_LIVE ?? "live-67738fac-f818-4fea-ab6d-bfcf5ca91e85";
        await page.goto(root + "/app?sid=" + sid);
        await frame('[data-component="RankBoard"]',"checkpoint-d-live");
        const name = page.getByRole("link",{ name:"Wireless Earbuds, Rose Gold",exact:true }).first();
        await name.waitFor();
        assert.match(await name.getAttribute("title") ?? "", /Bluetooth 5\.4.*Rose Gold/);
        const main = await page.locator("main").innerText();
        assert.doesNotMatch(main,/\bB0[A-Z0-9]{8}\b/);
      }
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      assert.equal(fits,true,"horizontal page overflow at " + width);
      notes.push({ width,height, landingNetwork:0, chatDuringToggle:0, fits, boardAngle,drawer,drawerBody,drawerFooter,tour });
    } finally { await page.close(); }
  }));
} finally {
  if (kind === "snag") await writeFile(proof + "/visual-network-log.json",JSON.stringify(notes,null,2)+"\n");
  await browser.close();
}
