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
await mkdir("dist", { recursive: true });
const folders = (await readdir("src/games", { withFileTypes: true }))
  .filter((f) => f.isDirectory())
  .map((f) => f.name)
  .sort();
if (folders.some((f) => !/^[a-z0-9-]+$/.test(f)))
  throw Error("Use kebab-case game folders");
const registry = {
  name: "games",
  setup(b) {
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
              "import g" + i + " from './src/games/" + f + "/index.ts';",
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
    entryPoints: ["src/" + name + ".ts"],
    platform,
    format: "esm",
    bundle: true,
    define: { PRIVATE_CAST: JSON.stringify(privateRoster) },
    plugins: [registry],
    packages: platform === "node" ? "external" : undefined,
    minify: platform === "browser",
    target: "es2022",
    outfile: "dist/" + name + ".js",
    legalComments: "eof",
  });
}
for (const f of ["index.html", "style.css", "river.png"])
  await copyFile("src/" + f, "dist/" + f);
await writeFile(
  "dist/THREE-LICENSE.txt",
  await (
    await import("node:fs/promises")
  ).readFile("node_modules/three/LICENSE"),
);
