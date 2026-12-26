// node scripts/qa/perf.mjs [baseUrl]  -> LCP, CLS, long tasks, scroll frames, heading deadline, fling, scroll-back, reduced motion
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3100";
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async (opts, q = "&inkqa") => {
  const ctx = await browser.newContext(opts), p = await ctx.newPage();
  await p.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, long: [], ink: 0 };
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (__m.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (__m.cls += e.value))).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => __m.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true });
    const t = setInterval(() => { if (window.__ink?.director.progress()[0] > 0) { __m.ink = performance.now(); clearInterval(t); } }, 10);
  });
  return { p, go: () => p.goto(base + "/?edition=signature" + q) };
};
{ // throttled phone, alone so the numbers mean something
  const { p, go } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 204800, uploadThroughput: 96000 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await go(); await p.waitForTimeout(6000);
  console.log("mobile, slow 4G, 4x CPU", JSON.stringify(await p.evaluate(() => __m)));
  await p.context().close();
}
{
  const { p, go } = await open({ viewport: { width: 1440, height: 900 } });
  await go(); await p.waitForTimeout(4000);
  console.log("desktop", JSON.stringify(await p.evaluate(() => ({ ...__m, load: Math.round(performance.timing.loadEventEnd - performance.timing.navigationStart), pen: !!__ink.pen }))));
  console.log("idle frame interval on a blank page", await (async () => { const b = await p.context().newPage(); const r = await b.evaluate(() => new Promise((d) => { const f = []; const s = (n) => (f.push(n), f.length < 60 ? requestAnimationFrame(s) : d(((f[59] - f[5]) / 54).toFixed(1))); requestAnimationFrame(s); })); await b.close(); await p.bringToFront(); return r; })());
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  const busy = async () => (await cdp.send("Performance.getMetrics")).metrics.find((m) => m.name === "TaskDuration").value * 1000;
  const t0 = await busy();
  const run = await p.evaluate(() => new Promise((done) => {
    const f = []; let last = performance.now(), y = 0; const max = document.documentElement.scrollHeight - innerHeight;
    const s = (n) => { f.push(n - last); last = n; y += 14; scrollTo({ top: y, behavior: "instant" }); y < max ? requestAnimationFrame(s) : (f.shift(), f.sort((a, b) => a - b), done({ frames: f.length, median: f[f.length >> 1].toFixed(1), p95: f[Math.floor(f.length * 0.95)].toFixed(1), worst: f.at(-1).toFixed(1) })); };
    requestAnimationFrame(s);
  }));
  console.log("scroll", JSON.stringify(run));
  console.log("main thread per scroll frame, ms", ((await busy() - t0) / run.frames).toFixed(1));
  const written = (i) => p.evaluate((i) => new Promise((done) => { const t = performance.now(); const s = () => (__ink.director.progress()[i] >= 1 ? done(Math.round(performance.now() - t)) : performance.now() - t > 4000 ? done("never") : requestAnimationFrame(s)); s(); }), i);
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(2500);
  console.log("scrolled back, progress", JSON.stringify(await p.evaluate(() => __ink.director.progress())));
  await p.evaluate(() => scrollTo({ top: document.querySelector("#works").offsetTop, behavior: "instant" }));
  console.log("jump to Works: heading written after ms", await written(2));
  await p.evaluate(() => scrollTo({ top: 1e6, behavior: "instant" }));
  console.log("fling to end: last heading written after ms", await written(await p.evaluate(() => __ink.director.progress().length - 1)), JSON.stringify(await p.evaluate(() => __ink.director.progress())));
  await p.context().close();
}
{
  const { p, go } = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await go(); await p.waitForTimeout(500);
  console.log("reduced motion after 500ms", JSON.stringify(await p.evaluate(() => __ink.director.progress())));
}
await browser.close();
