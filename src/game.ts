import { refinePaint } from './gfx/paint-stream';
import * as THREE from 'three';
import { autoTier, watchAutoTier } from './core/autotier';
import { CameraRig } from './core/camera';
import { Input } from './core/input';
import { Haptics } from './core/haptics';
import type RAPIER from '@dimforge/rapier3d-compat';
import { Physics } from './core/physics';
import { clamp, damp } from './core/util';
import { placeholderHumanoid } from './entities/placeholder';
import { Player } from './entities/player';
import type { RobotKind, RobotLook, RobotRig } from './entities/robots/types';
import { FX, SP } from './gfx/fx';
import { ContactShadows } from './gfx/contact';
import { GU, installFog } from './gfx/material';
import { FarCull } from './gfx/farcull';
import { FloorMirror } from './gfx/mirror';
import { QUALITY, Renderer } from './gfx/renderer';
import { buildNoiseTexture, surfaceTargets, loadStagedArrays } from './gfx/textures';
import { prepareShaders } from './gfx/preflight';
import { BOOT_MODELS, LATE_MODELS, loadModels, hasModel, prepareDoorModel } from './gfx/models';
import { Combat } from './systems/combat';
import { GateRecovery } from './systems/gate-recovery';
import { Engagement } from './systems/engage';
import { ViewSystem, setView } from './systems/view';
import { Interact } from './systems/interact';
import { Loot } from './systems/loot';
import { Mobs, type Mob } from './systems/mobs';
import { Quests } from './systems/quests';
import { Grind } from './systems/grind';
import { NPC_NAMES } from './data/quests';
import { State } from './systems/state';
import { EMBEDDED, OpenGround, StuckWatch, openSpotOr, placeSaved, spotToSave, type Facing, type Placement, type Rescue, type Spot } from './systems/saveguard';
import { worldStamp } from './core/world-stamp';
import { TOWN_RESPAWN, designedSpots } from './world/spots';
import { Movers, Triggers, type Course } from './systems/world';
import { Hud } from './ui/hud';
import { Chunks } from './world/chunks';
import { comfort } from './ui/panels/common';
import { Environment } from './world/environment';
import { scatterYard } from './world/flora';
import { Rain } from './gfx/rain';
import { Grass } from './world/grass';
import { ARRIVAL, BANDS, LAKE, PADS, ROCK, SPAWN, TOWN, arrivalPitch, bandAt, inTown } from './world/layout';
import { Terrain } from './world/terrain';

export interface System { update(dt: number, rdt: number): void }
/** Walkable floor override for interiors: return a height, or null to fall through to terrain. */
export type FloorFn = (x: number, z: number, y: number) => number | null;

const _v = new THREE.Vector3();
const _breach = new THREE.Vector3(), _incoming = new THREE.Vector3();

export class Game {
  renderer!: Renderer;
  scene = new THREE.Scene();
  /** far plane: the zone is 500 m square, so nothing in it is ever further than its 735 m diagonal; the sky dome sits at 0.9 of this */
  camera = new THREE.PerspectiveCamera(60, 1, 0.3, 840);
  env!: Environment;
  terrain!: Terrain;
  grass!: Grass;
  contact = new ContactShadows();
  chunks!: Chunks;
  farCull = new FarCull();
  mirror = new FloorMirror();
  physics!: Physics;
  /** open-ground tests against the built world (systems/saveguard.ts, docs/SAVES.md) */
  ground!: OpenGround;
  /** the runtime unstuck watch */
  stuck!: StuckWatch;
  input!: Input;
  cameraRig!: CameraRig;
  state = new State();
  readonly gateRecovery = new GateRecovery(this);
  player!: Player;
  fx!: FX;
  hud!: Hud;
  combat!: Combat;
  /** engaged-or-fleeing tracker that tells the camera whether to frame the target */
  engage!: Engagement;
  /** third or first person: switched only through setView (systems/view.ts) */
  view!: ViewSystem;
  mobs!: Mobs;
  loot!: Loot;
  interact!: Interact;
  quests!: Quests;
  /** streaks, rares, bounties, champions, Field Training and tuning offers (systems/grind.ts) */
  grind!: Grind;
  movers!: Movers;
  triggers!: Triggers;
  activeCourse: Pick<Course, 'id' | 'cancel' | 'update'> | null = null;
  /** the freighter's crate drops (world/vista/traffic.ts): schedule, landings, events; set once the world starts */
  cratefall: import('./world/vista/traffic').Cratefall | null = null;
  systems: System[] = [];
  floors: FloorFn[] = [];
  /** real seconds since boot, and simulated seconds */
  time = 0; simTime = 0;
  private last = 0;
  private stopT = 0; private slowT = 0; private slowK = 1;
  paused = false;
  /** hold the screen black (interior transitions) */
  fadeHold = false;
  zoneName = ''; zoneSub = ''; zoneDanger = false; private zoneT = 0; private zoneKey = '';
  /** true while inside a portal interior (vault / arena) */
  interior: string | null = null;
  audio: { play(name: string, o?: any): void; [k: string]: any } | null = null;
  robotFactory: ((kind: RobotKind, look: RobotLook) => RobotRig) | null = null;
  onSprintStart: (() => void) | null = null;
  dev = new URLSearchParams(location.search).has('dev');
  /** for tools/bot, on a build as on the dev server: the data tables it reads (a lazy chunk) */
  readonly botData = () => import('./data/botdata');
  private fpsAcc = 0; private fpsN = 0; fps = 60;
  started = false;
  /** the WebGL context was lost: the game stops drawing and reloads once it can (boot) */
  glLost = false;

  async boot(canvas: HTMLCanvasElement, progress: (p: number, label: string) => void) {
    installFog();
    const params = new URLSearchParams(location.search);
    const saved = this.state.d.settings.quality;
    const qn = params.get('q') ?? (saved !== 'auto' ? saved : autoTier());
    this.renderer = new Renderer(canvas, QUALITY[qn] ?? QUALITY.high);
    this.renderer.autoRes = this.state.d.settings.adaptive !== false;
    progress(0.1, 'MIXING PAINT');
    await tick();
    const tex = surfaceTargets(this.renderer.gl.capabilities.getMaxAnisotropy());
    GU.uTexA.value = tex.albedo; GU.uTexN.value = tex.normal; GU.uNoise.value = buildNoiseTexture();
    // painted surfaces download while the world is built; whatever is late swaps in during play
    // staged: the 256 arrays before play; high and ultra fetch the 512 arrays once the world is up.
    // The phone tiers keep 256: at their render scale 512 measured about 7% more ground detail for
    // 8.9 MB more download and about 10 MB more GPU memory (docs/AAA-PLAN.md, phase 11).
    const q = this.renderer.quality.name;
    const surfaces = loadStagedArrays(tex, 256, q === 'low' || q === 'medium' ? 256 : 512, (t) => { GU.uTexA.value = t.albedo; GU.uTexN.value = t.normal; });
    this.surfaces = surfaces;
    // characters and robots are authored models: they download now and are awaited before anything spawns
    let modelsDone = 0, modelsTotal = 0;
    const models = loadModels(BOOT_MODELS, this.renderer.gl.capabilities.getMaxAnisotropy(), (d, n) => { modelsDone = d; modelsTotal = n; });
    // the world's code downloads alongside the models (content.ts preload)
    void import('./content').then((c) => c.preload());
    progress(0.25, 'RAISING THE YARD');
    await tick();
    this.physics = await Physics.init();
    this.terrain = new Terrain();
    this.terrain.build();
    this.scene.add(this.terrain.group);
    const tm = this.terrain.trimesh();
    const sheet = this.physics.addTrimesh(tm.vertices, tm.indices);
    this.ground = new OpenGround(this.physics.world, (x, z) => this.terrain.h(x, z), null, sheet);
    this.chunks = new Chunks((x, z) => this.terrain.h(x, z), this.rain.cover, this.terrain);
    progress(0.4, 'PLANTING');
    await tick();
    this.env = new Environment(this.scene);
    this.mirror.plane = () => this.env.interior?.mirrorHeight?.(this.player.pos.z) ?? null;
    this.env.setShadowQuality(this.renderer.quality.shadowSize, this.renderer.quality.shadowDist);
    this.env.hour = this.state.d.hour;
    this.input = new Input(canvas);
    this.cameraRig = new CameraRig(this.camera, this.physics);
    this.fx = new FX(this.terrain);
    this.fx.groundY = (x, z, y) => this.groundY(x, z, y);
    this.fx.surface = (x, z) => (this.interior ? 'metal' : inTown(x, z) ? 'stone' : this.terrain.grassAt(x, z) > 0.35 ? 'grass' : 'dirt');
    this.scene.add(this.fx.group);
    this.scene.add(this.rain.mesh);
    this.player = new Player(this);
    this.player.setRig(placeholderHumanoid());
    this.ground.self = this.player.collider;
    this.stuck = new StuckWatch(this.ground, () => this.respawnSpot());
    this.hud = new Hud(this);
    this.combat = new Combat(this);
    this.engage = new Engagement(this);
    this.view = new ViewSystem(this);
    this.mobs = new Mobs(this);
    this.loot = new Loot(this);
    this.interact = new Interact(this);
    this.quests = new Quests(this);
    this.grind = new Grind(this);
    this.movers = new Movers(this.physics);
    this.triggers = new Triggers(this);
    // the static world needs no models: build it while they download, and wait for them only
    // before anything that spawns characters
    progress(0.5, 'BUILDING BRASSWICK');
    await tick();
    const content = await import('./content');
    await content.buildWorld(this, progress);
    // flora goes in last so trees keep clear of everything the world modules placed
    scatterYard(this.chunks, this.terrain);
    progress(0.86, 'SOWING GRASS');
    await tick();
    const st = this.chunks.build(this.physics);
    this.cameraRig.occ = this.chunks.camOcc;
    if (this.dev) console.log('static world', st);
    this.scene.add(this.chunks.group);
    this.grass = new Grass(this.terrain, this.renderer.quality.grass);
    this.scene.add(this.grass.group);
    this.scene.add(this.contact.mesh);
    if (modelsDone < BOOT_MODELS.length) progress(0.9, `UNCRATING THE CAST ${modelsDone}/${modelsTotal || BOOT_MODELS.length}`);
    await models;
    const missing = BOOT_MODELS.filter(name => !hasModel(name));
    if (missing.length) throw new Error('Could not unpack ' + missing.join(', ') + '. Check your connection and retry.');
    await content.startSystems(this);
    progress(0.95, 'PAINTING SURFACES');
    await Promise.race([surfaces.ready, new Promise<void>((r) => setTimeout(r, 6000))]);
    surfaces.ensureVisible();
    this.wire();
    // place the player: the saved spot only in the world it was saved in, and only on open ground (docs/SAVES.md)
    this.stampWorld();
    // the scene queries see colliders only after a step: the open-ground tests below need the built world
    this.physics.step(1e-4);
    this.checkDesignedSpots();
    const d = this.state.d;
    const at = this.placeFromSave();
    this.player.teleport(at.x, at.y + 0.1, at.z, at.yaw);
    this.snapToPlayer();
    // from here on every save, periodic or not, carries the player's position
    this.state.onSave = () => { this.capturePos(); };
    d.hp = clamp(d.hp, 1, this.state.maxHp);
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.state.save(); this.last = performance.now(); });
    window.addEventListener('pagehide', () => this.savePos());
    // The static world's vertex data lives only on the GPU, so a lost WebGL context (phones drop
    // them when the tab is backgrounded) cannot be rebuilt in place: save, then reload once it is back.
    {
      const cv = this.renderer.canvas, glc = this.renderer.gl.getContext();
      // nothing is drawn from the loss until the reload: a restored context has none of the world's buffers
      const recover = () => { if (this.glLost && !document.hidden) location.reload(); };
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.glLost = true; this.savePos(); });
      cv.addEventListener('webglcontextrestored', recover);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && (this.glLost || glc.isContextLost())) { this.glLost = true; setTimeout(recover, 600); } });
    }
    this.resize();
    setView(this, this.state.d.settings.view === 'first' ? 'first' : 'third', { instant: true, save: false });
    // warm the shaders before the first visible frame
    this.cameraRig.update(0.016, this.player.pos, { lookX: 0, lookY: 0, zoom: 0, moveHeading: null, speed: 0 });
    this.env.update(0.016, this.camera, this.player.pos, this.renderer);
    prepareShaders(this.renderer, this.scene, this.camera, this.player.root);
    progress(1, 'READY');
    this.last = performance.now();
    performance.mark('cratefall-ready');
    this.started = true;
    requestAnimationFrame((t) => this.frame(t));
    watchAutoTier(this, (q) => { this.renderer.setQuality(q); this.env.setShadowQuality(q.shadowSize, q.shadowDist); });
    // the rest of the staged download: the bosses, then the full-size surfaces
    setTimeout(() => { void refinePaint(); void this.lateAssets().then(() => surfaces.upgrade()); }, 1000);
  }

  private wire() {
    const ev = this.state.events, hud = this.hud;
    ev.on('toast', (t) => hud.toast(t.text, t.kind ?? 'info', t.sub ?? '', t.icon ?? ''));
    ev.on('log', (l) => hud.log(l.text, l.kind ?? 'sys'));
    ev.on('levelUp', (e) => {
      hud.banner('LEVEL ' + e.level, 'Health and energy restored', 'level');
      this.fx.levelUp(this.player.pos);
      this.sfx('level_up');
      this.cameraRig.punch(5); this.renderer.post.flash.set(1, 0.85, 0.5, 0.35);
      this.slowMo(0.4, 0.5);
      if (!this.combat.busy) { this.player.action = 'cheer'; this.player.actionT = 0; (this.combat as any).actDur = 1.2; }
      hud.log(`You reached level ${e.level}.`, 'quest');
      this.state.save();
    });
    ev.on('item', (e) => {
      const def = (ITEMS_REF as any)[e.id];
      hud.log(`+${e.count} ${def?.name ?? e.id}`, 'loot');
    });
    ev.on('zone', (z) => { hud.banner(z.name, z.sub, z.danger ? 'danger' : ''); this.sfx(z.danger ? 'zone_danger' : 'zone_enter'); });
    this.player.onLand = (fall) => {
      const p = this.player.pos;
      if (fall > 1.2) { this.fx.dust(p, Math.min(12, 3 + fall), Math.min(1.8, 0.7 + fall * 0.1)); this.cameraRig.shake(Math.min(0.4, fall * 0.035)); }
      if (fall > 5) this.fx.ring(p, 3, 0xffffff, 0.3, 0.8);
      this.sfx(fall > 4 ? 'land_heavy' : 'land', { vol: clamp(0.4 + fall * 0.08, 0.4, 1) });
      // long falls sting a little, never kill
      this.combat.landHard(fall);
    };
    this.player.onStep = () => {
      const p = this.player;
      this.sfx(this.surfaceSound(), { vol: p.sprinting ? 0.55 : 0.4, pitch: 0.92 + Math.random() * 0.16 });
      this.fx.play('step', p.pos, undefined, -1, 1, p.sprinting ? 1 : 0);
    };
    this.player.onJump = (dbl) => {
      this.sfx(dbl ? 'jump_double' : 'jump');
      if (dbl) { this.fx.ring({ x: this.player.pos.x, y: this.player.pos.y - 0.05, z: this.player.pos.z } as THREE.Vector3, 1.6, 0x7ff0ff, 0.25, 2); }
      else this.fx.dust(this.player.pos, 3, 0.6);
    };
    this.onSprintStart = () => { this.fx.dust(this.player.pos, 4, 0.9); };
    this.input.onFirstGesture = () => { this.audio?.unlock?.(); };
    this.env.onThunder = (dist) => { this.sfx('thunder', { vol: Math.max(0.25, 1 - dist / 400) }); if (dist < 140) this.cameraRig.shake(0.12); };
  }
  private surfaceSound(): string {
    const p = this.player;
    if (p.groundTag === 'metal') return 'step_metal';
    if (p.groundTag === 'wood') return 'step_wood';
    if (this.interior) return 'step_metal';
    if (inTown(p.pos.x, p.pos.z)) return 'step_stone';
    return this.terrain.grassAt(p.pos.x, p.pos.z) > 0.35 ? 'step_grass' : 'step_dirt';
  }

  // ---- services ----
  sfx(name: string, o?: { vol?: number; pitch?: number; pos?: { x: number; y: number; z: number }; delay?: number }) {
    if (!this.audio) return;
    if (name === 'jump_double') o = { ...o, pitch: 1.35 };
    // The director replaces generic cues with context-specific ones. Only legacy players need the alias.
    if (this.audio.cue) this.audio.cue(name, o);
    else this.audio.play(SFX_ALIAS[name] ?? name, o);
  }
  /** Music, ambience loops and thunder follow where the player is and what is happening. */
  musicOverride: string | null = null;
  private ambT = 0; private lastMusic = '';
  private updateAmbience(rdt: number) {
    const a = this.audio;
    if (!a || a.ownsAmbience) return;   // the audio director (core/audio/director.ts) owns music and ambience once running
    this.ambT -= rdt;
    if (this.ambT > 0) return;
    this.ambT = 0.4;
    const env = this.env, inside = !!this.interior;
    const storm = env.weather === 'storm';
    let m = this.musicOverride ?? (inside ? 'dungeon' : storm ? 'storm' : inTown(this.player.pos.x, this.player.pos.z, 6) ? 'town' : env.isNight() ? 'night' : 'wild');
    if (!this.started && !this.musicOverride) m = 'none';
    if (m !== this.lastMusic) { this.lastMusic = m; a.music?.(m); }
    a.setIntensity?.(this.mobs.inCombat > 0 ? 1 : 0);
    a.loop?.('wind', inside ? 0 : 0.25 + 0.2 * env.w.wind);
    a.loop?.('rain', inside ? 0 : env.w.rain * 0.9);
    a.loop?.('storm', inside ? 0 : storm ? 0.7 : 0);
  }
  haptics = new Haptics();
  /** A haptic tick: under 15 ms is a light tap, 45 and over a heavy pattern (core/haptics). */
  haptic(ms: number) { if (this.input.isTouch) this.haptics.fire(ms); }
  hitStop(sec: number) { this.stopT = Math.max(this.stopT, sec); }
  get holdingImpact() { return this.stopT > 0; }
  slowMo(scale: number, sec: number) { this.slowK = scale; this.slowT = Math.max(this.slowT, sec); }
  makeRobot(kind: RobotKind, look: RobotLook): RobotRig {
    if (!this.robotFactory) throw new Error('Robot factory unavailable for ' + kind);
    try { return this.robotFactory(kind, look); }
    catch (cause) { throw new Error('Could not build ' + look.variant + ' ' + kind, { cause }); }
  }
  /** Height of the walkable surface under a point (terrain outdoors, registered floors inside). */
  groundY(x: number, z: number, y: number): number {
    for (const f of this.floors) { const h = f(x, z, y); if (h !== null) return h; }
    return this.terrain.h(x, z);
  }
  npcName(id: string) { return id === 'quest3' && this.state.d.quests.q_vault?.state === 'done' ? 'Brask' : NPC_NAMES[id]?.name ?? id; }
  addSystem<T extends System>(s: T): T { this.systems.push(s); return s; }
  /** Places a saved position must never resume in (sealed courts, locked yards): return the way out, or null when the point is fine. */
  safeSpots: Array<(x: number, y: number, z: number) => { x: number; z: number; yaw: number } | null> = [];
  /** Where a surface position should really put the player: itself when it is a valid place to stand, else somewhere safe. */
  resolvePos(x: number, y: number, z: number, yaw: number): { x: number; y: number; z: number; yaw: number; moved: boolean } {
    const ok = [x, y, z, yaw].every(Number.isFinite) && Math.abs(x) <= 248.5 && Math.abs(z) <= 248.5;
    if (!ok) return { x: SPAWN.x, y: this.terrain.h(SPAWN.x, SPAWN.z), z: SPAWN.z, yaw: SPAWN.yaw, moved: true };
    for (const f of this.safeSpots) {
      const s = f(x, y, z);
      if (s) return { x: s.x, y: this.terrain.h(s.x, s.z), z: s.z, yaw: s.yaw, moved: true };
    }
    // under the ground (an interior's depth, or a fall through the world): back up to the surface
    const h = this.terrain.h(x, z);
    return y < h - 1.5 ? { x, y: h, z, yaw, moved: true } : { x, y, z, yaw, moved: false };
  }
  /**
   * The world's stamp (core/world-stamp.ts), taken once when the world and its systems are built and
   * before anything from the save is placed: content.ts calls it once every world module has started,
   * boot again as a fallback. Colliders that come and go with progress or time (doors, gates, drops:
   * physics.toggle) are left out, so the stamp is the same for a new and a finished save.
   */
  stampWorld() {
    if (this.state.world) return;
    this.state.world = this.worldStampNow();
    if (this.dev) console.log('world stamp', this.state.world);
  }
  /**
   * The stamp of the world as it stands now. Left out: the hero's own collider, toggled colliders, and
   * every collider riding a mover's body (systems/world.ts Movers, the see-saws: platforms that move, set
   * fixed only so the controller rides them; their pose at boot is not the world's shape).
   */
  worldStampNow(): string {
    const self = this.player?.collider, P = this.physics, movers = new Set<number>();
    P.world.colliders.forEach((c) => { const b = c.parent(); if (b && P.meta.get(c.handle)?.mover) movers.add(b.handle); });
    return worldStamp(P.world, { skip: (c) => {
      const r = c as unknown as RAPIER.Collider, b = r.parent();
      return r === self || P.toggles.has(r.handle) || (!!b && movers.has(b.handle));
    } });
  }
  /** how the hero was placed at boot (for tools and browser checks) */
  placed: Pick<Placement, 'how' | 'state'> = { how: 'new', state: 'ok' };
  /** Where the save puts the hero (systems/saveguard.ts placeSaved): its own spot only in the world it was saved in and on open ground. */
  placeFromSave(): Facing {
    const d = this.state.d;
    const p = placeSaved(d, this.state.world, this.ground, {
      arrival: { x: ARRIVAL.x, y: this.terrain.h(ARRIVAL.x, ARRIVAL.z), z: ARRIVAL.z, yaw: ARRIVAL.yaw },
      town: this.townSpot(),
      respawnNear: (x, z) => this.respawnSpot(x, z),
      resolve: (x, y, z, yaw) => this.resolvePos(x, y, z, yaw),
    });
    this.placed = { how: p.how, state: p.state };
    if (p.how !== 'new' && p.how !== 'saved') console.info('[saves] the saved spot was not used:', p.how, p.state);
    d.pos = [p.x, p.y, p.z]; d.yaw = p.yaw;
    return { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  }
  private townSpot(): Facing { return { x: TOWN_RESPAWN.x, y: this.terrain.h(TOWN_RESPAWN.x, TOWN_RESPAWN.z), z: TOWN_RESPAWN.z, yaw: TOWN_RESPAWN.yaw }; }
  /** `s` when it is open ground, else the nearest open ground to it, else the town respawn. */
  openSpot(s: Facing): Facing { return openSpotOr(this.ground, s, this.townSpot()); }
  /** The field respawn the world would pick for a hero at (x, z) (the nearest lit post or opened gate, else town), as open ground. */
  respawnSpot(x = this.player?.pos.x ?? TOWN_RESPAWN.x, z = this.player?.pos.z ?? TOWN_RESPAWN.z): { x: number; y: number; z: number; yaw: number } {
    let r: { x: number; y: number; z: number; yaw: number } | null = null;
    const p = this.player?.pos;
    if (p && this.hooks.respawnPoint && Number.isFinite(x) && Number.isFinite(z)) {
      const keep = p.clone();
      p.set(x, this.terrain.h(x, z), z);
      try { r = this.hooks.respawnPoint(); } catch { r = null; }
      p.copy(keep);
    }
    r ??= this.townSpot();
    return this.openSpot(r);
  }
  /** Warn (a warning fails the release check) about any place the game puts the hero that is not open ground in this world. */
  checkDesignedSpots(): Array<{ id: string; state: string }> {
    const bad: Array<{ id: string; state: string }> = [];
    for (const s of designedSpots()) {
      const y = s.y ?? this.terrain.h(s.x, s.z), st = this.ground.check(s.x, y, s.z);
      if (st !== 'ok') bad.push({ id: s.id, state: st });
    }
    if (bad.length) console.warn('[saves] designed spots that are not open ground:', JSON.stringify(bad));
    return bad;
  }
  /**
   * Every teleport goes through here (Player.teleport, and a move mode's end): a spot in a solid, with the
   * feet sunk in one, inside a closed mesh or under the land is moved to the nearest open ground within 6 m
   * that can be reached from it (never through a wall into a shell). Null: the spot is fine as it is (or
   * nothing near is better; the stuck watch takes it from there).
   */
  settle(x: number, y: number, z: number): Spot | null {
    if (!this.ground) return null;
    const surface = !this.interior;
    if (!EMBEDDED.has(this.ground.check(x, y, z, { surface }))) return null;
    const n = this.ground.nearest(x, y, z, { surface, maxR: 6, from: { x, y, z } });
    return n ? { x: n.x, y: n.y + 0.05, z: n.z } : null;
  }
  /** Put the hero down at a rescue spot (the stuck watch, the Unstuck button). */
  private putDown(r: Spot & { yaw?: number }) {
    const pl = this.player;
    pl.teleport(r.x, r.y + 0.1, r.z, r.yaw ?? pl.yaw);
  }
  /** The runtime unstuck facility: buried, wedged, fallen through, out of the zone, NaN (systems/saveguard.ts). */
  private watchStuck(dt: number) {
    if (dt <= 0) return;
    const pl = this.player, inp = this.input;
    // the stick in world space: the way the hero is pushed (Player.moveHeading), as hard as the stick is held
    const mag = Math.min(1, Math.hypot(inp.moveX, inp.moveY)), hd = pl.moveHeading;
    const r = this.stuck.update(dt, {
      pos: pl.pos, vel: pl.vel, yaw: pl.yaw, grounded: pl.grounded, sliding: pl.sliding,
      pushing: mag > 0.3, pushX: hd === null ? 0 : Math.sin(hd) * mag, pushZ: hd === null ? 0 : Math.cos(hd) * mag, jumped: pl.justJumped,
      free: !pl.dead && pl.controllable && !pl.mode && !pl.down && pl.lungeT <= 0 && !this.travelling && !this.cameraRig.cine,
      interior: !!this.interior,
    });
    if (r) { this.putDown(r); if (this.dev) console.log('unstuck', r.why, r); }
  }
  /** the last Unstuck press (seconds, real time), and where it put the hero */
  private unstuckAt = -99;
  /** Why Unstuck cannot be used right now, or null. */
  unstuckBlocked(): string | null {
    if (!this.started || this.travelling) return 'Not available right now';
    if (this.player.dead) return 'Not while you are down';
    if (this.cameraRig.cine || !this.player.controllable) return 'Not during a cutscene';
    return null;
  }
  /**
   * The Unstuck button: the nearest open ground at least a step away. Pressed again within 10 s, or with
   * no open ground near, the checkpoint (inside a dungeon or a fight) or the field respawn.
   */
  unstuck(): Rescue | null {
    if (this.unstuckBlocked()) return null;
    const pl = this.player, p = pl.pos, surface = !this.interior, again = this.time - this.unstuckAt < 10;
    this.unstuckAt = this.time;
    pl.setMode(null);
    let r: Rescue | null = null;
    // open ground the hero can get to from here: never across a closed gate, a wall or a door
    if (!again) { const n = this.ground.nearest(p.x, p.y, p.z, { surface, minR: 0.75, from: { x: p.x, y: p.y, z: p.z } }); if (n) r = { ...n, yaw: pl.yaw, why: 'wedged' }; }
    if (!r) {
      const cp = this.combat.checkpoint;
      const s = cp ? (surface ? this.openSpot({ ...cp, yaw: cp.yaw }) : { x: cp.x, y: cp.y, z: cp.z, yaw: cp.yaw }) : this.respawnSpot();
      r = { ...s, why: 'wedged' };
    }
    this.putDown(r);
    this.hud.toast(again ? 'Back to safe ground' : 'Unstuck', 'good');
    this.savePos();
    return r;
  }
  /** Seconds until "Return to Brasswick" may be used again. */
  returnCd = 0;
  /** Why the player cannot be pulled back to town right now, or null when they can. */
  returnBlocked(): string | null {
    if (!this.started || this.travelling) return 'Not available right now';
    if (this.player.dead) return 'Not while you are down';
    if (this.cameraRig.cine || !this.player.controllable) return 'Not during a cutscene';
    if (this.bossMob || this.hooks.arenaBusy?.()) return 'Not during a boss fight';
    if (this.returnCd > 0) return `Ready again in ${Math.ceil(this.returnCd)}s`;
    return null;
  }
  /** The way out of anywhere: fade to the town square. Encounters notice the player has gone and stand down. */
  async returnToTown(): Promise<boolean> {
    if (this.returnBlocked()) return false;
    this.returnCd = 30;
    await this.travel({ ...this.openSpot({ x: SPAWN.x, y: this.terrain.h(SPAWN.x, SPAWN.z), z: SPAWN.z, yaw: SPAWN.yaw }), interior: null });
    this.hud.toast('Returned to Brasswick', 'good');
    this.savePos();
    return true;
  }
  /**
   * Copy where the player stands into the save data, but only a spot a reload can resume from: on the
   * surface (interiors keep the doorstep they were entered from), on the ground, and never inside a
   * place that is sealed right now (those resume at their way out). Returns true when it moved.
   */
  capturePos(): boolean {
    const pl = this.player, p = pl.pos, d = this.state.d;
    d.hour = this.env.hour;
    if (this.interior || this.travelling || pl.dead) return false;
    const onGround = pl.mode ? Math.abs(p.y - this.terrain.h(p.x, p.z)) < 0.8 : pl.grounded;
    if (!onGround) return false;
    let at: Facing = this.resolvePos(p.x, p.y, p.z, pl.yaw);
    // a save never holds a spot that is not open ground: the last safe spot instead, else leave the last one written
    const keep = spotToSave(this.ground, at, this.stuck.lastSafe, this.stuck.suspect);
    if (!keep) return false;
    at = keep;
    const moved = Math.hypot(at.x - d.pos[0], at.y - d.pos[1], at.z - d.pos[2]) > 1;
    d.pos = [at.x, at.y, at.z]; d.yaw = at.yaw;
    return moved;
  }
  private posT = 0;
  savePos() { this.state.save(); }

  resize() {
    this.renderer.resize();
    this.cameraRig.setAspect(this.renderer.width / this.renderer.height);
    this.hud.resize();
  }

  private updateZone(dt: number) {
    this.zoneT -= dt;
    if (this.zoneT > 0) return;
    this.zoneT = 0.4;
    const p = this.player.pos;
    let name = 'The Proving Yard', sub = 'Peaceful', danger = false, key = 'yard';
    if (this.interior) { return; }
    if (this.zoneKey === '~') this.zoneKey = '';
    if (inTown(p.x, p.z)) { name = 'Brasswick'; sub = 'Town · Safe'; key = 'town'; }
    else {
      const b = bandAt(p.x, p.z);
      if (b) { name = b.name; sub = `Levels ${b.lo}-${b.hi}`; danger = true; key = 'b' + b.id; }
      else {
        for (const k in PADS) { const r = PADS[k]; if (p.x > r.x0 - 3 && p.x < r.x1 + 3 && p.z > r.z0 - 3 && p.z < r.z1 + 3) { name = r.name; sub = 'Western courses'; key = k; } }
        if (Math.hypot(p.x - ROCK.x, p.z - ROCK.z) < ROCK.r * 0.85) { name = 'The Rock'; sub = 'Crag'; key = 'rock'; }
      }
    }
    this.setZone(key, name, sub, danger);
    void TOWN; void BANDS;
  }
  setZone(key: string, name: string, sub: string, danger: boolean) {
    if (key === this.zoneKey) return;
    const first = this.zoneKey === '';
    this.zoneKey = key; this.zoneName = name; this.zoneSub = sub; this.zoneDanger = danger;
    if (!first) this.state.events.emit('zone', { name, sub, danger });
    if (!this.state.d.flags['seen_' + key]) { this.state.d.flags['seen_' + key] = 1; this.state.touch(); }
    this.state.events.emit('reach', { place: key });
  }

  private updateHudButtons() {
    const c = this.combat, hud = this.hud;
    const selected = c.target, t = hud.pinEncounter() ?? selected;
    hud.setTarget(t && t.alive && t.cls !== 'boss' ? { name: t.name, level: t.level, frac: t.hpFrac, cls: t.cls, sub: t.cls === 'elite' ? 'Elite' : t.cls === 'rare' ? 'Rare' : t.cls === 'practice' ? 'Practice · cannot fall' : t.cls === 'night' ? 'Night shift' : '' } : null);
    // the shooter stance's crosshair is the reticle (systems/shooter.ts)
    if (selected && selected.alive && c.stance !== 'shooter') {
      selected.center(_v);
      hud.setReticle(_v, clamp(selected.radius * 1.4, 0.7, 4), c.targetChosen);
    } else hud.setReticle(null);
  }

  private plates() {
    const hud = this.hud, p = this.player.pos;
    hud.beginPlates();
    // Before a fight the closest visible robot in Rook's sight gets one
    // level badge. During shooting, the crosshair takes over completely.
    const shooter = this.combat.stance === 'shooter';
    for (const m of this.mobs.list) {
      if (!m.alive || !m.rig.root.visible || m.isBoss) continue;
      const d = Math.hypot(m.pos.x - p.x, m.pos.z - p.z);
      if (d > 40 || (!m.aggro && d > 24 && m.hp >= m.maxHp && m.cls === 'normal')) continue;
      if (!hud.showsAim(m.center(_v))) continue;
      _v.set(m.pos.x, m.pos.y + m.lift + m.fly + m.height + 0.35, m.pos.z);
      if (hud.encounterPlate(m, _v)) continue;
      if ((shooter || m.cls === 'normal') && !m.aggro && m.hp >= m.maxHp && m !== this.combat.target) {
        hud.scout(m, _v); continue;
      }
      if (shooter) continue;
      const tough = m.cls === 'elite' && (m.aggro || m.hp < m.maxHp);
      hud.plate('m' + m.id, _v, { name: m.name, level: m.level, hp: m.aggro || m.hp < m.maxHp ? m.hpFrac : undefined, cls: m.cls, fx: m.effects(), stagger: tough ? m.staggerFrac : undefined, broken: m.broken, focus: m === this.combat.target });
    }
    for (const f of this.plateFns) f();
    hud.endPlates();
  }
  /** content modules add nameplates (NPCs, dummies) here */
  plateFns: Array<() => void> = [];

  private selectBoss(): Mob | null {
    // Barnacle sheds aggro and targetability on a dive. Its fight and life
    // bar continue until the encounter ends, including the submerged warning.
    const dock = this.interior === 'locks' ? this.hooks.activeLocksBoss?.() : null;
    if (dock?.alive && dock.isBoss && this.mobs.list.includes(dock)) return dock;
    for (const m of this.mobs.list) if (m.alive && m.aggro && m.isBoss && m.state !== 'spawn') return m;
    return null;
  }

  frame(now: number) {
    requestAnimationFrame((t) => this.frame(t));
    if (this.glLost) { this.last = now; return; }
    const elapsed = Math.max(0.001, (now - this.last) / 1000);
    const rdt = Math.min(0.05, elapsed);
    this.last = now;
    this.time += rdt;
    if (this.returnCd > 0) this.returnCd -= rdt;
    this.fpsAcc += elapsed; this.fpsN++;
    if (this.fpsAcc > 0.5) { this.fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; }
    this.hud.beginFrame();
    this.renderer.tickPerf(elapsed);
    GU.uTime.value = this.time;
    const inp = this.input;
    inp.lookSensitivity = this.state.d.settings.sens; inp.invertY = this.state.d.settings.invertY;
    this.hud.setMirror(this.state.d.settings.lefty);
    this.haptics.enabled = this.state.d.settings.haptics;
    this.cameraRig.autoFollow = this.state.d.settings.autoFollow;
    this.cameraRig.combatFollow = this.state.d.settings.combatFollow;
    inp.update(rdt);
    this.cameraRig.setStick(inp.moveX, inp.moveY);

    // Contact holds the two poses locally. Other attacks, dodges, platforms,
    // camera, particles and audio continue in real time through the impact.
    let scale = 1;
    if (!this.paused && this.stopT > 0) this.stopT -= rdt;
    if (this.slowT > 0) { this.slowT -= rdt; scale = this.slowK; }
    const dt = this.paused ? 0 : rdt * scale;
    this.simTime += dt;

    const pl = this.player, post = this.renderer.post;
    if (!this.paused) {
      // platforms first: their velocity for this frame is what the player rides
      this.movers.update(dt);
      pl.update(dt);
      this.watchStuck(dt);
      this.combat.update(dt, rdt);
      this.gateRecovery.update(dt);
      this.mobs.playerHostile = !pl.dead && this.combat.enabled;
      this.mobs.update(dt);
      this.triggers.update(dt);
      for (const s of this.systems) s.update(dt, rdt);
      if (pl.dead) this.activeCourse?.cancel(true);
      else this.activeCourse?.update(dt);
      this.physics.step(Math.max(dt, 1e-4));
      this.loot.update(dt);
      this.interact.update();
      this.quests.update();
      // walking alone is progress worth keeping: mark the save dirty once the player has moved
      if ((this.posT -= rdt) <= 0) { this.posT = 2; if (this.capturePos()) this.state.touch(); }
      this.state.update(rdt);
      this.updateZone(rdt);
    }

    // camera
    const eng = this.engage;
    eng.update(rdt);
    const boss = this.bossMob = this.selectBoss();
    // Look toward the wake ahead of the six-metre breach. A steady incline
    // puts the crest under the health strip without tracking the dive under
    // the floor. The rig still yields to the stick and to manual aiming.
    const breach = this.interior === 'locks' && boss && !boss.targetable && boss.invuln &&
      this.cameraRig.framesCombat && !comfort.still && !eng.disengaged &&
      this.combat.stance === 'melee' && this.cameraRig.view === 'third' ? boss : null;
    if (breach) {
      const gap = Math.hypot(breach.pos.x - pl.pos.x, breach.pos.z - pl.pos.z);
      _breach.copy(breach.pos).y = pl.pos.y + Math.max(2, gap) * .61;
    }
    const sp = pl.speed2d;
    this.cameraRig.followRun = !!pl.mode || this.state.d.settings.followRun === true;
    this.cameraRig.update(rdt, pl.pos.clone().setY(pl.pos.y + 1.0), {
      lookX: inp.lookX, lookY: inp.lookY, lookHeld: inp.holdingLook, zoom: inp.zoom, moveHeading: pl.moveHeading, speed: sp,
      aimTarget: breach ? _breach : eng.framed?.pos ?? null,
      aimHeight: breach ? breach.height : eng.framed ? eng.framed.height + ((eng.framed as Partial<Mob>).lift ?? 0) : 0,
      meleeDuel: !breach && !!eng.framed && (this.combat.kind === 'sword' || this.combat.kind === 'spear'),
      openSide: comfort.still ? 0 : eng.openSide,
      campFight: eng.travelling || !!(eng.framed as Partial<Mob> | null)?.camp,
      packThreat: eng.packThreat?.center(_incoming),
      danger: !!breach || eng.danger,
      flee: eng.flee, latch: inp.holdingMove, fp: this.view.feed(rdt),
      fovExtra: (pl.sprinting ? 5 : 0) + (this.combat.aiming ? -16 * this.combat.draw : 0) + this.fovExtra + (breach ? 4 : 0),
      distMul: this.camDist * (this.combat.aiming ? 0.62 : this.mobs.inCombat > 2 ? 1.12 : 1) * (breach ? 1.16 : 1),
    });
    // things within a metre of the lens dissolve, except in cutscenes, which frame their own close-ups
    this.view.nearFade(GU.uNearFade.value);
    this.hooks.camFade?.(rdt);
    this.cameraRig.shoulder = damp(this.cameraRig.shoulder, this.combat.aiming ? 0.7 : 0, 8, rdt);
    // comfort (Settings): reduced motion stills the shake
    this.cameraRig.shakeScale = comfort.still ? 0 : this.state.d.settings.shake ?? 1;
    // ...and the effects' held tells stop turning (calm) and beating (strobe, the Flashes slider): vfx/tells.ts
    this.fx.calm = comfort.still; this.fx.strobe = this.state.d.settings.flash ?? 1;

    // world + fx
    this.env.update(rdt, this.camera, pl.pos, this.renderer);
    // first person: a ranged weapon is placed on the final view (systems/viewmodel.ts)
    this.combat.shooter.vm.update(rdt);
    this.combat.shooter.updateSight(rdt);
    this.grass.begin(this.camera.position, pl.pos);
    // robots near the player press the grass down so they stay readable
    let np = 0;
    for (const m of this.mobs.list) {
      if (np >= 7) break;
      if (!m.alive || Math.abs(m.pos.x - pl.pos.x) > 16 || Math.abs(m.pos.z - pl.pos.z) > 16) continue;
      this.grass.push(m.pos.x, m.pos.z, m.radius * 2.2 + 0.9); np++;
    }
    this.contact.gather(this);
    const fog = this.scene.fog as THREE.FogExp2 | null;
    this.fx.wet = this.interior ? 0 : this.env.wetness;
    this.fx.update(rdt, this.camera, fog?.color ?? BLACK, fog?.density ?? 0.002, dt, this.hud.viewHeight);

    // post feedback decay
    post.hurt = damp(post.hurt, 0, 3.2, rdt);
    post.flash.w = damp(post.flash.w, 0, 6, rdt);
    if (this.fadeHold) post.fade = damp(post.fade, 1, 14, rdt);
    else if (!pl.dead) post.fade = damp(post.fade, 0, 3.5, rdt);
    // comfort (Settings): a flash is never brighter than the player allows
    const flashCap = this.state.d.settings.flash ?? 1;
    if (flashCap < 1) post.flash.w = Math.min(post.flash.w, 0.35 * flashCap);
    post.speed = damp(post.speed, this.speedFx, 5, rdt);
    post.letterbox = damp(post.letterbox, this.cameraRig.cine && this.cameraRig.cine.letterbox !== false && this.started ? 1 : 0, 4, rdt);
    // a talk shot or cutscene holds the exposure the scene had (gfx/exposure.ts)
    post.eyeHold = damp(post.eyeHold, this.cameraRig.cine ? 1 : 0, 6, rdt);
    post.focus = this.cameraRig.cine?.focus ?? 0;

    // hud
    this.hud.setBoss(boss ? boss.name : null, boss ? boss.hp / boss.maxHp : 0, boss ? (this.bossSub ?? `Level ${boss.level}`) : '');
    this.hud.setVisible(!this.cameraRig.cine && !this.hideHud);
    this.updateHudButtons();
    this.plates();
    this.hud.update(rdt);
    // rain streaks around the camera + splashes on the ground near the player
    {
      const amt = this.interior ? 0 : this.env.w.rain;
      this.rain.update(rdt, this.camera.position, amt, this.env.w.wind, this.env.nightAmt);
      if (amt > 0.05) {
        this.splashT -= rdt * amt * 24;
        while (this.splashT < 0) {
          this.splashT += 1;
          const a = Math.random() * 6.283, r = 1.5 + Math.random() * 13, x = pl.pos.x + Math.cos(a) * r, z = pl.pos.z + Math.sin(a) * r;
          const ground = Math.max(this.groundY(x,z,pl.pos.y), this.rain.cover.heightAt(x,z));
          const water = ground < LAKE.level && Math.hypot(x-LAKE.x,z-LAKE.z) < LAKE.r+30;
          _v.set(x, (water ? LAKE.level : ground) + .017, z);
          if (water) {
            this.fx.emit(_v, { count:1, speed:[0,0], life:[.19,.29], size:[.035,.06], grow:3.1,
              color:0xabbcc0, additive:false, alpha:.48, sprite:SP.RING, flat:true });
          } else if (ground > this.terrain.h(x,z)+.08 || this.terrain.grassAt(x,z)<.44) {
            this.fx.emit(_v, { count:2, dir:UP, spread:.88, speed:[.38,.78], gravity:7, life:[.07,.16],
              size:[.01,.026], grow:.28, color:0xa5b4b8, additive:false, alpha:.64, sprite:SP.DOT });
          }
        }
      }
    }
    this.audio?.update?.(rdt, this.camera.position, this.cameraRig.viewForward(_v));
    this.updateAmbience(rdt);

    this.chunks.update(this.camera, this.renderer.height * this.renderer.pixelRatio, this.renderer.quality.viewDist);
    const visible = pl.root.visible;
    if (this.cameraRig.framingSpeaker) pl.root.visible = false;
    try {
      this.mirror.renderFrame(this.renderer, this.scene, this.camera, this.farCull, rdt);
    } finally { pl.root.visible = visible; }
    inp.endFrame();
  }
  private snapToPlayer() {
    // Leave the bell and clock in view on a fresh arrival. Ordinary
    // resumes favour the footing ahead of the saved character.
    const pitch = this.placed.how === 'new' ? arrivalPitch(this.camera.aspect < 1) : .16;
    this.cameraRig.snap(this.player.yaw + Math.PI, pitch);
  }
  /** Title screen looking down Brasswick's high street; resolves when the player starts. */
  async intro() {
    if (this.dev) void import('./ui/dev').then((m) => m.installDev(this));
    // trailer mode: the recording camera (systems/trailer.ts), never loaded for a player
    { const tr = new URLSearchParams(location.search).has('trailer'); if (this.dev || tr) void import('./systems/trailer').then((m) => m.installTrailer(this, tr)); }
    // the frame-rate readout is always installed (Settings can hide it); ?perf makes it the full strip
    void import('./ui/perf').then((m) => m.installPerf(this, new URLSearchParams(location.search).has('perf')));
    if (this.dev || !this.panels?.title) { this.started = true; return; }
    this.started = false;
    const pos = new THREE.Vector3(), look = new THREE.Vector3();
    // On wide screens the menu takes the left half. Keep the clock in the
    // gap between the pennants. On phones look over them, along the street.
    const wide = matchMedia('(min-aspect-ratio: 6/5)');
    this.cameraRig.startCine({
      pos: (t) => {
        const arc = comfort.still ? 0 : .105 * t;
        const pan = Math.sin(arc), lift = Math.cos(arc);
        return wide.matches
          ? pos.set(-28 + 1.6 * lift, 5.45 + .68 * pan, 1.65 * pan)
          : pos.set(-16.8 + 1.5 * lift, 9.8 + .65 * pan, -1.5 + 2.4 * pan);
      },
      look: () => {
        const offset = Math.min(this.camera.aspect, 2.1) * 9.3;
        return wide.matches ? look.set(-69, 17.3, offset) : look.set(-69, 20, 0);
      }, fov: 57,
    }, true);
    this.musicOverride = 'title';
    await this.panels.title();
    // A fresh title may have no audio context until the player taps Enter.
    this.sfx('shift_call', { vol: .6 });
    this.musicOverride = null;
    this.cameraRig.endCine();
    this.snapToPlayer();
    this.started = true;
    // the place card names where the hero stands: a resumed save can be out in a band or on a course
    if (!this.interior) {
      this.zoneT = 0; this.updateZone(0);
      if (this.zoneKey === 'town') this.hud.banner(this.zoneName, 'The Proving Yard', '');
      else this.hud.banner(this.zoneName, this.zoneSub, this.zoneDanger ? 'danger' : '');
    }
  }
  /**
   * Fade out, move the player somewhere (optionally into an interior), fade back in.
   * `interior` is the interior id or null for the surface.
   */
  async travel(o: { x: number; y: number; z: number; yaw: number; interior: string | null; look?: import('./world/environment').InteriorLook | null; onArrive?: () => void; sound?: string }) {
    if (this.travelling) return;
    this.travelling = true;
    // Keep the player on this side of the door if its boss failed to download.
    // A later attempt retries missing files without refetching healthy models.
    const boss = o.interior === 'arena' ? 'titan' : o.interior === 'vault' ? 'warden' : null;
    if (boss && !hasModel(boss)) {
      try { await this.lateAssets(); }
      catch (err) { console.error('Unable to download ' + boss, err); }
      if (!hasModel(boss)) {
        this.travelling = false;
        this.hud.toast(boss === 'titan' ? 'Arena unavailable' : 'Vault unavailable', 'info', 'Check your connection and try the entrance again.');
        return;
      }
    }
    this.activeCourse?.cancel(true);
    const pl = this.player;
    pl.controllable = false; this.combat.cancel(); this.fadeHold = true;
    this.sfx(o.sound ?? 'portal_enter');
    if (boss) prepareDoorModel(boss, this.renderer.gl, () => this.travelling && this.interior !== o.interior);
    await wait(480);
    this.mobs.clear(); this.combat.clearShots(); this.combat.target = null;
    pl.setMode(null);
    this.interior = o.interior;
    this.env.interior = o.look ?? null;
    this.mobs.outdoor = !o.interior;
    this.terrain.group.visible = !o.interior; this.grass.group.visible = !o.interior; this.chunks.show(o.interior);
    pl.teleport(o.x, o.y + 0.15, o.z, o.yaw);
    this.cameraRig.snap(o.yaw + Math.PI, 0.18);
    this.zoneKeyReset();
    o.onArrive?.();
    await wait(260);
    this.fadeHold = false; pl.controllable = true; pl.invuln = Math.max(pl.invuln, 1);
    this.travelling = false;
  }
  travelling = false;
  /** surface arrays (staged download, gfx/textures.ts) */
  surfaces: { ready: Promise<void>; upgrade(): Promise<void>; readonly size: number } | null = null;
  /** loadModels already shares pending requests and caches completed models. */
  lateAssets(): Promise<void> { return loadModels(LATE_MODELS, this.renderer.gl.capabilities.getMaxAnisotropy()); }
  private zoneKeyReset() { this.zoneKey = '~'; this.zoneT = 0; }
  east: any = null;
  rain = new Rain();
  private splashT = 0;
  /** humanoid module (makeHumanoid, makeWeaponModel, makeHorse, looks...) once loaded */
  human: any = null;
  bossMob: Mob | null = null;
  bossSub: string | null = null;
  npcs: any = null;
  /** town build result (NPC spots, lanterns...) */
  town: any = null;
  /** menu panels (bag, map, dialog, shops...) */
  panels: any = null;
  /** map markers registered by content modules */
  pois: Array<{ id: string; x: number; z: number; icon: string; label: string; color?: string; show?: () => boolean; big?: boolean }> = [];
  /** loose service hooks between modules, e.g. hooks.borrowHorse() */
  hooks: Record<string, (...a: any[]) => any> & {activeLocksBoss?: () => Mob | null} = {};
  /** extra knobs content modules can drive */
  fovExtra = 0; camDist = 1; speedFx = 0; hideHud = false;
}
const UP = new THREE.Vector3(0,1,0);
const BLACK = new THREE.Color(0, 0, 0);
/** Gameplay sound names -> names in the synth bank. */
const SFX_ALIAS: Record<string, string> = {
  ui_click: 'ui_tap', ui_deny: 'ui_error', ui_target: 'ui_tap', hit_metal: 'hit_metal_light', hit_heavy: 'hit_metal_heavy',
  enemy_windup: 'enemy_attack_tell', boss_windup: 'sentry_charge', enemy_swing: 'swing_light', boss_swing: 'titan_sweep', enemy_slam: 'welder_slam',
  boss_slam: 'titan_slam', enemy_leap: 'drone_dive', enemy_charge: 'pallet_charge', enemy_crash: 'crate_bump', enemy_land: 'land_heavy',
  enemy_lob: 'rivet_mortar', enemy_shot: 'drone_shot', boss_beam: 'sentry_zap', arc_zap: 'sentry_zap', arc_pulse: 'sentry_pulse', boss_roar: 'titan_roar',
  boss_death: 'kill_big', explode_small: 'explosion', flame: 'welder_flame', thunder_strike: 'thunder', crate_smash: 'crate_break',
  swing_sword: 'swing_light', swing_spear: 'spear_thrust', skill_whirl: 'swing_spin', skill_dash: 'slide', skill_leap: 'jump', skill_slam: 'shockwave',
  skill_volley: 'bow_release', skill_pierce: 'bolt_pierce', skill_charge: 'sentry_charge', bow_full: 'ui_tab', arrow_thunk: 'arrow_hit',
  xbow_ready: 'rifle_cock', rifle_aim: 'rifle_cock', rifle_overcharge: 'explosion_big', dodge: 'roll', dodge_perfect: 'block', swap: 'ui_equip',
  player_hurt: 'hurt', player_burn: 'hit_flesh', player_death: 'death', level_up: 'levelup', pickup: 'salvage', quest_complete: 'quest_done',
  contract_claim: 'contract_done', course_start: 'checkpoint', course_finish: 'lap_done', course_pb: 'pb', zone_danger: 'zone_enter',
  beacon_lit: 'beacon_light', gauntlet_start: 'wave_start', victory_sting: 'victory', jump_double: 'jump',
};
import { ITEMS as ITEMS_REF } from './data/items';
const tick = () => new Promise<void>((r) => setTimeout(r, 0));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
