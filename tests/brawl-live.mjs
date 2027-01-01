// Run after npm run build. CHROME may specify a local Chromium executable.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { once } from "node:events";
const port = process.env.BRAWL_PORT || "18863";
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
  const map = process.env.MAP || "aurora",
    vote = "#vote-brawl-" + map;
  await Promise.all([p.tap(vote), q.tap(vote)]);
  await q.waitForTimeout(700);
  await shot(p, "vote");
  await shot(q, "wide");
  await q.waitForSelector("#brawl[data-phase=COUNTDOWN]", { timeout: 38000 });
  await shot(q, "count");
  for (const page of [p, q])
    await page.waitForSelector("#brawl[data-phase=PLAYING]");
  await p.waitForTimeout(1150);
  await shot(p, "portrait");
  await shot(q, "match");
  await p.setViewportSize({ width: 844, height: 390 });
  const otherY = () =>
    q
      .locator("#brawl .tag:not(.mine)")
      .evaluate((el) => el.getBoundingClientRect().top);
  const before = await otherY();
  await p.tap("#brawl #alt");
  await p.waitForSelector("#brawl #alt.charging");
  await q.waitForFunction(
    (baseline) =>
      document
        .querySelector("#brawl")
        .shadowRoot.querySelector(".tag:not(.mine)")
        .getBoundingClientRect().top <
      baseline - 12,
    before,
  );
  await q.tap("#brawl #skill");
  await q.waitForSelector("#brawl #skill.charging");
  await q.tap("#brawl #help");
  await shot(q, "guide");
  await q.tap("#brawl #close");
  await p.keyboard.down("KeyA");
  await q.waitForSelector("#results", { timeout: 28000 });
  await p.keyboard.up("KeyA");
  await p.waitForSelector("#results");
  assert.equal(await p.innerText("#champ"), await q.innerText("#champ"));
  assert.equal(await q.locator("#brawl").count(), 0);
  await shot(q, "results");
  await p.waitForSelector("#lobby");
  await q.waitForSelector("#lobby");
  await p.tap("#start");
  await q.waitForSelector("#vote-football");
  assert.deepEqual(errors, []);
  console.log(
    "Two players finished Brawl, agreed on the winner and could vote again.",
  );
} finally {
  await browser?.close();
  server.kill();
}
