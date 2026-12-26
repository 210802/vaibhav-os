// node scripts/qa/sheets.mjs <outDir> [baseUrl]  -> every Signature sheet, 1440x900 and 390x844, day and night
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [out, base = "http://localhost:3100"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
await Promise.all([1440, 390].flatMap((w) => ["light", "dark"].map(async (scheme) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, colorScheme: scheme, deviceScaleFactor: w > 800 ? 1 : 2 });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(base + "/?edition=signature");
  await p.waitForTimeout(4200);
  for (const [i, id] of (await p.$$eval("main > section", (s) => s.map((e) => e.id))).entries()) {
    const y = await p.evaluate((d) => document.getElementById(d).offsetTop, id);
    const from = await p.evaluate(() => scrollY);
    for (let k = 1; k <= 12 && i; k++) { await p.evaluate((t) => scrollTo({ top: t, behavior: "instant" }), from + ((y - from) * k) / 12); await p.waitForTimeout(50); }
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `${out}/${w}-${scheme}-${i + 1}.png` });
  }
  await ctx.close();
})));
await browser.close();
