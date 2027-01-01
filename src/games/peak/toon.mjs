import * as T from "three";
import { canvasMap } from "../motors/model";
export function paintKit(ctx, assets) {
  const { scene } = ctx;
  const ramp = ctx.own(
    new T.DataTexture(new Uint8Array([42, 147, 255]), 3, 1, T.RedFormat),
  );
  ramp.minFilter = ramp.magFilter = T.NearestFilter;
  ramp.needsUpdate = true;
  const sun = scene.children.find((o) => o.isDirectionalLight),
    sky = scene.children.find((o) => o.isHemisphereLight);
  sun.position.set(-7, 6, 4);
  sun.color.set("#ffac66");
  sun.intensity = 2.45;
  sky.color.set("#d7ddff");
  sky.groundColor.set("#8069c4");
  sky.intensity = 1.82;
  const rim = new T.DirectionalLight("#ffc483", 1.4);
  rim.position.set(-4, 3, -6);
  scene.add(rim);
  const grain = ctx.own(
    canvasMap(256, 128, (g) => {
      g.fillStyle = "#fffbf6";
      g.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 105; i++) {
        const x = (i * 31) % 256,
          y = (i * 73) % 128;
        g.strokeStyle = i % 3 ? "#86527722" : "#72336644";
        g.lineWidth = (i % 4) * 0.4 + 0.4;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 22, y - 4, x + 53, y + 1);
        g.stroke();
      }
      for (let i = 0; i < 500; i++) {
        g.fillStyle = i % 2 ? "#7c567426" : "#ffffff";
        g.fillRect((i * 89) % 255, (i * 41) % 127, 1 + (i % 4), 1);
      }
    }),
  );
  const glow = ctx.own(
    canvasMap(96, 96, (g) => {
      const s = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      s.addColorStop(0, "white");
      s.addColorStop(0.38, "#ffffffa8");
      s.addColorStop(1, "#ffffff00");
      g.fillStyle = s;
      g.fillRect(0, 0, 96, 96);
    }),
  );
  function toon(opts = {}) {
    return new T.MeshToonMaterial({ gradientMap: ramp, ...opts });
  }
  // Extrude in view space, after skinning. A constant thickness avoids fat borders on long decks.
  const ink = ctx.own(
    new T.MeshBasicMaterial({
      side: T.BackSide,
      color: 0x090819,
      depthWrite: false,
    }),
  );
  ink.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `
    #include <project_vertex>
    vec3 outward=normal;
    #ifdef USE_SKINNING
      outward=mat3(bindMatrixInverse*(skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW)*bindMatrix)*normal;
    #endif
    #ifdef USE_INSTANCING
      outward=mat3(instanceMatrix)*(normal+position*1.2);
    #endif
    vec2 n=(normalMatrix*outward).xy;
    mvPosition.xy+=n/max(.0001,length(n))*.039;
    gl_Position=projectionMatrix*mvPosition;
  `,
    );
  };
  function outline(m) {
    let hull;
    if (m.isInstancedMesh) {
      hull = new T.InstancedMesh(m.geometry, ink, 1);
      hull.instanceMatrix = m.instanceMatrix;
    } else if (m.isSkinnedMesh) {
      hull = new T.SkinnedMesh(m.geometry, ink);
      hull.bindMode = m.bindMode;
      hull.bind(m.skeleton, m.bindMatrix);
    } else hull = new T.Mesh(m.geometry, ink);
    hull.frustumCulled = false;
    hull.renderOrder = 2;
    m.add(hull);
    return hull;
  }
  function dress(group) {
    const list = [];
    group.traverse((m) => {
      if (m.isMesh && !m.material.transparent) list.push(m);
    });
    for (const m of list) {
      const old = m.material;
      if (!assets.shared.has(old)) ctx.own(old);
      const map = old.map;
      m.material = toon({
        map: map || null,
        vertexColors: old.vertexColors,
        color: old.color,
        side: old.side,
        alphaTest: old.alphaTest,
        emissive: map ? 0x333039 : 0,
        emissiveMap: map || null,
      });
      // The printed face already has its own cutout edge. A rectangular hull would fill it.
      if (
        !old.alphaTest &&
        !m.geometry.isPlaneGeometry &&
        m.geometry.type !== "PlaneGeometry"
      )
        outline(m);
    }
  }
  return { grain, glow, outline, toon, dress };
}
