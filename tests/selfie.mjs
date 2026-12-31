import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ executablePath: process.env.CHROME });
const base = process.env.TEST_URL || "http://127.0.0.1:8787";
const errors = [];
const phone = async () => {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("error", e.message);
  });
  p.setDefaultTimeout(12000);
  return p;
};
const shot = async (p, name) => {
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
};
try {
  const p = await phone(),
    q = await phone(),
    other = await phone();
  await p.goto(base);
  await p.tap("#edit");
  await shot(p, "photoPicker");
  await p.tap("#selfie");
  // Synthetic test graphic, no camera or photos required.
  const buffer = Buffer.from(
    await p.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 350;
      canvas.height = 300;
      const c = canvas.getContext("2d");
      c.fillStyle = "#ffc537";
      c.fillRect(0, 0, 350, 300);
      c.fillStyle = "#232445";
      c.fillRect(115, 100, 25, 30);
      c.fillRect(210, 100, 25, 30);
      c.beginPath();
      c.arc(175, 155, 50, 0, Math.PI);
      c.fill();
      return canvas.toDataURL().split(",")[1];
    }),
    "base64",
  );
  await p.setInputFiles("#library", {
    name: "sample.png",
    mimeType: "image/png",
    buffer,
  });
  await p.waitForSelector("#crop");
  await p.locator("#zoom").press("ArrowRight");
  await shot(p, "crop");
  await p.tap("#usePhoto");
  await p.tap("#save");
  await p.reload();
  await p.waitForTimeout(400);
  await shot(p, "saved");
  await p.tap("#create");
  await p.tap("#decline");
  await p.waitForSelector("#qr svg");
  assert.equal(await p.locator("#list img[alt=Selfie]").count(), 0);
  const code = await p.innerText("#room");
  await q.goto(base + "/?room=" + code);
  await q.waitForSelector("#list .player:nth-child(2)");
  await other.goto(base);
  await other.tap("#create");
  await other.waitForSelector("#qr svg");
  await p.tap("#edit");
  await p.tap("#saved");
  await p.tap("#save");
  await p.tap("#allow");
  const selfie = "#list img[alt=Selfie]";
  await q.waitForSelector(selfie);
  await q.reload();
  await q.waitForSelector(selfie);
  assert.equal(await other.locator(selfie).count(), 0);
  assert.equal(
    await q.evaluate(() => localStorage.getItem("arcade-selfie-v1")),
    null,
  );
  await p.tap("#start");
  await p.tap("#vote-rush");
  await q.tap("#vote-rush");
  await q.waitForSelector("body.game #call:empty", {
    state: "attached",
    timeout: 45000,
  });
  await q.tap("#skill");
  await q.waitForSelector("#skill.armed", { timeout: 2000 });
  await shot(q, "guard");
  await q.waitForTimeout(650);
  await shot(q, "selfieRound");
  await q.keyboard.down("ArrowUp");
  await q.keyboard.press("Space");
  await q.waitForSelector("#places img[alt=Selfie]", { timeout: 40000 });
  await shot(q, "selfieWinner");
  await p.waitForSelector("#start");
  await p.tap("#edit");
  await p.tap("#erase");
  await q.waitForSelector(selfie, { state: "detached" });
  assert.equal(
    await p.evaluate(() => localStorage.getItem("arcade-selfie-v1")),
    null,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS crop, persistence, decline, sharing, room isolation, refresh, play, results and removal",
  );
} finally {
  await b.close();
}
