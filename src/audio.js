// All sound is synthesised, so there is nothing to download.
let ac,
  master,
  eng,
  skid,
  muted = false;
export function unlock() {
  if (ac) {
    if (ac.state !== "running") ac.resume().catch(() => {});
    return;
  }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  ac = new C();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.7;
  master.connect(ac.destination);
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 700;
  const g = ac.createGain();
  g.gain.value = 0;
  lp.connect(g);
  g.connect(master);
  const os = [
    ["sawtooth", 1, 0.5],
    ["square", 0.5, 0.35],
    ["sawtooth", 1.51, 0.15],
  ].map(([t, m, v]) => {
    const o = ac.createOscillator(),
      q = ac.createGain();
    o.type = t;
    q.gain.value = v;
    o.connect(q);
    q.connect(lp);
    o.start();
    return [o, m];
  });
  eng = { lp, g, os };
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
    d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ac.createBufferSource(),
    bp = ac.createBiquadFilter(),
    sg = ac.createGain();
  n.buffer = buf;
  n.loop = true;
  bp.type = "bandpass";
  bp.frequency.value = 1500;
  bp.Q.value = 2.2;
  sg.gain.value = 0;
  n.connect(bp);
  bp.connect(sg);
  sg.connect(master);
  n.start();
  skid = { g: sg, bp };
}
document.addEventListener("visibilitychange", () => {
  if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {});
});
export const isMuted = () => muted;
export function mute(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.7;
}
export function engine(speed, on, slide, rough, electric) {
  if (!ac) return;
  const t = ac.currentTime,
    v = Math.abs(speed),
    gears = [0, 9, 17, 26, 60];
  let k = 1;
  while (v > gears[k]) k++;
  const r = (v - gears[k - 1]) / (gears[k] - gears[k - 1]),
    f = electric ? 160 + v * 17 : 62 + r * 78 + k * 7;
  eng.os.forEach(([o, m]) => o.frequency.setTargetAtTime(f * m, t, 0.04));
  eng.lp.frequency.setTargetAtTime(420 + v * 24, t, 0.1);
  eng.g.gain.setTargetAtTime(on ? (electric ? 0.06 : 0.15) : 0, t, 0.08);
  skid.g.gain.setTargetAtTime(
    on ? Math.min(0.22, slide * 0.03) + rough * Math.min(1, v / 25) * 0.12 : 0,
    t,
    0.06,
  );
  skid.bp.frequency.setTargetAtTime(slide > 1 ? 1700 : 500, t, 0.05);
}
export function tone(f, len = 0.15, type = "square", vol = 0.2, to) {
  if (!ac) return;
  const t = ac.currentTime,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.setTargetAtTime(0, t + len * 0.7, len * 0.12);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + len * 1.5);
}
export const horn = (vol = 1) => {
  tone(415, 0.32, "sawtooth", 0.16 * vol);
  tone(523, 0.32, "square", 0.1 * vol);
};
export const bump = (f) =>
  tone(110, 0.14, "triangle", Math.min(0.6, 0.2 + f * 0.04), 45);
export const cup = () => {
  tone(880, 0.09, "triangle", 0.3);
  setTimeout(() => tone(1320, 0.16, "triangle", 0.3), 80);
};
export const boost = () => tone(180, 0.5, "sawtooth", 0.16, 900);
/** Wind and snow noise for the stages on foot and on snow. Call every frame; volume 0 stops it. */
export function rush(vol, f = 700) {
  if (!ac) return;
  const t = ac.currentTime;
  skid.g.gain.setTargetAtTime(Math.min(0.3, vol), t, 0.08);
  skid.bp.frequency.setTargetAtTime(f, t, 0.08);
}
export const thud = (f) =>
  tone(90, 0.16, "triangle", Math.min(0.55, 0.2 + f * 0.05), 40);
export const splash = () => {
  if (!ac) return;
  const t = ac.currentTime,
    n = ac.createBufferSource(),
    b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate),
    d = b.getChannelData(0),
    g = ac.createGain(),
    lp = ac.createBiquadFilter();
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  n.buffer = b;
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(3200, t);
  lp.frequency.exponentialRampToValueAtTime(350, t + 0.9);
  g.gain.setValueAtTime(0.6, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1);
  n.connect(lp);
  lp.connect(g);
  g.connect(master);
  n.start(t);
};
