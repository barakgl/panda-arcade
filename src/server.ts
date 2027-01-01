import { createServer, type RequestListener } from "node:http";
import { networkInterfaces } from "node:os";
import { randomBytes, randomInt } from "node:crypto";
import { readFileSync, appendFile } from "node:fs";
import { WebSocketServer, WebSocket } from "ws";
import { Room, STEP } from "./room";
declare const PRIVATE_CAST: boolean;
const port = Number(process.env.PORT || 8787);
const lan = process.argv.includes("--lan");
const bind = process.env.BIND || (PRIVATE_CAST ? "127.0.0.1" : "0.0.0.0");
const addresses = Object.entries(networkInterfaces())
  .filter(
    ([name]) =>
      !lan ||
      ![
        "tailscale",
        "wsl",
        "docker",
        "vpn",
        "virtualbox",
        "vmware",
        "zerotier",
      ].some((k) => name.toLowerCase().includes(k)),
  )
  .flatMap(([, entries]) => entries ?? [])
  .filter((i) => i?.family === "IPv4" && !i.internal)
  .map((i) => i!.address)
  .filter(
    (ip) =>
      !lan ||
      ip.startsWith("192.168.") ||
      ip.startsWith("10.") ||
      (ip.startsWith("172.") &&
        Number(ip.split(".")[1]) >= 16 &&
        Number(ip.split(".")[1]) <= 31),
  );
const rank = (ip: string) =>
  ip.startsWith("192.168.")
    ? 0
    : ip.startsWith("10.")
      ? 1
      : ip.startsWith("172.")
        ? 2
        : 3;
addresses.sort((a, b) => rank(a) - rank(b));
const origin = lan
  ? ""
  : process.env.PUBLIC_URL
    ? new URL(process.env.PUBLIC_URL).origin
    : bind === "127.0.0.1"
      ? "http://127.0.0.1:" + port
      : "";
const files = new Map(
  [
    "index.html",
    "client.js",
    "style.css",
    "river.png",
    "brawl-alps.png",
    "brawl-aurora.png",
    "brawl-lantern.png",
    "brawl-caldera.png",
    "THREE-LICENSE.txt",
  ].map((f) => ["/" + f, readFileSync(new URL(f, import.meta.url))]),
);
const serve: RequestListener = (req, res) => {
  if (
    lan &&
    !["localhost", "127.0.0.1", ...addresses].includes(
      (req.headers.host || "").split(":")[0],
    )
  ) {
    res.writeHead(403).end();
    return;
  }
  const path = req.url?.split("?")[0] || "/",
    body = files.get(path === "/" ? "/index.html" : path);
  if (!body) {
    res.writeHead(404).end();
    return;
  }
  res
    .writeHead(200, {
      "Content-Type":
        (path.endsWith(".png")
          ? "image/png"
          : path.endsWith(".js")
            ? "application/javascript"
            : path.endsWith(".css")
              ? "text/css"
              : path.endsWith(".txt")
                ? "text/plain"
                : "text/html") + "; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    })
    .end(body);
};
const wss = new WebSocketServer({
  noServer: true,
  path: "/ws",
  maxPayload: 26 * 1024,
  perMessageDeflate: false,
});
type Client = {
  ws: WebSocket;
  room: Room;
  code: string;
  id: string;
  token: string;
  alive: boolean;
  lastIdea: number;
  lastState?: string;
  lastPhoto?: number;
};
const rooms = new Map<string, Room>(),
  sessions = new Map<string, Client>();
function send(ws: WebSocket, m: unknown) {
  if (ws.readyState === 1 && ws.bufferedAmount < 65536)
    ws.send(JSON.stringify(m));
}
const code = () =>
  Array.from(
    { length: 4 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[randomInt(24)],
  ).join("");
function broadcastPhoto(owner: Client, skipOwner = false) {
  const payload = JSON.stringify({
    photoUpdate: true,
    id: owner.id,
    data: owner.room.photos.get(owner.id) || "",
  });
  for (const c of sessions.values())
    if (
      c.room === owner.room &&
      c.ws.readyState === 1 &&
      !(skipOwner && c === owner)
    ) {
      if (c.ws.bufferedAmount > 256 * 1024) c.ws.terminate();
      else c.ws.send(payload);
    }
}
wss.on("connection", (ws, req) => {
  if (
    req.headers.origin &&
    req.headers.origin !== origin &&
    req.headers.origin !== "http://" + req.headers.host &&
    req.headers.origin !== "https://" + req.headers.host
  ) {
    ws.close(1008);
    return;
  }
  let c: Client | undefined,
    tick = Date.now(),
    count = 0;
  const timeout = setTimeout(() => {
    if (!c) ws.terminate();
  }, 10000);
  ws.on("error", () => ws.terminate());
  ws.on("pong", () => {
    if (c) c.alive = true;
  });
  ws.on("close", () => {
    clearTimeout(timeout);
    if (c?.ws === ws && sessions.has(c.token)) c.room.connect(c.id, false);
  });
  ws.on("message", (raw) => {
    if (Date.now() - tick >= 1000) {
      tick = Date.now();
      count = 0;
    }
    if (++count > 60) {
      ws.close(1008);
      return;
    }
    let m;
    try {
      m = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (!m || typeof m.t !== "string") return;
    const error = (message: string) => send(ws, { error: message });
    if (!c) {
      if (m.t !== "join") return;
      if (typeof m.code !== "string" || m.code.length > 4)
        return error("Check your room code");
      let key = m.code.toUpperCase();
      const old = sessions.get(m.token);
      if (m.token && (!old || old.code !== key || !old.room.people.has(old.id)))
        return error("Seat expired. Join again.");
      if (old) {
        const previous = old.ws;
        c = old;
        c.ws = ws;
        c.lastState = "";
        c.alive = true;
        previous.close(4001);
        c.room.connect(c.id, true);
      } else {
        if (!key) {
          if (rooms.size >= 128) return error("Host is full");
          do {
            key = code();
          } while (rooms.has(key));
          rooms.set(key, new Room());
        }
        const room = rooms.get(key);
        if (!room) return error("Check your room code");
        const id = randomBytes(6).toString("hex"),
          token = randomBytes(24).toString("hex");
        if (!room.join(id, m.look))
          return error("Room full or playing. Try again in the lobby.");
        c = { id, room, ws, code: key, token, alive: true, lastIdea: 0 };
        sessions.set(token, c);
      }
      if (!old && m.photo && c.room.setPhoto(c.id, m.photo))
        broadcastPhoto(c, true);
      const base =
        origin ||
        (/^localhost:|^127[.]0[.]0[.]1:/.test(req.headers.host || "")
          ? "http://" + (addresses[0] || "localhost") + ":" + port
          : "http://" + req.headers.host);
      send(ws, {
        welcome: true,
        photos: Object.fromEntries(c.room.photos),
        id: c.id,
        token: c.token,
        code: key,
        look: c.room.people.get(c.id),
        url: base + "/?room=" + key,
      });
      send(ws, c.room.state());
      return;
    }
    if (c.ws !== ws) return;
    if (m.t === "photo") {
      if (
        m.rev !== c.room.rev ||
        m.roundId !== c.room.roundId ||
        (m.data && Date.now() - (c.lastPhoto || 0) < 500) ||
        !c.room.setPhoto(c.id, m.data)
      ) {
        send(ws, { notice: "Avatar not changed. Try again in the lobby." });
        return;
      }
      c.lastPhoto = Date.now();
      broadcastPhoto(c);
      return;
    }
    if (m.t === "leave") {
      c.room.connect(c.id, false);
      c.room.photos.delete(c.id);
      c.room.expires.set(c.id, c.room.elapsed);
      broadcastPhoto(c, true);
      sessions.delete(c.token);
      ws.close(1000);
      return;
    }
    if (m.t === "sync") {
      send(ws, c.room.state());
      return;
    }
    if (m.t === "idea" && typeof m.text === "string" && m.text.trim()) {
      if (Date.now() - c.lastIdea < 10000)
        return send(ws, { notice: "Wait ten seconds between ideas." });
      c.lastIdea = Date.now();
      appendFile(
        "suggestions.jsonl",
        JSON.stringify({ at: new Date(), idea: m.text.trim().slice(0, 500) }) +
          "\n",
        { mode: 0o600 },
        (e) =>
          send(ws, {
            notice: e ? "Could not save idea" : "Idea saved on host!",
          }),
      );
      return;
    }
    c.room.handle(c.id, m);
  });
});
let last = performance.now(),
  acc = 0,
  net = 0;
setInterval(() => {
  const now = performance.now();
  acc += Math.min(0.2, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    for (const r of rooms.values()) r.tick(STEP);
    acc -= STEP;
  }
  if (now - net < 49) return;
  net = now;
  for (const [key, r] of rooms)
    if (!r.people.size) {
      r.game?.dispose();
      rooms.delete(key);
    }
  const frames = new Map<Room, string>();
  for (const [token, c] of sessions) {
    if (!c.room.people.has(c.id)) {
      broadcastPhoto(c, true);
      sessions.delete(token);
      continue;
    }
    if (c.ws.readyState !== 1 || c.ws.bufferedAmount >= 65536) continue;
    if (!frames.has(c.room)) frames.set(c.room, JSON.stringify(c.room.state()));
    const payload = frames.get(c.room)!;
    if (payload !== c.lastState) {
      c.ws.send(payload);
      c.lastState = payload;
    }
  }
}, 8);
setInterval(() => {
  for (const c of sessions.values())
    if (c.ws.readyState === 1) {
      if (!c.alive) c.ws.terminate();
      else {
        c.alive = false;
        c.ws.ping();
      }
    }
}, 10000);
for (const address of new Set(lan ? ["127.0.0.1", ...addresses] : [bind])) {
  const server = createServer(serve);
  server.on("upgrade", (req, socket, head) => {
    if (
      lan &&
      !["localhost", "127.0.0.1", ...addresses].includes(
        (req.headers.host || "").split(":")[0],
      )
    ) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) =>
      wss.emit("connection", ws, req),
    );
  });
  server.on("error", (err) => {
    console.error("Could not listen on", address, err.message);
    process.exit(1);
  });
  server.listen(port, address, () =>
    console.log("Panda Arcade", origin || "http://" + address + ":" + port),
  );
}
if (lan && !addresses.length)
  console.warn(
    "No private IPv4 network found. Connect to Wi-Fi or a hotspot and restart.",
  );
