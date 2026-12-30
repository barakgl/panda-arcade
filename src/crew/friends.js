// Fictional demo cast. Personal rosters belong in the ignored private directory.
const colors = [
  "#3e315c",
  "#b43667",
  "#3a777b",
  "#393154",
  "#a44128",
  "#502e5c",
  "#224b6d",
  "#97304d",
  "#5d3965",
];
export const FRIENDS = [
  "Sky",
  "Pip",
  "Jet",
  "Nova",
  "Rio",
  "Kit",
  "Zig",
  "Sunny",
  "Ace",
].map((name, i) => {
  const c = colors[i];
  return {
    name,
    skin: ["#fbcb98", "#ae634a", "#d99770"][i % 3],
    eyes: "#283646",
    nose: 1,
    brow: { c },
    hair: { c, crown: 1 },
    beard: { c, dens: 0 },
    glasses: i % 3 === 1 ? "#402343" : undefined,
    face: {
      seed: 132 + i,
      w: 120 + i * 3,
      jaw: 98 + i * 3,
      chin: 68,
      top: -180,
      end: 173,
      eyeX: 55,
      ears: 1,
      eye: { w: 25, h: 12, low: 8, fold: 6, bag: 0.2 },
      brow: { in: 26, out: 82, y: -35, arch: 8, w: 10, dens: 0.9 },
      nose: { y: 51, w: 24 },
      mouth: { y: 103, w: 46, open: i % 2 ? 24 : 0, curve: 12 },
      beardTop: 65,
      beardLong: 0,
      hair: {
        kind: i % 2 ? "quiff" : "curls",
        puff: 12 + i * 3,
        soft: 6,
        line: [
          [0, -122],
          [0.5, -106],
          [0.8, -110],
          [1, -36],
        ],
      },
    },
    wear: {
      kind: ["hoodie", "tee", "jumper"][i % 3],
      c,
      d: "#2b2242",
      e: "#fff4bd",
    },
  };
});
export const friend = (who) => FRIENDS[who - 1] || null;
