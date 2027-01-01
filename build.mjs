import { build } from "esbuild";
import { existsSync } from "node:fs";
const privateRoster =
  existsSync("private/friends.js") &&
  !process.env.DEFAULT_CAST &&
  !process.env.DEMO_CAST;
console.log(
  privateRoster
    ? "Using private local roster. Do not publish dist."
    : "Using the original Panda Race cast",
);
import { mkdir, copyFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const route = process.env.PANDA_ROUTE;
const output = route ? "dist/tour" : "dist";
const original = resolve("../panda-race/source/web/src");
if (
  route &&
  ![
    "tignes",
    "mayrhofen",
    "livigno",
    "chamonix",
    "valthorens",
    "huez",
  ].includes(route)
)
  throw Error("Unknown resort");
const tourBuild = route
  ? {
      alias: {
        original,
        "three/addons": resolve("node_modules/three/examples/jsm"),
        three: resolve("node_modules/three"),
      },
      loader: { ".webp": "dataurl" },
    }
  : {};
await mkdir(output, { recursive: true });
if (route)
  await build({
    ...tourBuild,
    entryPoints: ["src/tour/tour.js"],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile: output + "/tour.js",
  });
const folders = (await readdir("src/games", { withFileTypes: true }))
  .filter((f) => f.isDirectory())
  .map((f) => f.name)
  .sort();
if (folders.some((f) => !/^[a-z0-9-]+$/.test(f)))
  throw Error("Use kebab-case game folders");
const registry = {
  name: "games",
  setup(b) {
    // The server runs the same rules without the DOM, WebGL or audio modules.
    if (b.initialOptions.platform === "node")
      b.onLoad({ filter: /[\\/]brawl[\\/]screen\.mjs$/ }, () => ({
        contents: "export class BrawlScreen {}",
      }));
    if (b.initialOptions.platform === "node")
      b.onLoad({ filter: /[\\/]peak[\\/]screen\.mjs$/ }, () => ({
        contents: "export class PeakScreen {}",
      }));
    if (route && b.initialOptions.platform === "node") {
      b.onLoad({ filter: /tour[\\/]view\.js$/ }, () => ({
        contents: "export class TourView {}",
      }));
    }
    if (route && b.initialOptions.platform === "browser") {
      b.onResolve({ filter: /audio\.js$/ }, () => ({
        path: resolve("src/audio.js"),
      }));
      b.onLoad({ filter: /tour[\\/]tour\.js$/ }, () => ({
        contents: "export class Tour {}",
      }));
    }
    if (privateRoster)
      b.onLoad({ filter: /[\\/]crew[\\/]friends\.js$/ }, async () => ({
        contents: await (
          await import("node:fs/promises")
        ).readFile("private/friends.js", "utf8"),
      }));
    b.onResolve({ filter: /^arcade-games$/ }, () => ({
      path: "registry",
      namespace: "arcade",
    }));
    b.onLoad({ filter: /.*/, namespace: "arcade" }, () => ({
      resolveDir: process.cwd(),
      contents:
        folders
          .map(
            (f, i) =>
              "import g" +
              i +
              " from './src/" +
              (route && f === "race" ? "tour" : "games/" + f) +
              "/index.ts';",
          )
          .join("\n") +
        "export default [" +
        folders.map((_, i) => "g" + i) +
        "]",
    }));
  },
};
await build({
  entryPoints: ["src/games/bamboo-bump/rules.ts"],
  outfile: "dist/rules.js",
  format: "esm",
  platform: "node",
});
await build({
  entryPoints: ["src/games/football/rules.ts"],
  outfile: "dist/football.js",
  format: "esm",
  platform: "node",
});
await build({
  entryPoints: ["src/games/motors/rules.ts"],
  outfile: "dist/motors.js",
  format: "esm",
  platform: "node",
});
await build({
  entryPoints: ["src/games/race/rules.ts"],
  outfile: "dist/race.js",
  format: "esm",
  platform: "node",
});
for (const [name, platform] of [
  ["client", "browser"],
  ["server", "node"],
  ["room", "node"],
]) {
  await build({
    ...tourBuild,
    entryPoints: ["src/" + name + ".ts"],
    platform,
    format: "esm",
    bundle: true,
    define: {
      TOUR_ROUTE: JSON.stringify(route || ""),
      PRIVATE_CAST: JSON.stringify(privateRoster),
    },
    plugins: [registry],
    packages: platform === "node" ? "external" : undefined,
    minify: platform === "browser",
    target: "es2022",
    outfile: output + "/" + name + ".js",
    legalComments: "eof",
  });
}
for (const name of ["alps", "aurora", "lantern", "caldera"])
  await copyFile(
    "src/games/brawl/" + name + ".png",
    output + "/brawl-" + name + ".png",
  );
for (const f of ["index.html", "style.css", "river.png"])
  await copyFile("src/" + f, output + "/" + f);
if (route) {
  const { appendFile, readFile } = await import("node:fs/promises");
  await appendFile(output + "/style.css", await readFile("src/tour/style.css"));
}
await writeFile(
  output + "/THREE-LICENSE.txt",
  await (
    await import("node:fs/promises")
  ).readFile("node_modules/three/LICENSE"),
);
