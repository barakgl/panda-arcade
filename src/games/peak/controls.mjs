// Input edges go out immediately. A heartbeat keeps a held direction alive.
export function controls(root, ctx, room, active) {
  const keys = new Set(),
    touches = new Map();
  const jump = root.querySelector(".peakJump"),
    boost = root.querySelector(".peakBoost"),
    rocker = root.querySelector(".peakMove");
  const on = (target, type, fn) =>
    target.addEventListener(type, fn, { signal: ctx.signal });
  const held = (...codes) => codes.some((k) => keys.has(k));
  let previous = "",
    last = 0;
  function send() {
    const pressed = [...touches.values()];
    const axis = pressed.includes(1)
      ? 1
      : pressed.includes(-1)
        ? -1
        : Number(held("ArrowRight", "KeyD")) -
          Number(held("ArrowLeft", "KeyA"));
    const up = held("Space", "ArrowUp", "KeyW") || pressed.includes("jump");
    const dash =
      held("ShiftLeft", "ShiftRight", "KeyX", "KeyE") ||
      pressed.includes("dash");
    const v = [axis, 0, +up, +dash],
      now = performance.now();
    rocker.dataset.x = axis;
    jump.classList.toggle("down", up);
    boost.classList.toggle("down", dash);
    if (
      active() &&
      !document.hidden &&
      (previous !== v.join() || now - last > 115)
    ) {
      room.send(v);
      previous = v.join();
      last = now;
    }
  }
  for (const pad of [jump, boost, rocker]) {
    function move(e) {
      const dir = e.clientX < rocker.getBoundingClientRect().right / 2 ? -1 : 1;
      touches.set(
        e.pointerId,
        pad === jump ? "jump" : pad === boost ? "dash" : dir,
      );
      send();
    }
    on(pad, "pointerdown", (e) => {
      pad.setPointerCapture(e.pointerId);
      move(e);
    });
    on(pad, "pointermove", (e) => {
      if (pad === rocker && touches.has(e.pointerId)) move(e);
    });
    for (const event of ["pointercancel", "pointerup", "lostpointercapture"])
      on(pad, event, (e) => {
        touches.delete(e.pointerId);
        send();
      });
  }
  on(window, "keydown", (e) => {
    if (!e.repeat) {
      keys.add(e.code);
      send();
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code))
      e.preventDefault();
  });
  on(window, "keyup", (e) => {
    keys.delete(e.code);
    send();
  });
  const reset = () => {
    touches.clear();
    keys.clear();
    previous = "";
    send();
  };
  on(window, "blur", reset);
  on(document, "visibilitychange", reset);
  ctx.repeat(send, 55);
  return send;
}
