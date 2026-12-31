export const views = ["Wide", "High", "Close"];
export let view = 0;
export function bindDriving(send: () => void) {
  const camera = document.getElementById("view")!;
  view = Math.max(
    0,
    views.indexOf(localStorage.getItem("driving-view") || "Wide"),
  );
  const show = () => {
    camera.textContent = views[view];
    camera.setAttribute(
      "aria-label",
      "Camera distance: " + views[view] + ". Tap to change",
    );
  };
  show();
  camera.onclick = () => {
    view = (view + 1) % views.length;
    localStorage.setItem("driving-view", views[view]);
    show();
  };
  // A finger can slide between the two buttons on its axis without lifting.
  function pair(id: string) {
    const pad = document.getElementById(id)!;
    const buttons = pad.querySelectorAll("button");
    const held = new Map<number, number>();
    let value = 0,
      gesture = false;
    const raised = new Set<number>();
    function update() {
      const last = Array.from(held.keys()).pop();
      const next = last === undefined ? 0 : held.get(last)!;
      const lifted = last !== undefined && raised.has(last) && !!next;
      if (next === value && lifted === gesture) return;
      value = next;
      gesture = lifted;
      document
        .getElementById(id === "steering" ? "drift" : "dash")!
        .classList.toggle("pressed", gesture);
      buttons.forEach((b) =>
        b.classList.toggle("pressed", Number(b.dataset.axis) === value),
      );
      send();
    }
    function track(e: PointerEvent) {
      const rect = pad.getBoundingClientRect();
      const dx = e.clientX - rect.left;
      const outside =
        e.clientY < rect.top - rect.height * 1.75 ||
        e.clientY > rect.bottom + 45 ||
        dx < -38 ||
        dx > rect.width + 38;
      const prev = held.get(e.pointerId);
      const lift =
        !!prev &&
        e.clientY < rect.top - 8 &&
        (id === "steering" || prev === -1);
      if (lift) raised.add(e.pointerId);
      else raised.delete(e.pointerId);
      held.set(
        e.pointerId,
        outside
          ? 0
          : lift
            ? prev
            : Number(buttons[Number(dx > rect.width / 2)].dataset.axis),
      );
      update();
    }
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId);
      track(e);
    };
    pad.onpointermove = (e) => {
      if (held.has(e.pointerId)) track(e);
    };
    pad.onlostpointercapture =
      pad.onpointercancel =
      pad.onpointerup =
        (e) => {
          raised.delete(e.pointerId);
          if (held.delete(e.pointerId)) update();
        };
    return {
      read: () => value,
      lifted: () => gesture,
      clear: () => {
        raised.clear();
        held.clear();
        update();
      },
    };
  }
  const steer = pair("steering"),
    pedals = pair("pedals");
  return { steer, pedals };
}
