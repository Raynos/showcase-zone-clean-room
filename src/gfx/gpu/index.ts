import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import type { Game } from '../../game';
import { WorldMaterial } from '../material';
import { YardFog } from './fog';
import { Grade } from './grade';
import { GpuSky } from './sky';
import { syncTerrain, terrainNodeMaterial } from './terrain';
import { syncWorld, worldNodeFor } from './world';

/**
 * `?gpu`: the static world drawn by three's WebGPURenderer (docs/RENDERER-PORT.md).
 *
 * The game boots and runs as always; only its draw is replaced. A second scene holds a stand-in
 * for every static-world mesh, sharing its geometry (and so the draw range the chunk LOD sets each
 * frame) with a node material, and takes the camera, sun, hemisphere light and fog from the live
 * game each frame. Characters, grass, sky, water and effects are not drawn on this path yet.
 */
/** half the side of the sun's shadow box, metres */
const SHADOW_HALF = 60;
const _fwd = new THREE.Vector3(), _focus = new THREE.Vector3();

export class GpuView {
  readonly renderer: THREE.WebGPURenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera();
  private sun = new THREE.DirectionalLight();
  private hemi = new THREE.HemisphereLight();
  private fog = new YardFog();
  private grade = new Grade();
  private pipeline: THREE.RenderPipeline;
  private proxies = new Map<THREE.Object3D, THREE.Mesh>();
  private terrainMat: THREE.MeshStandardNodeMaterial | null = null;
  private sky: GpuSky;
  /** the image-based light: the sky taken into a small probe, again whenever it has drifted (as world/environment.ts) */
  private pmrem: THREE.PMREMGenerator;
  private envScene = new THREE.Scene();
  private envRT: THREE.RenderTarget | null = null;
  private envHour = -99; private envCover = -9;
  private frames = 0;
  private scanAt = 0;
  private w = 0; private h = 0; private pr = 0;
  /** milliseconds from the first render call to the first frame being on screen, and CPU time of the last render calls */
  stats = { firstFrameMs: 0, cpuMs: 0, proxies: 0 };

  static async create(game: Game): Promise<GpuView> {
    const v = new GpuView(game);
    await v.renderer.init();
    return v;
  }

  private constructor(private game: Game) {
    const src = game.renderer.canvas;
    const canvas = document.createElement('canvas');
    canvas.id = 'gpu';
    // over the WebGL canvas, under the HUD; input still reaches the game's canvas below
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none';
    src.after(canvas);
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.info.autoReset = false;
    // one sun shadow map that follows the view (the WebGL path fits two cascades: not ported yet)
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const sh = this.sun.shadow, q = game.renderer.quality;
    this.sun.castShadow = true;
    sh.mapSize.set(q.shadowSize, q.shadowSize);
    sh.camera.near = 1; sh.camera.far = 500;
    sh.bias = -0.0004; sh.normalBias = 0.05; sh.radius = 2.2;
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.scene.fogNode = this.fog.node;
    this.sky = new GpuSky(game.env.sky);
    this.scene.add(this.sky.dome, this.sky.cards);
    const probe = new THREE.Mesh(this.sky.dome.geometry, this.sky.dome.material);
    probe.frustumCulled = false;
    this.envScene.add(probe);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.background = new THREE.Color(0x000000);
    this.camera.matrixAutoUpdate = false;
    const samples = game.renderer.quality.msaa > 0 ? 4 : 0;
    const scenePass = pass(this.scene, this.camera, { samples, type: THREE.HalfFloatType });
    this.pipeline = new THREE.RenderPipeline(this.renderer, this.grade.node(scenePass));
    this.pipeline.outputColorTransform = false;
    this.scan();
  }

  /**
   * Stand-ins for the static world: the chunk meshes, every loose mesh that wears the world
   * material, and the terrain's slabs.
   */
  private scan() {
    const game = this.game, chunks = game.chunks.group, ground = game.terrain.material;
    const seen = new Set<THREE.Object3D>();
    game.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      const mat = m.material as THREE.Material;
      let gpuMat: THREE.Material;
      if (mat === ground) gpuMat = (this.terrainMat ??= terrainNodeMaterial(game.terrain));
      else if (!(mat instanceof WorldMaterial)) return;
      // (rim-lit world materials are characters')
      else if ((mat as unknown as { key: string }).key.split('|')[1].includes('r')) return;
      else gpuMat = worldNodeFor(mat, m.geometry);
      seen.add(m);
      if (this.proxies.has(m)) return;
      const p = (m as THREE.InstancedMesh).isInstancedMesh
        ? new THREE.InstancedMesh(m.geometry, gpuMat, (m as THREE.InstancedMesh).count)
        : new THREE.Mesh(m.geometry, gpuMat);
      if ((m as THREE.InstancedMesh).isInstancedMesh) (p as THREE.InstancedMesh).instanceMatrix = (m as THREE.InstancedMesh).instanceMatrix;
      p.matrixAutoUpdate = false;
      p.frustumCulled = m.frustumCulled;
      // the chunks cull by their own boxes (world/chunks.ts)
      // and pick which of their primitives cast in the shadow pass
      if (m.parent === chunks) { p.intersectsFrustum = m.intersectsFrustum; p.onBeforeShadow = m.onBeforeShadow; p.onAfterShadow = m.onAfterShadow; }
      // the terrain picks fine or coarse triangles by distance before it draws, and its casters for the shadow pass
      if (mat === ground) { p.intersectsFrustum = m.intersectsFrustum; p.onBeforeRender = m.onBeforeRender; p.onBeforeShadow = m.onBeforeShadow; }
      p.layers.mask = m.layers.mask;
      p.renderOrder = m.renderOrder;
      p.castShadow = m.castShadow; p.receiveShadow = m.receiveShadow;
      this.scene.add(p);
      this.proxies.set(m, p);
    });
    for (const [m, p] of this.proxies) if (!seen.has(m)) { this.scene.remove(p); this.proxies.delete(m); }
    this.stats.proxies = this.proxies.size;
  }

  private sync() {
    const game = this.game, r = game.renderer;
    if (r.width !== this.w || r.height !== this.h || r.pixelRatio !== this.pr) {
      this.w = r.width; this.h = r.height; this.pr = r.pixelRatio;
      this.renderer.setPixelRatio(r.pixelRatio);
      this.renderer.setSize(r.width, r.height, false);
    }
    const c = game.camera, cam = this.camera;
    cam.fov = c.fov; cam.aspect = c.aspect; cam.near = c.near; cam.far = c.far; cam.zoom = c.zoom;
    cam.layers.mask = c.layers.mask;
    cam.updateProjectionMatrix();
    cam.matrix.copy(c.matrixWorld); cam.matrixWorld.copy(c.matrixWorld); cam.matrixWorldInverse.copy(c.matrixWorldInverse);
    // (the terrain reads the camera's position to pick its triangles)
    c.matrixWorld.decompose(cam.position, cam.quaternion, cam.scale);
    // the sun (or the moon: whichever is the key light) and the sky's fill
    const env = game.env;
    this.sun.color.copy(env.sun.color); this.sun.intensity = env.sun.intensity;
    // the shadow box: SHADOW_HALF metres either side of a point ahead of the camera on the ground plane
    c.getWorldDirection(_fwd).setY(0).normalize();
    const focus = _focus.copy(c.position).addScaledVector(_fwd, SHADOW_HALF * 0.7);
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(env.lightDir, 250);
    const sc = this.sun.shadow.camera;
    if (sc.right !== SHADOW_HALF) { sc.left = sc.bottom = -SHADOW_HALF; sc.right = sc.top = SHADOW_HALF; sc.updateProjectionMatrix(); }
    this.sun.updateMatrixWorld(); this.sun.target.updateMatrixWorld();
    this.hemi.color.copy(env.hemi.color); this.hemi.groundColor.copy(env.hemi.groundColor); this.hemi.intensity = env.hemi.intensity;
    this.fog.sync(game.scene.fog as THREE.FogExp2 | null);
    if (game.scene.fog) (this.scene.background as THREE.Color).copy((game.scene.fog as THREE.FogExp2).color);
    this.grade.sync(r.post, r.width / r.height);
    syncWorld(); if (this.terrainMat) syncTerrain();
    this.sky.dome.visible = env.sky.mesh.visible; this.sky.cards.visible = env.sky.cards.visible;
    this.updateEnv();
    this.sky.sync();
    for (const [m, p] of this.proxies) {
      let vis = true;
      for (let o: THREE.Object3D | null = m; o; o = o.parent) if (!o.visible) { vis = false; break; }
      p.visible = vis;
      if (!vis) continue;
      p.matrix.copy(m.matrixWorld); p.matrixWorld.copy(m.matrixWorld);
      if ((m as THREE.InstancedMesh).isInstancedMesh) (p as THREE.InstancedMesh).count = (m as THREE.InstancedMesh).count;
    }
  }

  private updateEnv() {
    const env = this.game.env;
    const dh = Math.min(Math.abs(env.hour - this.envHour), 24 - Math.abs(env.hour - this.envHour));
    if (this.envRT && dh < 0.2 && Math.abs(env.w.cover - this.envCover) < 0.08) return;
    this.envHour = env.hour; this.envCover = env.w.cover;
    // (without a blown-out sun disc in it)
    this.sky.sync(0.25);
    const old = this.envRT;
    this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 100, { size: 64 });
    old?.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = env.interior ? 0.36 : 0.42;
  }

  render(_dt: number) {
    const now = performance.now();
    if (now > this.scanAt) { this.scan(); this.scanAt = now + 2000; }
    this.sync();
    const t0 = performance.now();
    this.renderer.info.reset();
    this.pipeline.render();
    this.stats.cpuMs = performance.now() - t0;
    if (this.frames++ === 0) {
      this.stats.firstFrameMs = Math.round(this.stats.cpuMs);
      // the newer renderer reports no upload: tell the chunk LOD its buffers are on the GPU (world/chunks.ts)
      for (const m of this.proxies.keys()) {
        const idx = (m as THREE.Mesh).geometry.index as (THREE.BufferAttribute & { onUploadCallback?: () => void }) | null;
        if (m.parent === this.game.chunks.group) idx?.onUploadCallback?.();
      }
    }
  }
}
