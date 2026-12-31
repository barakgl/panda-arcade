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
  await p.waitForSelector("#timer:text-is('20s')");
  const start = Date.now();
  await p.tap("#vote-football");
  await q.tap("#vote-football");
  await screenshot(q, "timerLandscape");
  await screenshot(p, "timerPortrait");
  await p.waitForSelector("#timer:text-is('1s')");
  await p.waitForSelector("#timer:empty", { state: "attached" });
  const elapsed = Date.now() - start;
  console.log("Voting ms", elapsed);
  assert.ok(elapsed > 18500 && elapsed < 21500);
  await q.waitForSelector("#call:text-is('3')");
  await p.waitForSelector("body.game #call:empty", { state: "attached" });
  await screenshot(q, "matchWide");
  await screenshot(p, "match");
  await q.keyboard.down("ArrowDown");
  await q.waitForTimeout(650);
  await q.keyboard.up("ArrowDown");
  const skill = await p.locator("#skill").boundingBox();
  await p.mouse.move(skill.x + 30, skill.y + 30);
  await p.mouse.down();
  await p.keyboard.down("ArrowUp");
  await p.waitForSelector("#skill:text-is('SHOOT')", { timeout: 4000 });
  await p.keyboard.up("ArrowUp");
  await p.waitForTimeout(660);
  await screenshot(p, "aim");
  await p.mouse.up();
  await q.waitForSelector("#call:text-is('GOAL!')", { timeout: 5000 });
  assert.deepEqual(errors, []);
  console.log("Pass: vote, ready, dribble and shoot");
} finally {
  await browser.close();
}
