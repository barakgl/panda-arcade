// One touch client and seven WebSocket players test a full Arcade room.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
const port = process.env.BRAWL_PORT || "18871";
const server = spawn(process.execPath, ["dist/server.js"], {
  env: { ...process.env, BIND: "127.0.0.1", PORT: port },
  stdio: ["ignore", "pipe", "inherit"],
});
const sockets = [],
  errors = [];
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
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  p.on("pageerror", (err) => errors.push(err.message));
  const shot = async (n) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + "/full-" + n + ".png" });
  };
  await p.goto("http://127.0.0.1:" + port);
  await p.tap("#create");
  await p.waitForSelector("#qr svg");
  const code = await p.innerText("#room");
  for (let i = 1; i < 8; i++) {
    const ws = new WebSocket("ws://127.0.0.1:" + port + "/ws");
    sockets.push(ws);
    await once(ws, "open");
    let rev = -1;
    ws.on("message", (msg) => {
      const f = JSON.parse(msg.toString());
      if (f.error) errors.push(f.error);
      if (f.rev === undefined || rev === f.rev) return;
      rev = f.rev;
      const send = (t, extra) =>
        ws.send(JSON.stringify({ roundId: f.roundId, rev, t, ...extra }));
      if (f.phase === "VOTING") send("vote", { id: "brawl-lantern" });
      if (f.phase === "LOADING") send("ready");
      if (f.phase === "PLAYING") send("i", { v: [0, 0, 0, 0, 0, 1024] });
    });
    ws.send(JSON.stringify({ t: "join", code, look: { who: i + 1 } }));
  }
  await p.waitForSelector("#list .player:nth-child(8)");
  await p.tap("#start");
  await p.tap("#vote-brawl-lantern");
  await p.waitForSelector("#brawl[data-phase=PLAYING]", { timeout: 39000 });
  await p.waitForTimeout(900);
  assert.equal(await p.locator("#brawl .player").count(), 8);
  await shot("match");
  await p.reload();
  await p.waitForSelector("#brawl[data-phase=PLAYING]");
  await p.waitForTimeout(580);
  assert.equal(await p.locator("#brawl .player").count(), 8);
  await p.tap("#brawl #skill");
  await p.waitForSelector("#brawl #skill.charging");
  await shot("rejoined");
  assert.deepEqual(errors, []);
  console.log("Eight seats and rejoin passed");
} finally {
  for (const ws of sockets) ws.terminate();
  await browser?.close();
  server.kill();
}
