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

  await p.tap("#view");
  await p.waitForTimeout(550);
  await screenshot(p, "motorHigh");
  await p.reload();
  await p.waitForSelector("#view:text-is('High')");
  const session = await p.context().newCDPSession(p);
  async function point(selector, id) {
    const r = await p.locator(selector).boundingBox();
    return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  const gas = await point("#pedals button:last-child", 1),
    right = await point("#steering button:last-child", 2);
  const touch = (type, touchPoints) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [gas]);
  await touch("touchStart", [gas, right]);
  await p.waitForTimeout(370);
  assert.equal(await p.locator(".drivePad .pressed").count(), 2);
  await screenshot(p, "twoThumbs");
  await touch("touchMove", [
    { ...gas, y: gas.y - 75 },
    { ...right, y: right.y - 75 },
  ]);
  await p.waitForTimeout(180);
  assert.equal(await p.locator("#dash.pressed,#drift.pressed").count(), 2);
  await touch("touchMove", [gas, right]);
  await touch("touchEnd", []);
  await p.waitForTimeout(200);
  assert.equal(await p.locator(".drivePad .pressed").count(), 0);
  assert.equal(await p.locator("#dash.pressed,#drift.pressed").count(), 0);
  const reverse = await point("#pedals button:first-child", 3);
  await touch("touchStart", [reverse]);
  await p.waitForTimeout(110);
  assert.equal(
    await p.locator("#pedals button:first-child.pressed").count(),
    1,
  );
  assert.equal(await p.locator("#steering .pressed").count(), 0);
  await touch("touchEnd", []);
  assert.deepEqual(errors, []);
  console.log("Split controls and camera passed");
} finally {
  await browser.close();
}
