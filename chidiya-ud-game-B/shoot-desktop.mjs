/* Temporary Desktop 4P / 2P layout + polish verification. */
import { chromium } from "playwright";
import fs from "node:fs";

const OUT = "shots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:4173/";
const errors = [];

const waitPhase = (page, phase, timeout = 14000) =>
  page.waitForFunction(
    (p) => document.querySelector('[data-testid="arena"]')?.getAttribute("data-phase") === p,
    phase,
    { timeout },
  );

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on("console", (m) => {
  if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text())) errors.push(`console: ${m.text()}`);
});
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));

// ---- Home desktop fresh ----
await page.goto(BASE, { waitUntil: "load" });
await page.waitForTimeout(1100);
await page.screenshot({ path: `${OUT}/d01-home-desktop.png` });

// ---- 4P Tabletop (4th mode card) ----
await page.locator("#play .grid").first().locator("button").nth(3).click();
await page.getByRole("button", { name: /Seat Setup/ }).click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/d02-setup-4p.png`, fullPage: true });
await page.getByRole("button", { name: /शुरू करें/ }).click();
await page.locator('[data-testid="arena"]').waitFor({ timeout: 8000 });
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/d03-arena-4p-ready.png` });

await waitPhase(page, "ready");
await page.keyboard.down("q");
await page.keyboard.down("p");
await page.keyboard.down("z");
await page.keyboard.down("m");
await waitPhase(page, "window");
await page.waitForTimeout(420);
await page.screenshot({ path: `${OUT}/d04-arena-4p-window.png` });
const canFly4 = await page.locator('[data-testid="arena"]').getAttribute("data-canfly");
if (canFly4 === "true") {
  await page.keyboard.up("q");
  await page.keyboard.up("p");
  await page.keyboard.up("z");
  await page.keyboard.up("m");
}
await waitPhase(page, "reveal");
if (canFly4 !== "true") {
  await page.keyboard.up("q");
  await page.keyboard.up("p");
  await page.keyboard.up("z");
  await page.keyboard.up("m");
}
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/d05-arena-4p-reveal.png` });

// Pause overlay
await page.getByRole("button", { name: /Pause/ }).click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/d06-pause.png` });
await page.getByRole("button", { name: /Resume/ }).click();
await page.waitForTimeout(400);

// ---- 2P Pass & Play (2nd mode card) ----
await page.goto(BASE, { waitUntil: "load" });
await page.waitForTimeout(900);
await page.locator("#play .grid").first().locator("button").nth(1).click();
await page.getByRole("button", { name: /Seat Setup/ }).click();
await page.waitForTimeout(500);
await page.getByRole("button", { name: /शुरू करें/ }).click();
await page.locator('[data-testid="arena"]').waitFor({ timeout: 8000 });
await page.waitForTimeout(900);
await page.screenshot({ path: `${OUT}/d07-arena-2p-ready.png` });

await waitPhase(page, "ready");
await page.keyboard.down("Space");
await page.keyboard.down("Enter");
await waitPhase(page, "window");
await page.waitForTimeout(420);
await page.screenshot({ path: `${OUT}/d08-arena-2p-window.png` });
const canFly2 = await page.locator('[data-testid="arena"]').getAttribute("data-canfly");
if (canFly2 === "true") {
  await page.keyboard.up("Space");
  await page.keyboard.up("Enter");
}
await waitPhase(page, "reveal");
if (canFly2 !== "true") {
  await page.keyboard.up("Space");
  await page.keyboard.up("Enter");
}
await page.waitForTimeout(700);
await page.screenshot({ path: `${OUT}/d09-arena-2p-reveal.png` });

await browser.close();
console.log("Desktop errors:", errors.length);
for (const e of errors.slice(0, 20)) console.log(e);
console.log("DESKTOP SHOTS DONE");
