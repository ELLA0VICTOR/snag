import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { CompositionEvent, CompositionUsage } from "../lib/ui-composition.js";

const url = process.env.SNAG_URL ?? "http://127.0.0.1:3417";
const output = "data/proof/checkpoint-c";
const timeout = 360_000;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true, args: ["--disable-background-networking"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const requests: { step: string; method: string; path: string }[] = [];
  const usage: CompositionUsage[] = [];
  const unexpected: string[] = [];
  let step = "open";
  page.on("pageerror", error => unexpected.push(error.message));
  page.on("request", request => {
    const target = new URL(request.url());
    if (target.pathname.startsWith("/api/") || target.origin !== new URL(url).origin) {
      requests.push({ step, method: request.method(), path: target.origin === new URL(url).origin ? target.pathname : target.origin });
    }
  });
  page.on("response", async response => {
    if (!response.url().endsWith("/api/chat") || response.status() !== 200) return;
    for (const line of (await response.text()).trim().split("\n")) {
      const event = JSON.parse(line) as CompositionEvent;
      if (event.type === "done" || event.type === "error") {
        if (event.usage) usage.push(event.usage);
        console.log("Layout outcome", event.type, event.usage);
      }
    }
  });
  const screenshot = (name: string, fullPage = true) => page.screenshot({
    path: join(output, name + ".png"), fullPage, animations: "disabled",
  });
  const top = page.getByTestId("top-pick");
  const order = () => page.getByTestId("ranked-products").locator("[data-product]").evaluateAll(nodes =>
    nodes.map(node => node.getAttribute("data-product")));
  const idle = () => page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')]
    .some(node => node.textContent?.includes("Preparing") || node.textContent?.includes("Retrying")));

  await page.goto(url);
  step = "ask";
  await page.getByRole("textbox", { name: "Ask a shopping question" }).fill("Which air fryer under $100?");
  await page.getByRole("button", { name: "Ask" }).click();
  await page.getByRole("heading", { name: "The shortlist" }).waitFor({ timeout });
  await idle();
  assert.match(await page.locator(".cost-plan").innerText(), /\$0\.0009 per review/);
  await screenshot("candidates");
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await screenshot("mobile-candidates");
  await page.setViewportSize({ width: 1440, height: 1000 });

  step = "fetch cached evidence";
  await page.getByRole("button", { name: "Fetch cached evidence" }).click();
  await top.waitFor({ timeout });
  await idle();
  assert.match(await top.innerText(), /Cosori/);
  const before = await order();
  await screenshot("board");

  step = "open evidence";
  const rate = page.getByRole("button", { name: /Awkward controls, Cosori, 0\.6 per 100/ });
  await rate.click();
  const drawer = page.getByRole("dialog", { name: "Awkward controls" });
  await drawer.waitFor();
  assert.ok(await drawer.locator("blockquote").count());
  assert.match(await drawer.innerText(), /Amazon Reviews Scraper \(Axesso\)/);
  await screenshot("evidence-drawer", false);
  await page.keyboard.press("Escape");
  assert.equal(await drawer.isVisible(), false);

  const controls = page.getByRole("radiogroup", { name: "Awkward controls preference" });
  const change = async (value: string, expected: RegExp) => {
    await controls.getByRole("radio", { name: value }).click();
    await page.waitForFunction(pattern =>
      new RegExp(pattern).test(document.querySelector('[data-testid="top-pick"]')?.textContent ?? ""), expected.source);
  };
  const beforeToggle = requests.length;
  step = "desktop preference changes";
  await page.context().setOffline(true);
  await change("Dealbreaker", /Ninja/);
  const after = await order();
  assert.deepEqual(after, ["B0CSZ7WBYW", "B0C33CHG99", "B0FZF445YL"]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await screenshot("rerank", false);
  await change("Don’t care", /Cosori/);
  await change("Annoying", /Cosori/);
  const afterToggle = requests.length;
  assert.equal(afterToggle, beforeToggle);

  step = "390 px preference change";
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await change("Dealbreaker", /Ninja/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await screenshot("mobile-rerank");
  assert.equal(requests.length, afterToggle);
  await page.context().setOffline(false);

  const chatCalls = requests.filter(request => request.path === "/api/chat").length;
  assert.equal(chatCalls, 2);
  assert.equal(usage.length, 2);
  assert.deepEqual(unexpected, []);
  const result = {
    browser: await browser.version(), desktopWidth: 1440, mobileWidth: 390, before, after,
    chatCalls, chatCallsDuringToggle: 0, providerCallsDuringToggle: 0,
    toggleNetworkRequests: [],
    compositionCalls: usage.reduce((sum, item) => sum + item.calls, 0),
    http429: usage.reduce((sum, item) => sum + item.http429, 0),
    http503: usage.reduce((sum, item) => sum + item.http503, 0),
    usage, requests,
  };
  await writeFile(join(output, "network-log.json"), JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
