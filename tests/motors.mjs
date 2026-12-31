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
  await p.waitForSelector("#vote-motors");
  assert.equal(await p.locator("#cards > *").count(), 4);
  await p.tap("#vote-motors");
  await q.tap("#vote-motors");
  await screenshot(p, "motorVote");
  await p.waitForSelector("body.game #call:empty", { state: "attached" });
  await p.waitForTimeout(350);
  await screenshot(p, "motorWide");
  await screenshot(q, "motorTall");
  await p.keyboard.down("ArrowUp");
  await p.keyboard.down("Space");
  await p.waitForTimeout(500);
  await screenshot(p, "jet");
  await p.waitForSelector("#call:text-is('GOAL!')", { timeout: 6000 });
  await p.keyboard.up("ArrowUp");
  await p.keyboard.up("Space");
  await q.reload();
  await q.waitForSelector("body.game #call:empty", { state: "attached" });
  assert.match(await q.innerText("#info"), /RED\s+1/);
  await q.tap("#skill");
  await q.waitForSelector("#skill.armed", { timeout: 3000 });
  await screenshot(q, "motorJump");
  await p.keyboard.down("ArrowRight");
  await p.keyboard.down("ShiftLeft");
  await p.keyboard.down("ArrowUp");
  await p.waitForTimeout(830);
  await screenshot(p, "slide");
  await p.keyboard.up("ArrowRight");
  await p.keyboard.up("ShiftLeft");
  await p.keyboard.up("ArrowUp");
  await p.waitForSelector("#results", { timeout: 150000 });
  assert.match(await p.innerText("#champ"), /Red wins/);
  await p.waitForSelector("#lobby");
  assert.deepEqual(errors, []);
  console.log("Motors passed");
} finally {
  await browser.close();
}
