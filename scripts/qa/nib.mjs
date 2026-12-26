// node scripts/qa/nib.mjs <outDir> [baseUrl]  -> distance from the rendered nib to the wet end of the ink, 3D and SVG pens
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const [out, base = "http://localhost:3100"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
let worst = 0;
await Promise.all([1440, 390].flatMap((w) => (w > 800 ? ["3d", "svg"] : ["svg"]).map(async (kind) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, deviceScaleFactor: w > 800 ? 1 : 2 });
  if (kind === "svg") await ctx.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(base + "/?edition=signature&inkqa");
  if (kind === "3d") await p.waitForFunction(() => window.__ink?.pen, null, { timeout: 20000 }).catch(() => console.log(w, "3D pen never arrived"));
  await p.waitForTimeout(400);
  for (const seg of [0, 1, 2]) for (const u of [0.25, 0.5, 0.75]) {
    let r;
    for (let v = u; v < u + 0.06; v += 0.012) { r = await p.evaluate(async ({ seg, u }) => {
      const { director } = window.__ink, frames = (n) => new Promise((f) => { const s = () => (n-- ? requestAnimationFrame(s) : f()); s(); });
      const hand = document.querySelectorAll(".s-hand canvas")[seg >> 1];
      const line = document.querySelectorAll(".s-line path")[0];
      const alpha = () => hand.getContext("2d").getImageData(0, 0, hand.width, hand.height).data;
      window.scrollTo({ top: seg ? hand.getBoundingClientRect().top + scrollY - innerHeight * 0.5 : 0, behavior: "instant" });
      await frames(4);
      director.hold(seg, Math.max(0, u - 0.004)); await frames(4);
      const before = seg % 2 ? null : alpha();
      director.hold(seg, u); await frames(45);
      const pen = window.__ink.pen;
      const nib = pen ? pen.tip() : (() => { const m = document.querySelector(".s-pen svg > g:last-of-type").getScreenCTM(); return { x: m.e, y: m.f }; })();
      if (seg % 2) {
        const q = line.getPointAtLength(line.getTotalLength() * u);
        return { d: Math.hypot(q.x - scrollX - nib.x, q.y - scrollY - nib.y), nib };
      }
      // Nearest pixel that was inked in the last 0.4% of the phrase; none means the pen is mid-lift
      const now = alpha(), box = hand.getBoundingClientRect(), k = box.width / hand.width;
      let d = Infinity;
      for (let i = 3; i < now.length; i += 4) if (now[i] > 100 && now[i] - before[i] > 60) {
        const n = (i - 3) / 4, x = box.left + ((n % hand.width) + 0.5) * k, y = box.top + (Math.floor(n / hand.width) + 0.5) * k;
        d = Math.min(d, Math.hypot(x - nib.x, y - nib.y));
      }
      return { d, nib };
    }, { seg, u: v }); if (Number.isFinite(r.d)) break; }
    worst = Math.max(worst, r.d);
    console.log(w, kind, ["signature", "line", "The Works"][seg], u, Number.isFinite(r.d) ? r.d.toFixed(2) + "px" : "FAIL: nothing measured");
    if (seg === 0 || (seg === 1 && u === 0.5)) await p.screenshot({ path: `${out}/${w}-${kind}-${seg}-${u * 100}.png` });
  }
  await ctx.close();
})));
await browser.close();
console.log("worst", worst.toFixed(2), worst <= 2 ? "pass" : "FAIL");
process.exit(worst <= 2 ? 0 : 1);
