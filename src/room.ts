import games from "arcade-games";
import { isAvatar } from "./avatar";
export { isAvatar } from "./avatar";
import { names, opponent } from "./crew/roster";
import {
  clean,
  type Phase,
  type Player,
  type Look,
  type Input,
  type GameModule,
} from "./types";

export const catalog = games.flatMap((g) =>
  g.options.map((o) => ({ ...o, plugin: g })),
);
if (
  !catalog.length ||
  new Set(catalog.map((o) => o.id)).size !== catalog.length
)
  throw Error("Unique option ids required");
export const STEP = 1 / 60;
export class Room {
  phase: Phase = "LOBBY";
  roundId = 0;
  rev = 0;
  remaining = 0;
  host = "";
  elapsed = 0;
  people = new Map<string, Player>();
  photos = new Map<string, string>();
  setPhoto(id: string, data: unknown) {
    if (
      !this.people.get(id)?.online ||
      this.phase !== "LOBBY" ||
      !isAvatar(data)
    )
      return false;
    if (data) this.photos.set(id, data);
    else this.photos.delete(id);
    return true;
  }
  expires = new Map<string, number>();
  ready = new Set<string>();
  votes: Record<string, string> = {};
  roster: Player[] = [];
  outcome?: ReturnType<NonNullable<GameModule["outcome"]>>;
  ranking: string[] = [];
  choice = "";
  ties: string[] = [];
  game?: GameModule;
  last = new Map<string, number>();
  options: typeof catalog = [];
  join(id: string, look: Look) {
    if (this.phase !== "LOBBY" || this.people.size >= 8 || this.people.has(id))
      return false;
    const pick = clean(look);
    if ([...this.people.values()].some((p) => p.who === pick.who)) {
      const free = names.findIndex(
        (_, i) => ![...this.people.values()].some((p) => p.who === i + 1),
      );
      if (pick.name === names[pick.who - 1]) pick.name = names[free];
      pick.who = free + 1;
    }
    this.people.set(id, { ...pick, id, score: 0, online: true });
    if (!this.host) this.host = id;
    return true;
  }
  online() {
    return [...this.people.values()].filter((p) => p.online);
  }
  connect(id: string, online: boolean) {
    const p = this.people.get(id);
    if (!p) return;
    p.online = online;
    if (online) {
      this.expires.delete(id);
      if (!this.people.get(this.host)?.online) this.host = id;
    } else {
      this.expires.set(id, this.elapsed + 40);
      this.neutral(id);
      if (this.host === id) this.host = this.online()[0]?.id || "";
    }
  }
  neutral(id: string) {
    this.game?.onInput(id, [0, 0, 0]);
    this.last.delete(id);
  }
  change(phase: Phase, seconds = 0) {
    this.phase = phase;
    this.remaining = seconds;
    this.rev++;
  }
  handle(id: string, m: any) {
    const p = this.people.get(id);
    if (!p?.online || m?.roundId !== this.roundId || m.rev !== this.rev) return;
    if (this.phase === "LOBBY") {
      if (m.t === "look") Object.assign(p, clean(m.look));
      if (m.t === "start" && id === this.host) {
        const count = Math.max(2, this.people.size);
        const eligible = catalog.filter((o) => {
          const g = o.plugin.create();
          return count <= g.maxPlayers && count >= g.minPlayers;
        });
        this.options = eligible;
        if (!this.options.length) return;
        this.roundId++;
        this.votes = {};
        this.ties = [];
        this.choice = "";
        this.ready.clear();
        // Quick play is solo only. Groups always vote.
        if (
          this.people.size === 1 &&
          eligible.some(
            (o) =>
              o.id === m.arena &&
              (o.id.startsWith("brawl-") || o.id.startsWith("peak-")),
          )
        ) {
          this.choice = m.arena;
          this.load();
        } else this.change("VOTING", 20);
      }
    } else if (
      this.phase === "VOTING" &&
      m.t === "vote" &&
      !this.choice &&
      this.options.some((o) => o.id === m.id)
    )
      this.votes[id] = m.id;
    else if (
      this.phase === "LOADING" &&
      m.t === "ready" &&
      this.roster.some((q) => q.id === id)
    )
      this.ready.add(id);
    else if (
      this.phase === "PLAYING" &&
      m.t === "action" &&
      this.roster.some((q) => q.id === id)
    )
      this.game?.onAction?.(id, m.value);
    else if (
      this.phase === "PLAYING" &&
      m.t === "i" &&
      Array.isArray(m.v) &&
      this.roster.some((q) => q.id === id)
    ) {
      const axis = (n: unknown) =>
        typeof n === "number" && Number.isFinite(n)
          ? Math.max(-1, Math.min(1, n))
          : 0;
      const input: Input = [
        axis(m.v[0]),
        axis(m.v[1]),
        Number(m.v[2] === 1),
        Number(m.v[3] === 1),
        Number(m.v[4] === 1),
      ];
      // Brawl sends held directions and simultaneous button presses as a bit mask.
      if (this.game?.id === "brawl")
        input[5] =
          Number.isInteger(m.v[5]) && m.v[5] >= 0 && m.v[5] <= 2047
            ? m.v[5]
            : 0;
      this.game?.onInput(id, input);
      this.last.set(id, this.elapsed);
    }
  }
  decide() {
    const counts = this.options.map(
      (o) => Object.values(this.votes).filter((v) => v === o.id).length,
    );
    this.ties = this.options
      .filter((_, i) => counts[i] === Math.max(...counts))
      .map((o) => o.id);
    this.choice = this.ties[Math.floor(Math.random() * this.ties.length)];
    this.remaining = this.ties.length > 1 ? 2.4 : 0.65;
  }
  load() {
    const o = this.options.find((o) => o.id === this.choice)!;
    this.roster = [...this.people.values()];
    if (
      (this.roster.length === 1 && !o.id.startsWith("peak-")) ||
      (o.id === "motors" && this.roster.length % 2 === 1)
    )
      this.roster.push({
        ...clean({ ...opponent(this.roster[0].who), scarf: 4 }),
        id: "bot",
        online: true,
        score: 0,
        bot: true,
      });
    this.game = o.plugin.create();
    this.game.init(
      null,
      null,
      { authority: true, me: "", send() {} },
      this.roster,
      o,
    );
    this.change("LOADING", 7);
  }
  tick(dt: number) {
    this.elapsed += dt;
    this.remaining = this.remaining <= dt + 1e-9 ? 0 : this.remaining - dt;
    for (const [id, t] of this.expires)
      if (t <= this.elapsed) {
        this.people.delete(id);
        this.photos.delete(id);
        this.expires.delete(id);
        delete this.votes[id];
      }
    for (const [id, t] of this.last)
      if (this.elapsed - t > 0.35) this.neutral(id);
    switch (this.phase) {
      case "VOTING":
        if (!this.remaining) {
          if (!this.choice) this.decide();
          else if (this.people.size) this.load();
        }
        break;
      case "LOADING":
        if (
          !this.remaining ||
          this.roster.every((p) => p.bot || !p.online || this.ready.has(p.id))
        )
          this.change("COUNTDOWN", 3);
        break;
      case "COUNTDOWN":
        if (!this.remaining) this.change("PLAYING");
        break;
      case "PLAYING": {
        this.game!.update(dt);
        const r = this.game!.getResults();
        if (r) {
          this.ranking = [...r];
          this.outcome = this.game!.outcome?.();
          for (const id of this.outcome?.winners ?? [r[0]]) {
            const winner = this.people.get(id);
            if (winner) winner.score++;
          }
          for (const p of this.roster) this.neutral(p.id);
          this.change("RESULTS", 7);
          this.game!.dispose();
          this.game = undefined;
        }
        break;
      }
      case "RESULTS":
        if (!this.remaining) {
          this.roster = [];
          this.ranking = [];
          this.outcome = undefined;
          this.choice = "";
          this.votes = {};
          this.change("LOBBY");
        }
        break;
    }
  }
  state() {
    return {
      phase: this.phase,
      roundId: this.roundId,
      rev: this.rev,
      host: this.host,
      // Ignore fractional tick drift at whole-second boundaries.
      seconds: Math.max(0, Math.ceil(this.remaining - 1e-9)),
      choice: this.choice,
      ties: this.ties,
      players: this.roster.length ? this.roster : [...this.people.values()],
      votes: this.votes,
      ranking: this.ranking,
      outcome: this.outcome,
      options: this.options.map((o) => o.id),
      frame: this.game?.snapshot(),
    };
  }
}
