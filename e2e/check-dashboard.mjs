// Opens the dashboard in Chromium and checks that every panel renders without errors.
// Usage: node e2e/check-dashboard.mjs <url> [screenshot.png] [--dark] [--reduced-motion]
import { chromium } from "playwright";

const [url, shot] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const dark = process.argv.includes("--dark");
const reduced = process.argv.includes("--reduced-motion");
if (!url) {
  console.error("usage: node e2e/check-dashboard.mjs <url> [screenshot.png]");
  process.exit(2);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, colorScheme: dark ? "dark" : "light", reducedMotion: reduced ? "reduce" : "no-preference" });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
page.on("requestfailed", (r) => errors.push(`requestfailed: ${r.url()}`));

await page.goto(url, { waitUntil: "networkidle" });
await page.waitForFunction(() => document.querySelector("#status")?.classList.contains("live"), null, { timeout: 15000 });
await page.waitForTimeout(1200);

const checks = await page.evaluate(() => ({
  requests: document.querySelector('#totals dd[data-k="requests"]').textContent,
  timelineBars: document.querySelectorAll("#timeline svg .col rect").length,
  heatCells: document.querySelectorAll("#heatmap td").length,
  categories: document.querySelectorAll("#cats .bar").length,
  paths: document.querySelectorAll("#paths .bar").length,
  feed: document.querySelectorAll("#feed li").length,
  story: document.querySelector("#story").textContent,
  overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
}));
console.log(JSON.stringify(checks, null, 2));

// Hover the busiest column: the tooltip must appear.
const hit = page.locator("#timeline svg rect.hit").nth(Math.floor((await page.locator("#timeline svg rect.hit").count()) / 2));
await hit.hover();
const tipVisible = await page.locator("#tip").isVisible();

// Narrow screen must not scroll sideways.
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(400);
const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
await page.setViewportSize({ width: 1360, height: 900 });
await page.waitForTimeout(400);

if (shot) await page.screenshot({ path: shot, fullPage: true });
await browser.close();

const problems = [...errors];
if (checks.timelineBars === 0 && checks.requests !== "0") problems.push("timeline has no bars");
if (checks.heatCells === 0) problems.push("heatmap is empty");
if (checks.overflow) problems.push("page scrolls sideways on desktop");
if (mobileOverflow) problems.push("page scrolls sideways on a phone");
if (!tipVisible && checks.timelineBars) problems.push("tooltip did not show on hover");
if (problems.length) {
  console.error("FAILED:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("dashboard OK");
