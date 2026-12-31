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
  await p.tap("#vote-football");
  await q.tap("#vote-football");
  await screenshot(q, "ballot");
  await p.waitForSelector("body.game #call:empty", { state: "attached" });
  await screenshot(p, "football");
  await screenshot(q, "pitch");
  await q.keyboard.down("ArrowRight");
  await q.waitForTimeout(800);
  await q.keyboard.up("ArrowRight");
  await p.keyboard.down("ArrowUp");
  await p.waitForTimeout(1200);
  await p.keyboard.up("ArrowUp");
  await p.waitForSelector("#call:text('GOAL!')", { timeout: 6000 });
  await screenshot(p, "scored");
  await q.reload();
  await q.waitForSelector("body.game #call:empty", { state: "attached" });
  assert.match(await q.innerText("#info"), /Red 1/);
  await p.waitForSelector("#results", { timeout: 150000 });
  assert.match(await p.innerText("#champ"), /Red wins/);
  await screenshot(p, "cup");
  await q.waitForSelector("#lobby");
  await q.tap("#leave");
  await p.waitForSelector("#list .player:nth-child(2)", {
    state: "detached",
    timeout: 3500,
  });
  assert.deepEqual(errors, []);
  console.log("Football passed");
} finally {
  await browser.close();
}
