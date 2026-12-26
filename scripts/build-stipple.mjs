// node scripts/build-stipple.mjs  -> lib/ink/portrait.json: weighted Voronoi stippling of public/portrait.(jpg|jpeg)
// Output: { w, h, d: [x, y, r, x, y, r, ...] } in tenths of a unit. Rerun when the photo changes.
import sharp from "sharp";
import { existsSync, writeFileSync } from "node:fs";
const src = ["public/portrait.jpg", "public/portrait.jpeg"].find(existsSync);
if (!src) throw new Error("No public/portrait.jpg");
const W = 480, H = 600, N = 11000, ROUNDS = 36;
const crop = { left: 0.588, top: 0.476, width: 0.27 }; // head and collar, as fractions of the photo

const { width, height } = await sharp(src).metadata();
const cw = Math.round(width * crop.width), ch = Math.round((cw * H) / W);
const grey = await sharp(src)
  .extract({ left: Math.round(width * crop.left), top: Math.round(height * crop.top), width: cw, height: ch })
  .resize(W, H).greyscale().normalise().raw().toBuffer();
const soft = await sharp(grey, { raw: { width: W, height: H, channels: 1 } }).blur(4).extractChannel(0).raw().toBuffer();

// Ink = darkness, plus the edges that a light shirt on a light wall needs, fading out towards the frame
const ink = new Float64Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = y * W + x, dark = 1 - grey[i] / 255, edge = Math.max(0, soft[i] - grey[i]) / 255;
  const fx = Math.min(1, Math.min(x, W - 1 - x) / 46), fy = Math.min(1, Math.min(y, H - 1 - y) / 46);
  ink[i] = (Math.pow(Math.max(0, dark - 0.16) / 0.84, 1.35) + edge * 1.5 + 0.002) * fx * fy + 1e-6;
}

let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const top = ink.reduce((a, b) => Math.max(a, b), 0), px = new Float64Array(N), py = new Float64Array(N);
for (let n = 0; n < N;) { const x = rnd() * W, y = rnd() * H; if (rnd() * top < ink[(y | 0) * W + (x | 0)]) { px[n] = x; py[n++] = y; } }

const CELL = 6, gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL), mass = new Float64Array(N), area = new Float64Array(N);
for (let round = 0; round < ROUNDS; round++) {
  const grid = Array.from({ length: gw * gh }, () => []);
  for (let n = 0; n < N; n++) grid[Math.min(gh - 1, (py[n] / CELL) | 0) * gw + Math.min(gw - 1, (px[n] / CELL) | 0)].push(n);
  const sx = new Float64Array(N), sy = new Float64Array(N);
  mass.fill(0); area.fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const gx = (x / CELL) | 0, gy = (y / CELL) | 0;
    let best = Infinity, who = -1;
    for (let ring = 0; ring < 20 && (who < 0 || (ring - 1) * CELL < Math.sqrt(best)); ring++)
      for (let j = gy - ring; j <= gy + ring; j++) for (let i = gx - ring; i <= gx + ring; i++) {
        if (i < 0 || j < 0 || i >= gw || j >= gh || Math.max(Math.abs(i - gx), Math.abs(j - gy)) !== ring) continue;
        for (const n of grid[j * gw + i]) { const d = (px[n] - x) ** 2 + (py[n] - y) ** 2; if (d < best) { best = d; who = n; } }
      }
    if (who < 0) continue;
    const m = ink[y * W + x];
    mass[who] += m; area[who]++; sx[who] += m * x; sy[who] += m * y;
  }
  for (let n = 0; n < N; n++) if (mass[n]) { px[n] = sx[n] / mass[n]; py[n] = sy[n] / mass[n]; }
}
const d = [];
for (let n = 0; n < N; n++) {
  if (!area[n] || area[n] > 420) continue; // lone dots in empty paper read as dust
  const tone = Math.min(1, mass[n] / area[n]);
  d.push(Math.round(px[n] * 10), Math.round(py[n] * 10), Math.round((0.45 + 0.95 * Math.sqrt(tone)) * 10));
}
writeFileSync("lib/ink/portrait.json", JSON.stringify({ w: W, h: H, d }));
console.log(d.length / 3, "dots");
