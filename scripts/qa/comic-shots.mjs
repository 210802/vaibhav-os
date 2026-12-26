// node scripts/qa/comic-shots.mjs <outDir> [baseUrl]  -> comic edition, every chapter, both widths and themes
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [out, base = "http://localhost:3100"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const ids = ["boot", "origin", "brain", "products", "thinking", "command", "timeline", "activity", "manifesto", "contact"];
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all([1440, 390].flatMap((w) => ["light", "dark"].map(async (scheme) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, colorScheme: scheme, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(base + "/?edition=comic", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  for (const id of ids) {
    await page.evaluate((i) => document.getElementById(i)?.scrollIntoView({ behavior: "instant" }), id);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${w}-${scheme}-${id}.png` });
  }
  await ctx.close();
})));
await browser.close();
