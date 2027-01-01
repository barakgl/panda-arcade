import type { GameModule, Plugin } from "../../types";
import { arenas } from "./maps.mjs";
import { Brawl } from "./match.mjs";

const plugin: Plugin = {
  options: arenas.map((map, i) => ({
    id: "brawl-" + map.id,
    title: map.title,
    description: ["Ski lift", "Ice lifts", "Jump pads", "Fire vents"][i],
    color: ["#b0dcff", "#71e8e2", "#ffaacc", "#ffa95a"][i],
  })),
  create: () => new Brawl() as GameModule,
};
export default plugin;
