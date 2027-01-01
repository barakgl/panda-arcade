// Run after npm run build. CHROME may specify a local Chromium executable.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
const port = process.env.PEAK_PORT || "18973";
const base = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  [process.env.ARCADE_SERVER || "dist/server.js"],
  {
    env: { ...process.env, PORT: port, BIND: "127.0.0.1" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Server did not start");
    }),
  ]);
  browser = await chromium.launch({
    executablePath: process.env.CHROME,
    args: ["--enable-unsafe-swiftshader"],
  });
  const errors = [];
  const open = async (width, height) => {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      if (errors.length < 4) console.log(e.stack?.slice(0, 430));
    });
    p.on("console", (e) => {
      if (e.type() === "error" && errors.length < 3) {
        errors.push(e.text());
        console.log(e.text().slice(0, 160));
      }
    });
    return p;
  };
  const shot = async (p, n) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + "/arcade-" + n + ".png" });
  };
  const p = await open(390, 844),
    q = await open(844, 390);
  await p.goto(base);
  await p.tap("#create");
  await p.waitForSelector("#qr svg");
  await q.goto(base + "/?room=" + (await p.innerText("#room")));
  await q.waitForSelector("#list .player:nth-child(2)");
  await p.tap("#start");

  const boss = !!process.env.PEAK_BOSS;
  for (const page of [p, q])
    await page.tap(boss ? "#vote-peak-chalet" : "#vote-peak-powder");
  await shot(p, "peak-vote");
  await shot(q, "peak-vote-wide");
  for (const page of [p, q])
    await page.waitForSelector("#peak[data-phase=PLAYING]", { timeout: 35000 });
  if (boss) {
    const reach = async (page, key) => {
      await page.keyboard.down("Space");
      await page.keyboard.down(key);
      await page.waitForTimeout(230);
      await page.keyboard.up(key);
      await page.waitForTimeout(490);
      await page.keyboard.up("Space");
      await page.waitForFunction(
        () =>
          document
            .querySelector("#peak .scoreboard small")
            ?.textContent.includes("Open"),
        null,
        { timeout: 5500 },
      );
    };
    await Promise.all([reach(p, "ArrowLeft"), reach(q, "ArrowRight")]);
    await shot(q, "chalet-open");
    await p.close();
    await q.waitForFunction(() =>
      document
        .querySelector("#peak .scoreboard small")
        ?.textContent.includes("Solo"),
    );
    await shot(q, "chalet-solo");
    assert.deepEqual(errors, []);
    console.log(
      "Both balconies opened the shield. Disconnect returned the encounter to solo.",
    );
  } else {
    const rocker = q.locator(".peakMove");
    const rect = await rocker.boundingBox();
    const session = await q.context().newCDPSession(q);
    const touch = (type, touchPoints) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints });
    const right = { x: Math.round(rect.width * 0.67), y: 330, id: 1 };
    await touch("touchStart", [right]);
    await q.waitForFunction(
      () => Number(document.querySelector("#peak").dataset.meters) > 3,
    );
    await touch("touchStart", [right, { x: 780, y: 326, id: 2 }]);
    await q.waitForSelector(".peakJump.down");
    await q.waitForTimeout(300);
    await touch("touchEnd", []);
    await q.tap(".peakBoost");
    await q.waitForSelector(".peakBoost.cool");
    await q.waitForTimeout(1100);
    await shot(q, "peak-run");
    await shot(p, "peak-portrait");
    await p.reload();
    await p.waitForSelector("#peak[data-phase=PLAYING]");
    assert.equal(await p.locator("#peak").count(), 1);
    assert.equal(await p.locator("#peak").getAttribute("data-stage"), "powder");
    assert.deepEqual(errors, []);
    console.log(
      "Panda Peak passed two-phone voting, steering, jump, dash and reconnect",
    );
  }
} finally {
  await browser?.close();
  server.kill();
}
