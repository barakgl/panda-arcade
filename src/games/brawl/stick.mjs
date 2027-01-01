import { LEFT, RIGHT, DOWN, WALK } from "./rules.mjs";
// The same thresholds apply to either thumb. A slight downward arc during
// a horizontal swipe should never trigger a drop or a snowball.
export function stick(x, y, last = 0) {
  const ax = Math.abs(x),
    down = y > (last & DOWN ? 0.46 : 0.6) && y > ax * 1.18;
  if (down) return DOWN;
  return ax > (last & (LEFT | RIGHT) ? 0.17 : 0.25)
    ? x > 0
      ? RIGHT
      : LEFT
    : 0;
}
export function mountStick(root) {
  const ring = root.querySelector("#stick"),
    knob = ring.querySelector("i"),
    zone = root.querySelector("#moveZone");
  let active = null,
    mask = 0,
    walk = false,
    x = 0,
    y = 0,
    r = 0;
  function reset() {
    active = null;
    mask = 0;
    walk = false;
    ring.classList.remove("tracking");
    ring.removeAttribute("style");
    knob.removeAttribute("style");
  }
  function move(e) {
    if (e.pointerId !== active) return;
    const dx = (e.clientX - x) / r,
      dy = (e.clientY - y) / r;
    const scale = (r * 0.57) / Math.max(1, Math.hypot(dx, dy));
    knob.style.transform =
      "translate(" + dx * scale + "px," + dy * scale + "px)";
    mask = stick(dx, dy, mask);
    walk = !!(mask & (LEFT | RIGHT)) && Math.abs(dx) < 0.55;
    ring.dataset.direction = String(mask);
  }
  zone.onpointerdown = (e) => {
    if (active !== null) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    active = e.pointerId;
    const bounds = ring.getBoundingClientRect();
    r = bounds.width / 2;
    x = bounds.left + r;
    y = bounds.top + r;
    if (
      root.host.dataset.stick !== "fixed" &&
      Math.hypot(e.clientX - x, e.clientY - y) > r
    ) {
      const offsetX = e.clientX - x,
        offsetY = e.clientY - y;
      x = e.clientX;
      y = e.clientY;
      ring.style.transform = "translate(" + offsetX + "px," + offsetY + "px)";
    }
    ring.classList.add("tracking");
    move(e);
  };
  zone.onpointermove = move;
  zone.onpointerup =
    zone.onpointercancel =
    zone.onlostpointercapture =
      (e) => {
        if (active === e.pointerId) reset();
      };
  return { reset, read: () => mask | (walk ? WALK : 0) };
}
