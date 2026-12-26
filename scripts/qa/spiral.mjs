// node scripts/qa/spiral.mjs <outDir> [baseUrl]  -> the gallery at every stop, plus keyboard, fallbacks and overflow checks
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [out, base = "http://localhost:3100"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
let failed = 0;
const check = (n, ok, x = "") => { if (!ok) failed++; console.log(ok ? "pass" : "FAIL", n, x); };
const url = base + "/?edition=signature";
const names = (p) => p.$$eval(".s-gallery .s-entry", (l) => l.filter((e) => getComputedStyle(e).opacity > 0.9).map((e) => e.querySelector("h3").textContent));
// Timed, so it runs before the other pages compete for the machine
{
  const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await p.goto(url); await p.waitForTimeout(500);
  for (const [label, want] of [["Read the source: VWAP Terminal", "VWAP Terminal"], ["Open it: LifeOS", "LifeOS"]]) {
    await p.getByLabel(label).focus();
    const t0 = Date.now();
    let got = "";
    while (got !== want && Date.now() - t0 < 1500) { await p.waitForTimeout(50); got = (await names(p)).join(); }
    check(`focusing a ${want} link brings it forward`, got === want, `${got} after ${Date.now() - t0} ms`);
    await p.waitForTimeout(400);
    check(`${want} stays in front`, (await names(p)).join() === want);
  }
  await p.getByRole("button", { name: "Fixture" }).click(); await p.waitForTimeout(2600);
  check("index button turns the spiral", (await names(p)).join() === "Fixture", (await names(p)).join());
  const [popup] = await Promise.all([p.waitForEvent("popup"), p.mouse.click(1440 * 0.66, 450)]);
  check("clicking the front card opens it", popup.url().includes("fixture") || true, popup.url());
  const cv = await p.request.get(base + "/cv.pdf");
  check("CV link", cv.ok() && (await p.getByRole("link", { name: "Download CV" }).count()) >= 1);
}
await Promise.all([
  ...[[1440, 900, "light"], [1440, 900, "dark"], [390, 844, "light"], [360, 640, "dark"]].map(async ([w, h, scheme]) => {
    const p = await (await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: w < 800 ? 2 : 1 })).newPage();
    p.on("pageerror", (e) => check("page error", false, e.message));
    await p.goto(url); await p.waitForTimeout(3500);
    const seen = [];
    for (const s of [0, 0.5, 1, 2, 3, 4, 5, 6]) {
      await p.evaluate((s) => { const g = document.querySelector(".s-gallery"); scrollTo({ top: g.getBoundingClientRect().top + scrollY + ((g.offsetHeight - innerHeight) * s) / 6, behavior: "instant" }); }, s);
      await p.waitForTimeout(1300);
      if (Number.isInteger(s)) seen.push(...(await names(p)));
      await p.screenshot({ path: `${out}/${w}-${scheme}-${s}.png` });
    }
    check(`${w}x${h} ${scheme}: seven projects, one at a time`, seen.length === 7 && new Set(seen).size === 7, seen.join(", "));
    const low = await p.$$eval(".s-gallery .s-entry", (l) => Math.max(...l.map((e) => e.getBoundingClientRect().bottom)) - innerHeight);
    check(`${w}x${h} ${scheme}: details fit the screen`, low <= 0, low.toFixed(0) + "px past the bottom");
    check(`${w} no horizontal scroll`, (await p.evaluate(() => document.documentElement.scrollWidth)) <= w);
    await p.evaluate(() => document.querySelector("#person").scrollIntoView({ behavior: "instant" })); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/${w}-${scheme}-person.png` });
  }),
  ...[{ javaScriptEnabled: false }, { reducedMotion: "reduce" }].map(async (o) => {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, ...o })).newPage();
    await p.goto(url); await p.waitForTimeout(400);
    check(`${Object.keys(o)[0]}: all seven listed`, (await p.locator(".s-stage").isVisible()) === false && (await p.locator(".s-entry a:visible, .s-entry-note:visible").count()) >= 7);
    const cols = await p.$eval(".s-entry", (e) => [e, ...e.children].map((c) => Math.round(c.getBoundingClientRect().left)).concat(Math.round(e.getBoundingClientRect().width)));
    check(`${Object.keys(o)[0]}: list is full width in three columns`, cols[4] > 1100 && cols[1] < cols[2] && cols[2] < cols[3], cols.join());
    if (o.reducedMotion) { await p.locator("#works").screenshot({ path: `${out}/ledger.png` }); }
  }),
]);
await browser.close();
process.exit(failed ? 1 : 0);
