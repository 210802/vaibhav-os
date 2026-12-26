// node scripts/qa/sheets.mjs <outDir> [baseUrl]  -> every Signature sheet, desktop and phone, day and night, plus reduced motion and print
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [out, base = "http://localhost:3100"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const url = base + "/?edition=signature";
let failed = 0;
const go = async (p, y, wait = 1500) => {
  const from = await p.evaluate(() => scrollY);
  for (let k = 1; k <= 10; k++) { await p.evaluate((t) => scrollTo({ top: t, behavior: "instant" }), from + ((y - from) * k) / 10); await p.waitForTimeout(35); }
  await p.waitForTimeout(wait);
};
await Promise.all([
  ...[[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"]].map(async ([w, scheme]) => {
    const p = await (await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, colorScheme: scheme, deviceScaleFactor: w > 800 ? 1 : 2 })).newPage();
    p.on("pageerror", (e) => { failed = 1; console.log("ERR", e.message); });
    const shot = (n) => p.screenshot({ path: `${out}/${w}-${scheme}-${n}.png` });
    await p.goto(url); await p.waitForTimeout(3600); await shot("1");
    const top = (sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY, sel);
    await go(p, (await top(".s-chart")) - 170, 3200); await shot("3a");
    await go(p, (await top(".s-compare")) - 170); await shot("3b");
    const pin = await top(".s-instrument"), len = await p.evaluate(() => document.querySelector(".s-instrument").offsetHeight - innerHeight);
    if (w > 800) for (const f of [-0.12, -0.02, 0.12, 0.5, 0.985]) { await go(p, pin + len * f); await shot("4-" + f); }
    else { await go(p, (await top("#instrument")) + 60); await shot("4"); await go(p, pin + 100); await shot("4b"); }
    await go(p, await top("#record")); await shot("5");
    await go(p, await top("#person")); await shot("6");
    await go(p, 1e6, 3600); await shot("7");
    const wide = await p.evaluate(() => document.documentElement.scrollWidth);
    if (wide > w) { failed = 1; console.log("FAIL horizontal scroll", w, wide); }
  }),
  (async () => {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" })).newPage();
    await p.goto(url); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector("#instrument").scrollIntoView()); await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/still-4.png` });
    await p.emulateMedia({ media: "print" });
    await p.setViewportSize({ width: 680, height: 1010 }); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/print.png` });
    const pdf = await p.pdf({ path: `${out}/print.pdf`, preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g).length;
    if (pages !== 1) failed = 1;
    console.log(pages === 1 ? "pass" : "FAIL", "print pages:", pages);
  })(),
]);
await browser.close();
process.exit(failed);
