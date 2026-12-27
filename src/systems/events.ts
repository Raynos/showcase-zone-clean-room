import * as THREE from 'three';
import { Emitter, TAU, clamp, rand } from '../core/util';
import { killScrip, killXp, MAX_LEVEL } from '../data/balance';
import { CAMPS, ELITES, ENEMIES } from '../data/enemies';
import { OUTPOSTS } from '../data/outposts';
import { RAY_SOLID } from '../core/physics';
import { WEAPONS } from '../data/weapons';
import { RARE_TUNE_CHANCE, ROLLED, TRAITS } from '../data/traits';
import type { RobotKind } from '../entities/robots/types';
import type { WeaponId } from '../entities/humanoid/types';
import type { Game, System } from '../game';
import { ITEMS } from '../data/items';
import { DropStage, LIGHT, FEATURE, BURST, RISE, PAY, REMAINS } from './drops/stage';
import { deliver } from './drops/cargo';
import { TRAILS } from './drops/trails';
import { playing } from './playclock';
import { SP } from '../gfx/fx';
import { BANDS, BAND_GATES, GATE, GAUNTLET, HALF, TITAN_GATE, VAULT_PORTAL, bandAt, ridgeAt, roadDist, type Band } from '../world/layout';
import type { Cratefall, CrateDrop } from '../world/vista/traffic';
import { supplyGuard } from '../ui/encounter';
import { enclosed, eventsOpen, noteLeftTown, screenBusy } from './intro';
import { WalkingRoute, type Hop } from './route';
import type { Mob } from './mobs';
import { icon } from '../ui/icons';
import '../ui/living.css';

/**
 * Zone events. Today: the cratefall, the thing the game is named for.
 *
 * Every pass of the freighter (world/vista/traffic.ts) aims one crate at open ground a short run from
 * the player in the band they stand in (from town or the west: the band that fits their level, a run in
 * from its door), and being out in the bands with nothing falling brings the next pass soon. The pass is announced with a banner, a horn and a countdown card;
 * the drop is marked on the minimap, the map and by a beam that stands over the whole zone. Robots
 * are drawn to it when it lands, so it is a fight to open; opening it is a short channel that a hit
 * or a step breaks. Inside are scrip, salvage, a kit, a better than usual chance at gear, and XP.
 * Left alone, the freighter reclaims it.
 *
 * Variants: a gold crate (more guards, a warden, much better loot), a booby-trapped one (the lid
 * is wired: get clear of the ring and open it again), and in a storm a lightning-struck drop.
 *
 * Completions are counted in the save: flag `evt_cratefall` (and `evt_cratefall_gold`) goes up by
 * one each time, so a quest objective `flag:evt_cratefall` counts them, and the kill record gains
 * `any:cratefall`, which a contract can target. `zoneEvent` is emitted on the game events too.
 */

export type DropVariant = 'normal' | 'gold' | 'trapped' | 'storm';
export type DropPhase = 'inbound' | 'guarded' | 'clear' | 'opening' | 'revealing' | 'opened' | 'expired';
export interface CrateEvent {
  /** the traffic drop id (changes if the crate is restored from a save) */
  id: number;
  /** Stable across traffic rebuilds, even for two deliveries to the same pad. */
  serial: string;
  x: number; y: number; z: number;
  band: Band; level: number; variant: DropVariant; phase: DropPhase;
  /** seconds until it lands (inbound), or until it is reclaimed (landed) */
  eta: number; left: number;
  guards: Mob[]; guardN: number; killed: number; spawned: boolean;
  /** channel progress 0..1 */
  chan: number;
  trapArmed: boolean;
  /** Defeated guard slots, so a warden stays down through reloads and interiors. */
  defeated: number;
  /** elapsed seconds within the reveal, or within the aftermath */
  endT: number;
  /** for chat and adventurers: when it started (game time) */
  t0: number;
  first: boolean;
}

interface Events { start: CrateEvent; land: CrateEvent; clear: CrateEvent; open: CrateEvent; expire: CrateEvent; trap: CrateEvent }

/** a landed drop that survives a reload; it carries the world's stamp (docs/SAVES.md), and a drop saved in another world is dropped */
interface SavedDrop {
  serial?: string;
  world?: string | null; x: number; z: number; band: number; level: number; variant: DropVariant;
  left: number; killed: number; guardN: number; trap: boolean; at: number;
  first?: boolean; defeated?: number; due?: boolean; opened?: number;
}
const newSerial = () => crypto.getRandomValues(new Uint32Array(3)).join('-');
const LIFE = 150, GOLD_LIFE = 180;
const GUARD_IN = 70, GUARD_OUT = 100;
const CHANNEL = 1.85, GOLD_CHANNEL = 2.35;
// A last-second kill buys enough time to recover, approach and take the lid.
// A wired lid makes us roll away and approach a second time.
const CLAIM_WINDOW = 12, RETURN_WINDOW = 8;
/** seconds after a drop ends before being out in the bands hurries the next pass */
const BREATHER = 75;
// Surveyed backups for dense bands, especially when Last Light calls a delivery.
// Like random clearings, they must still pass today's world and collider checks.
const BACKUPS: [number, number][][] = [
  [[23, 37], [83, -67], [27, -35], [93, 21]],
  [[107, 133], [31, 183], [49, 219], [71, 203]],
  [[189, 173], [203, 193], [141, 133], [181, 149]],
  [[141, 65], [197, -37], [133, -41], [185, 43]],
  [[157, -147], [169, -197], [175, -225], [141, -203]],
  [[103, -155], [55, -173], [105, -103], [89, -167], [69, -161]],
];
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);

/** A beam of light over the drop: additive, no fog, flickering, wide enough to read from across the zone. */
function beamMat(color: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uK: { value: 1 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTime, uK; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        float rim = pow(abs(dot(normalize(vN), V)), 1.4);
        float up = vUv.y;
        float bands = 0.75 + 0.25 * sin(up * 90.0 - uTime * 6.0);
        float a = rim * bands * (pow(1.0 - up, 1.6) * 0.9 + 0.1) * uK;
        a *= smoothstep(0.0, 0.015, up);
        gl_FragColor = vec4(uColor * a, 1.0);
      }`,
  });
}

export class ZoneEvents implements System {
  ev: CrateEvent | null = null;
  /** The actor named by the drop card while Rook is in the clearing. */
  focusGuard: Mob | null = null;
  /** Keep the claim window as local as the fight that unlocked it. */
  localObjective = false;
  on = new Emitter<Events>();
  private cf: Cratefall | null;
  private beam: THREE.Mesh; private core: THREE.Mesh; private beamM: THREE.ShaderMaterial; private coreM: THREE.ShaderMaterial;
  private card: HTMLElement; private cardSig = '';
  private cardRoute: WalkingRoute;
  private routeEvent: CrateEvent | null = null;
  private routeHop: Hop | null = null;
  private nextRouteAt = 0;
  private chanEl: HTMLElement; private chanFill: HTMLElement; private chanText: HTMLElement;
  private aimPt: { x: number; z: number } | null = null;
  private ringT = 0; private saveT = 0; private boltT = 0;
  private stage: DropStage;
  private guardSlot = new WeakMap<Mob, number>();
  private pryFrom = new THREE.Vector3();
  private lastHit = -1;
  private chanHp = 0; private chanAt = new THREE.Vector3();
  private trapTele: { t: number; x: number; z: number } | null = null;
  private poi: { id: string; x: number; z: number; icon: string; label: string; color: string; big: boolean; show: () => boolean };
  /** passes since boot that were made events (the first one is gentler) */
  count = 0;
  /** keep the beam out of the frame (measurement) */
  hidden = false;
  /** the current event's banner and horn have played (they wait out a conversation or a cutscene) */
  private announced = true;
  /** the first cratefall's own introduction has been shown */
  private introShown = false;

  constructor(private game: Game) {
    this.stage = new DropStage(game);
    this.cardRoute = new WalkingRoute(game);
    const g = game;
    this.cf = g.cratefall;
    // the beam: a wide soft shell and a hot thin core, one draw each
    const geo = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true); geo.translate(0, 0.5, 0);
    this.beamM = beamMat(0xffb43a); this.coreM = beamMat(0xfff0c8);
    this.beam = new THREE.Mesh(geo, this.beamM); this.core = new THREE.Mesh(geo, this.coreM);
    for (const m of [this.beam, this.core]) { m.frustumCulled = false; m.visible = false; m.renderOrder = 1012; m.castShadow = false; m.receiveShadow = false; m.name = 'cratefall-beam'; g.scene.add(m); }
    // the countdown card rides above the quest tracker
    this.card = document.createElement('div'); this.card.className = 'lz-evcard';
    this.card.addEventListener('pointerdown', (e) => { e.stopPropagation(); g.panels?.open('map', { drop: true }); });
    g.hud.slots.tracker.prepend(this.card);
    this.chanEl = document.createElement('div'); this.chanEl.className = 'lz-chan';
    this.chanEl.innerHTML = '<div class="lz-chan-t"></div><div class="lz-chan-b"><i></i></div>';
    this.chanText = this.chanEl.querySelector('.lz-chan-t')!; this.chanFill = this.chanEl.querySelector('i')!;
    // a line of the HUD's top-centre stack (under the target frame, over the notice lane): the HUD keeps them apart
    g.hud.slots.timer.appendChild(this.chanEl);
    this.poi = { id: 'cratefall', x: 0, z: 0, icon: 'star', label: 'Supply Drop', color: '#ffcf5a', big: true, show: () => !!this.ev && this.live() && this.ev.phase !== 'opened' && this.ev.phase !== 'expired' && this.ev.phase !== 'revealing' };
    g.pois.push(this.poi);
    // the drop's own prompt
    g.interact.add({
      id: 'cratefall_open', pos: this.chanAt, radius: 3.4, icon: 'star', priority: 2,
      label: () => this.ev?.trapArmed ? 'Trip the fuse · roll away' : this.ev?.variant === 'gold' ? 'Open the gold drop' : 'Open the supply drop',
      enabled: () => !!this.ev && this.ev.phase === 'clear' && !this.trapTele && !this.busy() && !g.player.dead,
      onUse: () => this.startChannel(),
    });
    g.plateFns.push(() => this.plates());
    if (this.cf) {
      this.cf.aim = () => this.pickAim();
      // no crate, aimed or not, comes down inside a rock, a shed or a stack
      this.cf.setGround((x, z) => this.bare(x, z));
      this.cf.onExpire((c) => {
        if (c.id !== this.ev?.id) return;
        this.stage.clear();
        if (this.ev.phase !== 'opened' && this.ev.phase !== 'revealing') this.expire();
      });
      this.cf.onLand((d) => this.landed(d));
    }
    g.state.events.on('playerDeath', () => { if (this.ev?.phase === 'opening') this.cancelChannel('Interrupted'); });
    this.restore();
    g.addSystem(this);
  }

  /** the event is happening somewhere the player can be part of it */
  private live() { const g = this.game; return !g.interior; }
  /** not now: inside, in the gauntlet's courts, under a boss (systems/intro.ts) */
  private busy(): boolean { return enclosed(this.game); }

  // ------------------------------------------------------------------ where it lands
  /** The band the player can reach that fits their level. */
  bandFor(level: number): Band {
    const g = this.game, st = g.state;
    const open = (id: string) => !!st.flag('gate_' + id) || !!(g.east as { gateUnlocked?: (d: unknown) => boolean } | null)?.gateUnlocked?.(BAND_GATES.find((b) => b.id === id));
    const entry: Record<number, string[]> = { 2: ['g12'], 3: ['g23'], 4: ['g34', 'service'], 5: ['g45'], 6: ['g56', 'shortcut'] };
    let best = BANDS[0];
    for (const b of BANDS) {
      if (b.lo > level + 1) continue;
      if (b.id > 1 && !entry[b.id].some(open)) continue;
      if (b.lo >= best.lo) best = b;
    }
    return best;
  }
  /** Open ground for a drop. k loosens the rules step by step (0 strict, 2 loosest) when the band is crowded. */
  private okSpot(x: number, z: number, k = 0): boolean {
    const g = this.game, ctx = (g as unknown as { dressing?: { ctx?: { free(x: number, z: number, r?: number, camps?: boolean): boolean } } }).dressing?.ctx;
    if (x < 20 || x > HALF - 16 || Math.abs(z) > HALF - 16) return false;
    if (ridgeAt(x, z) > 0.2 || roadDist(x, z) < [6, 4, 3][k] || g.terrain.slope(x, z) > [0.14, 0.2, 0.26][k] || !g.terrain.reachable(x, z)) return false;
    // never in the gauntlet, the Titan's yard, the vault's ring, or on top of an elite or a camp
    if (Math.abs(x - GAUNTLET.x) < 58 && Math.abs(z - GAUNTLET.z) < 30) return false;
    if (Math.hypot(x - TITAN_GATE.x, z - TITAN_GATE.z) < 36 || Math.hypot(x - VAULT_PORTAL.x, z - VAULT_PORTAL.z) < 24) return false;
    for (const e of ELITES) if (Math.hypot(x - e.x, z - e.z) < 30) return false;
    for (const c of CAMPS) if (Math.hypot(x - c.x, z - c.z) < c.r + [12, 8, 5][k]) return false;
    for (const t of TRAILS) if (t.path.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 64)) return false;
    // nor in an outpost's yard, where nothing may be fought
    for (const o of OUTPOSTS) if (Math.hypot(x - o.x, z - o.z) < o.safe + 6) return false;
    if (ctx && !ctx.free(x, z, [3.5, 2.8, 2.2][k], false)) return false;
    return this.bare(x, z);
  }
  /**
   * Nothing solid stands on the ground where the crate would sit or round its edge (a rock, a wall, a shed, a
   * stack, a crate already down): a ray from well above each of five points meets the terrain itself.
   */
  private bare(x: number, z: number): boolean {
    const g = this.game;
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 4, r = i ? 2.2 : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = g.terrain.h(px, pz);
      const hit = g.physics.raycast(_v.set(px, h + 30, pz), DOWN, 32, RAY_SOLID);
      if (hit && hit.point.y > h + 0.45) return false;
    }
    return true;
  }
  /**
   * Where this pass's crate should come down: open ground a short run from the player in the band they stand in;
   * from town or the west, in the band their level fits, a run in from its door.
   */
  pickAim(): { x: number; z: number } | null {
    const g = this.game;
    this.aimPt = null;
    // the cratefall waits its turn: level 2 and a first trip out of town (systems/intro.ts)
    if (!eventsOpen(g) || this.busy() || (this.ev && this.ev.phase !== 'opened' && this.ev.phase !== 'expired')) return null;
    const lvl = g.state.d.level, p = g.player.pos, here = bandAt(p.x, p.z);
    const band = here ?? this.bandFor(lvl), inBand = !!here;
    // where the player would come from: themselves when already out there, else the band's door
    let fx = p.x, fz = p.z;
    if (!inBand) {
      if (band.id === 1) { fx = GATE.east.x + 10; fz = GATE.east.z; }
      else { const ids: Record<number, string> = { 2: 'g12', 3: 'g23', 4: 'g34', 5: 'g45', 6: 'g56' }; const gt = BAND_GATES.find((b) => b.id === ids[band.id])!; fx = gt.x; fz = gt.z; }
    }
    // a short run: near enough to see it land and get there before it is reclaimed, far enough to be a run
    const near = inBand ? [40, 90] : band.id === 1 ? [45, 85] : [30, 85];
    let best: { x: number; z: number } | null = null, bs = -1e9;
    // the ring the player would run to first, loosening the rules step by step (a band thick with camps leaves
    // little open ground); anywhere in the band only when the ring has nothing at all
    for (let k = 0; k < 6 && !best; k++) {
      const ring = k < 3, kk = k % 3;
      for (let i = 0; i < 160; i++) {
        let x: number, z: number;
        if (ring) {
          // (a point past the band's edge is passed over, not pulled in: pulled in, it lands at the player's feet)
          const an = rand(0, TAU), r = rand(near[0], near[1]); x = fx + Math.cos(an) * r; z = fz + Math.sin(an) * r;
          if (x < band.x0 + 14 || x > band.x1 - 14 || z < band.z0 + 14 || z > band.z1 - 14) continue;
        } else { x = rand(band.x0 + 14, band.x1 - 14); z = rand(band.z0 + 14, band.z1 - 14); if (Math.hypot(x - fx, z - fz) < 25) continue; }
        if (!this.okSpot(x, z, kk)) continue;
        const d = Math.hypot(x - fx, z - fz);
        const s = -Math.abs(d - (near[0] + near[1]) / 2) - (d < near[0] ? 40 : 0) + rand(0, 12);
        if (s > bs) { bs = s; best = { x, z }; }
      }
    }
    if (!best) {
      for (const [x, z] of BACKUPS[band.id - 1]) {
        if (!this.okSpot(x, z, 2)) continue;
        const s = -Math.abs(Math.hypot(x - fx, z - fz) - 58);
        if (s > bs) { bs = s; best = { x, z }; }
      }
    }
    this.aimPt = best;
    return best;
  }

  // ------------------------------------------------------------------ lifecycle
  private begin(drop: CrateDrop) {
    const g = this.game, st = g.state;
    const band = BANDS.find((b) => b.id === drop.band) ?? this.bandFor(st.d.level);
    const first = !st.flag('evt_cratefall') && this.count === 0;
    const lvl = clamp(st.d.level, band.lo, band.hi);
    let variant: DropVariant = 'normal';
    if (!first) {
      const r = Math.random();
      if (g.env.weather === 'storm') variant = 'storm';
      else if (r < 0.12) variant = 'gold';
      else if (r < 0.27) variant = 'trapped';
    }
    this.count++;
    if (this.ev?.phase === 'opened') this.cf?.setLife(this.ev.id, 0);
    this.stage.clear();
    this.boltT = 2.5;
    this.ringT = 0;
    const gold = variant === 'gold';
    if (gold) this.cf?.gild(drop.id);
    this.ev = {
      id: drop.id, serial: newSerial(), x: drop.x, y: drop.y, z: drop.z, band, level: lvl, variant, phase: 'inbound', eta: drop.eta, left: gold ? GOLD_LIFE : LIFE,
      guards: [], defeated: 0, guardN: first ? 3 : 3 + (gold ? 2 : Math.random() < 0.3 ? 1 : 0), killed: 0, spawned: false, chan: 0, trapArmed: variant === 'trapped', endT: 0, t0: g.time, first,
    };
    this.poi.x = drop.x; this.poi.z = drop.z; this.poi.label = gold ? 'Gold Supply Drop' : 'Supply Drop';
    this.beamM.uniforms.uColor.value.setHex(LIGHT[variant]);
    // the horn and the banner wait while a conversation, a menu or a cutscene has the screen
    this.announced = false;
    if (!screenBusy(g)) this.announce();
    this.on.emit('start', this.ev);
  }
  /** The horn, the banner, the log line; the first cratefall of a save also says what it is. */
  private announce() {
    const g = this.game, e = this.ev;
    this.announced = true;
    if (!e || e.phase === 'opened' || e.phase === 'expired' || e.phase === 'revealing') return;
    const band = e.band;
    const headline = e.variant === 'gold' ? 'GOLD CRATEFALL' : e.variant === 'storm' ? 'STORM DROP' : 'CRATEFALL';
    const status = e.phase === 'inbound' ? 'Supply drop inbound' : 'Supply drop landed';
    g.hud.banner(headline, `${status} · ${band.name}`, 'lz-crate');
    g.sfx('wave_start', { vol: 0.9, pitch: 0.72 });
    g.sfx('lift_start', { vol: 0.6, pitch: 0.45, delay: 0.25 });
    g.haptic(30);
    if (e.first) { g.cameraRig.shake(0.12); g.sfx('thunder', { vol: 0.35, pitch: 0.6, delay: 0.6 }); }
    g.hud.log(`${status} · ${band.name} (levels ${band.lo}-${band.hi}).`, 'quest');
    this.introShown = !e.first || e.phase !== 'inbound';
  }
  private landed(d: CrateDrop) {
    const e = this.ev;
    if (!e || d.id !== e.id) return;
    e.x = d.x; e.y = d.y; e.z = d.z; e.phase = 'guarded'; e.eta = 0;
    this.stage.land(e, this.cf!.takeVisual(e.id));
    this.cf?.setLife(e.id, e.left + 5);
    this.persist();
    this.on.emit('land', e);
  }
  private expire() {
    const e = this.ev;
    if (!e || e.phase === 'opened' || e.phase === 'expired') return;
    this.clearGuards();
    this.trapTele = null;
    this.stage.clear();
    e.phase = 'expired'; e.endT = 0;
    this.endedAt = this.game.time;
    this.cf?.setLife(e.id, 0);
    this.game.hud.log('The freighter reclaimed the supply drop.', 'sys');
    this.on.emit('expire', e);
    this.forget();
  }

  // ------------------------------------------------------------------ guards
  private spawnGuards() {
    const g = this.game, e = this.ev!;
    const kinds: RobotKind[] = [];
    for (const c of CAMPS) if (c.band === e.band.id && !c.night) for (const k of c.mix ?? [c.kind]) if (!kinds.includes(k)) kinds.push(k);
    if (!kinds.length) kinds.push('mite');
    for (let i = 0; i < e.guardN; i++) {
      if ((e.defeated & (1 << i)) || e.guards.some(m => this.guardSlot.get(m) === i)) continue;
      // Start inside the clearing. Test the actual ground before choosing a post.
      const a = i / e.guardN * TAU + .32;
      let x = e.x, z = e.z;
      for (const r of [5.2, 4, 3, 2.5]) {
        x = e.x + Math.cos(a) * r;
        z = e.z + Math.sin(a) * r;
        const h = g.terrain.h(x, z);
        if (g.terrain.slope(x, z) < .35 && g.ground.check(x, h + .08, z, { surface: true }) === 'ok') break;
      }
      const warden = i === 0 && !e.first && (e.variant === 'gold' || e.guardN > 3);
      const kind = kinds[i % kinds.length], def = ENEMIES[kind];
      const m = g.mobs.spawn(kind, warden
        ? { level: Math.min(e.band.hi, e.level + 1), x, z, name: `${def.name} Warden`, hpMul: e.variant === 'gold' ? 3.2 : 2.5, dmgMul: 1.2, scale: 1.3, xpMul: 2.5, leash: 11 }
        : { level: e.level, x, z, leash: 10 });
      m.def = { ...def, aggro: Math.min(def.aggro, 8) };
      this.guardSlot.set(m, i);
      m.onDeath = () => {
        if (this.ev !== e || e.phase !== 'guarded' || e.defeated & (1 << i)) return;
        e.defeated |= 1 << i;
        ++e.killed;
        if (e.killed === e.guardN) this.holdForClaim(e, CLAIM_WINDOW);
        this.persist();
      };
      e.guards.push(m);
      // Mirror the outdoor spawn budget. Even a gold detail builds only one
      // rig this frame, and it never has to rebuild a surviving slot.
      e.spawned = e.guards.length === this.guardsLeft();
      return;
    }
  }
  private clearGuards() {
    const e = this.ev;
    if (!e) return;
    const mobs = this.game.mobs;
    for (const m of e.guards) {
      m.onDeath = null;
      if (m.alive && mobs.list.includes(m)) mobs.remove(m);
    }
    e.guards.length = 0;
    e.spawned = false;
  }
  /** guards still standing near the crate */
  guardsLeft(): number { const e = this.ev; return e ? Math.max(0, e.guardN - e.killed) : 0; }

  /** Extend once, on the actual transition. Re-entering a cleared site,
   * reloading it and interrupting the channel never refill the clock. */
  private holdForClaim(e: CrateEvent, seconds: number) {
    if (e.left >= seconds) return;
    e.left = seconds;
    this.cf?.setLife(e.id, e.left + 5);
  }

  // ------------------------------------------------------------------ opening
  private startChannel() {
    const g = this.game, e = this.ev;
    if (!e || e.phase !== 'clear') return;
    if (g.combat.busy || this.trapTele || !playing(g)) return;
    e.phase = 'opening'; e.chan = 0;
    if (!e.trapArmed) this.stage.beginPry();
    this.chanHp = g.state.d.hp;
    this.pryFrom.copy(g.player.pos);
    this.lastHit = g.combat.lastHurt.t;
    g.sfx('lever', { vol: 0.7 });
    if (e.trapArmed) {
      // the lid was wired: a ring of warning, then it goes off; get clear and open it again
      e.phase = 'clear';
      g.fx.telegraph({ shape: 0, x: e.x, y: e.y, z: e.z, radius: 5, inner: 0, dur: 1.35, color: 0xff5a2a });
      this.trapTele = { t: 1.35, x: e.x, z: e.z };
      g.hud.damage(g.player.center, 'ROLL OUT', 'hurt');
      this.on.emit('trap', e);
      g.sfx('enemy_attack_tell', { vol: 0.9 });
    }
  }
  private cancelChannel(why: string) {
    const g = this.game, e = this.ev;
    if (!e || e.phase !== 'opening') return;
    e.phase = 'clear'; e.chan = 0;
    if (g.player.action === 'interact') g.player.action = null;
    g.hud.toast(why, 'warn');
    g.sfx('ui_deny', { vol: 0.6 });
  }
  private release(e: CrateEvent) {
    const g = this.game;
    e.chan = 1;
    e.phase = 'revealing';
    e.endT = 0;
    if (g.player.action === 'interact') g.player.action = null;
    // Once the catches give, the prize belongs to the player even if the
    // game closes during the reveal. A later restore continues from here.
    this.cf?.setLife(e.id, PAY + REMAINS + 2);
    this.persist();
    g.state.save();
    g.sfx('lever', { pitch: .65 });
    g.haptic(24);
  }

  private reveal(e: CrateEvent, dt: number) {
    const g = this.game, prev = e.endT, col = LIGHT[e.variant];
    e.endT += dt;
    const pos = _v.set(e.x, e.y + 1.92, e.z);
    if (prev < BURST && e.endT >= BURST) {
      g.fx.flash(pos, col, 5, 8, .5);
      g.fx.ring(_v2.set(e.x, e.y + .16, e.z), 5, col, .59, 1.5);
      g.fx.emit(pos, { count: 26, speed: [2, 7], up: 5, life: [.38, .82], size: [.05, .11], color: col, color2: 0xfff2c4, glow: 3, gravity: 14, sprite: SP.STREAK, stretch: .057 });
      g.fx.emit(pos, { count: 10, speed: [1.4, 3.2], up: 1.2, life: [.5, 1], size: [.27, .46], grow: .7, color: 0xffedd2, alpha: .32, additive: false, gravity: -1, sprite: SP.SMOKE });
      g.sfx('chest_open');
      g.cameraRig.shake(.13);
      g.haptic(36);
    }
    if (prev < RISE && e.endT >= RISE) {
      g.sfx('loot', { pitch: 1.18 });
      g.fx.emit(pos, { count: 21, speed: [.8, 2.5], up: 4, life: [.52, 1.12], size: [.055, .11], color: col, color2: 0xffffff, glow: 3.2, gravity: 5, sprite: SP.STAR, radius: .64 });
    }
    if (e.endT >= PAY) this.pay(e);
  }

  private pay(e: CrateEvent) {
    if (e.phase !== 'revealing') return;
    const g = this.game, st = g.state, L = e.level;
    e.phase = 'opened'; e.endT = 0;
    this.endedAt = g.time;
    const gold = e.variant === 'gold', storm = e.variant === 'storm', mul = gold ? 2.6 : storm ? 1.5 : 1;
    const cargo: Record<string, number> = { kit: gold ? 2 : 1 };
    const kinds = new Set(CAMPS.filter(c => c.band === e.band.id).map(c => c.kind));
    let parts = 0;
    for (const k of kinds) for (const [id, p] of ENEMIES[k].salvage) for (let i = 0; i < 3; i++) {
      if (Math.random() < Math.min(.95, p * 1.6 * mul)) { cargo[id] = (cargo[id] ?? 0) + 1; parts++; }
    }
    if (parts < 2) cargo.scrap = (cargo.scrap ?? 0) + 2;
    if (gold || Math.random() < .25 * mul) cargo.core = (cargo.core ?? 0) + 1;
    if (storm || Math.random() < .35) {
      const id = storm || e.band.id >= 3 ? 'cell' : 'lens';
      cargo[id] = (cargo[id] ?? 0) + (gold ? 3 : 1);
    }
    const scrip = deliver(st, Math.round(killScrip(L) * 9 * mul * rand(.9, 1.2)), cargo);
    const gear = this.rollGear(gold ? .75 : storm ? .45 : .3);
    const n = st.flag('evt_cratefall') + 1;
    st.setFlag('evt_cratefall', n);
    if (gold) st.setFlag('evt_cratefall_gold', st.flag('evt_cratefall_gold') + 1);
    st.addKill('any:cratefall');
    const xp = st.d.level >= MAX_LEVEL ? 0 : Math.round(killXp(L) * (gold ? 10 : 4));
    st.addXp(xp, 'event');
    this.cf?.setLife(e.id, REMAINS);
    this.on.emit('open', e);
    (st.events as unknown as Emitter<{ zoneEvent: { kind: string; variant: string; x: number; z: number } }>).emit('zoneEvent', { kind: 'cratefall', variant: e.variant, x: e.x, z: e.z });
    st.save();
    this.forget();
    g.fx.pickup(g.player.center, LIGHT[e.variant]);
    g.sfx('coin', { pitch: 1.12 });
    g.haptic(18);
    const label = gold ? 'Gold drop' : storm ? 'Storm drop' : 'Supply drop';
    const earned = Math.round(xp * st.xpBoost);
    const total = `+${scrip} scrip${xp ? ' · +' + earned + ' XP' : ''}`;
    g.hud.moment({ title: label + ' · ' + (gear || ITEMS[FEATURE[e.variant]].name), sub: total });
    g.hud.log(`${label} #${n} · ${total}${gear ? ' · ' + gear : ''}`, 'loot');
  }
  /** a found weapon, else a tune of the weapon in hand, else nothing; returns what to say about it */
  private rollGear(chance: number): string {
    const st = this.game.state;
    if (Math.random() > chance) return '';
    const pool = (Object.keys(WEAPONS) as WeaponId[]).filter((id) => !st.ownsWeapon(id) && WEAPONS[id].price > 0 && WEAPONS[id].level <= st.d.level + 1);
    if (pool.length && Math.random() < 0.6) {
      pool.sort((a, b) => WEAPONS[a].level - WEAPONS[b].level);
      const id = pool[Math.floor(Math.random() * Math.min(2, pool.length))];
      st.giveWeapon(id);
      this.game.hud.log(`Weapon found · ${WEAPONS[id].name}`, 'loot');
      this.game.sfx('ui_equip');
      st.events.emit('stateChanged', {});
      return WEAPONS[id].name;
    }
    if (Math.random() < Math.max(RARE_TUNE_CHANCE, 0.5)) {
      const id = st.weaponId, cur = st.d.wtraits?.[id], opts = ROLLED.filter((t) => t !== cur), t = opts[Math.floor(Math.random() * opts.length)];
      // a weapon that already has a tuning asks the player first (src/systems/grind.ts)
      this.game.grind.offerTrait(id, t, 'the supply drop');
      return TRAITS[t].name;
    }
    return '';
  }
  private get key() { return 'cratefall.living.v2' + (this.game.state.xpBoost > 1 ? '.boost' : ''); }
  private forget() { try { localStorage.removeItem(this.key); } catch { /* storage unavailable */ } }

  // ------------------------------------------------------------------ save / restore
  private persist() {
    const e = this.ev;
    if (!e || (e.phase !== 'guarded' && e.phase !== 'clear' && e.phase !== 'opening' && e.phase !== 'revealing')) return;
    const d: SavedDrop = { serial: e.serial, first: e.first, defeated: e.defeated, due: e.phase === 'revealing', opened: this.game.state.flag('evt_cratefall'),
      world: this.game.state.world, x: e.x, z: e.z, band: e.band.id, level: e.level, variant: e.variant, left: e.left, killed: e.killed, guardN: e.guardN, trap: e.trapArmed, at: Date.now() };
    try { localStorage.setItem(this.key, JSON.stringify(d)); } catch { /* storage unavailable */ }
  }
  private restore() {
    let d: SavedDrop | null = null;
    try { const raw = localStorage.getItem(this.key); d = raw ? JSON.parse(raw) : null; } catch { d = null; }
    // a drop survives a reload, not an afternoon away; and a drop left by another save (a fresh start
    // keeps local storage) is not shown to a player the cratefall has not been introduced to yet
    if (!eventsOpen(this.game)) { this.forget(); return; }
    // A committed release outlives the ordinary reclaim window. Compare the
    // receipt to the saved counter before retrying (including level-up saves).
    if (!d || !this.cf || !Number.isFinite(d.at) || !Number.isFinite(d.left) ||
        (!d.due && (Date.now() - d.at > 15 * 60 * 1000 || d.left <= 0)) ||
        (d.opened !== undefined && d.opened !== this.game.state.flag('evt_cratefall')) ||
        !Object.hasOwn(LIGHT, d.variant) || !Number.isInteger(d.guardN) || d.guardN < 1 || d.guardN > 5 ||
        !Number.isInteger(d.killed) || d.killed < 0 || d.killed > d.guardN || (d.due && d.killed !== d.guardN)) {
      this.forget(); return;
    }
    const band = bandAt(d.x, d.z);
    if (!band || band.id !== d.band || d.world !== this.game.state.world || !Number.isInteger(d.level) ||
        d.level < band.lo || d.level > band.hi) { this.forget(); return; }
    const id = this.cf.placeLanded(d.x, d.z, d.due ? PAY + REMAINS + 2 : d.left + 5);
    if (id < 0) return;
    const y = this.game.terrain.h(d.x, d.z);
    const phase = d.due ? 'revealing' : d.killed >= d.guardN ? 'clear' : 'guarded';
    let mask = (d.defeated ?? 0) & ((1 << d.guardN) - 1);
    if (mask.toString(2).split('1').length - 1 !== d.killed) mask = (1 << d.killed) - 1;
    const serial = typeof d.serial === 'string' && d.serial ? d.serial : newSerial();
    this.ev = { id, serial, x: d.x, y, z: d.z, band, level: d.level, variant: d.variant, phase, eta: 0, left: d.left,
      defeated: mask, guards: [], guardN: d.guardN, killed: d.killed, spawned: false, chan: d.due ? 1 : 0,
      trapArmed: d.trap, endT: 0, t0: this.game.time, first: !!d.first };
    this.stage.land(this.ev, this.cf.takeVisual(id), true);
    if (serial !== d.serial) this.persist();
    this.poi.x = d.x; this.poi.z = d.z;
    this.poi.label = d.variant === 'gold' ? 'Gold Supply Drop' : 'Supply Drop';
    this.beamM.uniforms.uColor.value.setHex(LIGHT[d.variant]);
    this.introShown = true;
    this.boltT = 2.5;
    this.count = 1;
  }

  // ------------------------------------------------------------------ per frame
  update(dt: number, rdt: number) {
    const g = this.game, cf = this.cf;
    noteLeftTown(g);
    if (!cf) return;
    this.hurryNext(dt, cf);
    // an announcement held back by a conversation or a cutscene plays once the screen is free; the first
    // cratefall then says what it is (in the tip lane, when it has room)
    if (!this.announced && !screenBusy(g)) this.announce();
    if (this.announced && !this.introShown && this.ev && !screenBusy(g) && !this.busy()) {
      if (this.ev.phase !== 'inbound') this.introShown = true;
      else if (g.hud.tip({ title: 'Cratefall', text: 'A supply crate is falling where the beam stands. Beat its guards, then open it before the freighter takes it back.', secs: 8 })) this.introShown = true;
    }
    // a pass has started: is its aimed crate our event?
    const passing = cf.nextPassIn() === 0;
    if (passing && this.aimPt) {
      const a = this.aimPt;
      let best: CrateDrop | null = null, bd = 1e9;
      for (const d of cf.schedule()) { const dd = Math.hypot(d.x - a.x, d.z - a.z); if (dd < bd) { bd = dd; best = d; } }
      if (best && bd < 80 && bandAt(a.x, a.z)?.id === best.band) this.begin(best);
      this.aimPt = null;
    }
    const e = this.ev;
    if (e) this.stage.draw(e, dt, this.hidden);
    const showBeam = !!e && !g.interior && !this.hidden && e.phase !== 'opened' && e.phase !== 'expired' && e.phase !== 'revealing';
    this.beam.visible = this.core.visible = showBeam;
    this.drawCard(e);
    this.drawChannel(e);
    if (!e) return;
    if (g.interior) {
      if (e.phase === 'opening') this.cancelChannel('Opening interrupted');
      this.trapTele = null;
      return;
    }
    if (e.phase === 'revealing') {
      if (!g.started || screenBusy(g)) { cf.setLife(e.id, REMAINS + PAY); return; }
      this.reveal(e, dt);
      return;
    }
    const p = g.player.pos, dist = Math.hypot(p.x - e.x, p.z - e.z);
    // ---- the beam: kept a few pixels wide however far off
    if (showBeam) {
      const cam = g.camera.position, cd = Math.hypot(cam.x - e.x, cam.z - e.z);
      const land = e.phase === 'inbound' ? clamp(1 - e.eta / 40, 0.25, 1) : 1;
      const w = clamp(cd * 0.0045, 0.9, 3.4), H = 260;
      this.beam.position.set(e.x, e.y, e.z); this.core.position.set(e.x, e.y, e.z);
      this.beam.scale.set(w * 1.5, H, w * 1.5); this.core.scale.set(w * 0.4, H * 0.92, w * 0.4);
      const near = clamp((cd - 7) / 24, .035, 1);
      const k = land * near * (0.85 + 0.15 * Math.sin(g.time * 3.1)) * (1 + 0.6 * g.env.nightAmt);
      this.beamM.uniforms.uK.value = k * 0.75; this.coreM.uniforms.uK.value = k * 1.1;
      this.beamM.uniforms.uTime.value = this.coreM.uniforms.uTime.value = g.time;
    }
    if (e.phase === 'inbound') {
      e.eta -= dt;
      if (e.eta < 4 && dist < 55 && (this.ringT -= dt) <= 0) {
        this.ringT = .69;
        g.fx.ring(_v.set(e.x, e.y + .15, e.z), 1.8 + Math.max(0, e.eta), LIGHT[e.variant], .74, 2);
      }
      return;
    }
    // ---- over: let the card and the chat wind down, then let go of it
    if (e.phase === 'opened' || e.phase === 'expired') { e.endT += dt; if (e.endT > 20) this.ev = null; return; }
    // ---- landed: reclaim clock (it holds while the player is fighting over it)
    const engaged = dist < 30 && (e.guards.some(m => m.alive && m.aggro && m.state !== 'return' && m.state !== 'idle') || e.phase === 'opening' || !!this.trapTele);
    if (!engaged && !screenBusy(g) && playing(g)) e.left -= dt;
    if (e.left <= 0) { this.expire(); return; }
    if ((this.saveT -= rdt) <= 0) { this.saveT = 2; cf.setLife(e.id, e.left + 5); this.persist(); }
    // ground ring every so often, a pulse you can find in tall grass
    if ((this.ringT -= dt) <= 0 && dist < 120 && dist > 10) { this.ringT = 2.2; g.fx.ring(_v.set(e.x, e.y + 0.12, e.z), 4.5, LIGHT[e.variant], 0.9, 1.5); }
    // ---- guards come when the player does, and go when they leave without a fight
    if (e.phase === 'guarded') {
      // The mob system can discard an entire outdoor roster on travel.
      for (let i = e.guards.length - 1; i >= 0; i--) if (!e.guards[i].alive) e.guards.splice(i, 1);
      e.spawned = e.guards.length === this.guardsLeft();
      if (e.guards.length && dist > GUARD_OUT) this.clearGuards();
      if (e.killed < e.guardN && !e.spawned && dist < GUARD_IN && !this.busy()) this.spawnGuards();
      // A hit extends a camp leash. A sentry on this detail must hold its post even under fire.
      for (const m of e.guards) {
        if (!m.alive || Math.hypot(m.pos.x - e.x, m.pos.z - e.z) < 16) continue;
        if (m.state === 'chase') { m.aggro = false; m.mending = true; }
      }
      if (e.killed >= e.guardN) {
        e.phase = 'clear';
        this.persist();
        g.hud.toast(e.trapArmed ? 'Wired lid · roll out after use' : 'Guards down · approach the drop', e.trapArmed ? 'warn' : 'good');
        g.sfx('quest_progress');
        this.on.emit('clear', e);
      }
    }
    this.chanAt.set(e.x, e.y + 0.6, e.z);
    // ---- the channel
    if (e.phase === 'opening') {
      const pl = g.player, moved = pl.pos.distanceToSquared(this.pryFrom) > .64 || dist > 3.8;
      const stick = Math.hypot(g.input.moveX, g.input.moveY) > 0.35;
      if (!playing(g)) this.cancelChannel('Interrupted');
      else if (g.combat.lastHurt.t !== this.lastHit || g.state.d.hp < this.chanHp - 0.5) this.cancelChannel('Interrupted by damage');
      else if (stick || moved || g.combat.busy) this.cancelChannel('Opening interrupted');
      else {
        pl.faceYaw = Math.atan2(e.x - pl.pos.x, e.z - pl.pos.z);
        if (!g.combat.busy) { pl.action = 'interact'; pl.actionT = (e.chan * 3) % 1; }
        const prev = e.chan;
        e.chan += dt / (e.variant === 'gold' ? GOLD_CHANNEL : CHANNEL);
        if (Math.random() < dt * 8) g.fx.emit(_v.set(e.x, e.y + 2.3, e.z), { count: 2, speed: [0.5, 2.5], up: 2, life: [0.3, 0.6], size: [0.05, 0.1], color: 0xffc46a, glow: 4, gravity: 6, sprite: SP.STREAK, stretch: 0.05 });
        for (const stop of [.27, .61, .93]) if (prev < stop && e.chan >= stop) {
          g.haptic(10);
          g.sfx('lever', { vol: .6, pitch: .82 + stop * .46 });
        }
        if (e.chan >= 1) this.release(e);
      }
    }
    // ---- the booby trap
    if (this.trapTele) {
      this.trapTele.t -= rdt;
      if (this.trapTele.t <= 0) {
        const t = this.trapTele; this.trapTele = null;
        _v.set(t.x, e.y + 0.8, t.z);
        g.fx.explosion(_v, 1.6, 0xff7a2a); g.sfx('explosion', { pos: _v }); g.cameraRig.shake(0.4);
        const d = Math.hypot(p.x - t.x, p.z - t.z);
        e.trapArmed = false;
        this.holdForClaim(e, RETURN_WINDOW);
        this.persist();
        if (d < 5 && playing(g) && !g.player.rolling) g.combat.hurtPlayer(g.state.maxHp * .2, _v, 7, null, false, 'Wired lid', 'Roll outside the red ring');
      }
    }
    // The blue ring follows nobody once cast. Draw a guard onto it and roll clear.
    if (e.variant === 'storm' && e.phase === 'guarded' && dist < 16 && playing(g) && !this.busy() && e.guards.some(m => m.aggro && m.alive)) {
      this.boltT -= dt;
      if (this.boltT <= 0) {
        this.boltT = 5.4;
        const x = p.x, z = p.z, y = g.terrain.h(x, z);
        g.fx.telegraph({ shape: 0, x, y, z, radius: 3, inner: 0, dur: 1.3, color: LIGHT.storm });
        g.sfx('enemy_attack_tell', { pitch: 1.35, vol: .7 });
        g.mobs.after(1.3, null, () => {
          if (this.ev !== e || e.phase !== 'guarded' || this.busy() || !playing(g)) return;
          _v.set(x, y + 40, z); _v2.set(x, y, z);
          g.fx.beam(_v, _v2, 0xcfe8ff, .5, .2, 2.4, 6);
          g.fx.flash(_v2, 0xcfe8ff, 7, 12, .25);
          g.sfx('thunder', { vol: .75, pos: _v2 });
          if (Math.hypot(p.x - x, p.z - z) < 3 && !g.player.rolling) {
            g.combat.hurtPlayer(g.state.maxHp * .12, _v2, 4, null, false, 'Storm drop', 'Roll out of the blue ring');
          }
          for (const m of e.guards) if (m.alive && Math.hypot(m.pos.x - x, m.pos.z - z) < 3 + m.radius) {
            m.interrupt(2.5);
            m.takeDot(m.maxHp * .36, LIGHT.storm);
          }
        });
      }
    }
  }

  /**
   * Out in the bands with nothing falling, the next pass comes within a few seconds rather than a whole period
   * later, so a player who crosses the wall meets a drop near them in their first minute or two out there, not
   * only the one that came down at the door while they were in town. A pause after each drop keeps the pace.
   */
  private hurryNext(dt: number, cf: Cratefall) {
    const g = this.game, p = g.player.pos, e = this.ev;
    const idle = !e || e.phase === 'opened' || e.phase === 'expired';
    if (g.interior || !bandAt(p.x, p.z) || !idle || !eventsOpen(g) || this.busy() || g.time - this.endedAt < BREATHER) { this.eastT = 0; return; }
    if ((this.eastT += dt) > 6) cf.hurry(15);
  }
  private eastT = 0;
  /** game time the last drop was opened or reclaimed */
  private endedAt = -1e9;

  private claimHint(e: CrateEvent, distance: number) {
    if (e.trapArmed) return 'Wired lid';
    if (this.game.interact.current?.id === 'cratefall_open') return this.game.combat.busy ? 'Finish your move' : 'Ready to open';
    return distance < 10 ? 'Move closer' : 'Guards down';
  }

  private drawCard(e: CrateEvent | null) {
    this.focusGuard = null;
    this.localObjective = false;
    // the card is overworld news: not before the drop is announced, and not in the vault, the gauntlet or the arena
    const g = this.game, show = !!e && this.announced && !this.busy() && e.phase !== 'revealing' && e.phase !== 'opened' && e.phase !== 'expired';
    if (!show) { if (this.cardSig) { this.cardSig = ''; this.card.classList.remove('on'); } return; }
    const p = g.player.pos, direct = Math.hypot(p.x - e.x, p.z - e.z);
    // Once inside the clearing the box itself blocks a sweep to its centre.
    // Point at it directly instead of continually routing around its collider.
    if (direct < 10) {
      this.routeHop = { x: e.x, z: e.z, left: direct, label: '', gate: false };
      this.nextRouteAt = 0;
    } else if (!this.routeHop || e !== this.routeEvent || g.time >= this.nextRouteAt) {
      this.routeEvent = e;
      this.nextRouteAt = g.time + .5;
      this.routeHop = this.cardRoute.next(e.x, e.z);
    }
    this.localObjective = direct < 18 && (e.phase === 'guarded' || e.phase === 'clear' || e.phase === 'opening');
    const guard = this.focusGuard = this.localObjective && e.phase === 'guarded' && !this.trapTele
      ? supplyGuard(e.guards, p, g.combat.target) : null;
    const hop = guard?.pos ?? this.routeHop, dx = hop.x - p.x, dz = hop.z - p.z;
    const d = Math.round(guard ? Math.hypot(dx, dz) : this.routeHop.left);
    // the arrow points the way on screen: the camera looks along -(sin yaw, cos yaw)
    const cy = g.cameraRig.yaw + Math.PI, rel = Math.atan2(dx, dz) - cy;
    const t = e!.phase === 'inbound' ? Math.max(0, Math.ceil(e!.eta)) : Math.max(0, Math.ceil(e!.left));
    const mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
    const left = this.guardsLeft();
    const what = guard ? (left === 1 ? 'Last guard' : `${left} guards left`) :
      this.trapTele ? 'Roll clear!' : e!.phase === 'inbound' ? 'Landing' : e!.phase === 'guarded' ? (e!.spawned ? `Guarded · ${left} left` : 'Guarded') : e!.phase === 'opening' ? 'Opening' : this.claimHint(e!, direct);
    const tag = e!.variant === 'gold' ? 'Gold drop' : e!.variant === 'trapped' ? 'Supply drop' : e!.variant === 'storm' ? 'Storm drop' : 'Supply drop';
    const storm = guard && e.variant === 'storm';
    const sig = `${tag}|${what}|${mm}:${ss}|${d}|${Math.round(rel * 8)}|${!!storm}`;
    if (sig === this.cardSig) return;
    const fresh = !this.cardSig;
    this.cardSig = sig;
    // `near`: the player is at the drop, so the line stays up through its fight (the HUD hides it in any other)
    this.card.className = 'lz-evcard on' + (e!.variant === 'gold' ? ' gold' : '') + (e!.phase === 'clear' ? ' ready' : '') + (fresh ? ' pop' : '') + (d < 45 ? ' near' : '');
    this.card.innerHTML = `<div class="lz-ev-h">${icon('star', 13, 2.4)}<b>${e!.variant === 'storm' || e!.variant === 'gold' ? tag : 'CRATEFALL'}</b><span>${mm}:${ss}</span></div>`
      + `<div class="lz-ev-r"><i style="transform:rotate(${(rel * 180 / Math.PI).toFixed(0)}deg)">${icon('dash', 12, 2.6)}</i>${d} m · ${what}</div>`
      + (storm ? '<div class="lz-ev-lure">Lure guards into blue rings</div>' : `<div class="lz-ev-s">${tag} · ${e!.band.name}</div>`);
  }
  private drawChannel(e: CrateEvent | null) {
    const on = !!e && e.phase === 'opening';
    this.chanEl.classList.toggle('on', on);
    if (!on) return;
    this.chanFill.style.transform = `scaleX(${clamp(e!.chan, 0, 1).toFixed(3)})`;
    const txt = e!.chan < .32 ? 'Unhooking clasps' : e!.chan < .67 ? 'Drawing bolts' : 'Breaking the seal';
    if (this.chanText.textContent !== txt) this.chanText.textContent = txt;
  }
  private plates() {
    const g = this.game, e = this.ev;
    if (!e || g.interior || e.phase === 'opening' || e.phase === 'revealing' || e.phase === 'inbound' || e.phase === 'opened' || e.phase === 'expired') return;
    const p = g.player.pos, d = Math.hypot(p.x - e.x, p.z - e.z);
    if (d > 60 || this.focusGuard) return;
    const name = e.variant === 'gold' ? 'Gold Supply Drop' : 'Supply Drop';
    const title = this.trapTele ? 'Roll clear!' : e.phase === 'guarded'
      ? e.variant === 'storm' ? 'Lure guards into blue rings' : `Guarded · ${this.guardsLeft()} left`
      : this.claimHint(e, d);
    g.hud.plate('lz-drop', _v.set(e.x, e.y + 3.2, e.z), { name, title, cls: 'npc lz-drop', mark: e.phase === 'clear' ? 'y' : '', markText: '!' });
  }
}
