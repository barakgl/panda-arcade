import { raceHud } from "./raceHud";
import { bindDriving } from "./driving";
import { dashboard, radar } from "./motorHud";
import qr from "qrcode-generator";
import { faces, photoEditor, savedFace, sheet, storeFace } from "./selfie";
import games from "arcade-games";
import { GameHost } from "./GameHost";
import { createAssets, portrait } from "./assets";
import { names, suits, hats, opponent } from "./crew/roster";
import { clean, palette, type Player, type Input } from "./types";
import type { Room } from "./room";
import * as sound from "./audio.js";
type State = ReturnType<Room["state"]>;
const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const field = (id: string) => el(id) as HTMLInputElement;
const dialog = (id: string) => el(id) as HTMLDialogElement;
const text = (id: string, v: string) => {
  if (el(id).textContent !== v) el(id).textContent = v;
};
const choices = games.flatMap((plugin) =>
  plugin.options.map((o) => ({ ...o, plugin })),
);
const params = new URLSearchParams(location.search);
let look = clean(
  JSON.parse(localStorage.getItem("arcade-player") || "null") || { who: 1 },
);
let ws: WebSocket | undefined,
  state: State | undefined,
  me = "",
  url = "",
  retry = 0,
  toast = 0,
  active = "",
  lost = false;
let code = params.get("room")?.toUpperCase() || "",
  token = sessionStorage.getItem("seat:" + code) || "";
let x = 0,
  z = 0,
  dash = 0,
  skill = 0,
  boost = 0,
  drift = 0,
  stick: number | undefined,
  last = "",
  sent = 0;
const keys = new Set<string>();
const drivingPads = bindDriving(controls);
const isDriving = () =>
  state?.choice === "tour" ||
  state?.choice === "motors" ||
  state?.choice === "race";
function notify(message: string) {
  clearTimeout(toast);
  elNotice().hidden = false;
  elNotice().textContent = message;
  toast = window.setTimeout(() => (elNotice().hidden = true), 3200);
}
const elNotice = () => document.querySelector("output")!;
const host = new GameHost(
  el("canvas") as HTMLCanvasElement,
  createAssets(),
  (paused) => {
    lost = paused;
    if (paused) {
      neutral();
      notify("Graphics paused. Reconnecting…");
    } else {
      sync();
      notify("Graphics restored");
    }
  },
);
function memory() {
  if (params.has("debug"))
    console.info("Lobby memory", JSON.stringify(host.renderer.info.memory));
}
let draft = savedFace(),
  pending = "",
  savedActive = !!draft && localStorage.getItem("use-selfie") !== "no";
if (savedActive) faces.set("", draft);
function preview(p?: Player) {
  host.preview(p ?? { ...look, id: me, score: 0, online: true });
}
preview();
field("name").value = look.name;
field("code").value = code;
sound.mute(localStorage.getItem("muted") === "true");
function showMute() {
  text("sound", sound.isMuted() ? "×" : "♪");
}
showMute();
window.addEventListener(
  "pointerdown",
  () => {
    sound.unlock();
  },
  { capture: true },
);
button("sound").onclick = () => {
  sound.mute(!sound.isMuted());
  showMute();
  localStorage.setItem("muted", String(sound.isMuted()));
  sound.tone(660);
};
button("full").onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen)
    document.documentElement
      .requestFullscreen()
      .catch(() => notify("Rotate your phone for a wider view"));
  else notify("Rotate your phone for a wider view");
};
function send(m: object) {
  if (ws?.readyState === 1 && ws.bufferedAmount < 65536)
    ws.send(JSON.stringify({ ...m, roundId: state?.roundId, rev: state?.rev }));
}
function connect() {
  if (ws && ws.readyState < 2) return;
  clearTimeout(retry);
  const socket = (ws = new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      "/ws",
  ));
  socket.onopen = () => {
    send({ t: "join", code, token, look, photo: token ? "" : pending });
    pending = "";
  };
  socket.onmessage = (e) => {
    if (ws !== socket) return;
    const m = JSON.parse(e.data);
    if (m.notice) return notify(m.notice);
    if (m.photoUpdate) {
      if (m.data) faces.set(m.id, m.data);
      else faces.delete(m.id);
      signature = "";
      if (state?.phase === "LOBBY") {
        if (m.id === me && !dialog("wardrobe").open) preview();
        render(state);
      }
      return;
    }
    if (m.error) {
      notify(m.error);
      sessionStorage.removeItem("seat:" + code);
      token = "";
      socket.onclose = null;
      socket.close();
      home();
      return;
    }
    if (m.welcome) {
      if (state?.phase === "LOADING") readyRev = -1;
      if (m.look) {
        look = clean(m.look);
        field("name").value = look.name;
      }
      me = m.id;
      faces.clear();
      for (const [id, data] of Object.entries<string>(m.photos || {}))
        faces.set(id, data);
      signature = "";
      if (state?.phase === "LOBBY") preview();
      code = m.code;
      url = m.url;
      token = m.token;
      sessionStorage.setItem("seat:" + code, token);
      history.replaceState(
        null,
        "",
        "?room=" + code + (params.has("debug") ? "&debug" : ""),
      );
      const image = qr(0, "M");
      image.addData(url);
      image.make();
      for (const id of ["qr", "bigqr"])
        el(id).innerHTML = image.createSvgTag({
          cellSize: 5,
          margin: 20,
          scalable: true,
        });
      text("url", url);
      text("room", code);
      return;
    }
    render(m);
  };
  socket.onclose = (e) => {
    if (ws !== socket) return;
    neutral();
    if (e.code === 4001) {
      token = "";
      home();
      notify("Seat opened in another tab");
      return;
    }
    if (!token) {
      home();
      notify("Could not reach the host");
      return;
    }
    notify("Trying to reconnect…");
    retry = window.setTimeout(connect, 1200);
  };
}
function sync() {
  if (ws?.readyState === 1 && me) send({ t: "sync" });
  else if (token) connect();
}
let quickArena = "";
function home() {
  quickArena = "";
  state = undefined;
  el("list").replaceChildren();
  el("places").replaceChildren();
  faces.clear();
  if (savedActive) faces.set("", savedFace());
  me = "";
  active = "";
  readyRev = -1;
  document.body.classList.remove("game");
  panel("home");
  preview();
}
function enter(key: string, arena = "") {
  if (ws && ws.readyState < 2) return;
  quickArena = arena;
  look = clean({ ...look, name: field("name").value });
  localStorage.setItem("arcade-player", JSON.stringify(look));
  code = key;
  token = key ? sessionStorage.getItem("seat:" + code) || "" : "";
  const photo = faces.get("") || "";
  if (photo && !token)
    ask(photo, key, (data) => {
      pending = data;
      connect();
    });
  else connect();
}
button("create").onclick = () => enter("");
const openPeak = () => dialog("peakMaps").showModal();
button("playPeak").onclick = button("againPeak").onclick = openPeak;
button("closePeak").onclick = () => dialog("peakMaps").close();
for (const o of choices.filter((o) => o.id.startsWith("peak-"))) {
  const b = document.createElement("button"),
    sub = document.createElement("small");
  b.id = "play-" + o.id;
  b.textContent = o.title;
  sub.textContent = o.description;
  b.append(sub);
  b.onclick = () => {
    dialog("peakMaps").close();
    if (state?.phase === "LOBBY") send({ t: "start", arena: o.id });
    else enter("", o.id);
  };
  el("peakChoices").append(b);
}
const openBrawl = () => dialog("brawlMaps").showModal();
button("playBrawl").onclick = button("againBrawl").onclick = openBrawl;
button("closeBrawl").onclick = () => dialog("brawlMaps").close();
for (const option of choices.filter((o) => o.id.startsWith("brawl-"))) {
  const tile = document.createElement("button"),
    subtitle = document.createElement("small");
  tile.id = "play-" + option.id;
  tile.textContent = option.title;
  subtitle.textContent = option.description;
  tile.append(subtitle);
  tile.onclick = () => {
    dialog("brawlMaps").close();
    if (state?.phase === "LOBBY") send({ t: "start", arena: option.id });
    else enter("", option.id);
  };
  el("brawlChoices").append(tile);
}
el("join").onsubmit = (e) => {
  e.preventDefault();
  const key = field("code").value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(key)) return notify("Enter four letters");
  enter(key);
};
button("start").onclick = () => send({ t: "start" });
button("leave").onclick = () => {
  send({ t: "leave" });
  sessionStorage.removeItem("seat:" + code);
  if (ws) {
    ws.onclose = null;
    ws.close();
    ws = undefined;
  }
  clearTimeout(retry);
  token = "";
  code = "";
  field("code").value = "";
  history.replaceState(null, "", location.pathname);
  home();
};
button("share").onclick = async () => {
  try {
    await navigator.clipboard.writeText(url);
    notify("Link copied");
  } catch {
    dialog("scan").showModal();
  }
};
button("qr").onclick = () => dialog("scan").showModal();
button("close").onclick = () => dialog("scan").close();
button("suggest").onclick = () => dialog("idea").showModal();
button("cancel").onclick = () => dialog("idea").close();
button("send").onclick = () => {
  const box = document.querySelector("textarea")!;
  if (box.value.trim()) {
    send({ t: "idea", text: box.value });
    box.value = "";
    dialog("idea").close();
  }
};
let before = look;
function ask(data: string, room: string, done: (value: string) => void) {
  const modal = dialog("permission");
  text(
    "audience",
    room
      ? "Share this crop with the host and players in " + room + "?"
      : "Share this crop with players who join your new room?",
  );
  (el("confirmFace") as HTMLImageElement).src = sheet(data, true).toDataURL();
  button("allow").onclick = () => {
    modal.close();
    done(data);
  };
  button("decline").onclick = () => {
    modal.close();
    done("");
  };
  modal.showModal();
}
function showDraft(data: string) {
  draft = data;
  if (data) faces.set("preview", data);
  else faces.delete("preview");
  preview({ ...look, id: "preview", score: 0, online: true });
}
const openPhoto = photoEditor((data) => {
  showDraft(data);
  wardrobe();
});
button("selfie").onclick = openPhoto;
button("saved").onclick = () => {
  showDraft(savedFace());
  wardrobe();
};
button("erase").onclick = () => {
  storeFace("");
  savedActive = false;
  faces.delete(me);
  if (me) send({ t: "photo", data: "" });
  showDraft("");
  wardrobe();
};
function cancelEdit() {
  look = before;
  draft = "";
  faces.delete("preview");
  preview();
  dialog("wardrobe").close();
}
button("back").onclick = cancelEdit;
const styles = {
  suit: suits,
  hat: hats,
  scarf: ["Cherry", "Mint", "Grape", "Lemon", "Blue", "Rose", "Lime", "Mango"],
};
function wardrobe() {
  el("cast").replaceChildren();
  button("saved").hidden = !savedFace() || !!draft;
  button("erase").hidden = !draft && !savedFace();
  text("selfie", draft ? "Replace selfie" : "＋ Selfie");
  text(
    "save",
    draft ? (me ? "Review & share" : "Save on device") : "Looks good ✓",
  );
  names.forEach((name, i) => {
    const b = document.createElement("button");
    b.append(portrait(i + 1), name);
    b.setAttribute("aria-pressed", String(!draft && look.who === i + 1));
    b.onclick = () => {
      const input = field("rename");
      if (!input.value.trim() || input.value === names[look.who - 1])
        input.value = name;
      look = { ...look, who: i + 1 };
      showDraft("");
      wardrobe();
      sound.tone(510, 0.09, "triangle");
    };
    el("cast").append(b);
  });
  el("choices").replaceChildren();
  for (const k of Object.keys(styles) as (keyof typeof styles)[]) {
    const b = document.createElement("button");
    b.textContent = k.toUpperCase();
    const value = document.createElement("span");
    value.textContent = styles[k][look[k]] + " ›";
    b.append(value);
    b.onclick = () => {
      look = { ...look, [k]: (look[k] + 1) % styles[k].length };
      showDraft(draft);
      wardrobe();
      sound.tone(470, 0.08, "sine");
    };
    el("choices").append(b);
  }
}
button("edit").onclick = () => {
  before = look;
  draft = faces.get(me) || "";
  field("rename").value = field("name").value;
  wardrobe();
  dialog("wardrobe").showModal();
  field("rename").blur();
};
dialog("wardrobe").oncancel = cancelEdit;
button("save").onclick = () => {
  if (me && draft && draft !== faces.get(me)) ask(draft, code, saveCharacter);
  else saveCharacter(draft);
};
function saveCharacter(data: string) {
  if (draft) storeFace(draft);
  savedActive = !!data;
  localStorage.setItem("use-selfie", savedActive ? "yes" : "no");
  faces.delete("preview");
  draft = "";
  if (me && data !== (faces.get(me) || "")) send({ t: "photo", data });
  if (!me) {
    if (data) faces.set("", data);
    else faces.delete("");
  }
  look = clean({ ...look, name: field("rename").value });
  field("name").value = look.name;
  localStorage.setItem("arcade-player", JSON.stringify(look));
  send({ t: "look", look });
  dialog("wardrobe").close();
  preview();
}
function panel(view: string) {
  for (const id of ["lobby", "home", "results", "vote", "hud"])
    el(id).hidden = id !== view;
  el("edit").hidden = !["home", "lobby"].includes(view);
  if (view !== "hud") {
    radar.remove();
    el("driver").replaceChildren();
  }
  document.body.classList.toggle("game", view === "hud");
  host.resize();
}
function list(id: string, players: Player[], rank = false) {
  el(id).replaceChildren();
  players.forEach((p, i) => {
    const row = document.createElement("div"),
      dot = document.createElement("i"),
      score = document.createElement("span");
    row.className = "player";
    dot.className = "dot";
    dot.style.background = palette[p.scarf];
    row.append(
      portrait(p.who, p.id),
      dot,
      (rank
        ? state?.outcome
          ? (state.outcome.winners.includes(p.id) ? "★ " : "") +
            state.outcome.goals[p.id] +
            (state.choice.startsWith("peak-") ? " pts · " : " ⚽ ")
          : i + 1 + ". "
        : "") +
        p.name +
        (p.id === me ? " (you)" : "") +
        (p.online ? "" : " · away"),
      score,
    );
    score.textContent = "🏆 " + p.score;
    el(id).append(row);
  });
}
let signature = "";
function render(s: State) {
  if (state && (s.roundId < state.roundId || s.rev < state.rev)) return;
  const changed = state?.rev !== s.rev;
  state = s;
  for (const id of faces.keys())
    if (id !== "preview" && !s.players.some((p) => p.id === id))
      faces.delete(id);
  if (changed) {
    signature = "";
    if (dialog("wardrobe").open) {
      look = before;
      draft = "";
      faces.delete("preview");
      preview();
    }
    document
      .querySelectorAll("dialog[open]")
      .forEach((d) => (d as HTMLDialogElement).close());
    neutral();
    sound.tone(530, 0.1, "sine");
    if (s.phase === "LOBBY") {
      el("places").replaceChildren();
      active = "";
      panel("lobby");
      preview();
      setTimeout(memory, 350);
    }
    if (s.phase === "VOTING") {
      panel("vote");
      el("cards").replaceChildren();
      const footballCard = document.createElement("div");
      footballCard.className = "footballCard";
      footballCard.setAttribute("role", "group");
      footballCard.setAttribute("aria-label", "Football");
      const bumpCard = document.createElement("div");
      bumpCard.className = "footballCard bumpCard";
      bumpCard.setAttribute("role", "group");
      bumpCard.setAttribute("aria-label", "Bamboo Bump");
      const peakCard = document.createElement("div");
      peakCard.className = "footballCard peakCard";
      peakCard.setAttribute("role", "group");
      peakCard.setAttribute("aria-label", "Panda Peak");
      const brawlCard = document.createElement("div");
      brawlCard.className = "footballCard brawlCard";
      brawlCard.setAttribute("role", "group");
      brawlCard.setAttribute("aria-label", "Panda Brawl");
      for (const id of s.options) {
        const opt = choices.find((o) => o.id === id)!;
        const b = document.createElement("button");
        b.className = "card";
        b.id = "vote-" + id;
        b.style.background = opt.color;
        b.textContent = opt.title;
        const desc = document.createElement("small");
        desc.textContent = opt.description;
        b.append(desc, document.createElement("b"));
        b.onclick = () => {
          send({ t: "vote", id });
          sound.tone(740, 0.09, "triangle");
        };
        if (
          (id === "football" || id === "motors") &&
          s.options.includes("football") &&
          s.options.includes("motors")
        ) {
          b.firstChild!.textContent =
            id === "football" ? "On foot" : "Hatchbacks";
          desc.textContent =
            id === "football" ? "Dribble & pass" : "Boost & drift";
          b.setAttribute("aria-label", opt.title);
          if (!footballCard.isConnected) el("cards").append(footballCard);
          footballCard.append(b);
        } else if (id.startsWith("peak-")) {
          if (!peakCard.isConnected) el("cards").prepend(peakCard);
          peakCard.append(b);
        } else if (id.startsWith("brawl-")) {
          if (!brawlCard.isConnected) el("cards").append(brawlCard);
          brawlCard.append(b);
        } else if (id === "ice" || id === "rush") {
          desc.textContent = id === "ice" ? "Slippery" : "Bumpers";
          if (!bumpCard.isConnected) el("cards").append(bumpCard);
          bumpCard.append(b);
        } else el("cards").append(b);
      }
    }
    if (s.phase === "RESULTS") {
      active = "";
      panel("results");
      const ranked = s.ranking.map((id) => s.players.find((p) => p.id === id)!);
      preview(s.outcome && !s.outcome.winners.length ? undefined : ranked[0]);
      text("champ", s.outcome?.summary || ranked[0].name + " wins!");
      list("places", ranked, true);
      sound.cup();
    }
  }
  if (s.phase === "LOBBY") {
    const key = JSON.stringify([s.players, s.host]);
    if (key === signature) return;
    signature = key;
    text("count", s.players.length + " / 8");
    list(
      "list",
      [...s.players].sort((a, b) => b.score - a.score),
    );
    button("againPeak").hidden = button("againBrawl").hidden =
      s.players.length !== 1 || s.host !== me;
    if (quickArena) {
      const arena = quickArena;
      quickArena = "";
      if (s.players.length === 1 && s.host === me) send({ t: "start", arena });
    }
    button("start").disabled = s.host !== me;
    text(
      "start",
      s.host !== me
        ? "Waiting for host…"
        : s.players.length === 1
          ? "Play vs " + opponent(s.players[0].who).name + " ➜"
          : "Start vote ➜",
    );
  } else if (s.phase === "VOTING") {
    el("vote").style.setProperty(
      "--remaining",
      (s.choice ? 0 : s.seconds * 5) + "%",
    );
    el("timer").classList.toggle("urgent", s.seconds <= 5);
    text("timer", s.choice ? "" : s.seconds + "s");
    text(
      "voteHint",
      s.choice
        ? s.ties.length > 1
          ? "Tie! Spinning…"
          : "Game selected!"
        : "Tap a card to vote",
    );
    for (const id of s.options) {
      const b = button("vote-" + id);
      const rolling = s.choice && s.ties.length > 1;
      b.classList.toggle(
        "picked",
        id ===
          (rolling && s.seconds > 1
            ? s.ties[Math.floor(performance.now() / 130) % s.ties.length]
            : s.choice || s.votes[me]),
      );
      b.classList.toggle("spin", !!rolling && s.ties.includes(id));
      b.disabled = !!s.choice;
      b.querySelector("b")!.textContent = String(
        Object.values(s.votes).filter((v) => v === id).length,
      );
    }
  } else if (s.phase === "RESULTS")
    text("return", "Back to the lobby in " + s.seconds + "s");
  else {
    const opt = choices.find((o) => o.id === s.choice)!;
    if (active !== String(s.roundId)) {
      panel("hud");
      host.start(
        opt.plugin.create(),
        {
          authority: false,
          me,
          send: (v) => send({ t: "i", v }),
          action: (value) => send({ t: "action", value }),
        },
        s.players,
        opt,
      );
      active = String(s.roundId);
    }
    el("hud").hidden =
      host.module?.id === "brawl" || host.module?.id === "peak";
    if (s.frame) host.module?.receive(s.frame);
    if (
      s.phase === "LOADING" &&
      !lost &&
      !document.hidden &&
      s.rev !== readyRev
    ) {
      const rev = s.rev;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!lost && state?.rev === rev && readyRev !== rev) {
            readyRev = rev;
            send({ t: "ready" });
          }
        }),
      );
    }
    const f = s.frame as any,
      player = f?.players?.find((p: Player) => p.id === me);
    if (s.choice === "motors") text("drift", "DRIFT");
    const rapids = s.choice === "lagoon";
    el("hud").classList.toggle("rapids", rapids);
    if (rapids) {
      text("riverRoom", "ROOM · " + code);
      text(
        "stock",
        "YOU   ·   " + player.lives + (player.lives === 1 ? " LIFE" : " LIVES"),
      );
    }
    const driving = isDriving();
    el("hud").classList.toggle("racing", s.choice === "race");
    el("hud").classList.toggle("motors", driving);
    if (host.module?.hud) {
      host.module.hud(s.phase, s.seconds);
      return;
    }
    if (driving) {
      if (!radar.isConnected) el("hud").append(radar);
      if (s.choice === "race") {
        const d = raceHud(f, me, radar);
        text("info", d.label);
        text("tip", d.timer);
        text(
          "call",
          s.phase === "LOADING"
            ? "Three laps!"
            : s.phase === "COUNTDOWN"
              ? String(s.seconds)
              : d.notice,
        );
        text("riverRoom", "ROOM · " + code);
        const driver = el("driver");
        if (!driver.firstChild || changed)
          driver.replaceChildren(
            portrait(s.players.find((p) => p.id === me)!.who, me),
            document.createTextNode(d.driver),
          );
        else driver.lastChild!.textContent = d.driver;
        text("dash", d.item.toUpperCase());
        button("dash").disabled = !player.item;
        text("drift", player.charge >= 0.7 ? "LET GO" : "DRIFT");
        button("drift").style.setProperty(
          "--charge",
          player.charge * 100 + "%",
        );
        return;
      }
      const d = dashboard(f, me);
      text("info", "RED   " + f.points[0] + "  –  " + f.points[1] + "   BLUE");
      text("tip", d.timer + (d.dir ? "   " + d.dir : ""));
      text(
        "call",
        s.phase === "LOADING"
          ? "Drive into the ball!"
          : s.phase === "COUNTDOWN"
            ? String(s.seconds)
            : f.goal
              ? "GOAL!"
              : "",
      );
      text("riverRoom", "ROOM · " + code);
      const driver = el("driver");
      if (!driver.firstChild || changed)
        driver.replaceChildren(
          portrait(s.players.find((p) => p.id === me)!.who, me),
          document.createTextNode("YOU · " + d.team),
        );
      text("skill", "JUMP");
      button("skill").classList.toggle("armed", player.y > 0);
      text("dash", d.fuel + "%");
      button("dash").disabled = false;
      button("dash").style.setProperty("--fuel", d.fuel + "%");
      return;
    }
    const label = f?.points
      ? f.teams
        ? "Red " +
          f.points[0] +
          "–" +
          f.points[1] +
          " Blue · " +
          (innerWidth > innerHeight
            ? player?.team
              ? "←"
              : "→"
            : player?.team
              ? "↓"
              : "↑")
        : "You " + f.points[player?.team] + " · Best " + Math.max(...f.points)
      : host.module!.title;
    text(
      "info",
      rapids
        ? "0:" + String(f.seconds).padStart(2, "0")
        : label + " · " + (f?.seconds ?? 0) + "s",
    );
    text(
      "call",
      s.phase === "LOADING"
        ? f?.points
          ? f.teams
            ? "Dash to shoot!"
            : "Score either end!"
          : "Stay on the raft!"
        : s.phase === "COUNTDOWN"
          ? String(s.seconds)
          : f?.goal
            ? "GOAL!"
            : player?.alive === false
              ? "Out! Spectating"
              : "",
    );
    const carrying = f?.owner === me;
    const skillButton = button("skill");
    text(
      "skill",
      f?.points
        ? carrying
          ? "SHOOT"
          : "HOLD"
        : player?.guardCool > 0
          ? player.guardCool.toFixed(1)
          : "GUARD",
    );
    skillButton.style.setProperty(
      "--meter",
      Math.min(100, (100 * (player?.charge ?? 0)) / 0.95) + "%",
    );
    skillButton.classList.toggle("armed", !!carrying || player?.guard > 0);
    text(
      "tip",
      f?.points
        ? carrying
          ? f.teams && s.players.length === 4
            ? "Tap pass · Hold to shoot"
            : "Aim · Release to shoot"
          : f.owner
            ? f.teams &&
              f.players.find((p: any) => p.id === f.owner)?.team ===
                player?.team
              ? "Get open for a pass"
              : "Dash to steal"
            : f.teams
              ? "Hold near ball · Aim & release"
              : "Either goal · Hold to aim"
        : rapids
          ? f.warning
            ? "EDGE BREAKING!"
            : player?.respawn > 0 && player.alive
              ? "BACK IN " + Math.ceil(player.respawn)
              : player?.grace > 0
                ? "PROTECTED"
                : "ROUND " + s.roundId + " · SURVIVE!"
          : player?.power > 0
            ? "Mango rush · " + Math.ceil(player.power) + "s"
            : player?.guard > 0
              ? "Counter ready"
              : player?.stun > 0
                ? "Stunned!"
                : "Guard to counter · Grab mangoes",
    );
    text("dash", player?.cool > 0 ? player.cool.toFixed(1) : "DASH");
    button("dash").disabled = player?.cool > 0;
  }
}
let readyRev = -1;
function neutral() {
  keys.clear();
  stick = undefined;
  x = z = dash = skill = boost = drift = 0;
  drivingPads.steer.clear();
  drivingPads.pedals.clear();
  last = "";
  el("stick").firstElementChild!.removeAttribute("style");
  send({ t: "i", v: [0, 0, 0] });
}
function move(e: PointerEvent) {
  if (e.pointerId !== stick) return;
  const r = el("stick").getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dz = e.clientY - r.top - r.height / 2,
    n = Math.max(40, Math.hypot(dx, dz));
  x = dx / n;
  z = dz / n;
  (el("stick").firstElementChild as HTMLElement).style.transform =
    "translate(" + x * 40 + "px," + z * 40 + "px)";
}
el("stick").onpointerdown = (e) => {
  stick = e.pointerId;
  el("stick").setPointerCapture(stick);
  move(e);
};
el("stick").onpointermove = move;
el("stick").onlostpointercapture = (e) => {
  if (e.pointerId === stick) {
    stick = undefined;
    x = z = 0;
    el("stick").firstElementChild!.removeAttribute("style");
  }
};
button("skill").onpointerdown = (e) => {
  if (state?.phase !== "PLAYING") return;
  button("skill").setPointerCapture(e.pointerId);
  skill = 1;
  controls();
};
button("skill").onlostpointercapture = () => {
  skill = 0;
  controls();
};
button("drift").onpointerdown = (e) => {
  if (state?.phase !== "PLAYING") return;
  button("drift").setPointerCapture(e.pointerId);
  drift = 1;
  controls();
};
button("drift").onlostpointercapture = () => {
  drift = 0;
  controls();
};
button("dash").onlostpointercapture = () => {
  boost = 0;
  controls();
};
button("dash").onpointerdown = (e) => {
  if (state?.phase === "PLAYING") {
    if (isDriving()) {
      button("dash").setPointerCapture(e.pointerId);
      boost = 1;
      controls();
    } else dash = 1;
    sound.boost();
  }
};
window.onkeydown = (e) => {
  if (
    state?.phase !== "PLAYING" ||
    host.module?.id === "brawl" ||
    host.module?.id === "peak"
  )
    return;
  keys.add(e.code);
  if (e.code === "KeyE" && !e.repeat) controls();
  if (e.code === "Space" && !e.repeat) {
    dash = 1;
    if (isDriving()) controls();
  }
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "KeyE" || e.code === "Space") controls();
};
window.onblur = neutral;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) neutral();
  else sync();
});
window.onpageshow = () => {
  if (token) sync();
};
function controls() {
  if (
    state?.phase !== "PLAYING" ||
    lost ||
    document.hidden ||
    host.module?.id === "brawl" ||
    host.module?.id === "peak"
  )
    return;
  const axis = (a: string, b: string) => +keys.has(a) - +keys.has(b);
  const v: Input = [
    (isDriving() ? drivingPads.steer.read() : +x.toFixed(2)) ||
      axis("ArrowRight", "ArrowLeft") ||
      axis("KeyD", "KeyA"),
    (isDriving() ? drivingPads.pedals.read() : +z.toFixed(2)) ||
      axis("ArrowDown", "ArrowUp") ||
      axis("KeyS", "KeyW"),
    isDriving()
      ? Number(boost || drivingPads.pedals.lifted() || keys.has("Space"))
      : dash,
    Number(!!skill || keys.has("KeyE")),
    Number(
      drift ||
        drivingPads.steer.lifted() ||
        keys.has("ShiftLeft") ||
        keys.has("ShiftRight"),
    ),
  ];
  if (state.choice === "football" && innerWidth > innerHeight)
    [v[0], v[1]] = [v[1], -v[0]];
  const key = v.join();
  if (last !== key || performance.now() - sent >= 150 || dash) {
    send({ t: "i", v });
    sent = performance.now();
    last = key;
  }
  dash = 0;
}
setInterval(controls, 40);
if (code) enter(code);
else if (params.get("game") === "brawl") openBrawl();
else if (params.get("game") === "peak") openPeak();
