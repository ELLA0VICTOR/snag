import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import type { CompositionEvent } from "../lib/ui-composition";

const root = process.env.SNAG_V4_URL ?? "http://127.0.0.1:3433";
const folder = "data/proof/design-v4";
const failure = await readFile(folder + "/forced-flash.ndjson","utf8");
const log = JSON.parse(await readFile(folder + "/flow-lite.json","utf8"));
const live = log.events.find((row: { phase: string; entries?: CompositionEvent[] }) => row.phase === "approved evidence" && row.entries?.some(event => event.type === "done"));
const browser = await chromium.launch({ channel:"msedge",headless:true });
try {
  const revealPage = await browser.newPage({ viewport:{ width:1440,height:900 }, reducedMotion:"no-preference" });
  await revealPage.goto(root+"/");
  await revealPage.waitForFunction(() => Boolean(document.querySelector("[data-search-hint]")?.textContent));
  const reveal = revealPage.locator("#how [data-scroll-reveal]").first();
  const revealSamples = await reveal.evaluate(async node => {
    const offscreen = Number(getComputedStyle(node).opacity);
    node.scrollIntoView({ block:"center" });
    const start = performance.now();
    const samples = [{ ms:0, opacity:Number(getComputedStyle(node).opacity) }];
    for (const wait of [80,300,950]) {
      await new Promise(resolve => setTimeout(resolve,wait));
      samples.push({ ms:Math.round(performance.now()-start), opacity:Number(getComputedStyle(node).opacity) });
    }
    return { offscreen, samples };
  });
  assert.ok(revealSamples.offscreen <= .001);
  assert.ok(revealSamples.samples[1].opacity <= .001);
  assert.ok(revealSamples.samples.slice(2).some(sample => sample.opacity > .001));
  assert.ok(revealSamples.samples[3].opacity > .99);
  const hint = revealPage.locator("[data-search-hint]").first();
  for (const text of ["Best air fryer under $100 that won't fall apart","Best air fryer under $100","A quiet blender for early mornings"]) {
    await revealPage.waitForFunction(value => document.querySelector("[data-search-hint]")?.textContent === value,text,{ timeout:10000 });
  }
  await revealPage.locator("[data-search-input]").first().fill("Keep my own question");
  await hint.waitFor({ state:"hidden" });
  assert.equal(await revealPage.locator("[data-search-input]").first().inputValue(),"Keep my own question");
  const dial = revealPage.locator("#how [role=group]");
  const boardAt = async (amount: number) => {
    await dial.evaluate((board,progress) => {
      const stage = board.parentElement!;
      const rect = stage.getBoundingClientRect();
      scrollTo(0, scrollY + rect.top - innerHeight + progress * (rect.height + innerHeight) / 2);
    },amount);
    await revealPage.waitForTimeout(650);
    return dial.evaluate(board => ({
      tilt: getComputedStyle(board).getPropertyValue("--tilt"),
      lifts: [...board.querySelectorAll("button")].map(tile => Number.parseFloat(getComputedStyle(tile).getPropertyValue("--entry-lift")) || 0),
    }));
  };
  const earlyBoard = await boardAt(.28);
  const lateBoard = await boardAt(.68);
  await revealPage.screenshot({ path:folder + "/board-scroll-ripple-1440.png", animations:"disabled" });
  const settledBoard = await boardAt(1.05);
  assert.ok(Math.max(...earlyBoard.lifts) > 10 && Math.max(...lateBoard.lifts) > 10);
  assert.notEqual(earlyBoard.lifts.indexOf(Math.max(...earlyBoard.lifts)),lateBoard.lifts.indexOf(Math.max(...lateBoard.lifts)));
  assert.ok(Math.max(...settledBoard.lifts) < 1);
  await revealPage.close();
  const page = await browser.newPage({ viewport:{ width:1440,height:900 }, reducedMotion:"reduce", permissions:["clipboard-read","clipboard-write"] });
  const screen = (name: string) => page.screenshot({ path:folder + "/" + name + ".png", animations:"disabled" });
  const paths: string[] = [];
  page.on("request",request => paths.push(new URL(request.url()).pathname));
  await page.goto(root+"/");
  assert.equal(await page.locator("#how [data-scroll-reveal]").first().evaluate(node => getComputedStyle(node).opacity),"1");
  assert.equal(await page.locator("#how [role=group]").evaluate(node => getComputedStyle(node).transform),"none");
  const tile = page.locator('#how [data-theme="awkward-controls"]');
  await tile.focus();
  assert.equal(await tile.evaluate(el => el === document.activeElement),true);
  await page.keyboard.press("Enter");
  assert.equal(await tile.getAttribute("aria-pressed"),"true");
  await page.keyboard.press("Space");
  assert.equal(await tile.getAttribute("data-pref"),"dontcare");
  await screen("keyboard-board-1440");
  await page.goto(root + "/app?s=clear&q=Best+air+fryer");
  await page.keyboard.press("/");
  assert.equal(await page.locator("[data-search-input]").evaluate(el => el === document.activeElement),true);
  await page.context().setOffline(true);
  const preToggle = paths.length;
  const toggle = page.getByRole("group",{ name:"Awkward controls preference", exact:true }).getByRole("button",{ name:"Deal-breaker", exact:true });
  await toggle.focus();
  await page.keyboard.press("Enter");
  assert.equal(await toggle.getAttribute("aria-pressed"),"true");
  const row = page.getByTestId("ranked-products").locator("[data-product]").first();
  await row.waitFor();
  assert.equal(await row.getAttribute("data-product"),"B0CSZ7WBYW");
  assert.equal(await row.evaluate(el => el.getAnimations().filter(item => item.playState === "running").length),0);
  assert.deepEqual(paths.slice(preToggle).filter(path => path.startsWith("/api/")),[]);
  await page.context().setOffline(false);
  await page.getByRole("button",{ name:"Copy link" }).click();
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  assert.match(shared,/p=awkward-controls%3Adealbreaker/);
  await page.goto(shared);
  assert.equal(await row.getAttribute("data-product"),"B0CSZ7WBYW");
  await row.hover();
  await screen("rank-hover-shared-1440");
  await page.locator('[data-component="ProblemMatrix"] button').first().click();
  await page.locator("#drawer-title").waitFor();
  await page.bringToFront();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state:"hidden" });

  for (const name of ["flash-error","flash-parity","lite-parity"]) {
    await page.unroute("**/api/chat");
    await page.route("**/api/chat",route => {
      const body = name === "flash-error" ? failure : live.entries.map((event: CompositionEvent) =>
        JSON.stringify(event.type === "done" ? { ...event, usage:{ ...event.usage, model:name === "flash-parity" ? "gemini-3.8-flash" : "gemini-3.5-flash-lite" } } : event)).join("\n")+"\n";
      return route.fulfill({ headers:{ "Content-Type":"application/x-ndjson","X-Snag-Session":"demo-airfryer-axesso" }, body });
    });
    await page.goto(root+"/app?s=clear");
    await page.getByRole("textbox",{ name:"What are you shopping for?" }).fill("How should I choose?");
    await page.getByRole("button",{ name:"Snag it" }).click();
    if (name === "flash-error") await page.getByTestId("snag-stream").getByRole("alert").waitFor();
    else await page.getByText("See what the model wrote").waitFor();
    await screen(name+"-1440");
  }
  await writeFile(folder+"/details-proof.json",JSON.stringify({ keyboardTile:true, slashFocus:true, escapeClosed:true,
    reducedMotionInstant:true, localToggleRequests:0, sharedOrderRestored:true, revealSamples, placeholderLoop:true, typedInputPreserved:true,
    boardRipple: { earlyBoard, lateBoard, settledBoard },
    actualFlashStatus:"429", layoutParity:"browser replay of the identical allowed Lang with both model identifiers" },null,2)+"\n");
} finally { await browser.close(); }
