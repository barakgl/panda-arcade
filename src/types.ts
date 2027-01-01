import type * as T from "three";
import { names, suits, hats } from "./crew/roster";
export type Look = {
  name: string;
  who: number;
  hat: number;
  suit: number;
  scarf: number;
};
export type Player = Look & {
  id: string;
  score: number;
  online: boolean;
  bot?: boolean;
};
export type Input = [number, number, number, number?, number?, number?];
export type Phase =
  "LOBBY" | "VOTING" | "LOADING" | "COUNTDOWN" | "PLAYING" | "RESULTS";
export type Option = {
  id: string;
  title: string;
  description: string;
  color: string;
};
export interface Context {
  scene: T.Scene;
  camera: T.OrthographicCamera;
  perspective(fov: number): T.PerspectiveCamera;
  renderer: T.WebGLRenderer;
  signal: AbortSignal;
  own<T extends { dispose(): void }>(value: T): T;
  later(fn: () => void, ms: number): void;
  repeat(fn: () => void, ms: number): void;
}
export interface SharedAssets {
  character: (look: Look) => T.Group;
  shared: Set<object>;
  impact: (power: number) => void;
}
export type NetRoom = {
  authority: boolean;
  me: string;
  send: (input: Input) => void;
  action?: (value: unknown) => void;
};
export interface GameModule<S = unknown> {
  id: string;
  title: string;
  minPlayers: number;
  maxPlayers: number;
  init(
    threeContext: Context | null,
    sharedAssets: SharedAssets | null,
    netRoom: NetRoom,
    players: Player[],
    config: Option,
  ): void;
  onAction?(id: string, value: unknown): void;
  renderScene?(): T.Scene | undefined;
  hud?(phase: Phase, seconds: number): void;
  onInput(id: string, input: Input): void;
  update(dt: number): void;
  outcome?(): {
    winners: string[];
    summary: string;
    goals: Record<string, number>;
  };
  getResults(): string[] | null;
  dispose(): void;
  snapshot(): S;
  receive(state: S): void;
}
export type Plugin = { options: Option[]; create: () => GameModule };
export const palette = [
  "#ff525e",
  "#19bfaa",
  "#9a70ff",
  "#ffc327",
  "#448bff",
  "#ed6ac0",
  "#83c839",
  "#f78530",
];
export function clean(raw: Partial<Look> | null | undefined): Look {
  const index = (v: unknown, n: number) =>
    typeof v === "number" && Number.isInteger(v) && v >= 0 && v < n ? v : 0;
  const who = index(raw?.who, names.length + 1) || 1;
  return {
    name:
      typeof raw?.name === "string"
        ? Array.from(raw.name.replace(/[\p{C}<>]/gu, "").trim())
            .slice(0, 14)
            .join("") || names[who - 1]
        : names[who - 1],
    who,
    hat: index(raw?.hat, hats.length),
    suit: index(raw?.suit, suits.length),
    scarf: index(raw?.scarf, 8),
  };
}
