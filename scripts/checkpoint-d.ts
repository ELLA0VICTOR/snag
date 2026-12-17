import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium, type Page } from "playwright-core";
import type { CompositionEvent, CompositionUsage } from "../lib/ui-composition";

const root = process.env.SNAG_URL ?? "http://127.0.0.1:3422";
const folder = process.env.SNAG_PROOF_DIR ?? "data/proof/checkpoint-d";
const timeout = 1_200_000;
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--disable-background-networking"] });
const mode = process.argv[2] ?? "live";

async function ask(page: Page, question: string) {
  await page.getByRole("textbox", { name: "Ask a shopping question" }).fill(question);
  await page.getByRole("button", { name: "Ask" }).click();
  await page.getByRole("heading", { name: "The shortlist" }).or(page.locator(".error-banner")).waitFor({ timeout });
  assert.equal(await page.locator(".error-banner").count(), 0, await page.locator(".error-banner").allTextContents().then(x => x.join(" ")));
}

async function fetchBoard(page: Page, cached: boolean) {
  await page.getByRole("button", { name: cached ? "Fetch cached evidence" : "Fetch evidence" }).click();
  await page.getByTestId("top-pick").or(page.locator(".error-banner")).waitFor({ timeout });
  assert.equal(await page.locator(".error-banner").count(), 0, await page.locator(".error-banner").allTextContents().then(x => x.join(" ")));
}

try {
  if (mode === "fixtures") {
    for (const situation of ["clear", "close", "thin", "all_blocked", "single"]) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
      try {
        await page.goto(root + "/?fixture=" + situation);
        await ask(page, situation === "single" ? "https://www.amazon.com/dp/B0C33CHG99" : "Which air fryer under $100?");
        await fetchBoard(page, true);
        if (situation === "all_blocked") {
          await page.getByRole("radiogroup", { name: "Stops working preference" }).getByRole("radio", { name: "Dealbreaker" }).click();
        }
        await page.locator('[data-situation="' + situation + '"]').waitFor({ timeout: 15_000 });
        if (situation === "close") await page.getByText("Compare the leading products").click();
        if (situation === "clear") {
          await page.getByRole("button", { name: /[1-9].* per 100. View evidence/ }).first().click();
          const drawer = page.getByRole("dialog");
          await drawer.locator("blockquote").first().waitFor();
          assert.match(await drawer.innerText(), /Amazon Reviews Scraper \(Axesso\)/);
          await drawer.getByRole("button", { name: "Close evidence" }).click();
          await drawer.waitFor({ state: "hidden" });
        }
        if (situation === "thin") assert.match(await page.locator(".thin-note").innerText(), /20 labeled critical reviews/);
        if (situation === "all_blocked") assert.equal(await page.getByTestId("top-pick").innerText(), "Wait");
        if (situation === "single") assert.equal(await page.getByTestId("ranked-products").locator("article").count(), 1);
        await page.screenshot({ path: folder + "/" + situation + ".png", fullPage: true, animations: "disabled" });
        console.log("Verified", situation);
      } finally { await page.close(); }
    }
  } else {
    const query = process.argv[3] ?? "Best budget wireless earbuds";
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const requests: { phase: string; method: string; path: string }[] = [];
    const models: CompositionUsage[] = [];
    const progress: unknown[] = [];
    let phase = "candidates";
    let sid = "";
    let toggleVerified = false;
    page.on("request", request => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith("/api/")) requests.push({ phase, method: request.method(), path });
    });
    page.on("response", async response => {
      const path = new URL(response.url()).pathname;
      if (path === "/api/chat" && response.ok()) {
        sid = response.headers()["x-snag-session"];
        for (const line of (await response.text()).trim().split("\n")) {
          const event = JSON.parse(line) as CompositionEvent;
          if ((event.type === "done" || event.type === "error") && event.usage) models.push(event.usage);
        }
      }
      if (path.endsWith("/progress") && response.ok()) {
        const body = await response.json();
        if (!progress.length || JSON.stringify(progress.at(-1)) !== JSON.stringify(body)) {
          progress.push(body);
          console.log("Progress", JSON.stringify({ stage: body.stage, activeRun: body.activeRun, reviewsRead: body.reviewsRead, costUsd: body.costUsd }));
        }
      }
    });
    try {
      await page.goto(root);
      const resumeSid = process.env.SNAG_RESUME_SID;
      if (resumeSid) {
        // Re-open a previously billed session after an interrupted browser run.
        await page.route("**/api/chat", async route => {
          const body = route.request().postDataJSON();
          await route.continue({ postData: JSON.stringify({ ...body, sid: resumeSid }) });
        });
      }
      await ask(page, query);
      assert.equal(requests.filter(request => request.path.endsWith("/evidence")).length, 0);
      console.log("Shortlist ready", sid);
      await page.screenshot({ path: folder + "/live-candidates.png", fullPage: true });
      phase = "evidence";
      await Promise.all([
        page.getByTestId("fetch-progress").waitFor({ timeout: 30_000 }),
        fetchBoard(page, false),
      ]);
      const situation = await page.locator(".verdict").getAttribute("data-situation");
      const order = () => page.getByTestId("ranked-products").locator("[data-product]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-product")));
      const before = await order();
      const verdict = page.getByTestId("top-pick");
      const topBefore = await verdict.innerText();
      await page.screenshot({ path: folder + "/live-board.png", fullPage: true });
      phase = "drawer";
      const rate = page.getByRole("button", { name: /[1-9].* per 100. View evidence/ }).first();
      await rate.click();
      const drawer = page.getByRole("dialog");
      await drawer.waitFor();
      assert.ok(await drawer.locator("blockquote").count());
      assert.match(await drawer.innerText(), /Amazon Reviews Scraper \(Axesso\)/);
      await page.screenshot({ path: folder + "/live-drawer.png" });
      await drawer.getByRole("button", { name: "Close evidence" }).click();
      phase = "offline toggle";
      await page.context().setOffline(true);
      const beforeToggle = requests.length;
      const control = page.getByRole("radiogroup").first();
      const preference = await control.getAttribute("aria-label");
      await control.getByRole("radio", { name: "Dealbreaker" }).click();
      await page.locator(".verdict").getByText(/Dealbreakers ·/).waitFor();
      const topAfter = await verdict.innerText();
      const after = await order();
      assert.equal(requests.length, beforeToggle);
      await page.getByTestId("ranked-products").locator("[data-product]").evaluateAll(cards =>
        Promise.all(cards.flatMap(card => card.getAnimations()).map(animation => animation.finished.catch(() => {}))));
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByTestId("top-pick").waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      await page.screenshot({ path: folder + "/live-board-390.png", fullPage: true, animations: "disabled" });
      assert.equal(requests.length, beforeToggle);
      toggleVerified = true;
      console.log(JSON.stringify({ sid, situation, before, after, preference, topBefore, topAfter, models }));
      await writeFile(folder + "/live-result.json", JSON.stringify({ sid, query, situation, before, after, preference, topBefore, topAfter, models }, null, 2));
    } finally {
      await writeFile(folder + "/network-log.json", JSON.stringify({ sid, query, requests, models, progress, toggleVerified,
        chatRequestsDuringToggle: requests.filter(row => row.phase === "offline toggle" && row.path === "/api/chat").length }, null, 2));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
