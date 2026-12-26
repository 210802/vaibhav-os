// node scripts/build-stipple.mjs [photo]  -> lib/ink/portrait.json: weighted Voronoi stippling of public/portrait.(jpg|jpeg)
// Output: { w, h, d: [x, y, r, ...] }, x and y in tenths, r in hundredths of a unit. Rerun when the photo changes.
import sharp from "sharp";
import { existsSync, writeFileSync } from "node:fs";
const src = [process.argv[2], "public/portrait.jpg", "public/portrait.jpeg"].find((f) => f && existsSync(f));
if (!src) throw new Error("No public/portrait.jpg");
const S = 2, W = 480 * S, H = 600 * S, N = 12000, ROUNDS = 40; // worked out at twice the output size, so small features keep their shape
const crop = { left: 0.612, top: 0.481, width: 0.217 }; // as fractions of the photo
// Rough ellipses in output units, only used to spend dots where people look: [cx, cy, rx, ry]
const HEAD = [232, 232, 165, 230], EYES = [[182, 219, 46, 24], [283, 219, 46, 24]];

const { width, height } = await sharp(src).metadata();
const cw = Math.round(width * crop.width), ch = Math.round((cw * H) / W);
const raw = (im) => im.extractChannel(0).raw().toBuffer();
const base = sharp(src).extract({ left: Math.round(width * crop.left), top: Math.round(height * crop.top), width: cw, height: ch })
  .resize(W, H, { kernel: "lanczos3" }).greyscale().normalise();
const png = await base.png().toBuffer();
if (process.env.PREVIEW) await sharp(png).toFile(process.env.PREVIEW);
const [grey, fine, broad] = await Promise.all([raw(sharp(png).blur(0.8)), raw(sharp(png).blur(5)), raw(sharp(png).blur(26))]);

const inside = ([cx, cy, rx, ry], x, y) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); return Math.min(1, Math.max(0, (1.25 - d) / 0.45)); };
// Where his shoulders begin, so the wall can be left as clean paper
const shoulder = (u) => (u < 150 ? 432 - (u / 150) * 58 : u > 300 ? 362 + ((u - 300) / 180) * 84 : 362);
const ramp = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const FACE = [234, 235, 92, 146];
const ink = new Float64Array(W * H), want = new Float64Array(W * H); // tone to print, and how densely to dot it
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, u = x / S, v = y / S, eye = Math.max(...EYES.map((e) => inside(e, u, v)));
  // Lift the shadow the brow throws over the eyes, then restore lids, iris and catchlight as local contrast
  const lift = eye * Math.max(0, 96 - broad[i]) * 0.22;
  const tone = (grey[i] + lift + (grey[i] - fine[i]) * (0.6 + eye * 1.05)) / 255;
  const dark = 1 - Math.min(1, Math.max(0, tone));
  const edge = Math.max(0, fine[i] - grey[i]) / 255;
  const him = Math.max(inside(HEAD, u, v) * ramp(0.56, 0.7, dark), inside(FACE, u, v), ramp(-6, 8, v - shoulder(u)));
  const f = Math.min(1, u / 60, (480 - u) / 60) * ramp(0, 30, v) * (1 - ramp(455, 596, v));
  ink[i] = (Math.pow(Math.max(0, dark - 0.13) / 0.87, 1.45) + edge * 1.2) * him * f + 1e-6;
  want[i] = ink[i] * (0.62 + 0.75 * inside(FACE, u, v) + 3.2 * eye);
}

let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const top = want.reduce((a, b) => Math.max(a, b), 0), px = new Float64Array(N), py = new Float64Array(N);
for (let n = 0; n < N;) { const x = rnd() * W, y = rnd() * H; if (rnd() * top < want[(y | 0) * W + (x | 0)]) { px[n] = x; py[n++] = y; } }

const CELL = 10, gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL), mass = new Float64Array(N), tones = new Float64Array(N), area = new Float64Array(N);
for (let round = 0; round < ROUNDS; round++) {
  const grid = Array.from({ length: gw * gh }, () => []);
  for (let n = 0; n < N; n++) grid[Math.min(gh - 1, (py[n] / CELL) | 0) * gw + Math.min(gw - 1, (px[n] / CELL) | 0)].push(n);
  const sx = new Float64Array(N), sy = new Float64Array(N);
  mass.fill(0); tones.fill(0); area.fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (want[y * W + x] < 1e-4) continue; // blank paper: no dot to place, and a long search to find that out
    const gx = (x / CELL) | 0, gy = (y / CELL) | 0;
    let best = Infinity, who = -1;
    for (let ring = 0; ring < 12 && (who < 0 || (ring - 1) * CELL < Math.sqrt(best)); ring++)
      for (let j = gy - ring; j <= gy + ring; j++) for (let i = gx - ring; i <= gx + ring; i++) {
        if (i < 0 || j < 0 || i >= gw || j >= gh || Math.max(Math.abs(i - gx), Math.abs(j - gy)) !== ring) continue;
        for (const n of grid[j * gw + i]) { const d = (px[n] - x) ** 2 + (py[n] - y) ** 2; if (d < best) { best = d; who = n; } }
      }
    if (who < 0) continue;
    const m = want[y * W + x];
    tones[who] += ink[y * W + x];
    mass[who] += m; area[who]++; sx[who] += m * x; sy[who] += m * y;
  }
  for (let n = 0; n < N; n++) if (mass[n]) { px[n] = sx[n] / mass[n]; py[n] = sy[n] / mass[n]; }
}
const d = [];
for (let n = 0; n < N; n++) {
  if (!area[n] || area[n] > 300 * S * S) continue; // lone dots in empty paper read as dust
  // Cover the share of the cell that the tone asks for, so darks never clog into blobs
  const r = Math.min(1.8, Math.max(0.3, Math.sqrt((Math.min(1, tones[n] / area[n]) * 0.82 * area[n]) / Math.PI) / S));
  d.push(Math.round((px[n] / S) * 10), Math.round((py[n] / S) * 10), Math.round(r * 100));
}
writeFileSync("lib/ink/portrait.json", JSON.stringify({ w: 480, h: 600, d }));
console.log(d.length / 3, "dots");
