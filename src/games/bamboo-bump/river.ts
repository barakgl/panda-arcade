import * as T from "three";
import type { Context } from "../../types";

export function lettering(value: string, fill: string, size = 1) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const g = c.getContext("2d")!;
  g.font = "italic 1000 76px Arial Black,Arial,sans-serif";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.lineJoin = "round";
  g.lineWidth = 17;
  g.strokeStyle = "#111a27";
  g.strokeText(value, 256, 59, 485);
  g.fillStyle = fill;
  g.fillText(value, 256, 59, 485);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const m = new T.Sprite(
    new T.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false }),
  );
  m.renderOrder = 20;
  m.scale.set(4.57 * size, size, 1);
  return m;
}

export function river(ctx: Context) {
  const { scene, camera } = ctx;
  const bg = new T.TextureLoader().load("/river.png");
  bg.colorSpace = T.SRGBColorSpace;
  scene.background = bg;
  const water = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, radius: { value: 8.5 } },
    vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float t,radius;void main(){
 float a=atan(p.y,p.x);float d=length(p)-radius;
 float n=sin(21.*a+2.*t)*.09+cos(32.*a-3.*t)*.08;
 float foam=(1.-smoothstep(.025,.12,abs(d-.22+n)))*.75+
 (1.-smoothstep(.02,.065,abs(d-.59+n*1.6)))*smoothstep(-.3,.6,cos(a*8.+t));
 float shadow=.56*(1.-smoothstep(-.35,.35,d));
 gl_FragColor=vec4(mix(vec3(.02,.09,.10),vec3(.75,1.,1.),foam),max(shadow,foam));
 #include <colorspace_fragment>
 }`,
  });
  const wake = new T.Mesh(new T.PlaneGeometry(23, 23), water);
  wake.rotation.x = -Math.PI / 2;
  wake.position.y = -0.46;
  scene.add(wake);
  const backing = new T.Mesh(
    new T.CylinderGeometry(1, 1, 0.36, 72),
    new T.MeshStandardMaterial({ color: "#55451f" }),
  );
  backing.position.y = -0.14;
  scene.add(backing);
  const deck = new T.Group();
  scene.add(deck);
  deck.rotation.y = 0.68;
  const pole = new T.CylinderGeometry(0.284, 0.284, 1, 14);
  const grain = document.createElement("canvas");
  grain.width = 256;
  grain.height = 1024;
  const brush = grain.getContext("2d")!;
  brush.fillStyle = "#e7e4d2";
  brush.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 1600; i++) {
    brush.fillStyle = i % 3 ? "#584c2917" : "#fff9bd55";
    brush.fillRect(
      (i * 113) % 256,
      Math.floor(i * i * 0.45) % 1024,
      0.5 + (i % 3),
      8 + (i % 113),
    );
  }
  const grainMap = new T.CanvasTexture(grain);
  grainMap.colorSpace = T.SRGBColorSpace;
  const bark = new T.MeshStandardMaterial({ roughness: 0.85, map: grainMap });
  const logs = new T.InstancedMesh(pole, bark, 31);
  const joints = new T.InstancedMesh(
    new T.CylinderGeometry(0.307, 0.308, 0.098, 12),
    new T.MeshStandardMaterial({ color: "#8a8034" }),
    240,
  );
  deck.add(logs, joints);
  const rim = new T.Group();
  scene.add(rim);
  const mat = (color: string) => new T.MeshStandardMaterial({ color });
  const green = mat("#9cba4c"),
    gold = mat("#d5b273");
  const border = new T.Mesh(new T.TorusGeometry(1, 0.032, 10, 96), green);
  border.rotation.x = Math.PI / 2;
  rim.add(border);
  const cord = new T.TorusGeometry(0.039, 0.006, 6, 14);
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9;
    for (const k of [-0.012, 0, 0.012]) {
      const r = new T.Mesh(cord, gold);
      r.position.set(Math.sin(a + k), 0, Math.cos(a + k));
      r.rotation.y = a + k + Math.PI / 2;
      rim.add(r);
    }
  }
  const warning = new T.Mesh(
    new T.RingGeometry(1, 2, 80),
    new T.MeshBasicMaterial({
      color: 0xff3719,
      transparent: true,
      depthWrite: false,
    }),
  );
  warning.rotation.x = -Math.PI / 2;
  warning.position.y = 0.36;
  scene.add(warning);
  const shardGeometry = new T.CylinderGeometry(0.2, 0.23, 1.7, 8);
  const shards = Array.from({ length: 22 }, (_, i) => {
    const m = new T.Mesh(shardGeometry, i % 3 ? green : gold);
    scene.add(m);
    return m;
  });
  const marker = new T.Object3D();
  const paints = ["#abbf49", "#9ead40", "#baca65", "#c8bc59", "#94ad45"].map(
    (c) => new T.Color(c),
  );
  let old = 0,
    t = 0,
    burst = 2,
    edge = 0;
  function shape(radius: number) {
    let k = 0,
      j = 0;
    for (let i = -15; i <= 15; i++) {
      const z = i * 0.56;
      if (Math.abs(z) > radius - 0.04) continue;
      const length = 2 * Math.sqrt(radius * radius - z * z) + 0.11;
      marker.position.set(0, 0, z);
      marker.rotation.z = Math.PI / 2;
      marker.scale.set(1, length, 1);
      marker.updateMatrix();
      logs.setMatrixAt(k, marker.matrix);
      logs.setColorAt(k++, paints[(i + 15) % 5]);
      for (
        let x = -length / 2 + 0.45 + Math.abs(i % 3) * 0.48;
        x < length / 2 - 0.12;
        x += 2.65
      ) {
        marker.position.x = x;
        marker.scale.y = 1;
        marker.updateMatrix();
        joints.setMatrixAt(j++, marker.matrix);
      }
    }
    logs.count = k;
    joints.count = j;
    logs.instanceMatrix.needsUpdate = joints.instanceMatrix.needsUpdate = true;
    if (logs.instanceColor) logs.instanceColor.needsUpdate = true;
  }
  return (dt: number, radius: number, danger: boolean) => {
    t += dt;
    burst += dt;
    if (old - radius > 0.7) {
      burst = 0;
      edge = old;
    }
    if (!old || Math.abs(old - radius) > 0.015) {
      shape(radius);
      old = radius;
    }
    const aspect = camera.right / camera.top;
    const x = Math.min(1, aspect / 1.78),
      y = Math.min(1, 1.78 / aspect);
    bg.repeat.set(x, y);
    bg.offset.set((1 - x) / 2, 1 - y);
    backing.scale.set(radius * 0.984, 1, radius * 0.984);
    rim.scale.set(radius, 7, radius);
    rim.position.y = 0.24;
    warning.visible = danger;
    if (danger) {
      if (warning.userData.edge !== Math.floor(radius)) {
        warning.userData.edge = Math.floor(radius);
        warning.geometry.dispose();
        warning.geometry = new T.RingGeometry(radius - 1.3, radius, 80);
      }
      warning.material.opacity = 0.21 + 0.13 * Math.sin(t * 14);
    }
    water.uniforms.t.value = t;
    water.uniforms.radius.value = radius;
    shards.forEach((m, i) => {
      m.visible = burst < 1.1;
      if (!m.visible) return;
      const a = i * 2.4,
        r = edge + burst * (1 + (i % 4));
      m.position.set(
        r * Math.sin(a),
        0.25 + burst * (2 + (i % 3)) - 6 * burst * burst,
        r * Math.cos(a),
      );
      m.rotation.set(burst * 5, a, burst * 8);
    });
  };
}
