import { Vector3 } from 'three';
import { chaseHeading } from './courier';
import { arrivalPitch } from '../world/layout';
import type { CineShot } from '../core/camera';
import { lerp, smooth } from '../core/util';
import type { Game } from '../game';
import { comfort } from '../ui/panels/common';
import { wantsArrival } from './intro';
import type { Mob } from './mobs';
import { SceneControls } from './scene-controls';
import { arrivalHandoff, frameShot, HAND_BELL, SCENE_IDS, SCRIPT, type Reel, type SceneId } from './scene-script';
import { Stage } from './scene-stage';

interface Arena {
  stage: string;
  titan: Mob | null;
  introT: number;
  deathT: number;
  firstKill: boolean;
}
type World = Game & {
  shiftScenePending?: boolean;
  arena?: Arena;
};

// Only edges from this playthrough enqueue films. Do not infer them from
// migrated quests, past elite kills, or the highest chapter on a loaded save.
export function sceneEvent(key: string, value: number): SceneId | undefined {
  if (!value) return;
  switch (key) {
    case 'shift_mite': return 'theft';
    case 'shift_crack': return value === 1 ? 'crack' : value === 3 ? 'storm' : undefined;
    case 'shift_span': return 'span';
    case 'shift_vault_log': return 'order';
    case 'shift_relieved_old_reliable': return 'reliable';
    case 'shift_rollcall': return 'rollcall';
    case 'shift_party': return 'return';
  }
}
const flag = (id: SceneId) => id === 'arrival' ? 'cine_open' : 'film_' + id;
type Mode = 'story' | 'preview' | 'arena' | 'exam';

interface Playing {
  id: SceneId;
  mode: Mode;
  stage: Stage;
  overlay: SceneControls;
  camera: CineShot;
  interior: string | null;
  ready?: () => void;
  time: number;
  cut: number;
  last: number;
  home: Vector3;
  target: Vector3;
  returning: boolean;
  yaw: number;
  pitch: number;
}

class Director {
  private current?: Playing;
  private waiting = new Set<SceneId>();
  private resumeRelease = false;
  private retryAt = 0;
  private eye = new Vector3();
  private target = new Vector3();
  private auto: boolean;
  private stillTime?: number;
  constructor(private game: World) {
    const g = game, st = g.state;
    this.auto = !g.dev || new URLSearchParams(location.search).has('cine');
    g.hooks.storyScene = () => this.current?.id ?? null;
    g.hooks.storyScenePending = () => this.waiting.size > 0 && this.canPlay();
    g.hooks.wardenScene = (warden: Mob, ready: () => void) => {
      if (!this.auto || st.flag(flag('warden')) === 1 || this.current || g.player.dead || g.interior !== 'vault') return false;
      return this.begin('warden', 'exam', warden, ready);
    };
    if (g.dev) {
      // Review a cut in the running game. Optional time freezes only the
      // storyboard so portrait and landscape can be compared at the same beat.
      g.hooks.previewScene = (id: SceneId, at?: number) => {
        if (!SCENE_IDS.includes(id)) return false;
        if (this.current?.mode === 'preview') this.finish();
        if (this.current || !this.canPlay(true)) return false;
        this.stillTime = at;
        return this.begin(id, 'preview');
      };
      g.hooks.stopPreview = () => { if (this.current?.mode === 'preview') this.finish(); };
    }
    if (!this.auto) return;
    // 2 covers waiting AND playing. Only the final cut or an intentional
    // skip can mark a film shown (1). Interrupted boss introductions belong
    // to the next attempt inside their own room, never to the town square.
    for (const id of SCENE_IDS) {
      if (st.flag(flag(id)) !== 2 || id === 'warden' || id === 'titan') continue;
      if (id === 'release') this.resumeRelease = !!st.flag('titan_dead');
      else this.waiting.add(id);
    }
    g.hooks.queueArenaRelease = () => {
      if (!st.flag(flag('release'))) st.setFlag(flag('release'), 2);
    };
    if (wantsArrival(g)) this.waiting.add('arrival');
    if (this.waiting.has('return')) g.shiftScenePending = true;
    st.events.on('flag', ({ key }) => {
      const id = sceneEvent(key, st.flag(key));
      if (!id || st.flag(flag(id))) return;
      this.waiting.add(id);
      if (id === 'return') g.shiftScenePending = true;
      st.setFlag(flag(id), 2);
    });
  }
  private canPlay(indoor = false) {
    const g = this.game, p = g.player, mount = p.mode && g.hooks.mountState?.();
    return g.started && !g.paused && !g.travelling && !g.fadeHold && (indoor || !g.interior)
      && !g.panels?.isOpen && !g.cameraRig.cine && !g.activeCourse && !g.combat.inCombat
      && (!p.mode || mount === 'horse' || mount === 'board')
      && !p.down && p.controllable && !p.dead && p.grounded && !document.hidden;
  }
  private begin(id: SceneId, mode: Mode, live?: Mob, ready?: () => void) {
    const g = this.game, stage = new Stage(g), rig = g.cameraRig;
    if (mode === 'story') this.waiting.delete(id);
    try {
      stage.build(id, live);
      const camera: CineShot = { pos: () => this.eye, look: () => this.target, fov: 50 };
      const overlay = new SceneControls(g);
      this.current = {
        mode, id, stage, ready, camera, overlay, interior: g.interior,
        time: 0, cut: -1, last: performance.now(), returning: false,
        home: g.camera.position.clone(), target: g.camera.getWorldDirection(new Vector3()).multiplyScalar(7).add(g.camera.position),
        yaw: rig.yaw, pitch: rig.pitch,
      };
      g.input.cancelTouches();
      if (mode !== 'arena') { g.combat.cancel(); g.player.controllable = false; }
      rig.startCine(camera, true);
      if (mode !== 'preview' && g.state.flag(flag(id)) !== 2) {
        g.state.setFlag(flag(id), 2);
        g.state.save();
      }
      this.pose(this.current, 0, .016);
      return true;
    } catch (error) {
      console.error('Failed to stage Last Shift', id, error);
      if (this.current) this.finish();
      else stage.dispose();
      if (mode === 'story') this.waiting.add(id);
      this.retryAt = performance.now() + 2000;
      return false;
    }
  }
  private acknowledge(c: Playing) {
    if (c.mode === 'preview') return;
    const st = this.game.state;
    if (st.flag(flag(c.id)) === 1) return;
    st.setFlag(flag(c.id));
    st.save();
  }
  private finish() {
    const c = this.current;
    if (!c) return;
    this.current = undefined; this.stillTime = undefined;
    const g = this.game, ownsLens = g.cameraRig.cine === c.camera;
    const heading = ownsLens && c.mode === 'story' && c.id === 'theft' && c.returning
      && !g.travelling && !g.player.dead ? chaseHeading(g) : undefined;
    if (ownsLens) g.cameraRig.endCine(heading !== undefined);
    c.overlay.dispose();
    c.stage.dispose();
    if (c.mode === 'story') {
      if (g.state.flag(flag(c.id)) !== 1) this.waiting.add(c.id);
      else if (c.id === 'return') delete g.shiftScenePending;
    }
    if (c.mode === 'arena') return;
    if (!g.travelling && !g.player.dead && g.interior === c.interior && !g.cameraRig.cine) {
      g.player.controllable = true;
      if (heading !== undefined) {
        g.player.yaw = heading;
        g.cameraRig.snap(heading - Math.PI, g.cameraRig.fp ? .07 : .21);
      } else if (ownsLens) g.cameraRig.snap(c.yaw, c.pitch);
      c.ready?.();
    }
  }
  private pose(c: Playing, t: number, dt: number) {
    const g = this.game, reel: Reel = SCRIPT[c.id];
    c.stage.update(t, dt);
    const upright = g.camera.aspect < (c.id === 'arrival' ? 1 : .95);
    let i = 0;
    while (i + 1 < reel.cuts.length && reel.cuts[i + 1].at <= t) i++;
    const cut = frameShot(reel.cuts[i], g.camera.aspect, comfort.still);
    const s = cut.mark === 'clock' && c.stage.handBell ? HAND_BELL : cut;
    const mark = c.stage.focus(s.mark);
    const phase = smooth(s.at, reel.cuts[i + 1]?.at ?? reel.duration, t);
    const u = comfort.still ? .5 : phase;
    const { from, to, look, end } = s;
    this.eye.set(lerp(from[0], to[0], u), lerp(from[1], to[1], u), lerp(from[2], to[2], u));
    this.target.set(lerp(look[0], end[0], u), lerp(look[1], end[1], u), lerp(look[2], end[2], u));
    if (upright) {
      const [distance, , side = 0, tilt = 0] = s.upright;
      const dx = this.eye.x - this.target.x, dz = this.eye.z - this.target.z;
      this.eye.x = this.target.x + (dx * Math.cos(side) + dz * Math.sin(side)) * distance;
      this.eye.z = this.target.z + (dz * Math.cos(side) - dx * Math.sin(side)) * distance;
      this.target.y += tilt;
    }
    this.eye.add(mark); this.target.add(mark);
    // Only isolated performances use a shallow field. Keep mechanical
    // inserts, groups, establishing shots and the walk away in focus.
    const portrait = s.mark === 'odell' || s.mark === 'brask' || s.mark === 'hob' ||
      (c.id === 'arrival' && i === 1);
    c.camera.focus = portrait ? this.eye.distanceTo(this.target) : 0;
    const fov = upright ? s.upright[1] : s.fov;
    // Match the new lens on the cut. The follow rig damps subsequent changes.
    if (c.cut !== i || c.camera.fov !== fov) {
      g.camera.fov = c.camera.fov = fov;
      g.camera.updateProjectionMatrix();
      c.cut = i;
    }
    c.overlay.show(c.id, reel, t);
    for (const [at, cue, volume, shake] of reel.cues) if (c.time < at && t >= at) {
      if (c.mode === 'preview' && this.stillTime !== undefined) continue;
      const smallBell = (cue === 'clock_strike' || cue === 'shift_call') && c.stage.handBell;
      g.sfx(cue, { vol: volume, pitch: smallBell ? 2 : 1 });
      if (shake && !comfort.still) g.cameraRig.shake(shake);
    }
    c.time = t;
  }

  private next() {
    const g = this.game, arena = g.arena, st = g.state;
    if (g.travelling || performance.now() < this.retryAt) return;
    if (this.resumeRelease && this.canPlay() && g.hooks.resumeArenaRelease) {
      this.resumeRelease = false;
      g.hooks.resumeArenaRelease();
      return;
    }
    // Arena keeps its choreography, payout clock, and the exit. Follow those
    // live beats exactly, including hit stop and a mid-scene interruption.
    if (g.interior === 'arena' && arena?.titan && g.cameraRig.cine && g.hooks.skipArenaScene) {
      const id = arena.stage === 'intro' ? 'titan' : arena.stage === 'dying' && arena.firstKill ? 'release' : null;
      if (!id) return;
      if (st.flag(flag(id)) === 1) { g.hooks.skipArenaScene(); return; }
      this.begin(id, 'arena', arena.titan);
      return;
    }
    if (!this.waiting.size || !this.canPlay()) return;
    const id = this.waiting.values().next().value!;
    // Hand back to a settled orbit, never to the NPC close-up under a panel.
    if (id !== 'arrival' && g.cameraRig.cineAmount > .04) return;
    this.begin(id, 'story');
  }

  update(_dt: number, rdt: number) {
    const g = this.game, c = this.current;
    if (!c) { if (this.auto) this.next(); return; }
    // The arena's own clock closes the camera before the director's tick.
    if (c.mode === 'arena' && g.interior === 'arena' &&
      g.arena?.stage === (c.id === 'release' ? 'done' : 'fight')) {
      this.acknowledge(c); this.finish(); return;
    }
    if (g.player.dead || g.travelling || c.interior !== g.interior || g.cameraRig.cine !== c.camera
      || (c.mode !== 'arena' && (g.panels?.isOpen || (c.mode !== 'exam' && g.combat.inCombat)))) {
      this.finish(); return;
    }
    if (c.returning) { this.finish(); return; }
    const now = performance.now(), dt = Math.min(.25, Math.max(0, (now - c.last) / 1000));
    c.last = now;
    if (c.mode !== 'arena') g.player.invuln = Math.max(.15, g.player.invuln);
    if (document.hidden || c.overlay.blurred) return;
    const skip = c.overlay.held(now);
    try {
      if (c.mode === 'arena') {
        const arena = g.arena!;
        if (skip && g.hooks.skipArenaScene()) { this.acknowledge(c); this.finish(); return; }
        // The arena stretches its original 10.8 s payout timeline to 20 s.
        this.pose(c, c.id === 'titan' ? arena.introT : arena.deathT * SCRIPT.release.duration / 10.8, rdt);
        return;
      }
      const t = this.stillTime ?? c.time + dt;
      if (skip || t >= SCRIPT[c.id].duration) {
        this.acknowledge(c);
        // One frame on the original lens resets the rig's cached blend point.
        // Otherwise ending a cut hundreds of metres away flies through town.
        c.returning = true;
        c.stage.leaveFrame();
        // Cut straight to the live carrier. Even one frame of the old
        // dialogue orbit points back toward the opposite gate.
        if (c.id === 'theft' && c.mode === 'story' && chaseHeading(g) !== undefined) {
          this.finish(); return;
        }
        if (c.id === 'arrival' && c.mode === 'story') {
          // Use the current orientation even if the player turned the
          // phone and skipped before reaching the final camera move.
          const tall = g.camera.aspect < 1, shot = arrivalHandoff(tall);
          c.home.fromArray(shot.to).add(g.player.pos);
          c.target.fromArray(shot.end).add(g.player.pos);
          c.pitch = arrivalPitch(tall);
        }
        c.camera.focus = 0;
        this.eye.copy(c.home); this.target.copy(c.target);
        g.camera.fov = c.camera.fov = g.cameraRig.baseFov;
        g.camera.updateProjectionMatrix();
        c.overlay.show(c.id, SCRIPT[c.id], Infinity);
        return;
      }
      this.pose(c, t, dt);
    } catch (error) {
      console.error('Last Shift interrupted', c.id, error);
      this.retryAt = performance.now() + 2000;
      if (c.mode === 'arena') g.hooks.skipArenaScene?.();
      this.finish();
    }
  }
}

export function start(game: Game) {
  if (game.hooks.storyScene) return;
  game.addSystem(new Director(game));
}
