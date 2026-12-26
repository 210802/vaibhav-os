// node scripts/qa/startup.mjs [baseUrl]  -> long tasks on a throttled phone and what fills them, failed requests, and the closing heading's timing
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3100";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const phone = async () => {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  p.on("response", (r) => r.status() >= 400 && console.log("failed request", r.status(), r.url()));
  const c = await p.context().newCDPSession(p), ev = [];
  await c.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  c.on("Tracing.dataCollected", (d) => ev.push(...d.value));
  await c.send("Tracing.start", { categories: "devtools.timeline,toplevel,blink.user_timing", transferMode: "ReportEvents" });
  await p.goto(base + "/?edition=signature"); await p.waitForTimeout(3500);
  const done = new Promise((r) => c.once("Tracing.tracingComplete", r)); await c.send("Tracing.end"); await done;
  const main = ev.find((e) => e.name === "FirstContentfulPaint" || e.name === "ParseHTML"), mine = ev.filter((e) => e.ph === "X" && e.pid === main.pid && e.tid === main.tid);
  const t0 = Math.min(...mine.map((e) => e.ts));
  mine.filter((e) => /RunTask/.test(e.name) && e.dur > 50000).forEach((t) => {
    const inside = mine.filter((e) => e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.dur > 15000 && !/RunTask/.test(e.name));
    console.log(`task at ${((t.ts - t0) / 1000).toFixed(0)} ms, ${(t.dur / 1000).toFixed(0)} ms:`, inside.map((e) => `${e.name} ${(e.dur / 1000).toFixed(0)} ${(e.args?.data?.url ?? e.args?.data?.functionName ?? "").split("/").pop()}`).join(", "));
  });
};
const fling = async () => {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(base + "/?edition=signature&inkqa"); await p.waitForTimeout(4000);
  console.log("after a jump to the end, ms until written:", JSON.stringify(await p.evaluate(() => new Promise((res) => {
    const n = __ink.director.progress().length, out = {}, t0 = performance.now();
    scrollTo({ top: 1e6, behavior: "instant" });
    const f = () => { const q = __ink.director.progress(), t = Math.round(performance.now() - t0);
      if (q[n - 3] >= 1) out["Write to me"] ??= t; if (q[n - 1] >= 1) out["closing V"] ??= t;
      out["closing V"] || t > 6000 ? res(out) : requestAnimationFrame(f); };
    f();
  }))));
};
await phone(); await fling();
await b.close();
