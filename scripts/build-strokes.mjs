// node scripts/build-strokes.mjs  -> lib/ink/strokes.json (pen-order polylines, y down, 1000 units/em)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const hershey = createRequire(import.meta.url)("hersheytext");
const font = hershey.getFontData("ems_allure");
const phrases = JSON.parse(readFileSync("lib/ink/phrases.json", "utf8"));

function polylines(d) {
  const t = d.match(/[A-Za-z]|-?[\d.]+(?:e-?\d+)?/g) ?? [];
  const out = [];
  let i = 0, cmd = "", cur = null;
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) cmd = t[i++];
    if (cmd !== "M" && cmd !== "L") throw new Error(`Unhandled path command ${cmd}`);
    const p = [Number(t[i++]), Number(t[i++])];
    if (cmd === "M") { cur = [p]; out.push(cur); cmd = "L"; } else cur.push(p);
  }
  return out;
}

const result = {};
for (const text of phrases) {
  let x = 0;
  const strokes = [];
  for (const ch of text) {
    const g = font.getChar(ch);
    if (!g) throw new Error(`EMS Allure has no glyph for "${ch}" in "${text}"`);
    if (g.d) for (const s of polylines(g.d)) strokes.push(s.map(([a, b]) => [Math.round(a + x), Math.round(-b)]));
    x += Number(g.width) * (ch === " " ? 0.8 : 1);
  }
  result[text] = { width: Math.round(x), strokes };
}
writeFileSync("lib/ink/strokes.json", JSON.stringify(result));
