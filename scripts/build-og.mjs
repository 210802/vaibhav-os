// node scripts/build-og.mjs [baseUrl]  -> public/og-signature.png: the paper, the signature and one line, photographed from the running site
import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: "light" });
await page.goto((process.argv[2] ?? "http://localhost:3100") + "/?edition=signature");
await page.addStyleTag({ content: ".s-header,.s-hero-links,.s-folio,.s-line,.s-pen{display:none!important}.s-hero{padding-top:150px!important}.s-intro{font-size:27px!important;grid-column:1/-1!important;max-width:none!important;margin-top:30px!important}" });
await page.waitForTimeout(700);
await sharp(await page.screenshot()).resize(1200, 630).png({ palette: true }).toFile("public/og-signature.png");
await browser.close();
