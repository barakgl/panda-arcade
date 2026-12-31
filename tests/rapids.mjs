import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const errors = [],
  memory = [];
const base = process.env.TEST_URL || "http://127.0.0.1:8787";
const screen = async (width, height) => {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("error", e.message);
  });
  p.on("console", (m) => {
    if (m.text().startsWith("Lobby memory")) {
      console.log(m.text());
      memory.push(JSON.parse(m.text().slice(13)));
    }
  });
  p.setDefaultTimeout(65000);
  return p;
};
const screenshot = async (p, name) => {
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
};
try {
  const p = await screen(390, 844),
    q = await screen(844, 390);
  await p.goto(base);
  await p.tap("#create");
  await p.waitForSelector("#qr svg");
  await q.goto(base + "/?room=" + (await p.innerText("#room")));
  await q.waitForSelector("#list .player:nth-child(2)");
  await p.tap("#start");
  await p.tap("#vote-lagoon");
  await q.tap("#vote-lagoon");
  await q.waitForSelector("body.game #call:empty", { state: "attached" });
  await q.waitForTimeout(600);
  await screenshot(q, "rapidsWide");
  await screenshot(p, "rapids");
  assert.match(await q.innerText("#stock"), /3 LIVES/);
  await p.keyboard.down("ArrowDown");
  await p.waitForSelector("#stock:text('2 LIVES')", { timeout: 5000 });
  await p.keyboard.up("ArrowDown");
  await q.waitForSelector("#tip:text('EDGE BREAKING')", { timeout: 12500 });
  await screenshot(q, "break");
  await q.waitForTimeout(2200);
  await p.keyboard.down("ArrowDown");
  await q.waitForSelector("#results", { timeout: 11000 });
  await p.keyboard.up("ArrowDown");
  await q.waitForSelector("#lobby");
  assert.deepEqual(errors, []);
  console.log("Rapids passed");
} finally {
  await browser.close();
}
