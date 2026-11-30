// Renders docs/diagrams/diagrams.html to one PNG per figure (docs/diagrams/<id>.png), at 2x.
// Run from the repo root after editing the HTML:  node scripts/render-diagrams.mjs
// Uses the Playwright in devDependencies. If its browser is not installed, either run
// `npx playwright install chromium` or point CHROMIUM_PATH at an existing Chromium.
import path from "node:path";
import { chromium } from "playwright";

const dir = path.resolve("docs/diagrams");
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1100, height: 1000 }, deviceScaleFactor: 2 });
await page.goto("file://" + path.join(dir, "diagrams.html"));
await page.waitForFunction(() => window.drawn === true);

const failed = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family));
if (failed.length) throw new Error(`fonts failed to load: ${failed.join(", ")} (run npm install first)`);

for (const fig of await page.$$(".fig")) {
  const id = await fig.getAttribute("id");
  await fig.screenshot({ path: path.join(dir, `${id}.png`), omitBackground: true });
  console.log(`docs/diagrams/${id}.png`);
}
await browser.close();
