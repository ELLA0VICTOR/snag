import { once } from "node:events";
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";
import { exampleQuestion } from "../lib/presentation";

const root = process.env.SNAG_V4_URL ?? "http://127.0.0.1:3431";
const folder = "data/proof/design-v4";
const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1440,height: 900 } });
const video = spawn("ffmpeg", ["-hide_banner","-loglevel","error","-y","-f","image2pipe","-framerate","12","-i","pipe:0","-c:v","libx264","-pix_fmt","yuv420p","-movflags","+faststart",folder + "/v4-walkthrough.mp4"], { stdio: ["pipe","ignore","inherit"] });
const done = once(video,"exit");
const frame = async () => {
  const png = await page.screenshot();
  if (!video.stdin.write(png)) await once(video.stdin,"drain");
};
const pause = async (count: number) => { for (let i=0;i<count;i++) await frame(); };
try {
  await page.goto(root);
  await page.waitForTimeout(1250);
  for (let i=0;i<54;i++) { await frame(); await page.waitForTimeout(44); }
  const height = await page.evaluate(() => document.documentElement.scrollHeight-innerHeight);
  for (let i=1;i<=76;i++) {
    await page.evaluate(y => scrollTo(0,y),i*height/76);
    await page.waitForTimeout(24);
    await frame();
  }
  await page.evaluate(() => scrollTo(0,0));
  await page.getByRole("textbox",{ name:"What are you shopping for?" }).fill(exampleQuestion);
  await pause(6);
  await page.getByRole("button",{ name:"Snag it" }).click();
  for (let i=0;i<32;i++) {
    await frame();
    if (await page.locator('[data-component="CostPlan"]').count()) break;
  }
  await page.locator('[data-component="CostPlan"]').waitFor({ timeout:120_000 });
  await pause(10);
  await page.goto(root + "/app?s=clear");
  const toggle = page.getByRole("group",{ name:"Awkward controls preference", exact:true }).getByRole("button",{ name:"Deal-breaker", exact:true });
  await page.locator('[data-component="RankBoard"]').scrollIntoViewIfNeeded();
  await pause(8);
  await toggle.click();
  await page.locator('[data-component="RankBoard"]').scrollIntoViewIfNeeded();
  await pause(14);
} finally {
  await browser.close();
  video.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error("ffmpeg could not encode the capture.");
}
