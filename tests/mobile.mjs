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
  await p.goto(base + "/?debug");
  await p.waitForTimeout(700);
  await screenshot(p, "home");
  await p.tap("#edit");
  const cast = p.locator("#cast button");
  assert.equal(await cast.count(), 9);
  for (let i = 0; i < 9; i++) {
    await cast.nth(i).tap();
    await p.waitForTimeout(100);
    assert.equal(await p.inputValue("#rename"), await cast.nth(i).innerText());
  }
  await cast.nth(3).tap();
  await p.tap("#choices button:nth-child(2)");
  await screenshot(p, "builder");
  await p.tap("#save");
  await p.fill("#name", "Coco");
  await p.tap("#create");
  await p.waitForSelector("#qr svg");
  const code = await p.innerText("#room");
  assert.equal(code.length, 4);
  await q.goto(base + "/?room=" + code);
  await q.waitForSelector("#list .player:nth-child(2)");
  await p.waitForTimeout(500);
  await screenshot(p, "lobby");
  await screenshot(q, "guest");
  const avatar = await q
    .locator("#list .player img")
    .last()
    .getAttribute("alt");
  await q.reload();
  await q.waitForSelector("#list .player:nth-child(2)");
  assert.equal(
    await q.locator("#list .player img").last().getAttribute("alt"),
    avatar,
  );
  assert.equal(await q.locator("#list .player").count(), 2);
  for (let i = 0; i < 3; i++) {
    await p.tap("#start");
    await p.tap("#vote-rush");
    await q.tap(i === 0 ? "#vote-ice" : "#vote-rush");
    if (!i) await screenshot(p, "vote");
    await p.waitForSelector("body.game #call:empty", { state: "attached" });
    await p.waitForTimeout(350);
    if (!i) {
      await screenshot(q, "landscape");
      await screenshot(p, "portrait");
      for (const page of [p, q])
        assert.ok(
          await page.evaluate(
            () => document.querySelector("canvas").clientWidth === innerWidth,
          ),
        );
      await q.reload();
      await q.waitForSelector("body.game #call:empty", { state: "attached" });
    }
    await p.keyboard.down("ArrowDown");
    await p.keyboard.press("Space");
    await p.waitForSelector("#results");
    await p.keyboard.up("ArrowDown");
    if (!i) await screenshot(p, "results");
    await p.waitForSelector("#start");
    await p.waitForTimeout(750);
    console.log("round", i + 1, "completed");
  }
  assert.equal(await p.locator("canvas").count(), 1);
  assert.deepEqual(errors, []);
  await p.evaluate(() => {
    const gl = document.querySelector("canvas").getContext("webgl2");
    const loss = gl.getExtension("WEBGL_lose_context");
    if (!loss) throw Error("Missing context loss extension");
    loss.loseContext();
    setTimeout(() => loss.restoreContext(), 650);
  });
  await p.getByText("Graphics restored").waitFor({ timeout: 6000 });
  assert.ok(memory.length >= 4);
  assert.deepEqual(memory.at(-1), memory[0]);
} finally {
  await browser.close();
}
