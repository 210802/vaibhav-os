// node scripts/capture-work.mjs  -> public/work/<id>.webp, one screenshot per deployed project
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
const sites = {
  lifeos: "https://lifeos-app-usli.vercel.app/",
  clutch: "https://210802.github.io/clutch-under-pressure/",
  lumiere: "https://lumiere-frontend-wine.vercel.app",
  "beean-there": "https://beean-there.vercel.app",
};
mkdirSync("public/work", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(Object.entries(sites).map(async ([id, url]) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url, { waitUntil: "load", timeout: 30000 });
  await page.waitForTimeout(6000);
  const { size } = await sharp(await page.screenshot()).resize(1120, 700).webp({ quality: 78 }).toFile(`public/work/${id}.webp`);
  console.log(id, Math.round(size / 1024) + " kB");
}));
await browser.close();
