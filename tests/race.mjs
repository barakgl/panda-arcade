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
    if (m.type() === "error") console.log(m.text());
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
  const p = await screen(844, 390),
    q = await screen(390, 844);
  await p.goto(base);
  await p.tap("#create");
  await p.waitForSelector("#qr svg");
  await q.goto(base + "/?room=" + (await p.innerText("#room")));
  await q.waitForSelector("#list .player:nth-child(2)");
  await p.tap("#start");
  await p.waitForSelector("#vote-race");
  assert.equal(await p.locator("#cards > *").count(), 4);
  await p.tap("#vote-race");
  await q.tap("#vote-race");
  await screenshot(p, "raceVote");
  await p.waitForSelector("body.game #call:empty", { state: "attached" });
  await p.waitForTimeout(350);
  await screenshot(p, "raceWide");
  await screenshot(q, "raceTall");

  const gas = await p.locator("#pedals button:last-child").boundingBox();
  await p.mouse.move(gas.x + 28, gas.y + 29);
  await p.mouse.down();
  await p.waitForTimeout(1280);
  await screenshot(p, "speed");
  await p.waitForSelector("#dash:enabled", { timeout: 11000 });
  await p.keyboard.press("Space");
  await p.waitForSelector("#dash:disabled", { timeout: 2000 });
  await p.waitForTimeout(700);
  await screenshot(p, "curve");
  await q.reload();
  await q.waitForSelector("#info:text('LAP 1')");
  await p.waitForSelector("#info:text('LAP 2')", { timeout: 60000 });
  await screenshot(p, "lap2");
  await p.waitForSelector("#info:text('LAP 3')", { timeout: 60000 });
  await p.waitForSelector("#call:text('Finished')", { timeout: 60000 });
  await p.mouse.up();
  await p.waitForSelector("#results", { timeout: 30000 });
  assert.match(await p.innerText("#champ"), /wins/);
  await q.waitForSelector("#lobby");
  assert.deepEqual(errors, []);
  console.log("Three laps, reconnect, finish and return passed");
} finally {
  await browser.close();
}
