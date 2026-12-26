// node scripts/qa/profile.mjs [baseUrl]  -> what the main thread does while the page starts
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3100";
const b = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } }), c = await p.context().newCDPSession(p);
await c.send("Profiler.enable"); await c.send("Profiler.setSamplingInterval", { interval: 500 }); await c.send("Profiler.start");
await p.goto(base + "/?edition=signature&inkqa"); await p.waitForTimeout(1800);
const { profile } = await c.send("Profiler.stop");
const self = new Map(), at = new Map(profile.nodes.map((n) => [n.id, n]));
profile.samples.forEach((id, i) => { const n = at.get(id).callFrame, k = `${n.functionName || "(anon)"} ${n.url.split("/").pop()}:${n.columnNumber}`; self.set(k, (self.get(k) ?? 0) + profile.timeDeltas[i] / 1000); });
[...self].sort((x, y) => y[1] - x[1]).slice(0, 12).forEach(([k, v]) => console.log(v.toFixed(0).padStart(6) + "ms", k));
await b.close();
