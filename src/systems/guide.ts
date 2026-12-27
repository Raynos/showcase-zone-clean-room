import * as THREE from 'three';
import { ELITE_SPAWN_ROOM, ELITES, ENEMIES } from '../data/enemies';
import { FIELD_QUESTS } from '../data/quests-field';
import { RELIEF, type QuestDef } from '../data/quests';
import { retryApproach } from '../world/spots';
import type { Mob } from './mobs';
import type { Game, System } from '../game';
import { el } from '../ui/hud';
import { recenterKey } from '../ui/bindings';
import { currentPin } from '../ui/atlasDrop';
import { BEACONS, TITAN_YARD } from '../world/east';
import { rockWalk } from '../world/west/rock';
import { RANGE_RING } from '../data/range';
import { BANDS, GAUNTLET, PADS, TOWN, VAULT_PORTAL } from '../world/layout';
import { Router, WalkingRoute, type RoutePoint } from './route';
import { RouteMarks } from './route-marks';
import { bearing, gateRule, huntCamp, locksRoute, lookoutRoute, markerRange, navigation, roadBend, routeLook, scanPost, trail, vaultRoute, workingsRoute, type Destination } from './navigation';
import { fieldSave } from './objectives/save';

/** A waypoint; `r` marks an area rather than a point (the map can ring it); `via` is walked to first (a door's mouth). */
export type Target = Destination & { recovery?: boolean; approach?: boolean };
/** Other systems' answers for objective keys this file does not know (the field runner's `flag:fq:` keys). */
export const GUIDE_TARGETS: Array<(key: string) => Target | null> = [];
/** People the waypoint points at when nothing is tracked and they have work (field outposts add theirs). */
export const GUIDE_GIVERS: string[] = ['quest1', 'quest2', 'quest3', 'stable'];
/** Where to point when no job is in hand, before the givers: things offered in the world (after hours' starters). */
export const GUIDE_IDLE: Array<() => Target | null> = [];
/** Interior-specific targets. The Vault uses its ordered route between these targets. */
export const GUIDE_INTERIOR: Record<string, () => Target | null> = {};
const _v = new THREE.Vector3();

/**
 * Objective waypoint: a diamond pinned to wherever the tracked quest wants you next (or to the
 * nearest person offering work), sliding to the screen edge as an arrow when it is out of view.
 */
export class Guide implements System {
  private mark: HTMLElement; private arrow: HTMLElement; private dist: HTMLElement;
  /** the distance's width as last written (px), to keep it inside the band */
  private distW = 80; private distH = 14; private docked = false;
  private target: Target | null = null; private refreshT = 0;
  /** the objective itself; `target` is where to walk now (the near side of a gate when a wall or ridge is in the way) */
  private goal: Target | null = null; private router: WalkingRoute;
  private turns: RouteMarks;
  /** Named machines keep their live slot. A patrol fighter has an
   * unnamed post and yields to the camp as soon as it disengages. */
  private post?: { mob: Mob | null; def: RoutePoint & { id?: string } };
  private liveId?: number;
  private vacant?: Game['mobs']['elites'][number];
  private steps: RoutePoint[] = [];
  private lookout = -1;
  private side = 1;
  private viaGate = '';
  private gates: Router;
  private npc = '';
  /** the objective on the maps (ui/map.ts): `r` rings an area, `moving` says it walks (an escort) */
  private poi = { id: 'quest_target', x: 0, z: 0, icon: 'star', label: 'Objective', color: '#ffcf3a', big: true, r: 0, moving: false, show: () => !!this.goal };
  private movedT = 0;
  constructor(private game: Game) {
    const css = document.createElement('style');
    css.textContent = `
    .gmark { position: absolute; left: 0; top: 0; width: 0; height: 0; opacity: 0; transition: opacity .3s; pointer-events: none; }
    .gmark.on { opacity: 1; }
    .gmark.speaker, .gmark.dock, .gmark:not(.on) { transition: none; }
    .gmark.reverse.dock { background: linear-gradient(90deg,#402b12,#1d1d17eb 70%,transparent); }
    .gmark.reverse.dock b { color: #ffdf8e; }
    .gmark i { position: absolute; left: -9px; top: -9px; width: 18px; height: 18px; transform: rotate(45deg); background: #ffcf3a; border: 2px solid #15171a; box-shadow: 0 0 10px #ffcf3a99, inset 0 0 0 2px #fff6; border-radius: 3px; }
    .gmark u { position: absolute; left: -7px; top: -30px; width: 0; height: 0; border-left: 7px solid transparent; border-right: 7px solid transparent; border-bottom: 11px solid #ffcf3a; transform-origin: 7px 30px; filter: drop-shadow(0 1px 1px #000); display: none; }
    .gmark.edge u { display: block; }
    .gmark.dock { order: -1; position: relative; flex: 0 0 21px; width: 100%; height: 21px; margin-bottom: 2px; background: linear-gradient(90deg,#181712ed,#19191182 78%,transparent); border-radius: 3px; }
    .gmark.dock i { display: none; }
    .gmark.dock u { display: block; left: 5px; top: 5px; border-left-width: 6px; border-right-width: 6px; border-bottom-width: 11px; transform-origin: 6px 5.5px; }
    .gmark.dock b { left: 23px; right: 0; translate: none; top: 0; line-height: 21px; width: auto; max-width: none; white-space: nowrap; text-align: left; overflow: hidden; text-overflow: ellipsis; }
    .gmark b { position: absolute; left: 0; translate: -50% 0; top: 13px; width: max-content; max-width: min(215px,58vw); white-space: pre-line; text-wrap: balance; text-align: center; font-size: 11px; font-weight: 800; letter-spacing: .06em; color: #ffe9a8; text-shadow: 0 1px 2px #000, 0 0 4px #000; }
    .gmark.hl b { left: -9px; translate: none; text-align: left; }
    .gmark.hr b { left: auto; right: -9px; translate: none; text-align: right; }`;
    document.head.appendChild(css);
    this.mark = el('div', 'gmark', '<u></u><i></i><b></b>');
    this.arrow = this.mark.children[0] as HTMLElement; this.dist = this.mark.children[2] as HTMLElement;
    game.hud.hud.appendChild(this.mark);
    game.hud.drawWaypoint = occupied => this.present(occupied);
    game.pois.push(this.poi);
    this.router = new WalkingRoute(game);
    this.turns = new RouteMarks(game, this.router);
    navigation(game).showTurn = still => this.turns.show(still);
    this.gates = new Router(k => game.state.flag(k), () => game.state.d.level);
    navigation(game).refresh = () => { this.refreshT = 0; };
    game.state.events.on('questUpdate', () => { this.refreshT = 0; });
    game.state.events.on('respawn', () => { this.refreshT = 0; });
    game.state.events.on('interact', ({ id }) => { if (id === 'vault_retry' || id === 'arena_chest') this.refreshT = 0; });
    game.addSystem(this);
  }

  private vaultSteps(): Target[] {
    const local = GUIDE_INTERIOR.vault?.();
    return local ? [local] : vaultRoute(this.game);
  }

  /** Through the gates: the Blast Wall, the town walls and the band ridges are only crossed at their gates. */
  private route(goal: Target | null): Target | null {
    this.viaGate = '';
    const g = this.game, p = g.player.pos;
    const nav = navigation(g);
    if (!goal) { nav.trail = null; return null; }
    const publish = (next: Target, steps: Array<{x:number; z:number; y?:number; lock?:string}>) => {
      if (this.post) this.steps = steps;
      nav.trail = trail(g, goal, next, steps);
      return next;
    };
    if (g.interior) {
      const steps = g.interior === 'vault' ? this.vaultSteps()
        : g.interior === 'workings' ? workingsRoute(g, goal)
        : g.interior === 'locks' ? locksRoute(g, goal) : [goal];
      return publish(steps[0] ?? goal, steps);
    }
    const walk = rockWalk();
    if (Math.hypot(goal.x - walk.deck.x, goal.z - walk.deck.z) < 2.8 && walk.stations.length) {
      const { onWalk, steps } = lookoutRoute(p, walk);
      if (onWalk) return publish(steps[0], steps);
      const entry = steps[0], hop = this.router.next(entry.x, entry.z);
      if (hop.gate) this.viaGate = hop.lock ? gateRule(hop.lock) : hop.label;
      const lead = hop.path?.slice(0,-1) ?? [];
      return publish(lead.length ? hop : { ...entry, label: 'Trailhead' }, [...lead, ...steps]);
    }
    // A staged door is still reached via the walked path, never through a wall.
    const via = goal.via && Math.hypot(goal.via.x - p.x, goal.via.z - p.z) > 1.6 ? goal.via : null;
    const end = via || goal;
    // The ordinary ground search cannot see the elevated switchbacks.
    // Join the gate route at the bottom, retaining the final pin and locks.
    if (Math.hypot(p.x - walk.deck.x, p.z - walk.deck.z) < 54) {
      const { steps } = lookoutRoute(p, walk, true);
      const exit = steps.at(-1);
      if (exit) {
        const hop = this.gates.nextHop(exit.x, exit.z, end.x, end.z);
        const tail = hop.path ?? [end];
        if (via) tail.push(goal);
        else tail[tail.length - 1] = goal;
        return publish(steps[0], [...steps, ...tail]);
      }
    }
    const turn = roadBend(p, end, this.gates);
    if (turn) {
      const lead = this.router.next(turn.bend.x, turn.bend.z);
      this.viaGate = turn.gate;
      const steps = [...(lead.path ?? [turn.bend]), ...turn.tail];
      if (via) steps.push(goal);
      else steps[steps.length - 1] = goal;
      return publish({ x: lead.x, z: lead.z, label: 'Path' }, steps);
    }
    const hop = this.router.next(end.x, end.z);
    if (hop.gate) this.viaGate = hop.lock ? gateRule(hop.lock) : hop.label;
    const steps = hop.path ?? [end];
    if (via) steps.push(goal);
    else steps[steps.length - 1] = goal;
    if (!hop.gate && !hop.detour) return publish(via ? { ...via, label: 'Doorway' } : goal, steps);
    return publish({ x: hop.x, z: hop.z, label: hop.label }, steps);
  }

  private npcPos(id: string): Target | null {
    const n = this.game.town?.npcs?.find((s: any) => s.id === id);
    return n ? { x: n.x, z: n.z, y: this.game.terrain.h(n.x, n.z) + 2.3, label: this.game.npcName(id) } : null;
  }
  /** A map pin can target the yard before its door opens. Stop outside
   * the seal until the road is released, then line up with the entrance. */
  private titanLift(): Target {
    const g = this.game, { x, z, yaw, side } = TITAN_YARD;
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    const mouth = { x: x + sx * (side / 2 + 4), z: z + sz * (side / 2 + 4) };
    if (!g.state.flag('shift_road')) return { ...mouth, label: gateRule('titan'), lock: 'titan' };
    const dx = g.player.pos.x - x, dz = g.player.pos.z - z;
    const lateral = Math.abs(dx * sz - dz * sx), depth = dx * sx + dz * sz;
    const inside = lateral < side / 2 && Math.abs(depth) < side / 2;
    const aligned = lateral < 2.3 && depth > side / 2 - 1 && depth < side / 2 + 6;
    return { x: x - sx * 3, z: z - sz * 3, label: 'Titan Works lift', via: inside || aligned ? undefined : mouth };
  }
  private forObjective(key: string, district?: number): Target | null {
    if (key === 'flag:fq:b1_holes:0') {
      const scan = FIELD_QUESTS.find(q => q.id === 'b1_holes')?.steps[0];
      if (scan?.t === 'scan' && scan.lookouts) {
        const p = this.game.player.pos, done = fieldSave(this.game).pts['b1_holes:0'] ?? [];
        const i = this.lookout = scanPost(p, scan.lookouts, done, this.lookout);
        if (i < 0) return null;
        const [x,z] = scan.lookouts[i], [nx,nz] = scan.pts[i];
        const aim = Math.hypot(p.x-x,p.z-z) < 6 ? {x:nx, z:nz} : undefined;
        return { x, z, label: 'Nest lookout', r: 4, aim };
      }
    }
    for (const f of GUIDE_TARGETS) {
      const t = f(key);
      if (!t) continue;
      if (key === 'flag:shift_trail') return { ...t, plate: 'courier' };
      if (key === 'flag:shift_stack') return { ...t, plate: 'shift_stack' };
      return t;
    }
    const [type, a] = key.split(':');
    const g = this.game;
    if (type === 'kill') {
      if (a === 'warden') return { x: VAULT_PORTAL.x, z: VAULT_PORTAL.z, label: 'Training Vault' };
      if (a === 'titan') return this.titanLift();
      if (a === 'dummy') return { x: RANGE_RING.x, z: RANGE_RING.z, label: 'Dummy ring', r: 6 };
      const e = ELITES.find((x) => x.id === a);
      if (e) return { x: e.x, z: e.z, label: e.name };
      return huntCamp(g, this.gates, a === 'any' ? null : a, key.endsWith(':night'), district, this.goal);
    }
    if (type === 'collect') {
      // head for the nearest camp of the first robot kind that drops it
      const kind = (Object.keys(ENEMIES) as Array<keyof typeof ENEMIES>).find((k) => !ENEMIES[k].boss && ENEMIES[k].salvage.some((sv) => sv[0] === a));
      return kind ? huntCamp(g, this.gates, kind, false, district, this.goal) : null;
    }
    if (type === 'reach') {
      if (a === 'town') return { x: TOWN.plazaX, z: TOWN.plazaZ, label: 'Brasswick' };
      if (a === 'rock' || a === 'vista_rock') {
        const {x,z,h} = rockWalk().deck;
        return { x,z,y:h+2.2, label: 'Rock lookout' };
      }
      const b = /^b(\d)$/.exec(a);
      if (b) { const B = BANDS[+b[1] - 1]; return { x: (B.x0 + B.x1) / 2, z: (B.z0 + B.z1) / 2, label: B.name }; }
      return this.pad(a);
    }
    // a course's own start (its map marker), else the middle of its yard
    if (type === 'course') { const s = g.pois.find((x) => x.id === a); return s ? { x: s.x, z: s.z, label: s.label } : this.pad(a === 'riding' ? 'paddock' : a); }
    if (type === 'use' && a === 'beacon') {
      const p = g.player.pos; let best: Target | null = null, bd = 1e9;
      BEACONS.forEach((b, i) => { if (g.state.flag('beacon_' + i)) return; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = { x: b.x, z: b.z, label: b.name }; } });
      return best;
    }
    if (type === 'flag' && a === 'gauntlet_clear') {
      // a run under way: the court it wants you in, through the door's mouth (world/east.ts)
      const run = g.east?.runWay?.() as Target | null | undefined;
      if (run) return run;
      const s = g.interact.list.find((i) => i.id === 'gauntlet_start');
      return s ? { x: s.pos.x, z: s.pos.z, label: 'The Gauntlet' } : { x: GAUNTLET.courts[0].x, z: GAUNTLET.courts[0].z + GAUNTLET.size / 2 + 4, label: 'The Gauntlet' };
    }
    return null;
  }
  private pad(k: string): Target | null { const p = PADS[k]; return p ? { x: (p.x0 + p.x1) / 2, z: (p.z0 + p.z1) / 2, label: p.name ?? '' } : null; }
  private forQuest(q: QuestDef): Target | null {
    const qs = this.game.quests, prog = qs.progress(q);
    if (qs.status(q.id) === 'ready') return this.npcPos(q.turnIn ?? q.giver);
    for (let i = 0; i < q.objectives.length; i++) if (prog[i] < q.objectives[i].n) {
      const o = q.objectives[i], t = this.forObjective(o.on, q.patrolBand);
      // Resolve the story step first. Gatecrasher supplies its own label,
      // and the wedge keeps the map until the last hammer stroke lands.
      if (t && !t.mapOnly && o.on.startsWith('kill:')) {
        const id = o.on.slice(5);
        const slot = this.game.mobs.elites.find(s => s.def.id === id);
        if (slot) {
          // After loading on a vacant post the machine can't enter until
          // we give it space. Keep pointing out through the half-second
          // camp scan and rig queue, then follow the actual opponent.
          if (RELIEF[q.id] === id && !slot.mob) {
            const p = this.game.player.pos, road = retryApproach(slot.def);
            const d = Math.hypot(p.x-slot.def.x,p.z-slot.def.z);
            const seen = this.vacant === slot;
            if (road && (d <= ELITE_SPAWN_ROOM || (seen && this.goal?.approach && d < 28))) {
              // Give a queued spawn one refresh before changing direction.
              this.vacant = slot;
              if (seen) return { x:road.x, z:road.z, label:'Step back · ' + slot.def.name, r:2, approach:true };
            } else this.vacant = undefined;
          } else this.vacant = undefined;
          this.post = slot;
          return { ...t };
        }
        if (q.id === 'q_welcome' || q.patrolBand) {
          // A patrol target can leave its post by an entire screen. Keep
          // following the selected guard through a pack, then the same
          // fighter until somebody else becomes the explicit target.
          const guard = this.guard(id, q.patrolBand ?? 1);
          if (guard) {
            this.post = { mob:guard, def:t };
            return { ...t, label:t.label || o.text };
          }
        }
      }
      if (t) return t.label ? t : { ...t, label: o.text };
    }
    return null;
  }
  private pick(): Target | null {
    this.post = undefined;
    const g = this.game, qs = g.quests;
    if (g.interior === 'arena' && g.state.flag('titan_dead')) {
      // The box lands where the Titan fell. The player may go straight
      // to the lift instead. Use the real underground interaction heights.
      for (const id of ['arena_chest','arena_exit']) {
        const a = g.interact.list.find(i => i.id === id && (!i.enabled || i.enabled()));
        if (a) return { x:a.pos.x, y:a.pos.y+1.2, z:a.pos.z, label:id === 'arena_chest' ? 'Strongbox' : 'Way out', plate:id };
      }
      return null;
    }
    const n = navigation(g);
    if (g.interior) {
      n.pin = null;
      return g.interior === 'vault' ? this.vaultSteps().at(-1) ?? null : GUIDE_INTERIOR[g.interior]?.() ?? null;
    }
    n.pin = currentPin(g, n.pin);
    if (n.pin) {
      const target = Math.hypot(n.pin.x - TITAN_YARD.x, n.pin.z - TITAN_YARD.z) < 2.2 ? this.titanLift() : n.pin;
      if (target.lock || Math.hypot(g.player.pos.x - target.x, g.player.pos.z - target.z) > 2.2) return target;
      g.hud.toast(n.pin.label, 'good', 'Reached waypoint');
      n.pin = null;
    }
    for (const q of qs.active()) { const t = this.forQuest(q); if (t) return t; }
    // First Day starts without a tracked job. Paying out clears the
    // tracker again, even though Tally has just given a destination.
    // Let Route follow these introductions, behind any player choice.
    const gate = qs.status('q_gatecrasher');
    const speaker = qs.status('q_welcome') === 'available' ? 'quest1' :
      qs.status('q_411') === 'available' ? 'quest_b1' :
      gate === 'available' || gate === 'low' ? 'quest1' : null;
    const next = speaker && this.npcPos(speaker);
    if (next) return { ...next, handoff:true };
    for (const f of GUIDE_IDLE) { const t = f(); if (t) return t; }
    // nothing tracked: point at the nearest person with work on offer
    const p = g.player.pos; let best: Target | null = null, bd = 1e9;
    for (const id of GUIDE_GIVERS) {
      const m = qs.marker(id);
      if (m !== 'y' && m !== 't') continue;
      const t = this.npcPos(id); if (!t) continue;
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  private guard(kind: string, district: number) {
    const g = this.game;
    if (!g.mobs.outdoor || g.mobs.sealed || g.player.dead || g.travelling) return;
    let best: Mob | undefined, score = Infinity;
    const p = g.player.pos;
    for (const m of g.mobs.list) {
      if (!m.aggro || !m.alive || m.kind !== kind || m.camp?.def.band !== district ||
          m.elite || m.floor !== null || m.fakeDead || !m.targetable || !m.rig.root.visible ||
          m.state === 'spawn' || m.state === 'return') continue;
      const distance = Math.hypot(p.x-m.pos.x, p.z-m.pos.z);
      if (distance > (m.id === this.liveId ? 40 : 34)) continue;
      if (g.combat.target === m) return m;
      const weight = m.id === this.liveId ? 0 : distance;
      if (weight < score) { best = m; score = weight; }
    }
    return best;
  }

  /** Stay inside nameplate range. The same visible machine can run back
   * out past the pickup radius without losing the bearing as aggro drops. */
  private nearbyFighter() {
    const g = this.game, m = this.post?.mob;
    if (!m?.alive || !m.targetable || m.fakeDead || m.state === 'spawn' || !m.rig.root.visible ||
        m.floor !== null || m.elite?.id !== this.post?.def.id ||
        (!m.elite && (!m.aggro || m.state === 'return')) ||
        g.player.dead || g.travelling || !g.mobs.outdoor || g.mobs.sealed) return;
    const p = g.player.pos;
    if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) <= (this.liveId === m.id ? 40 : 34)) return m;
  }

  update(_dt: number, rdt: number) {
    const g = this.game;
    this.turns.update(rdt);
    this.refreshT -= rdt;
    const refresh = this.refreshT <= 0 || !!(this.post && g.interior) || !!this.vacant?.mob;
    if (!refresh && !this.post) return;
    if (refresh) {
      this.refreshT = 0.25;
      this.goal = this.pick();
      if (!this.goal?.approach && this.post !== this.vacant) this.vacant = undefined;
    }
    const goal = this.goal, live = this.nearbyFighter();
    const changed = this.liveId !== live?.id;
    this.liveId = live?.id;
    navigation(g).fighter = !!live;
    if (goal && this.post) {
      const at = live?.pos ?? this.post.def;
      if (!refresh && !changed && goal.x === at.x && goal.z === at.z) return;
      goal.x = at.x; goal.z = at.z;
    }
    if (refresh || changed) {
      this.target = this.route(goal);
      this.npc = '';
      if (!goal) return;
      if (!g.interior && !this.post) this.npc = g.town?.npcs?.find((n: { x: number; z: number; id: string }) => Math.hypot(n.x-goal.x,n.z-goal.z) < 1.25)?.id ?? '';
      if (!this.post && !g.interior && !navigation(g).pin) {
        const q = g.quests.tracked;
        if (q === 'q_welcome') {
          if (goal.plate === 'courier') this.turns.introduce('chase');
          else if (this.npc === 'quest_b1') this.turns.introduce('report');
        } else if (q === 'q_411') this.turns.introduce(this.npc === 'quest_b1' ? 'seals' : 'gallery');
        else if (goal.handoff && this.npc === 'quest1' && g.quests.status('q_411') === 'done')
          this.turns.introduce('home');
      }
      // A small shift usually means an escort. Live machines already
      // move each frame and must not ease from an old position on the map.
      const moved = Math.hypot(goal.x - this.poi.x, goal.z - this.poi.z);
      this.movedT = this.post || changed || moved > 8 ? 0 : moved > 0.15 ? 6 : Math.max(0, this.movedT - 0.25);
      this.poi.label = goal.label || 'Objective'; this.poi.r = goal.r ?? 0; this.poi.moving = this.movedT > 0;
    } else if (goal && this.target) {
      // The final step and any direct bearing share goal. Replot a ram
      // between route searches without sweeping for obstacles every frame.
      navigation(g).trail = trail(g, goal, this.target, this.steps);
    }
    if (goal) { this.poi.x = goal.x; this.poi.z = goal.z; }
  }

  /** Share the HUD's current camera and placement order. Switching between
   * a speaker and an arrow is instantaneous in either direction. */
  private present(occupied: number[]) {
    const g = this.game;
    const goal = this.goal, p = g.player.pos;
    const t = goal?.aim ? { ...goal.aim, label: 'Scope nest', y: g.terrain.h(goal.aim.x, goal.aim.z) + 3 } as Target : this.target;
    // A dungeon marker names one landing or control. Keep the full path
    // on the map, but measure the named step here, including its rise.
    const dungeon = g.interior === 'vault' || g.interior === 'workings' || g.interior === 'locks';
    const d = goal && t ? markerRange(p, goal, t, dungeon) : 0;
    const plate = goal?.plate || (this.npc ? 'n' + this.npc : '');
    const speaker = !!plate && !this.viaGate && (d < 40 || plate === 'courier');
    const action = g.interact.current?.id;
    const prompt = (g.interior === 'vault' && action === 'vault_retry') ||
      (!!action && (this.npc ? action === 'npc_' + this.npc : action === plate));
    // The health and skill displays linger briefly after a fight. A
    // tracked road can use its full world marker again during that time.
    const road = routeLook(g);
    const fight = g.hud.inFight && !dungeon && (!road || g.mobs.inCombat > 0);
    this.mark.classList.toggle('speaker', speaker);
    if (!goal || !t || t.mapOnly || this.mark.hidden || prompt || (!plate && !goal.aim && this.liveId === undefined && d < 1.7) ||
        !g.started || g.cameraRig.cine || g.panels?.isOpen || g.player.dead || (speaker && g.hud.hasPlate(plate))) {
      this.mark.classList.remove('on'); g.hud.dockGuide(this.mark, false, false, prompt); return;
    }
    const y = t.y ?? g.terrain.h(t.x, t.z) + 2.2;
    _v.set(t.x, y, t.z).applyMatrix4(g.camera.matrixWorldInverse);
    const behind = _v.z > -0.3;
    const w = g.hud.viewWidth, h = g.hud.viewHeight;
    let sx: number, sy: number;
    if (!behind) {
      _v.applyMatrix4(g.camera.projectionMatrix);
      sx = (_v.x * 0.5 + 0.5) * w; sy = (-_v.y * 0.5 + 0.5) * h;
      if (goal.aim) sy = Math.min(sy, h * .5 - 56); // leave the nest and scope reticle clear
    }
    else { const l = Math.hypot(_v.x, _v.y) || 1; sx = w / 2 + (_v.x / l) * w; sy = h * 0.4 - (_v.y / l) * h; if (Math.abs(_v.x) < 0.5) sx = w / 2 + (_v.x >= 0 ? 1 : -1) * w; }
    // keep it inside the free band of the HUD: the HUD says where its columns end (hud.freeBand)
    const { x0, x1, y0, y1 } = g.hud.freeBand(), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // A steep bank can send the walking route around a corner even while
    // the machine is swinging at Rook. Keep that detour on the atlas.
    const fightingTarget = fight && this.liveId !== undefined && this.post?.mob?.aggro && !this.viaGate;
    const angle = bearing(p, fightingTarget ? goal : t, g.cameraRig.yaw);
    const edge = behind || sx < x0 || sx > x1 || sy < y0 || sy > y1;
    if (edge) {
      const dx = sx - cx, dy = sy - cy, k = Math.min((x1 - cx) / Math.max(1e-3, Math.abs(dx)), (y1 - cy) / Math.max(1e-3, Math.abs(dy)), 1);
      sx = cx + dx * k; sy = cy + dy * k;
      // Near a missed turn an almost centred pin used to jump between
      // opposite sides. Hold its side until the heading clearly changes.
      if (Math.abs(Math.sin(angle)) > .17) this.side = Math.sign(angle);
      if (sy > y1 - 1 || behind) sx = this.side > 0 ? x1 : x0;
      this.arrow.style.transform = `rotate(${behind || sy > y1 - 1 ? angle : Math.atan2(dx, -dy)}rad)`;
    }
    this.mark.classList.toggle('edge', edge);
    this.mark.classList.add('on');
    const dock = g.hud.dockGuide(this.mark, edge, fight, false);
    this.mark.style.transform = dock ? '' : `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
    if (dock) this.arrow.style.transform = `rotate(${angle}rad)`;
    const range = d >= 1000 ? `${(d / 1000).toFixed(1)}\u00a0km` : `${Math.round(d)}\u00a0m`;
    const height = y - 2.2 - p.y;
    const vertical = dungeon && Math.abs(height) > 2 ? (height > 0 ? '↑ ' : '↓ ') : '';
    const name = g.interior ? t.label : goal.label.split(' · ')[0];
    const via = !g.interior && this.viaGate && !dock && this.viaGate !== name ? '\n' + (this.viaGate.endsWith('Gate') ? 'via ' : '') + this.viaGate : '';
    const reverse = edge && Math.abs(angle) > 112 * Math.PI / 180 && !!road;
    this.mark.classList.toggle('reverse', reverse);
    const back = g.hud.touchUi ? 'Tap Route' : recenterKey;
    const remind = reverse && !dock && (goal.handoff || g.hud.inFight || g.player.sinceCombat < 6);
    const hint = remind ? '\n' + (g.hud.touchUi ? back : back + ' · Face route') : '';
    const txt = reverse && plate === 'courier' ? 'Turn back · ' + back :
      goal.aim ? 'Scope nest' : plate === 'courier' ? 'Follow crate 412 east' :
      (name && name !== 'Path' ? name + ' · ' : '') + vertical + range + via + hint;
    if (this.dist.textContent !== txt || this.docked !== dock) {
      this.dist.textContent = txt; this.docked = dock;
      if (!dock) { this.distW = this.dist.offsetWidth; this.distH = this.dist.offsetHeight; }
    }
    if (dock) { this.mark.classList.remove('hl','hr'); return; }
    // Turn text inwards. Occupy the diamond, arrow and actual label in
    // the same centre-X, bottom-Y convention as combat and NPC plates.
    const hw = this.distW / 2, hl = sx - hw < x0, hr = !hl && sx + hw > x1;
    this.mark.classList.toggle('hl', hl); this.mark.classList.toggle('hr', hr);
    const reach = edge ? 32 : 15;
    const labelX = hl ? sx-9+hw : hr ? sx+9-hw : sx;
    occupied.push(sx,sy+reach,2*reach,2*reach, labelX,sy+13+this.distH+2,this.distW+4,this.distH+4);
  }
}
