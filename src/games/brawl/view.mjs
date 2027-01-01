import { buildSlopes } from "./slopes.mjs";
import { arenas } from "./maps.mjs";
import * as T from "three";
import { attackStyle } from "./moves.mjs";
import { heroes } from "./heroes.mjs";
import { dress, reserveOutfits } from "./outfits.mjs";
import { Trails } from "./trails.mjs";
import data from "./scene.json";
import { buildStage } from "./stage.mjs";
import { pitch, platformPosition } from "./camera.mjs";
export const colors = ["#f63a47", "#218aff", "#ffac16", "#1ab981"];

const { cos, sin, abs, min, max, exp } = Math;
const clamp = (a, l, h) => min(h, max(a, l));
const mat = (t) =>
  new T.Matrix4().fromArray([
    ...t.slice(0, 3),
    0,
    ...t.slice(3, 6),
    0,
    ...t.slice(6, 9),
    0,
    ...t.slice(9),
    1,
  ]);

// Animate the exported joints once, then batch all the pieces of one
// primitive type. No extra cameras, render targets or full-screen outline pass.
class Batch {
  constructor(view, parent, ink = false) {
    this.view = view;
    this.parent = parent;
    this.ink = ink;
    this.nodes = [];
    this.parts = new Map();
  }
  add(n, info, idx) {
    if (!this.parts.has(info.m)) this.parts.set(info.m, []);
    const col = new T.Color(colors[idx] || "#fff");
    for (const [t, c] of info.inst) {
      // The illustrated trees at the edges replace the old stacked cones.
      if (idx === -1 && t[11] <= -4.5 && (info.m === 2 || c === "543742ff"))
        continue;
      const color =
        c === data.palette[0]
          ? col
          : c === data.palette[1]
            ? col.clone().multiplyScalar(0.31)
            : new T.Color("#" + c.slice(0, 6));
      this.parts
        .get(info.m)
        .push({ n, local: mat(t), color, idx, original: c });
    }
  }
  build() {
    const v = this.view;
    for (const [kind, list] of this.parts) {
      if (!list.length) continue;
      const geometry = v.shapes[kind];
      const mesh = new T.InstancedMesh(
        geometry,
        this.ink ? v.suitToon : v.toon,
        list.length,
      );
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      list.forEach(({ color }, i) => mesh.setColorAt(i, color));
      this.parent.add(mesh);
      if (this.ink) {
        const hull = new T.InstancedMesh(geometry, v.ink, list.length);
        hull.instanceMatrix = mesh.instanceMatrix;
        hull.frustumCulled = false;
        hull.renderOrder = 1;
        this.parent.add(hull);
      }
      this.nodes.push({ mesh, list });
    }
    this.refresh();
  }
  refresh() {
    for (const { mesh, list } of this.nodes) {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const transform =
          p.hidden || this.view.riders[p.idx]?.root.visible === false
            ? this.view.zero
            : this.view.temp.multiplyMatrices(p.n.matrixWorld, p.local);
        mesh.setMatrixAt(i, transform);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

export class View {
  constructor(ctx, assets, game, who) {
    this.ctx = ctx;
    this.game = game;
    this.assets = assets;
    const { scene, camera } = ctx;
    this.cam = camera;
    this.w = 20;
    this.cx = 0;
    this.cy = 1.65;
    this.shake = 0;
    this.temp = new T.Matrix4();
    this.zero = new T.Matrix4().makeScale(0, 0, 0);
    this.riders = [];
    this.world = {};
    this.pt = new T.Vector3();
    this.hipSpace = new T.Matrix4();
    this.legDir = new T.Vector3();
    this.down = new T.Vector3(0, -1, 0);
    scene.clear();
    const key = new T.DirectionalLight(0xffedd5, 2.54);
    key.position.set(-7, 9, 3.6);
    scene.add(new T.HemisphereLight(0xe5f6ff, 0x939ad4, 1.96), key);
    const ramp = new T.DataTexture(
      new Uint8Array([32, 128, 255]),
      3,
      1,
      T.RedFormat,
    );
    ramp.minFilter = ramp.magFilter = T.NearestFilter;
    ramp.generateMipmaps = false;
    ramp.needsUpdate = true;
    this.toon = new T.MeshToonMaterial({ gradientMap: ramp });
    // Highlight the sun-facing edges and grade the underside of the snow.
    this.toon.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        outgoingLight *= vec3(.91,.97,1.09) + max(0.,normal.y)*vec3(.19,.095,.02);
        outgoingLight = mix(outgoingLight,vec3(.39,.61,.86),.28*smoothstep(35.,42.,vViewPosition.z));
        #include <opaque_fragment>
      `,
      );
    };
    this.suitToon = new T.MeshToonMaterial({ gradientMap: ramp });
    this.suitToon.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float edge=1.-clamp(normal.z,0.,1.);
        float sun=clamp(dot(normal,vec3(-.73,.68,.04)),0.,1.);
        vec3 rim=mix(vec3(.095,.23,.49),vec3(1.,.70,.34),sun);
        outgoingLight*=.87+.23*normal.y+.10*normal.z;
        outgoingLight+=rim*(edge*edge*.94+.24*smoothstep(.87,.92,sun));
        float gleam=dot(normal,vec3(-.39,.66,.635));
        outgoingLight+=vec3(.19,.16,.12)*smoothstep(.95,.97,gleam);
        if(diffuseColor.b>.46 && diffuseColor.g>.30 && diffuseColor.r<.05) {
          // Rose-gold horizon reflected in the blue visor.
          outgoingLight=mix(vec3(.02,.08,.33),vec3(0.,.98,1.),smoothstep(-.22,.76,normal.y));
          outgoingLight+=vec3(.92,.43,.18)*(1.-smoothstep(.0,.16,abs(normal.y+.13)));
          outgoingLight+=vec3(.86)*smoothstep(.75,.82,gleam);
        }
        #include <opaque_fragment>
      `,
      );
    };
    this.ink = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `void main(){
     mat3 m=mat3(instanceMatrix);
     vec4 p=instanceMatrix*vec4(position,1.);
     vec3 normalWorld=normalize(m*normalize(normal+position*1.4));
     p.xyz+=normalWorld*.021;
     gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
      fragmentShader: "void main(){gl_FragColor=vec4(.055,.077,.165,1.);}",
    });
    const prism = new T.CylinderGeometry(0.56, 0.56, 1, 3, 1, false, 0);
    prism.rotateX(-Math.PI / 2);
    this.shapes = [
      new T.BoxGeometry(),
      new T.SphereGeometry(0.5, 16, 10),
      new T.CylinderGeometry(0.015, 0.5, 1, 8),
      prism,
    ];
    this.faceGeo = new T.PlaneGeometry(1.4, 1.4);
    this.ridge = new T.Group();
    scene.add(this.ridge);
    this.slopes = new Map();
    this.base = new Batch(this, this.ridge);
    this.extra = new T.Group();
    this.ridge.add(this.extra);
    this.moving = new Batch(this, this.extra);
    this.suits = new Batch(this, scene, true);
    this.inflate(data.stage[0], this.ridge, this.world, this.base);
    this.inflate(data.stage[1], this.extra, this.world, this.moving);
    for (let i = 0; i < who.length; i++) {
      const rig = {};
      rig.root = this.inflate(data.rider, scene, rig, this.suits, i);
      rig.board = new T.Group();
      rig.root.add(rig.board);
      this.riders.push(rig);
    }
    reserveOutfits(this.suits, this.riders);
    this.cast(who);
    for (const rig of this.riders) {
      // Keep eyes and facial lines sharp when the portrait shrinks.
      rig.portrait.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <map_fragment>",
          `
          vec4 face = texture2D(map,vMapUv,-.86);
          face.rgb = max(vec3(0.),(face.rgb-.22)*1.14+.23);
          diffuseColor *= face;
        `,
        );
      };
      rig.bubble.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            "#include <common>\nvarying vec3 shieldN;",
          )
          .replace(
            "#include <opaque_fragment>",
            `
           vec3 N=normalize(shieldN);
           float edge=1.-abs(N.z);
           float stripe=smoothstep(.93,.978,dot(N,vec3(-.49,.70,.51)));
           float ring=smoothstep(.52,.64,edge);
           outgoingLight=mix(outgoingLight,vec3(.84,1.,1.),ring+stripe*.75);
           diffuseColor.a=.1+edge*.62+stripe*.6+ring*.4;
           #include <opaque_fragment>
          `,
          );
        shader.vertexShader =
          "varying vec3 shieldN;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nshieldN=normalMatrix*normal;",
          );
      };
    }
    scene.updateMatrixWorld(true);
    this.base.build();
    this.moving.build();
    this.suits.build();
    this.updateStage = buildStage(
      this.ridge,
      this.world,
      arenas[0].decks,
      ctx.own,
      scene,
      who.length,
    );
    this.punch = 0;
    this.trails = new Trails(scene, colors);
    this.fxPool = [];
    this.atlas = makeAtlas();
    for (let i = 0; i < 14; i++) {
      const map = this.atlas.clone();
      map.repeat.set(1 / 6, 1 / 4);
      const s = new T.Sprite(
        new T.SpriteMaterial({
          map,
          transparent: true,
          depthTest: false,
          depthWrite: false,
        }),
      );
      s.visible = false;
      s.renderOrder = 4;
      scene.add(s);
      this.fxPool.push(s);
    }
    this.cursor = 0;
    this.snowballs = Array.from({ length: 32 }, () => {
      const n = new T.Mesh(
        this.shapes[1],
        new T.MeshBasicMaterial({ color: 0xffffff }),
      );
      n.scale.setScalar(0.47);
      n.visible = false;
      scene.add(n);
      return n;
    });
    const flakes = new Float32Array(96 * 3);
    for (let i = 0; i < flakes.length; i += 3) {
      flakes[i] = Math.random() * 48 - 24;
      flakes[i + 1] = Math.random() * 26 - 8;
      flakes[i + 2] = Math.random() * 4 + 1;
    }
    const crystal = document.createElement("canvas");
    crystal.width = crystal.height = 32;
    const brush = crystal.getContext("2d");
    brush.translate(16, 16);
    brush.fillStyle = "#fff";
    for (let j = 0; j < 4; j++) {
      brush.beginPath();
      brush.moveTo(0, -16);
      brush.lineTo(5, 0);
      brush.lineTo(-5, 0);
      brush.fill();
      brush.rotate(Math.PI / 2);
    }
    brush.beginPath();
    brush.arc(0, 0, 6, 0, Math.PI * 2);
    brush.fill();
    this.flakes = new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.BufferAttribute(flakes, 3),
      ),
      new T.PointsMaterial({
        color: 0xffffff,
        opacity: 0.72,
        transparent: true,
        map: new T.CanvasTexture(crystal),
        size: 5.6,
        sizeAttenuation: false,
        depthWrite: false,
      }),
    );
    scene.add(this.flakes);
  }
  cast(who) {
    dress(this.suits, this.riders, who);
    this.riders.forEach((rig, i) => {
      const hero = heroes[who[i]];
      this.game.f[i].hero = hero;
      for (let j = 0; j < 2; j++) {
        const leg = rig["legs" + j],
          boot = rig["boots" + j],
          s = j * 2 - 1;
        leg.scale.setScalar(1);
        leg.rotation.set(0, 0, 0);
        (hero.skis ? leg : rig.board).add(boot);
        boot.position.set(
          hero.skis ? 0 : s * 0.465,
          hero.skis ? -0.576 : 0.287,
          hero.skis ? s * 0.32 : 0,
        );
        boot.rotation.set(0, 0.31 * s, 0);
      }
      colors[i] = hero.color;
      rig.bubble.material.color.set(hero.color);
      rig.torso.scale.x = [0.96, 0.95, 1.22, 0.94, 0.9, 1, 1.05, 1.09, 0.97][
        who[i]
      ];
      rig.portrait.material.map = this.assets.faces[i];
      rig.portrait.material.needsUpdate = true;
    });
  }
  inflate(obj, parent, ref, batch, idx = -1) {
    let n;
    if (obj.inst) {
      batch.add(parent, obj, idx);
      return;
    }
    if (obj.key === "portrait") {
      n = new T.Mesh(
        this.faceGeo,
        new T.MeshBasicMaterial({ alphaTest: 0.33, side: T.DoubleSide }),
      );
    } else if (obj.m !== undefined) {
      n = new T.Mesh(
        this.shapes[obj.m],
        new T.MeshBasicMaterial({
          transparent: true,
          opacity: obj.key === "shade" ? 0.33 : 0.41,
          color: obj.key === "shade" ? "#233763" : colors[idx],
          depthWrite: false,
        }),
      );
    } else n = new T.Group();
    parent.add(n);
    mat(obj.t).decompose(n.position, n.quaternion, n.scale);
    if (obj.key) ref[obj.key] = n;
    for (const child of obj.kids || []) this.inflate(child, n, ref, batch, idx);
    return n;
  }
  pose(a, t, menu) {
    const r = this.riders[a.i],
      side = a.face;
    r.root.visible =
      a.stocks > 0 && a.out === 0 && (!a.inv || a.stun || a.inv % 7 < 5);
    r.root.position.set(a.x, a.y, 0);
    if (!r.root.visible) return;
    const wave = sin(t * 3.7 + a.i * 1.7),
      stride = min(1, abs(a.vx) / 10);
    let swing = 0,
      lean = -0.05 - stride * 0.2,
      crouch = 0.024 * wave,
      lift = a.ground < 0 ? 0.39 : 0,
      pole = 0,
      boardPitch = 0,
      boardSpin = 0;
    const arc = (n, start = 0) =>
      sin(clamp((a.age - start) / n, 0, 1) * Math.PI);
    switch (a.move) {
      case "jab":
      case "air":
        swing = arc(17) * 1.48;
        pole = 1.53 * swing;
        lean -= swing * 0.19;
        break;
      case "throw":
        swing = arc(17, 3) * 1.45;
        lean = 0.36 - 0.46 * swing;
        break;
      case "load":
        crouch = -0.24;
        lean = 0.37;
        swing = -0.86;
        break;
      case "smash":
        swing = arc(28) * 1.85;
        pole = swing * 1.42;
        lean = -0.28 * swing;
        lift = swing * 0.63;
        break;
      case "skill": {
        const k = a.hero.id,
          bend = arc(a.hero.duration);
        swing =
          k === "hook" || k === "frost"
            ? 1.6
            : k === "vortex" || k === "bolt"
              ? 2.38
              : 1.04 * bend;
        lean =
          k === "comet"
            ? -0.85
            : k === "hook"
              ? -0.33
              : k === "quake"
                ? 0.26
                : 0;
        pole =
          k === "quake" ? 3 * bend : k === "blink" ? 2.3 * bend : 1.2 * bend;
        lift = k === "vortex" ? 0.65 : k === "comet" ? 0.31 : 0.11;
        crouch = k === "quake" && a.used ? -0.22 : k === "mine" ? -0.2 : 0;
        break;
      }
      case "alt": {
        const p = arc(20);
        swing = p * 1.78;
        lean = p * 0.26;
        pole = p * 2.2;
        if (a.hero.id === "comet" || a.hero.id === "hook") {
          boardPitch = 0.23 * p;
          lean = -p * 0.31;
        }
        break;
      }
      case "rise":
        swing = 2.23;
        lean = 0.24;
        lift = 0.74;
        break;
    }
    if (a.move === "jab" || a.move === "air" || a.move === "smash") {
      const { start, second, pose } = attackStyle(a);
      const q = clamp((a.age - start + 5) / 13, 0, 1),
        p = sin(Math.PI * q);
      switch (pose) {
        case "press":
          boardPitch = p * 0.16;
          lean = -p * 0.41;
          swing = p * 1.24;
          break;
        case "stab":
          lean = -p * 0.29;
          swing = p * 1.38;
          break;
        case "hammer":
          swing = 2.36 * (1 - q);
          pole = 3.1 * (1 - q);
          lean = 0.28 - 0.64 * q;
          crouch = -p * 0.2;
          break;
        case "spin":
          boardSpin = Math.PI * 2 * q;
          swing = p * 1.6;
          break;
        case "cut":
          swing = p * 1.53;
          pole = (second ? -1 : 1) * p * 2.1;
          lean = -p * 0.18;
          break;
        case "palm":
          swing = p * 1.26;
          lean = -p * 0.22;
          break;
        case "fuse":
          crouch = -p * 0.15;
          swing = p * 1.66;
          break;
        case "hook":
          swing = p * 0.87;
          pole = p * 1.59;
          lean = -p * 0.35;
          break;
        case "zap":
          swing = p * 0.98;
          pole = p * 1.71;
          break;
      }
    }
    if (a.shield) {
      swing = 1.46;
      crouch = -0.24;
    }
    if (a.stun) {
      lean = clamp(a.vx * side * 0.05, -1.24, 1.24);
      swing = 1.85;
      lift = 0.7;
    }
    if (a.dodge) lean = (a.dodge * Math.PI * 2) / 13;
    // Compress through landing, then extend. Bend the knees into carving turns.
    const skid = sin(t * 13 + a.i * 1.7) * stride;
    if (a.ground >= 0 && !a.move && !a.stun && !a.shield) {
      crouch -= stride * (0.08 + 0.055 * skid);
      lean += skid * 0.085;
    }
    if (menu) {
      lean = 0.06 * sin(t * 2.7 + a.i * 2);
      crouch = 0.032 * wave;
    }
    const land = clamp(1 - (t - (r.landed ?? -1)) * 5.6, 0, 1);
    crouch -= 0.14 * land;
    r.torso.rotation.y = (menu ? 0.1 : 0.19) * side + skid * 0.11;
    if (a.move === "skill" && a.hero.id === "vortex")
      r.torso.rotation.y += a.age * 0.4;
    r.torso.rotation.y += boardSpin;
    r.torso.rotation.z = lean * side;
    r.torso.position.y = 0.79 + crouch;
    r.head.rotation.z = -lean * side * 0.36 + 0.05 * wave;
    r.head.rotation.y = menu ? sin(t * 0.93 + a.i) * 0.14 : -0.045 * side;
    r.scarf.position.x = -0.26 * side;
    r.scarf.rotation.z = 0.26 + 0.21 * wave + 0.2 * skid;
    r.scarf.scale.x = 1 + stride * 0.35;
    r.scarf.rotation.y = side < 0 ? Math.PI : 0;
    r.bubble.visible = a.shield;
    r.shade.visible = false;
    for (let j = 0; j < 2; j++) {
      const s = j * 2 - 1,
        front = s === side,
        arm = r["arms" + j],
        leg = r["legs" + j],
        boot = r["boots" + j];
      arm.rotation.z =
        s * (0.59 + 0.08 * wave + (front || a.shield ? swing : stride * 0.57));
      r["poles" + j].rotation.z =
        -arm.rotation.z + side * (front ? pole : -0.45) + s * 0.41;
      leg.rotation.z =
        s * (0.34 + lift + abs(crouch) * 1.52) - lean * side * 0.81;
      boot.rotation.z =
        -leg.rotation.z -
        lean * side +
        lift * s * 0.52 +
        (a.move === "smash" && front ? s * swing * 0.72 : 0);
      boot.rotation.y = 0.45 * s;
      if (a.hero.skis) boot.children[0].rotation.y = side === 1 ? 0 : Math.PI;
      if (menu) {
        const cheer = max(0, sin(t * 1.8 - a.i * 1.55)) ** 5;
        arm.rotation.z +=
          s * (0.1 + 0.14 * sin(t + a.i) + (front ? cheer * 1.65 : 0));
        if (front) r["poles" + j].rotation.z -= side * cheer * 0.9;
      } else if (!a.move && !a.stun) {
        arm.rotation.z += skid * 0.41;
        boot.rotation.y += side * stride * 0.27;
        leg.rotation.z += s * 0.06 * skid;
      }
      if (!a.hero.skis) {
        boot.rotation.set(0, 0.29 * s, 0);
        if (a.hero.id !== "blink" && a.hero.id !== "hook")
          arm.rotation.z += s * (0.16 + 0.21 * stride);
        continue;
      }
      // Skis rest on the deck even when the skier crouches.
      if (a.ground >= 0 && !a.dodge && !a.stun && !menu) {
        boot.position.y = -0.576 - crouch * 0.64;
      } else boot.position.y = -0.576;
    }
    if (!a.hero.skis) {
      const air = a.ground < 0;
      const tilt =
        side * (boardPitch + (air ? clamp(a.vy * 0.017, -0.29, 0.29) : 0));
      r.board.rotation.set(
        0.075 + stride * 0.076,
        boardSpin + side * (menu ? 0.24 : 0.12) + skid * 0.16,
        tilt,
        "YZX",
      );
      r.board.position.set(
        0,
        0.072 + (air ? 0.085 : Math.abs(sin(tilt)) * 1.13),
        0,
      );
      // Keep the bindings rigid. Resolve hips to ankles in torso space.
      r.board.updateMatrix();
      r.torso.updateMatrix();
      this.hipSpace.copy(r.torso.matrix).invert().multiply(r.board.matrix);
      for (let j = 0; j < 2; j++) {
        const leg = r["legs" + j],
          boot = r["boots" + j];
        const axis = this.legDir
          .copy(boot.position)
          .applyMatrix4(this.hipSpace)
          .sub(leg.position);
        leg.scale.y = axis.length() / 0.57;
        leg.quaternion.setFromUnitVectors(this.down, axis.normalize());
      }
    }
    r.root.updateMatrixWorld();
  }
  burst(k, a, p) {
    if (!a) return;
    if (k === "skill") return;
    this.trails.event(k, a, this.game.arena);
    if (k === "land" && a.i !== undefined)
      this.riders[a.i].landed = this.game.t;
    if (k === "heavy" || k === "ko") this.punch = 1;
    const s = this.fxPool[this.cursor++ % this.fxPool.length];
    const puff = ["jump", "land", "lift", "throw"].includes(k);
    s.visible = true;
    s.userData = {
      kind: puff ? 0 : k === "ko" ? 2 : k === "block" ? 3 : 1,
      time: 0,
    };
    s.position.set(
      clamp(a.x, -this.game.arena.edge, this.game.arena.edge),
      clamp(a.y + (puff ? 0 : 1.1), -2, this.game.arena.ceiling - 3),
      1.5,
    );
    s.scale.setScalar(
      puff ? 2.7 : k === "heavy" ? 5.5 : k === "ko" ? 4.7 : 3.7,
    );
    s.material.color.set(0xffffff);
    if (k === "hit" || k === "heavy" || k === "ko")
      this.shake = min(0.28, (p || 25) * 0.012);
  }
  frame(dt) {
    const { game: g, cam, world: r } = this,
      t = g.t,
      menu = g.mode === "menu";
    const wide = !menu && g.arena.id !== "ridge";
    let l = wide ? Infinity : -6.1,
      h = wide ? -Infinity : 6.1,
      b = wide ? Infinity : 0,
      u = wide ? -Infinity : 4.4;
    for (const a of g.f) {
      this.pose(a, t, menu);
      if (!a.out && a.stocks) {
        l = min(l, a.x + min(a.vx * 0.1, 0));
        h = max(h, a.x + max(a.vx * 0.1, 0));
        b = min(b, a.y + min(a.vy * 0.08, 0));
        u = max(u, a.y + max(a.vy * 0.09, 0));
      }
    }
    this.suits.refresh();
    this.trails.frame(dt, g);
    this.ridge.visible = !wide;
    if (wide && !this.slopes.has(g.arena))
      this.slopes.set(
        g.arena,
        buildSlopes(this.ctx.scene, this, Batch, g.arena),
      );
    for (const [map, slope] of this.slopes) {
      slope.group.visible = wide && map === g.arena;
      if (slope.group.visible) slope.update(g);
    }
    this.extra.visible = !menu && !wide;
    if (this.extra.visible) {
      r.lift.position.set(...platformPosition(g.platforms[5], -1.8));
      for (let i = 0; i < 3; i++) {
        const car = r["car" + i];
        car.position.set(((i * 19 + t * 1.72) % 57) - 28.5, 6.65, -4.5);
        car.rotation.z = sin(t * 1.4 + i) * 0.04;
      }
      this.extra.updateMatrixWorld(true);
      this.moving.refresh();
    }
    const ratio = cam.right / cam.top;
    this.punch *= exp(-dt * 6.5);
    if (!Number.isFinite(l)) {
      l = -6;
      h = 6;
      b = 0;
      u = 4.4;
    }
    if (wide && g.mode === "count" && g.count > 72) {
      l = -g.arena.edge;
      h = -l;
      b = 0;
      u = g.arena.ceiling - 8;
    }
    const w = menu
      ? max(18.6, ratio * 9.9)
      : max(ratio < 1 ? 17.8 : 26.3, h - l + 6.2, (u - b + 8.7) * ratio);
    this.cx += ((menu ? 0 : (h + l) / 2) - this.cx) * (1 - exp(-dt * 8.5));
    this.cy +=
      ((menu ? 1.37 : (b + u) / 2 + (wide ? 1.47 : 0.68)) - this.cy) *
      (1 - exp(-dt * 8.5));
    this.w += (w - this.w) * (1 - exp(-dt * (w > this.w ? 12 : 4.2)));
    this.shake *= exp(-dt * 13);
    const backdrop = this.assets.backdrop;
    if (backdrop)
      backdrop.style.transform =
        "translate3d(" +
        clamp(-this.cx * 0.32, -4, 4) +
        "%," +
        clamp((this.cy - 2) * 0.48, -4, 4) +
        "%,0)";
    // Real time drives shake during the short simulation freeze.
    const tick = performance.now() * 0.115;
    cam.position.set(
      this.cx + this.shake * sin(tick),
      this.cy + 4.38 + this.shake * cos(tick),
      32,
    );
    cam.rotation.x = -pitch;
    this.updateStage(g, this.cx, this.cy);
    cam.zoom = ((cam.right * 2) / this.w) * (1 + 0.034 * this.punch);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.snowballs.forEach((n, i) => {
      const q = g.shots[i];
      n.visible = !!q;
      if (q) {
        n.position.set(q.x, q.y, 0.8);
        n.material.color.set(q.ice ? 0x42e5ff : 0xffffff);
        n.scale.set(q.ice ? 0.89 : 0.47, q.ice ? 0.34 : 0.47, 0.47);
        n.rotation.z = q.ice ? Math.atan2(q.vy, q.vx) : 0;
      }
    });
    for (const n of this.fxPool)
      if (n.visible) {
        const d = n.userData;
        d.time += dt;
        if (d.time >= 0.4) {
          n.visible = false;
          continue;
        }
        n.material.map.offset.set(
          Math.floor(d.time * 15) / 6,
          (3 - d.kind) / 4,
        );
        n.material.opacity = min(1, (0.4 - d.time) * 6);
      }
    const verts = this.flakes.geometry.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const y = verts.getY(i) - dt * (0.8 + (i % 6) * 0.22);
      verts.setY(i, y < -8 ? 18 : y);
      const x = verts.getX(i) + dt * (0.41 + 0.76 * sin(i + t * 1.4));
      verts.setX(i, x > 24 ? -24 : x);
    }
    verts.needsUpdate = true;
  }
  screen(x, y) {
    return this.pt.set(x, y, 0).project(this.cam);
  }
  dispose() {
    this.atlas.dispose();
  }
}
function makeAtlas() {
  const c = document.createElement("canvas");
  c.width = 1152;
  c.height = 768;
  const x = c.getContext("2d");
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 6; i++) {
      x.save();
      x.translate(96 + i * 192, 96 + row * 192);
      const t = (i + 1) / 6;
      if (row === 0) {
        for (let j = 0; j < 12; j++) {
          x.fillStyle = j % 2 ? "#c7eeff" : "#fff";
          x.beginPath();
          x.arc(
            Math.cos(j * 2.4) * 85 * t,
            -Math.abs(Math.sin(j * 2.4)) * 64 * t + 36 * t * t,
            16 - 14 * t,
            0,
            Math.PI * 2,
          );
          x.fill();
        }
      } else {
        for (let j = 0; j < 14; j++) {
          x.rotate(Math.PI / 7);
          x.beginPath();
          x.fillStyle = (
            row === 3
              ? ["#178fff", "#77f9ff", "#ffffff"]
              : ["#ff4e26", "#ffc11c", "#ffffeb"]
          )[j % 3];
          x.moveTo(16 * t, -12 + 9 * t);
          x.lineTo(50 + 44 * t - (j % 3) * 9, 0);
          x.lineTo(16 * t, 12 - 9 * t);
          x.fill();
        }
        x.beginPath();
        x.fillStyle = row === 3 ? "#e6ffff" : "#ffffd0";
        for (let j = 0; j < 16; j++) {
          const angle = (j * Math.PI) / 8;
          const r = (j % 2 ? 15 : 49) * (1 - t);
          x.lineTo(cos(angle) * r, sin(angle) * r);
        }
        x.fill();
        x.strokeStyle = "#fff";
        x.lineWidth = 4 - t * 3;
        x.beginPath();
        x.arc(0, 0, 74 * t, 0, Math.PI * 2);
        x.stroke();
        if (row === 2) {
          x.rotate(-0.18);
          x.font = "900 68px system-ui, sans-serif";
          x.textAlign = "center";
          x.strokeStyle = "#10203f";
          x.lineWidth = 10;
          x.strokeText("KO!", 0, 18);
          x.fillStyle = "#ffce31";
          x.fillText("KO!", 0, 18);
        }
      }
      x.restore();
    }
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
