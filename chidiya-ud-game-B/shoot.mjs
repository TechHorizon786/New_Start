/* Temporary E2E + screenshot verification with Playwright. */
import { chromium } from "playwright";
import fs from "node:fs";

const OUT = "shots";
fs.mkdirSync(OUT, { recursive: true });
const BASE = "http://127.0.0.1:4173/";
const errors = [];

function attach(page, tag) {
  page.on("console", (m) => {
    if (m.type() === "error") {
      const t = m.text();
      if (!/favicon|Failed to load resource/i.test(t)) errors.push(`[${tag}] console: ${t}`);
    }
  });
  page.on("pageerror", (e) => errors.push(`[${tag}] pageerror: ${e.message}`));
}

const waitPhase = (page, phase, timeout = 14000) =>
  page.waitForFunction(
    (p) => document.querySelector('[data-testid="arena"]')?.getAttribute("data-phase") === p,
    phase,
    { timeout },
  );

async function playCorrectRound(page) {
  await waitPhase(page, "ready");
  await page.keyboard.down("Space");
  await waitPhase(page, "window");
  const canFly = await page.locator('[data-testid="arena"]').getAttribute("data-canfly");
  await page.waitForTimeout(260);
  if (canFly === "true") {
    await page.keyboard.up("Space");
    await waitPhase(page, "reveal");
  } else {
    await waitPhase(page, "reveal");
    await page.keyboard.up("Space");
  }
  await page.waitForTimeout(500);
  return canFly;
}

const browser = await chromium.launch({ headless: true });

// ------------------------------------------------------- A) Mobile Solo ----
{
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await ctx.newPage();
  attach(page, "mobile");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${OUT}/01-home-hero-mobile.png` });
  await page.screenshot({ path: `${OUT}/01b-home-full-mobile.png`, fullPage: true });

  await page.getByRole("button", { name: /खेल शुरू करें/ }).first().click();
  await page.waitForTimeout(700);
  await page.getByText("Seat Setup").first().waitFor({ timeout: 5000 });
  await page.screenshot({ path: `${OUT}/02-setup-solo-mobile.png`, fullPage: true });

  await page.getByRole("button", { name: /शुरू करें/ }).click();
  await page.locator('[data-testid="arena"]').waitFor({ timeout: 8000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/03-arena-ready-mobile.png` });

  // Round 1 — play correctly and capture the window burst.
  await waitPhase(page, "ready");
  await page.keyboard.down("Space");
  await waitPhase(page, "window");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/04-arena-window-mobile.png` });
  const canFly1 = await page.locator('[data-testid="arena"]').getAttribute("data-canfly");
  if (canFly1 === "true") await page.keyboard.up("Space");
  await waitPhase(page, "reveal");
  if (canFly1 !== "true") await page.keyboard.up("Space");
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/05-arena-reveal-mobile.png` });

  // More correct rounds until a non-flyer appears, then deliberately fly it.
  let gotRoast = false;
  for (let r = 0; r < 7 && !gotRoast; r++) {
    await waitPhase(page, "ready");
    await page.keyboard.down("Space");
    await waitPhase(page, "window");
    const canFly = await page.locator('[data-testid="arena"]').getAttribute("data-canfly");
    await page.waitForTimeout(330);
    if (canFly === "false") {
      await page.keyboard.up("Space"); // WRONG on a ground animal
      gotRoast = true;
      await page.waitForTimeout(650);
      await page.screenshot({ path: `${OUT}/06-roast-out-mobile.png` });
      await page.waitForFunction(
        () => document.body.innerText.includes("मैच खत्म") || document.body.innerText.includes("Game Over"),
        null,
        { timeout: 9000 },
      );
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/07-summary-solo-mobile.png`, fullPage: true });
    } else {
      await page.keyboard.up("Space");
      await waitPhase(page, "reveal");
      await page.waitForTimeout(450);
    }
  }
  console.log("mobile roast captured:", gotRoast);
  await ctx.close();
}

// ---------------------------------------------------- B) Desktop 4P --------
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  attach(page, "desktop");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/08-home-desktop.png` });

  await page.getByRole("button", { name: /4P Tabletop/ }).click();
  await page.getByRole("button", { name: /Seat Setup/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/09-setup-4p-desktop.png`, fullPage: true });

  await page.getByRole("button", { name: /शुरू करें/ }).click();
  await page.locator('[data-testid="arena"]').waitFor({ timeout: 8000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/10-arena-4p-ready-desktop.png` });

  await waitPhase(page, "ready");
  await page.keyboard.down("q");
  await page.keyboard.down("p");
  await page.keyboard.down("z");
  await page.keyboard.down("m");
  await waitPhase(page, "window");
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${OUT}/11-arena-4p-window-desktop.png` });
  const canFly = await page.locator('[data-testid="arena"]').getAttribute("data-canfly");
  if (canFly === "true") {
    await page.keyboard.up("q");
    await page.keyboard.up("p");
    await page.keyboard.up("z");
    await page.keyboard.up("m");
  }
  await waitPhase(page, "reveal");
  if (canFly !== "true") {
    await page.keyboard.up("q");
    await page.keyboard.up("p");
    await page.keyboard.up("z");
    await page.keyboard.up("m");
  }
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/12-arena-4p-reveal-desktop.png` });

  await page.getByRole("button", { name: /Pause/ }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/13-pause-desktop.png` });
  await page.getByRole("button", { name: /Resume/ }).click();
  await page.waitForTimeout(400);

  // Quick 2P pass-and-play layout check.
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /2P Pass & Play/ }).click();
  await page.getByRole("button", { name: /Seat Setup/ }).click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /शुरू करें/ }).click();
  await page.locator('[data-testid="arena"]').waitFor({ timeout: 8000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/14-arena-2p-desktop.png` });

  await ctx.close();
}

await browser.close();
console.log("\nCollected browser errors:", errors.length);
for (const e of errors.slice(0, 25)) console.log(e);
if (errors.length > 0) process.exitCode = 1;
console.log("SHOTS DONE");
