// The game's whole world, built headless through its own build order (game.ts boot, content.ts buildWorld
// and startSystems): the shipped GLBs (kit, fieldstone, cliffs, the cast) decoded, every module's build()
// and start(), the chunks' colliders, the stamp. What the suite checks is the world the browser builds.
//
// The game's modules are loaded by Vite's SSR loader (import.meta.glob and import.meta.env work as they do
// in the dev server); the browser is stood in for by just enough: files served from public/, a Worker
// that runs the Draco decoder in-process, images that load as 1x1, and a DOM that swallows everything.
// No renderer, no sound, no network. One build takes a few seconds; build once per test file.
import { readFile } from 'node:fs/promises';
import { resolveObjectURL } from 'node:buffer';
import { fileURLToPath } from 'node:url';
import { createServer, type ViteDevServer } from 'vite';
import type { Game } from '../src/game';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BASE = 'http://localhost/';
const g = globalThis as any;

/** a thing that takes any call, property or construction and gives back another one */
function sink(): any {
  return new Proxy(function () { /* sink */ }, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === Symbol.iterator ? function* () { /* empty */ } : k === 'length' ? 0 : sink()),
    apply: () => sink(), construct: () => sink(), set: () => true, has: () => true,
  });
}
class FakeImg {
  private l: Record<string, Array<(e: unknown) => void>> = {};
  width = 1; height = 1; style = {}; private s = '';
  addEventListener(t: string, f: (e: unknown) => void) { (this.l[t] ??= []).push(f); }
  removeEventListener() { /* none */ }
  set src(v: string) { this.s = v; setTimeout(() => (this.l.load ?? []).forEach((f) => f.call(this, { target: this })), 0); }
  get src() { return this.s; }
  decode() { return Promise.resolve(); }
}

let installed = false;
function install() {
  if (installed) return;
  installed = true;
  const store = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, String(v)), removeItem: (k: string) => store.delete(k), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; }, clear: () => store.clear() };
  const doc = sink();
  g.document = new Proxy({ baseURI: BASE, createElementNS: (ns: string, tag: string) => (tag === 'img' ? new FakeImg() : doc.createElementNS(ns, tag)), createElement: (tag: string) => (tag === 'img' ? new FakeImg() : doc.createElement(tag)) } as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : doc[k]) });
  g.window = g; g.self = g;
  g.location = new URL(BASE);
  g.matchMedia = () => ({ matches: false, addEventListener() { /* none */ } });
  g.MutationObserver = class { observe() { /* none */ } disconnect() { /* none */ } };
  g.requestAnimationFrame = () => 0;
  g.addEventListener = () => { /* none */ };
  g.removeEventListener = () => { /* none */ };
  g.ProgressEvent = class extends Event { constructor(t: string, o: object = {}) { super(t); Object.assign(this, o); } };
  g.createImageBitmap = async () => ({ width: 1, height: 1, close() { /* none */ } });
  const R0 = g.Request;
  g.Request = class extends R0 { constructor(input: unknown, init?: unknown) { super(typeof input === 'string' ? new URL(input, BASE).href : input, init); } };
  g.fetch = async (input: string | { url: string }) => {
    const url = typeof input === 'string' ? new URL(input, BASE).href : input.url;
    if (url.startsWith('blob:')) { const b = resolveObjectURL(url); if (!b) throw new TypeError('no blob ' + url); return new Response(b as Blob); }
    const u = new URL(url);
    if (u.host !== 'localhost') throw new TypeError('offline: ' + url);
    try { const buf = await readFile(ROOT + 'public' + decodeURIComponent(u.pathname)); return new Response(buf, { headers: { 'content-length': String(buf.length) } }); } catch { return new Response(null, { status: 404 }); }
  };
  // three's DRACOLoader decodes in Workers: run the worker's own script in-process, messages cloned as a Worker's are
  g.Worker = class {
    onmessage: ((e: { data: unknown }) => void) | null = null;
    private inner: { onmessage: (e: { data: unknown }) => void } | null = null;
    private ready: Promise<void>;
    constructor(url: string) {
      this.ready = (resolveObjectURL(url) as Blob).text().then((src) => {
        const me = this, self = Object.assign(Object.create(g), { postMessage(m: unknown) { me.onmessage?.({ data: m }); } });
        // (`process` hidden: the Emscripten wrapper would take Node for its home and require fs)
        self.onmessage = new Function('self', 'postMessage', 'process', 'var onmessage;' + src + '\n;return onmessage;')(self, self.postMessage, undefined);
        this.inner = self;
      });
    }
    postMessage(m: unknown) { const c = structuredClone(m); void this.ready.then(() => this.inner!.onmessage({ data: c })); }
    addEventListener(t: string, f: (e: { data: unknown }) => void) { if (t === 'message') this.onmessage = f; }
    terminate() { /* none */ }
  };
}

let server: Promise<ViteDevServer> | null = null;
/** load one of the game's modules the way the dev server does (paths from the repo root: '/src/game.ts') */
export async function load<T = any>(path: string): Promise<T> {
  install();
  // Share startup across parallel imports. Even with HMR off, watching edits can replace
  // the SSR models module (and its populated asset map) between preload and startSystems.
  server ??= createServer({
    configFile: false, root: ROOT, appType: 'custom', logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  return (await server).ssrLoadModule(path) as Promise<T>;
}
/** stop the module loader (end of a test file) */
export async function close() {
  const current = server;
  server = null;
  await (await current)?.close();
}

export interface BuildOpts {
  /** shape the save before the world is built (progress the world reads as it starts) */
  save?(d: any): void;
  /** see the game before its world is built (a tool's hook) */
  game?(game: any): void;
  /** quiet the world's console while it builds (default true) */
  quiet?: boolean;
}
export interface Built {
  game: Game;
  /** the stamp boot took (content.startSystems) */
  stamp: string;
  /** the modules, as the game sees them */
  mod: { saveguard: typeof import('../src/systems/saveguard'); spots: typeof import('../src/world/spots'); state: typeof import('../src/systems/state'); physics: typeof import('../src/core/physics') };
}

/**
 * Build the game's world as boot does, without a renderer: the terrain sheet, the player, the systems,
 * buildWorld, the flora and chunks, the cast's models, startSystems (which takes the stamp), one physics step.
 */
export async function buildGame(o: BuildOpts = {}): Promise<Built> {
  install();
  // every build starts from fresh modules: the world modules keep state of their own (content.ts westMods)
  if (server) (await server).environments.ssr.moduleGraph.invalidateAll();
  localStorage.clear();
  const quiet = o.quiet ?? true, log = console.log, warn = console.warn, info = console.info;
  if (quiet) { console.log = console.info = () => { /* quiet */ }; }
  try {
    // loadModels reports fetch/decode failures via console.warn and resolves anyway.
    const M = await load<typeof import('../src/gfx/models')>('/src/gfx/models.ts');
    await M.loadModels(M.BOOT_MODELS, 1);
    const missing = M.BOOT_MODELS.filter(name => !M.hasModel(name));
    if (missing.length) throw new Error(`Missing boot models: ${missing.join(', ')}`);
    if (quiet) console.warn = () => { /* quiet */ };
    const { Game } = await load<typeof import('../src/game')>('/src/game.ts');
    const { Physics } = await load<typeof import('../src/core/physics')>('/src/core/physics.ts');
    const { Terrain } = await load<typeof import('../src/world/terrain')>('/src/world/terrain.ts');
    const { Chunks } = await load<typeof import('../src/world/chunks')>('/src/world/chunks.ts');
    const saveguard = await load<typeof import('../src/systems/saveguard')>('/src/systems/saveguard.ts');
    const { scatterFlora } = await load<typeof import('../src/world/flora')>('/src/world/flora.ts');
    const content = await load<typeof import('../src/content')>('/src/content.ts');
    const game = new Game() as any;
    o.save?.(game.state.d);
    o.game?.(game);
    game.renderer = sink();
    game.physics = await Physics.init();
    game.terrain = new Terrain(); game.terrain.build();
    const tm = game.terrain.trimesh();
    const sheet = game.physics.addTrimesh(tm.vertices, tm.indices);
    game.ground = new saveguard.OpenGround(game.physics.world, (x: number, z: number) => game.terrain.h(x, z), null, sheet);
    game.chunks = new Chunks((x: number, z: number) => game.terrain.h(x, z), game.rain.cover);
    // Boot order, with only the page-bound HUD stubbed. Constructor failures must fail the test.
    const parts: Array<[string, string, string, () => unknown[]]> = [
      ['env', '/src/world/environment.ts', 'Environment', () => [game.scene]],
      ['input', '/src/core/input.ts', 'Input', () => [sink()]],
      ['cameraRig', '/src/core/camera.ts', 'CameraRig', () => [game.camera, game.physics]],
      ['fx', '/src/gfx/fx.ts', 'FX', () => [game.terrain]],
      ['player', '/src/entities/player.ts', 'Player', () => [game]],
      ['hud', '', '', () => []],
      ['combat', '/src/systems/combat.ts', 'Combat', () => [game]],
      ['engage', '/src/systems/engage.ts', 'Engagement', () => [game]],
      ['view', '/src/systems/view.ts', 'ViewSystem', () => [game]],
      ['mobs', '/src/systems/mobs.ts', 'Mobs', () => [game]],
      ['loot', '/src/systems/loot.ts', 'Loot', () => [game]],
      ['interact', '/src/systems/interact.ts', 'Interact', () => [game]],
      ['quests', '/src/systems/quests.ts', 'Quests', () => [game]],
      ['grind', '/src/systems/grind.ts', 'Grind', () => [game]],
      ['movers', '/src/systems/world.ts', 'Movers', () => [game.physics]],
      ['triggers', '/src/systems/world.ts', 'Triggers', () => [game]],
    ];
    for (const [field, path, cls, args] of parts) {
      game[field] = path ? new ((await load(path))[cls])(...args()) : sink();
      if (field === 'player') {
        game.player.setRig((await load('/src/entities/placeholder.ts')).placeholderHumanoid());
        game.ground.self = game.player.collider;
        game.stuck = new saveguard.StuckWatch(game.ground, () => game.respawnSpot());
      }
    }
    game.env.hour = game.state.d.hour;
    await content.buildWorld(game, () => { /* progress */ });
    scatterFlora(game.chunks, game.terrain);
    game.chunks.build(game.physics);
    await content.startSystems(game);
    game.stampWorld();
    game.physics.step(1e-4);
    game.started = true;
    return {
      game, stamp: game.state.world,
      mod: { saveguard, spots: await load('/src/world/spots.ts'), state: await load('/src/systems/state.ts'), physics: await load('/src/core/physics.ts') },
    };
  } finally {
    console.log = log; console.warn = warn; console.info = info;
  }
}
