import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright-core";

const folder = "data/proof/design-v4/reference";
const file = pathToFileURL(resolve("index.html")).href;
const browser = await chromium.launch({ channel: "msedge", headless: true });
await mkdir(folder, { recursive: true });
try {
  for (const [width, height] of [[1920, 1080], [1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const shot = (state: string) => page.screenshot({ path: folder + "/" + state + "-" + width + ".png", animations: "disabled" });
    const section = async (selector: string, state: string) => {
      await page.locator(selector).evaluate(el => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(1000);
      await shot(state);
    };
    await page.goto(file + "#/");
    await page.waitForTimeout(1300);
    await shot("hero");
    await section("#stage", "board");
    await page.locator("#tiles button").first().click();
    await section("#mini", "board-dealbreaker");
    for (let position = 0; position < 6500; position += 380) {
      await page.evaluate(y => window.scrollTo(0, y), position);
      await page.waitForTimeout(60);
    }
    const top = await page.locator("#why").evaluate(el => el.getBoundingClientRect().top + scrollY + el.clientHeight * .3);
    await page.evaluate(y => window.scrollTo(0,y),top);
    await page.waitForTimeout(500);
    await shot("scroll-lit");
    for (const [selector, name] of [["#stat", "stat"], [".cards2", "evidence"], [".cta", "cta"]]) await section(selector,name);
    await page.locator('a[href="#/app"]').first().click();
    await page.waitForTimeout(650);
    await shot("empty");
    for (let example = 0; example < 3; example++) {
      await page.locator("#eList button").nth(example).click();
      const cancel = page.getByRole("button", { name: "Cancel", exact: true });
      await cancel.waitFor();
      if (!example) await shot("cost-plan");
      await cancel.click();
    }
    await page.getByRole("link", { name: "About Snag" }).click();
    await page.locator("[data-demo]").first().click();
    await page.waitForTimeout(7000);
    await shot("watch-demo");
    for (const state of ["thin", "blocked", "error"]) {
      await page.goto(file + "#/app?q=test&s=" + state);
      await page.waitForTimeout(1350);
      const button = page.getByRole("button", { name: /read the reviews/i });
      if (await button.count()) await button.click();
      await page.waitForTimeout(state === "error" ? 5500 : 8500);
      await shot(state);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
