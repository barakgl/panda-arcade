import type * as T from "three";
export type Look = {
  name: string;
  fur: number;
  hat: number;
  face: number;
  scarf: number;
};
export type Player = Look & {
  id: string;
  score: number;
  online: boolean;
  bot?: boolean;
};
export type Input = [number, number, number];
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
  renderer: T.WebGLRenderer;
  signal: AbortSignal;
  own<T extends { dispose(): void }>(value: T): T;
  later(fn: () => void, ms: number): void;
  repeat(fn: () => void, ms: number): void;
}
export interface SharedAssets {
  panda: (look: Look) => T.Group;
  shared: Set<object>;
  impact: (power: number) => void;
}
export type NetRoom = {
  authority: boolean;
  me: string;
  send: (input: Input) => void;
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
  onInput(id: string, input: Input): void;
  update(dt: number): void;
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
  return {
    name:
      typeof raw?.name === "string"
        ? Array.from(raw.name.replace(/[\p{C}<>]/gu, "").trim())
            .slice(0, 14)
            .join("") || "Panda"
        : "Panda",
    fur: index(raw?.fur, 4),
    hat: index(raw?.hat, 4),
    face: index(raw?.face, 3),
    scarf: index(raw?.scarf, 8),
  };
}
