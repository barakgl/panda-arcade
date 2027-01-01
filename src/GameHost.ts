import * as T from "three";
import type {
  GameModule,
  Context,
  Player,
  Option,
  SharedAssets,
  NetRoom,
} from "./types";
export function disposeGameScene(
  scene: T.Scene,
  shared: Set<object>,
  owned: Set<{ dispose(): void }>,
) {
  const seen = new Set<object>();
  const free = (r: any) => {
    if (!r || seen.has(r) || shared.has(r)) return;
    seen.add(r);
    r.dispose?.();
  };
  function texture(v: any) {
    if (v?.isTexture) free(v);
    else if (Array.isArray(v)) v.forEach(texture);
  }
  scene.traverse((obj: any) => {
    free(obj.geometry);
    free(obj.skeleton);
    free(obj.shadow?.map);
    free(obj.shadow?.mapPass);
    if (obj.isInstancedMesh) free(obj);
    for (const m of [
      obj.material,
      obj.customDepthMaterial,
      obj.customDistanceMaterial,
    ].flat()) {
      if (!m || shared.has(m) || seen.has(m)) continue;
      Object.values(m).forEach(texture);
      if (m.uniforms)
        for (const u of Object.values<any>(m.uniforms)) texture(u.value);
      free(m);
    }
  });
  texture(scene.background);
  texture(scene.environment);
  owned.forEach(free);
  owned.clear();
  scene.clear();
}
export class GameHost {
  renderer: T.WebGLRenderer;
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 150);
  chase?: T.PerspectiveCamera;
  module?: GameModule;
  paused = false;
  frame = 0;
  time = 0;
  acc = 0;
  sample = 0;
  frames = 0;
  scale = Math.min(devicePixelRatio, 1.5);
  private controller = new AbortController();
  private resources = new Set<{ dispose(): void }>();
  private root = new AbortController();
  constructor(
    public canvas: HTMLCanvasElement,
    public assets: SharedAssets,
    public status: (lost: boolean) => void,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: devicePixelRatio <= 1.5,
    });
    const opts = { signal: this.root.signal };
    const observer = new ResizeObserver(this.resize);
    observer.observe(canvas);
    this.root.signal.addEventListener("abort", () => observer.disconnect());
    window.addEventListener("resize", this.resize, opts);
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        this.pauseLoop();
        status(true);
      },
      opts,
    );
    canvas.addEventListener(
      "webglcontextrestored",
      () => {
        this.rebuildRendererState();
        status(false);
      },
      opts,
    );
    this.rebuildRendererState();
  }
  resize = () => {
    const w = this.canvas.clientWidth || 1,
      h = this.canvas.clientHeight || 1;
    this.renderer.setPixelRatio(this.scale);
    this.renderer.setSize(w, h, false);
    const v = this.module
      ? Math.max(7.2, (6.25 * h) / w)
      : Math.max(2.45, (1.85 * h) / w);
    if (this.chase) {
      this.chase.aspect = w / h;
      this.chase.updateProjectionMatrix();
    }
    this.camera.top = v;
    this.camera.bottom = -v;
    this.camera.right = (v * w) / h;
    this.camera.left = (-v * w) / h;
    this.camera.updateProjectionMatrix();
  };
  pauseLoop() {
    cancelAnimationFrame(this.frame);
    this.paused = true;
  }
  rebuildRendererState() {
    this.pauseLoop();
    this.renderer.resetState();
    this.resize();
    this.time = performance.now();
    this.paused = false;
    this.frame = requestAnimationFrame(this.loop);
  }
  loop = (now: number) => {
    if (this.paused) return;
    const dt = Math.max(0, Math.min(0.1, (now - this.time) / 1000));
    this.time = now;
    if (this.module) {
      this.sample += dt;
      if (++this.frames === 60) {
        if (this.sample > 60 / 45 && this.scale > 1) {
          this.scale = Math.max(1, this.scale - 0.25);
          this.resize();
        }
        this.sample = this.frames = 0;
      }
      this.acc += dt;
      while (this.acc >= 1 / 60) {
        this.module.update(1 / 60);
        this.acc -= 1 / 60;
      }
    } else {
      const hero = this.scene.getObjectByName("hero");
      if (hero) {
        hero.rotation.y = Math.sin(now * 0.00095) * 0.32;
        hero.position.y = -1.27 + Math.sin(now * 0.003) * 0.06;
      }
    }
    this.renderer.render(
      this.module?.renderScene?.() ?? this.scene,
      this.chase ?? this.camera,
    );
    this.frame = requestAnimationFrame(this.loop);
  };
  clear() {
    this.controller.abort();
    this.controller = new AbortController();
    this.module?.dispose();
    this.module = undefined;
    this.chase = undefined;
    disposeGameScene(this.scene, this.assets.shared, this.resources);
    this.renderer.setRenderTarget(null);
    this.renderer.renderLists.dispose();
    this.renderer.shadowMap.enabled = false;
    this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 150);
    this.scene.add(new T.HemisphereLight(0xffffff, 0xc2c9ef, 2));
    const sun = new T.DirectionalLight(0xfff3dc, 2.1);
    sun.position.set(-4, 8, 5);
    this.scene.add(sun);
    this.acc = this.frames = this.sample = 0;
  }
  preview(p: Player) {
    this.clear();
    this.camera.position.set(0, 1, 8);
    this.camera.lookAt(0, 0, 0);
    const actor = this.assets.character(p);
    actor.name = "hero";
    actor.scale.setScalar(p.hat ? 1.5 : 1.66);
    this.scene.add(actor);
    this.resize();
  }
  start(game: GameModule, room: NetRoom, players: Player[], config: Option) {
    this.clear();
    this.module = game;
    this.resize();
    const signal = this.controller.signal;
    const ctx: Context = {
      scene: this.scene,
      camera: this.camera,
      perspective: (fov) =>
        (this.chase = new T.PerspectiveCamera(
          fov,
          this.camera.right / this.camera.top,
          0.08,
          220,
        )),
      renderer: this.renderer,
      signal,
      own: (value) => {
        this.resources.add(value);
        return value;
      },
      later: (fn, ms) => {
        const id = setTimeout(fn, ms);
        signal.addEventListener("abort", () => clearTimeout(id));
      },
      repeat: (fn, ms) => {
        const id = setInterval(fn, ms);
        signal.addEventListener("abort", () => clearInterval(id));
      },
    };
    game.init(ctx, this.assets, room, players, config);
  }
  dispose() {
    this.pauseLoop();
    this.root.abort();
    this.clear();
    this.renderer.dispose();
  }
}
