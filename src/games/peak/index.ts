import type { GameModule, Plugin } from "../../types";
import { Adventure, stages } from "./rules.mjs";
import { PeakScreen } from "./screen.mjs";

const plugin: Plugin = {
  options: [
    {
      id: "peak-story",
      title: "Full adventure",
      description: "Four stages · Save Nurit",
      color: "#ffcb55",
    },
    ...stages.map((s, i) => ({
      id: "peak-" + s.id,
      title: [
        "Powder Valley",
        "Gondola Ridge",
        "Panda Highway",
        "Zarga’s Chalet",
      ][i],
      description: ["Ski & jump", "Ice & wind", "Drive & ram", "Team boss"][i],
      color: ["#91e8ff", "#a9bcff", "#ffaf87", "#fba5c8"][i],
    })),
  ],
  create() {
    let sim: Adventure | undefined, screen: PeakScreen | undefined;
    const game: GameModule<ReturnType<Adventure["snapshot"]>> = {
      id: "peak",
      title: "Panda Peak",
      minPlayers: 1,
      maxPlayers: 8,
      init(ctx, assets, room, players, config) {
        if (room.authority) sim = new Adventure(players, config.id);
        else if (ctx && assets)
          screen = new PeakScreen(ctx, assets, room, players, config.id);
      },
      update(dt) {
        sim?.step(dt);
        screen?.draw(dt);
      },
      onInput(id, v) {
        sim?.input(id, v);
      },
      snapshot() {
        return sim!.snapshot();
      },
      receive(frame) {
        screen?.receive(frame);
      },
      hud(phase, seconds) {
        screen?.hud(phase, seconds);
      },
      getResults() {
        return sim?.done ? sim.ranking().map((p) => p.id) : null;
      },
      outcome() {
        return sim!.outcome();
      },
      dispose() {
        screen?.dispose();
        screen = undefined;
        sim = undefined;
      },
    };
    return game;
  },
};
export default plugin;
