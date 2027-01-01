import { FRIENDS } from "./friends.js";
export const names = FRIENDS.map((f) => f.name);
export const suits = [
  "Own clothes",
  "Ski jacket",
  "Retro stripes",
  "Race bib",
  "Tuxedo",
];
export const hats = [
  "No hat",
  "Bobble",
  "Beret",
  "Chef",
  "Cowboy",
  "Helmet & goggles",
];
export function opponent(who: number) {
  const next = (who % names.length) + 1;
  return { who: next, name: names[next - 1] };
}
