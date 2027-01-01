import * as T from "three";
import type { Look } from "./types";
import { faces, sheet } from "./selfie";
import { names } from "./crew/roster";
import { bump } from "./audio.js";
import { rig } from "./crew/stages/rig.js";
import { cutout } from "./crew/stages/friend-view.js";

// Share the original two-sided printed sheets. Each body and skeleton belongs to its scene.
export function createAssets() {
  const shared = new Set<object>();
  function character(p: Look & { id?: string }) {
    const {
      g,
      parts: joints,
      run,
    } = rig({
      who: p.who,
      suit: [8, 0, 3, 2, 7][p.suit],
      hat: [10, 1, 2, 6, 9, 0][p.hat],
      col: p.scarf,
    });
    const parts = joints as Record<string, T.Bone>;
    const face = parts.head.children[0] as T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial | T.MeshBasicMaterial
    >;
    g.userData.joints = parts;
    if (p.hat === 5) {
      const goggles = new T.Mesh(
        new T.BoxGeometry(0.385, 0.105, 0.032),
        new T.MeshStandardMaterial({ color: "#153050" }),
      );
      goggles.position.set(0, 0.016, 0.028);
      const lens = new T.Mesh(
        new T.BoxGeometry(0.33, 0.074, 0.014),
        new T.MeshStandardMaterial({ color: "#4ce4ff", metalness: 0.35 }),
      );
      lens.position.z = 0.022;
      goggles.add(lens);
      face.add(goggles);
    }
    shared.add(face.geometry);
    shared.add(face.material);
    shared.add(face.material.map!);
    const photo = faces.get(p.id ?? "");
    if (photo) {
      const map = new T.CanvasTexture(sheet(photo));
      map.colorSpace = T.SRGBColorSpace;
      face.material = new T.MeshBasicMaterial({
        map,
        vertexColors: true,
        alphaTest: 0.5,
        side: T.DoubleSide,
      });
    }
    face.scale.setScalar(p.hat ? 1.05 : 1.15);
    const body = g.children[0] as T.SkinnedMesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >;
    // The suit cache owns its source materials. The scene owns these copies.
    body.material = body.material.clone();
    body.material.map = body.material.map!.clone();
    body.material.map.needsUpdate = true;
    parts.armL.rotation.z = 0.14;
    parts.armR.rotation.z = -0.14;
    let phase = 0;
    g.userData.animate = (speed: number, dt: number, cameraYaw = 0) => {
      phase += dt * (speed > 0.04 ? 10 : 2);
      run(phase);
      for (const bone of [
        "thighL",
        "thighR",
        "shinL",
        "shinR",
        "armL",
        "armR",
        "foreL",
        "foreR",
      ]) {
        parts[bone].rotation.x *= speed > 0.04 ? 0.82 : 0.1;
      }
      // Tilt the cutout and attached hat towards the overhead camera.
      parts.head.rotation.set(
        -0.69,
        (cameraYaw - g.rotation.y) * 0.72,
        0,
        "YXZ",
      );
      face.scale.setScalar(p.hat ? 1.53 : 1.78);
    };
    return g;
  }
  return { shared, character, impact: bump };
}
const icons = new Map<number, string>();
export function portrait(who: number, id?: string) {
  const data = id && faces.get(id);
  if (data) {
    const img = new Image();
    img.src = sheet(data, true).toDataURL();
    img.alt = "Selfie";
    return img;
  }
  if (!icons.has(who)) {
    const sheet = cutout(who).material.map.image;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    canvas
      .getContext("2d")!
      .drawImage(sheet, 0, 0, sheet.width / 2, sheet.height, 0, 0, 96, 96);
    icons.set(who, canvas.toDataURL());
  }
  const img = new Image();
  img.src = icons.get(who)!;
  img.alt = names[who - 1];
  return img;
}
