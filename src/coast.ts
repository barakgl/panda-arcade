import * as T from "three";

// Group the small scenery props by geometry so each batch costs one draw call.
export function coast(scene: T.Scene, theme: string) {
  const stadium = theme === "football",
    ice = theme === "ice",
    dusk = theme === "rush";
  const sea = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      deep: {
        value: new T.Color(ice ? "#433997" : dusk ? "#693773" : "#0461ab"),
      },
      shallow: {
        value: new T.Color(ice ? "#71dbfa" : dusk ? "#ff9584" : "#22dfcd"),
      },
    },
    vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float time;uniform vec3 shallow,deep;
 void main(){
 float t=time*.65;
 float w=sin(p.y*4.+sin(p.x*1.65+t)+t)+.6*sin(p.x*2.7-p.y*3.+t);
 float d=length(p)+.35*w+sin(p.x*.7+p.y*.3);
 float a=.44+.24*cos(d*.59+1.)+.1*w;
 vec3 col=mix(deep,shallow,clamp(a,0.,1.));
 col+=vec3(.35,.48,.55)*smoothstep(1.42,1.59,w);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  });
  const ocean = new T.Mesh(new T.PlaneGeometry(140, 140), sea);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -1.15;
  scene.add(ocean);
  const cube = new T.BoxGeometry(),
    orb = new T.DodecahedronGeometry(0.5),
    cone = new T.ConeGeometry(0.5, 1, 8),
    post = new T.CylinderGeometry(0.5, 0.5, 1, 8);
  const batches = new Map<T.BufferGeometry, [T.Matrix4, T.Color][]>();
  const obj = new T.Object3D();
  function put(
    shape: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
  ) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz, "YXZ");
    obj.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push([obj.matrix.clone(), new T.Color(color)]);
  }
  const festival = ["#ff4856", "#ffcb22", "#34cfee", "#fff5dd", "#af63fa"];
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9 + 0.09,
      r = (stadium ? 17 : 12) + (i % 3) * 1.55;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    put(orb, "#74e3ea", x, -1.1, z, 6, 0.42, 5);
    put(orb, ice ? "#97c2ff" : "#db874a", x, -0.88, z, 5, 1.5, 4.2);
    put(orb, ice ? "#ffffff" : "#ffe197", x, -0.45, z, 4.8, 1.12, 4);
    if (ice) {
      for (let k = 0; k < 3; k++)
        put(
          cone,
          k === 1 ? "#fff" : "#8cfbff",
          x + k - 1,
          0.6,
          z + 0.6 * (k % 2),
          1.55,
          k === 1 ? 4 : 2.8,
          1.5,
          0,
          0.25 * (1 - k),
        );
    } else {
      put(post, "#954327", x, 1.2, z, 0.39, 2.7, 0.39, 0, 0.16);
      for (let j = 0; j < 7; j++) {
        const rot = (j * 6.28) / 7 + i;
        put(
          orb,
          j % 2 ? "#77dc43" : "#049663",
          x - 0.2 + Math.sin(rot) * 0.85,
          2.46,
          z + Math.cos(rot) * 0.85,
          0.9,
          0.44,
          2.85,
          rot,
          0,
          0.31,
        );
      }
      for (let j = -1; j <= 1; j++)
        put(
          orb,
          "#b75222",
          x - 0.2 + j * 0.24,
          2.2,
          z + 0.26,
          0.42,
          0.48,
          0.42,
        );
    }
    put(post, "#fff4da", x + 1.2, 0.5, z + 0.8, 0.08, 1.2, 0.08);
    for (let j = 0; j < 8; j++) {
      const ang = (j * Math.PI) / 4;
      put(
        orb,
        j % 2 ? "#fff" : festival[i % 5],
        x + 1.2 + Math.sin(ang) * 0.32,
        1.12,
        z + 0.8 + Math.cos(ang) * 0.32,
        0.42,
        0.26,
        0.97,
        ang,
        0,
        0.34,
      );
    }
  }
  if (stadium) {
    for (const side of [-1, 1]) {
      for (let row = 0; row < 3; row++) {
        const x = side * (8.5 + row * 0.85),
          h = 0.5 + row * 0.53;
        put(
          cube,
          row % 2 ? "#395392" : "#23366d",
          x,
          h / 2 - 1,
          0,
          0.95,
          h + 1,
          23,
        );
        put(cube, "#ffce47", x, h - 0.48, 0, 0.97, 0.08, 23);
        for (let j = 0; j < 32; j++) {
          const z = (j - 15.5) * 0.7;
          put(
            orb,
            festival[(j * 3 + row) % 5],
            x,
            h - 0.04,
            z,
            0.64,
            0.75,
            0.65,
          );
          put(
            orb,
            ["#ffd39b", "#9e563e", "#ffc499"][(j + row) % 3],
            x,
            h + 0.39,
            z,
            0.54,
            0.6,
            0.56,
          );
          put(
            orb,
            j % 3 ? "#331b46" : festival[row],
            x,
            h + 0.59,
            z,
            0.59,
            0.35,
            0.63,
          );
        }
      }
      for (const s of [-1, 1]) {
        const x = side * 8.45,
          z = s * 11.8;
        put(post, "#244072", x, 1, z, 0.28, 5, 0.28);
        put(cube, "#23335c", x, 3.44, z, 2.5, 1.3, 0.4);
        for (let i = 0; i < 8; i++)
          put(
            orb,
            "#fff9bd",
            x + ((i % 4) - 1.5) * 0.55,
            3.19 + (i < 4 ? 0.5 : 0),
            z + 0.23,
            0.47,
            0.47,
            0.35,
          );
        for (let j = 0; j < 7; j++)
          put(
            cube,
            j % 2 ? "#fff" : s < 0 ? "#299afe" : "#ff335d",
            side * (3.6 + j * 0.6),
            0.02,
            s * 11.85,
            0.6,
            0.55,
            0.24,
          );
      }
    }
  } else {
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        x = 10 * Math.sin(a),
        z = 10 * Math.cos(a);
      put(post, festival[i % 4], x, -0.91, z, 0.52, 0.55, 0.52);
      put(post, "#fff", x, -0.81, z, 0.55, 0.15, 0.55);
    }
  }
  for (const [shape, entries] of batches) {
    const batch = new T.InstancedMesh(
      shape,
      new T.MeshLambertMaterial({ flatShading: true }),
      entries.length,
    );
    entries.forEach(([matrix, color], i) => {
      batch.setMatrixAt(i, matrix);
      batch.setColorAt(i, color);
    });
    scene.add(batch);
  }
  return (dt: number) => {
    sea.uniforms.time.value += dt;
  };
}
