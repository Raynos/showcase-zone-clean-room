import { Vector3 } from 'three';
import type { Game } from '../../game';
import { SP } from '../../gfx/fx';
import { enclosed, screenBusy } from '../intro';
import { playing } from '../playclock';
import { deliver } from './cargo';
import { trailModel, TRAILS, type Trail } from './trails';

type Run = 'night' | 'storm';
interface Attempt { site: Site; kind: Run; second: boolean; left: number }
interface Site { trail: Trail; points: Vector3[]; art: ReturnType<typeof trailModel>; id: string; pulse: number }
const GOLD = 0xffbe53, MOON = 0xa8ffdf, ARC = 0x77cfff, CLEAR = 4.5;
const v = new Vector3(), w = new Vector3();

export class Dispatch {
  hidden = false;
  private sites: Site[] = [];
  private run: Attempt | null = null;

  constructor(private g: Game) {
    for (const trail of TRAILS) {
      const points = trail.path.map(([x, z]) => new Vector3(x, g.terrain.h(x, z), z));
      const id = 'dispatch_' + trail.band;
      const art = trailModel(trail, points);
      const site: Site = { trail, points, art, id, pulse: 0 };
      this.sites.push(site);
      art.mesh.visible = art.mail.visible = false;
      g.scene.add(art.mesh, art.mail);
      const box = points[2];
      g.pois.push({ id, x: box.x, z: box.z, label: trail.name, icon: 'star', color: '#ffc971',
        show: () => g.state.found(id) && (this.ready(site, 'night') || this.ready(site, 'storm')) });
      g.interact.add({
        id, pos: box, label: () => 'Read · ' + trail.name, icon: 'bag', radius: 2.65, priority: 1,
        enabled: () => !g.state.found(id) && this.available(),
        onUse: () => this.read(site),
      });
      for (const kind of ['night', 'storm'] as const) {
        const night = kind === 'night';
        g.interact.add({
          id: id + '_' + kind, pos: points[night ? 0 : 2], radius: 2.65, priority: .6, saddle: night,
          label: night ? 'Run the night mail' : 'Charge · get clear', icon: night ? 'dash' : 'bolt',
          enabled: () => this.available() && this.ready(site, kind),
          onUse: () => this.start(site, kind),
        });
      }
    }
    g.plateFns.push(() => this.plates());
  }

  private available() {
    const g = this.g;
    return !this.run && !g.activeCourse && !enclosed(g) && !screenBusy(g) && playing(g);
  }

  private ready(s: Site, kind: Run) {
    const { env, state } = this.g;
    return (kind === 'night' ? env.isNight() : env.weather === 'storm' && state.found(s.id))
      && state.flag(s.id + '_' + kind) <= state.d.playTime;
  }

  private read(s: Site) {
    const g = this.g, st = g.state;
    if (!this.available() || st.found(s.id)) return;
    if (s.trail.cargo.lens && !st.count('lens') && st.packUsed >= st.packSize && g.quests.status('q_lenses') === 'active') {
      g.hud.toast('Two Focus Lenses inside', 'warn', 'Make one space in your pack. The box will wait.');
      return;
    }
    st.markFound(s.id);
    const n = TRAILS.filter(t => st.found('dispatch_' + t.band)).length;
    const value = deliver(st, 24 + 12 * s.trail.band, s.trail.cargo);
    st.setFlag('dispatch_found', n);
    st.save();
    g.hud.log(s.trail.name + ' · ' + s.trail.note, 'npc');
    g.hud.moment({
      title: s.trail.name, sub: `Dispatch ${n}/6 · +${value} scrip`, tapWord: 'Read',
      tap: () => { if (!g.combat.inCombat) void g.panels?.notice(s.trail.note, s.trail.name); },
    });
    g.sfx('collectible');
    this.spark(s.points[2], GOLD);
  }

  private start(site: Site, kind: Run) {
    if (!this.available() || !this.ready(site, kind)) return;
    this.run = { site, kind, second: false, left: kind === 'night' ? 6 : 2.2 };
    if (kind === 'storm') {
      const { x, y, z } = site.points[2];
      this.g.fx.telegraph({ shape: 0, x, y, z, radius: CLEAR, inner: 0, dur: 2.2, color: ARC });
      this.g.sfx('enemy_attack_tell', { pos: site.points[2], pitch: .85 });
    } else this.spark(site.points[0], MOON);
    this.g.sfx('lever');
  }

  private stop() {
    this.run = null;
    this.g.hud.clearTimer(this);
  }

  private spark(at: Vector3, color: number) {
    this.g.fx.ring(v.copy(at).setY(at.y + .18), 2, color, .48, 1.6);
    v.y = at.y + 1.4;
    this.g.fx.emit(v, { count: 14, speed: [.5, 2], up: 2, life: [.45, .9], size: [.065, .14], color, glow: 3, gravity: 4, sprite: SP.STAR });
    this.g.haptic(16);
  }

  private finish({ site, kind }: Attempt) {
    const g = this.g, st = g.state, storm = kind === 'storm';
    this.stop();
    // Per-box, per-job cooldown in saved play seconds. A weather change or
    // reloading cannot pay again. Starting before dawn still lets you finish.
    st.setFlag(site.id + '_' + kind, Math.ceil(st.d.playTime + 240));
    const n = deliver(st, 12 + 5 * site.trail.band, storm ? { cell: 1 } : { kit: 1 });
    st.setFlag('dispatch_' + kind, st.flag('dispatch_' + kind) + 1);
    st.save();
    this.spark(site.points[2], storm ? ARC : MOON);
    g.sfx('collectible');
    g.hud.toast(`${storm ? 'Storm cell' : 'Night mail'} · +${n} scrip`, 'loot', site.trail.name);
  }

  private race(dt: number, a: Attempt) {
    const g = this.g, { site, kind } = a, p = g.player.pos;
    if (g.player.dead || g.travelling || enclosed(g) || g.activeCourse || p.distanceToSquared(site.points[1]) > 35 * 35) {
      this.stop(); return;
    }
    if (!playing(g)) return;
    a.left -= dt;
    const storm = kind === 'storm', target = site.points[storm || a.second ? 2 : 1];
    const d = Math.hypot(p.x - target.x, p.z - target.z);
    if (storm && !a.second && a.left <= 0) {
      g.fx.beam(v.copy(target).setY(target.y + 26), target, ARC, .36, .18, 1.6, 4);
      g.fx.flash(target, ARC, 4, 6, .23);
      g.sfx('thunder', { vol: .58, pos: target });
      if (d < CLEAR) {
        this.stop();
        g.hud.toast('Charge lost · step outside the ring', 'warn');
        return;
      }
      a.second = true;
      a.left = 5;
      this.spark(target, ARC);
    } else if (a.left <= 0) {
      this.stop();
      g.hud.toast(storm ? 'Charge faded · try again' : 'Mail late · retry at the first lamp', 'warn');
      return;
    } else if ((!storm || a.second) && d < 2.35 && Math.abs(p.y - target.y) < 3) {
      if (a.second) { this.finish(a); return; }
      a.second = true;
      this.spark(target, MOON);
      g.sfx('checkpoint');
    }
    const task = storm ? (a.second ? 'Back to the box' : d < CLEAR ? 'Leave the ring' : 'Hold outside')
      : a.second ? 'Reach the box' : 'Pass the next lamp';
    g.hud.setTimer(storm ? 'Storm cell' : 'Night mail', a.left.toFixed(1) + 's', task, undefined, this);
  }

  private plates() {
    const g = this.g;
    if (this.hidden || enclosed(g) || g.activeCourse || g.combat.inCombat || screenBusy(g)) return;
    for (const s of this.sites) {
      if (!s.art.mesh.visible) continue;
      const run = this.run?.site === s ? this.run : null;
      const night = this.ready(s, 'night'), storm = this.ready(s, 'storm');
      const found = g.state.found(s.id);
      if (found && !run && !night && !storm) continue;
      const i = run ? (run.kind === 'night' && !run.second ? 1 : 2)
        : night && g.player.pos.distanceToSquared(s.points[0]) < 9 * 9 ? 0 : 2;
      const at = s.points[i];
      if (at.distanceToSquared(g.player.pos) > 14 * 14) continue;
      const title = !found && i === 2 && s.trail.cargo.lens && g.quests.status('q_lenses') === 'active'
        ? 'Glass Eyes · 2 lenses' : run ? (i === 1 ? 'Run through' : 'Dispatch box') : i === 0 ? 'Night mail · 6s'
        : !found ? 'Sealed dispatch' : storm ? 'Catch a storm cell' : 'Start at the roadside lamp';
      g.hud.plate(s.id, v.copy(at).setY(at.y + (i === 0 ? 2.98 : 2.45)), { name: s.trail.name, title, cls: 'npc lz-drop' });
    }
  }

  update(dt: number) {
    const g = this.g;
    if (this.run) this.race(dt, this.run);
    for (const s of this.sites) {
      const near = !this.hidden && !g.interior && g.player.pos.distanceToSquared(s.points[1]) < 63 * 63;
      s.art.mesh.visible = near;
      s.art.mail.visible = near && !g.state.found(s.id);
      if (!near || (s.pulse -= dt) > 0) continue;
      const a = this.run?.site === s ? this.run : null;
      const night = this.ready(s, 'night'), storm = this.ready(s, 'storm');
      if (!s.art.mail.visible && !night && !storm && !a) continue;
      s.pulse = a ? .34 : .88;
      const c = a ? a.kind === 'storm' ? ARC : MOON : storm ? ARC : night ? MOON : GOLD;
      if (a) {
        const point = s.points[a.second || a.kind === 'storm' ? 2 : 1];
        if (a.kind === 'night' || a.second) g.fx.ring(v.copy(point).setY(point.y + .15), 2.35, c, .62, 1.3);
      }
      for (let i = 0; i < 3; i++) {
        const p = s.points[i];
        v.copy(p).y += [2.25, 1.75, 1.95][i];
        g.fx.emit(v, { count: 3, speed: [.12, .42], up: .48, gravity: .17, life: [.55, 1.2], size: [.072, .145], glow: 3, sprite: SP.STAR, radius: .25, color: c });
      }
    }
  }
}
