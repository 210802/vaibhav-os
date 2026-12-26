// node scripts/qa/contact.mjs <out.png> <cols> <width> <files...>  -> one image from many
import sharp from "sharp";
const [out, cols, width, ...files] = process.argv.slice(2);
const ims = await Promise.all(files.map((f) => sharp(f).resize(+width).toBuffer({ resolveWithObject: true })));
const h = Math.max(...ims.map((i) => i.info.height)), c = +cols, w = +width, g = 8;
await sharp({ create: { width: c * (w + g), height: Math.ceil(ims.length / c) * (h + g), channels: 3, background: "#888" } })
  .composite(ims.map((im, i) => ({ input: im.data, left: (i % c) * (w + g), top: Math.floor(i / c) * (h + g) }))).png().toFile(out);
