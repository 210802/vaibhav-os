// node scripts/qa/diff-shots.mjs <a> <b>  -> bounding box and count of changed pixels per screenshot
import sharp from "sharp";
import { readdirSync } from "node:fs";
const [a, b] = process.argv.slice(2);
const read = (f) => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
await Promise.all(readdirSync(a).filter((f) => f.endsWith(".png")).map(async (f) => {
  const [p, q] = await Promise.all([read(`${a}/${f}`), read(`${b}/${f}`)]);
  let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let i = 0; i < p.data.length; i += 3) {
    if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) < 24) continue;
    const x = (i / 3) % p.info.width, y = Math.floor(i / 3 / p.info.width);
    n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  console.log(f.padEnd(28), n ? `${n} px in x ${x0}-${x1}, y ${y0}-${y1}` : "identical");
}));
