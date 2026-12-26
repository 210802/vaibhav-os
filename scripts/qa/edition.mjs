// node scripts/qa/edition.mjs [baseUrl]  -> the edition switch, end to end
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({ channel: "chrome" });
let failed = 0;
const check = (name, ok, extra = "") => { if (!ok) failed++; console.log(ok ? "pass" : "FAIL", name, extra); };
const edition = (p) => p.evaluate(() => (document.querySelector(".s-page") ? "signature" : document.querySelector("#boot") ? "comic" : "?"));
const toggle = (p) => Promise.all([p.waitForEvent("load"), p.locator("[data-edition-toggle]").click({ force: true })]);
const path = (p) => p.evaluate(() => location.pathname + location.search + location.hash);

await Promise.all([
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && !m.location().url.endsWith("/favicon.ico") && errors.push(m.text()));
    await p.goto(base + "/");
    check("first visit is Signature", (await edition(p)) === "signature");
    await toggle(p);
    check("toggle opens comic at /", (await edition(p)) === "comic" && (await path(p)) === "/", await path(p));
    await p.reload();
    check("reload stays on comic", (await edition(p)) === "comic");
    await p.waitForTimeout(3200); // the comic preloader covers the toggle
    await toggle(p);
    check("toggle opens Signature at /", (await edition(p)) === "signature" && (await path(p)) === "/", await path(p));
    await p.reload();
    check("reload stays on Signature", (await edition(p)) === "signature");
    const sheets = await p.evaluate(() => performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.includes(".css")).length);
    check("one stylesheet only", sheets === 1, String(sheets));
    await toggle(p);
    check("toggle returns to comic at /", (await edition(p)) === "comic" && (await path(p)) === "/");
    check("no page errors", !errors.length, errors.join(" | ").slice(0, 300));
  })(),
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
    await p.goto(base + "/?edition=comic#products");
    check("?edition=comic without a cookie", (await edition(p)) === "comic");
    await p.waitForTimeout(3200);
    await toggle(p);
    check("toggle from #products", (await edition(p)) === "signature" && (await path(p)) === "/", await path(p));
  })(),
  (async () => {
    const ctx = await browser.newContext(), p = await ctx.newPage();
    await p.goto(base + "/?edition=comic");
    await p.goto(base + "/");
    check("/ remembers comic", (await edition(p)) === "comic");
    await p.goto(base + "/?edition=signature");
    check("?edition=signature beats the comic cookie", (await edition(p)) === "signature");
    await p.goto(base + "/");
    check("/ remembers Signature", (await edition(p)) === "signature");
  })(),
  (async () => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
    await p.goto(base + "/?edition=signature");
    const box = await p.locator("h1 .s-hand-text").boundingBox();
    check("no JavaScript: name is readable", box.width > 200, JSON.stringify(box));
  })(),
  (async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } }), p = await ctx.newPage();
    await p.goto(base + "/?edition=signature");
    const w = await p.evaluate(() => document.documentElement.scrollWidth);
    check("no horizontal scroll at 360", w <= 360, String(w));
  })(),
]);
await browser.close();
process.exit(failed ? 1 : 0);
