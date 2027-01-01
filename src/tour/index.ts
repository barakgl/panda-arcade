import type { GameModule, Plugin } from "../types";
import { Tour } from "./tour.js";
import { TourView } from "./view.js";
declare const TOUR_ROUTE: string;
const plugin: Plugin = {
  options: [
    {
      id: "tour",
      title: "Panda Race",
      description:
        "Airport to " +
        TOUR_ROUTE[0].toUpperCase() +
        TOUR_ROUTE.slice(1) +
        " · 5 stages",
      color: "#ffb82e",
    },
  ],
  create() {
    let tour: Tour | undefined, view: TourView | undefined;
    const game: GameModule = {
      id: "tour",
      title: "Panda Race",
      minPlayers: 1,
      maxPlayers: 8,
      init(ctx, assets, net, players) {
        if (net.authority) tour = new Tour(players, TOUR_ROUTE);
        else if (ctx) view = new TourView(ctx, net, players);
      },
      onAction(id, o) {
        tour?.put(id, o);
      },
      onInput(id, v) {
        tour?.input(id, v);
      },
      update(dt) {
        tour?.step();
        view?.draw(dt);
      },
      getResults() {
        return tour?.results() ?? null;
      },
      snapshot() {
        return tour?.snapshot();
      },
      receive(s) {
        view?.receive(s);
      },
      hud(phase, seconds) {
        view?.hud(phase, seconds);
      },
      renderScene() {
        return view?.scene;
      },
      dispose() {
        view?.dispose();
        tour = undefined;
        view = undefined;
      },
    };
    return game;
  },
};
export default plugin;
