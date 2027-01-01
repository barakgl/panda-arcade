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
  await p.waitForSelector("#vote-tour");
  assert.equal(await p.locator("#cards > *").count(), 4);
  await p.tap("#vote-tour");
  await q.tap("#vote-tour");
  await screenshot(p, "tourVote");
  await p.waitForSelector("body.game #call:empty", { state: "attached" });
  await p.waitForTimeout(350);
  await screenshot(q, "tour-portrait");
  await p.tap("#skill");
  await q.tap("#dash");
  await p.waitForSelector("#hud[data-leg=foot]", { state: "attached" });
  await q.waitForSelector("#hud[data-leg=foot]", { state: "attached" });
  await q.reload();
  await q.waitForSelector("#hud[data-leg=foot]", { state: "attached" });
  console.log("Gear choices and reconnect passed");
  await screenshot(q, "tour-tall");
  await p.waitForSelector("#hud[data-leg=pack]", { state: "attached" });
  await p.waitForTimeout(3600);
  await screenshot(p, "tour-trunk");
  const help = await p.locator("#skill").boundingBox();
  const turn = await p.locator("#dash").boundingBox();
  assert.ok(help.y + help.height < turn.y, "Packing actions must not overlap");
  await p.tap("#skill");
  await p.waitForTimeout(900);
  await screenshot(p, "tour-help");
  await p.waitForSelector("#hud[data-leg=road]", {
    timeout: 98000,
    state: "attached",
  });
  await p.keyboard.down("ArrowUp");
  await p.waitForTimeout(3500);
  await screenshot(p, "tour-gas");
  await p.tap("#throttle");
  await p.waitForSelector("#throttle[aria-pressed=true]");
  await p.tap("#view");
  await p.waitForTimeout(500);
  await screenshot(p, "tour-high");
  await p.keyboard.up("ArrowUp");
  assert.deepEqual(errors, []);
  console.log("Live two-player start, packing, drive and high camera passed");
} finally {
  await browser.close();
}
