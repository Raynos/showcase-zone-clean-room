import { Vector3 } from 'three';
import type { Game } from '../../game';
import { playing } from '../../systems/playclock';
import { screenBusy } from '../../systems/intro';
import { jumpHint } from '../../ui/bindings';
import { PADS } from '../layout';
import { HAND, KIT, OUTBOX, PRESS, RAIL, buildPost, postWorks } from './post/fixtures';

export { buildPost as build };

// The letter lives only in this outing. The tap and its brass shoes are
// the entire reward, so neither the course ledger nor the pack is involved.
const LIMIT = 95, FLAG = 'biscuit_petition';
type Rail = typeof PRESS;
interface Run {
  left: number;
  mark: 'none' | 'hand' | 'flying' | 'double';
  ink: number;
  landing: Rail | null;
  prev: Vector3;
}

function across(p: Vector3, q: Rail) {
  return (p.x - q.x) * Math.sin(q.yaw) + (p.z - q.z) * Math.cos(q.yaw);
}

// Cross the painted length going north, in the air, with room for the
// horse's feet. Only the following landing can strike the postmark.
function clears(a: Vector3, b: Vector3, q: Rail, floor: number) {
  const before = across(a, q), after = across(b, q);
  if (before <= 0 || after > 0) return false;
  const t = before / (before - after);
  const x = a.x + (b.x - a.x) * t;
  return Math.abs(x - q.x) < q.half * Math.cos(q.yaw) && a.y + (b.y - a.y) * t > floor + 1.08;
}

export function start(g: Game) {
  const ground = ({ x, z }: { x: number; z: number }) => new Vector3(x, g.terrain.h(x, z), z);
  const box = ground(OUTBOX), lever = ground(HAND), kit = ground(KIT);
  const works = postWorks(g, g.state.flag(FLAG));
  const player = g.player, p = player.pos;
  let run: Run | null = null;
  let receipt = 0, elapsed = '', result = '';
  const riding = () => g.hooks.mountState?.() === 'horse';
  const interrupted = () => g.activeCourse || g.interior || player.dead || g.travelling;
  const free = () => !interrupted() && playing(g) && !screenBusy(g) && (!player.mode || riding());
  const forward = new Vector3(), label = new Vector3();

  function stop() {
    run = null;
    receipt = 0;
    g.hud.clearTimer(system);
  }

  function mark(r: Run, method: Run['mark']) {
    r.landing = null;
    r.mark = method;
    r.ink = 1.6;
    works.stamp();
  }

  function ride(r: Run) {
    if (!riding() || r.mark === 'double' || r.mark === 'hand') { r.landing = null; return; }
    const q = r.mark === 'none' ? PRESS : RAIL;
    if (!player.grounded && !r.landing && clears(r.prev, p, q, g.terrain.h(q.x, q.z))) r.landing = q;
    if (!r.landing || !player.grounded) return;
    r.landing = null;
    const d = across(p, q);
    if (d >= -.4 || d < -14 || Math.abs(p.x - q.x) > q.half + 5) return;
    mark(r, q === PRESS ? 'flying' : 'double');
  }

  // Stick heading stays fixed while a thumb is held. Use the visible
  // heading for the little bearing as the view comes around behind Rook.
  function aim(r: Run) {
    const horse = riding();
    let x = KIT.x, z = KIT.z, name = 'Kit · Tower', jump = false;
    if (r.mark === 'none' && !r.landing) {
      name = 'Red flags';
      if (p.x > -162 && p.z > 47) { x = -166; z = 54; }
      // The open side of the hay gives a straight run-up to the post.
      else if (p.x > -212 && p.z > 37) { x = -219; z = 47; name = 'Past the hay'; }
      else if (p.z > 30) { x = -218; z = 26; name = 'West Road'; }
      else if (p.z < 8 || (p.x < -210 && across(p, PRESS) < -.25)) {
        x = HAND.x; z = HAND.z - 1; name = 'Hand stamp';
      } else if (!horse || (p.z < 13 && player.grounded)) {
        x = -206; z = p.x < -209 ? 12.5 : 6; name = 'Fence gap';
      } else { x = PRESS.x; z = PRESS.z; name = 'Jump stamp'; jump = true; }
    } else if (p.x < -128 && p.z > -40) {
      // Keep the rider between the rails on the far side of the post.
      name = 'East road';
      if (p.x < -210) { x = -204; z = 5; }
      else if (p.x < -164) { x = -154; z = -3; }
      else { x = -122; z = 0; }
    } else if (p.z > -14) {
      x = -117; z = -18; name = 'Turn north';
    } else if (!r.landing && across(p, RAIL) > 0) {
      const gap = !horse || (p.z < -91 && player.grounded);
      x = gap ? -107 : RAIL.x;
      // After a refusal move alongside the fence before cutting through the gap.
      z = gap ? (p.z < -91 && p.x < -109 ? -91.5 : -102) : RAIL.z;
      jump = !gap;
      name = p.z < -64 ? gap ? 'Fence gap' : 'Jump rail' : 'North tower';
    } else if (p.z > -141) {
      // Pass west of both pines to see Kit and the tap on the way in.
      x = -119; z = -146; name = 'North tower';
    }
    const dx = x - p.x, dz = z - p.z;
    g.cameraRig.viewForward(forward);
    const angle = Math.atan2(-forward.z * dx + forward.x * dz, forward.x * dx + forward.z * dz);
    const arrow = '↑↗→↘↓↙←↖'[(Math.round(angle * 4 / Math.PI) + 8) % 8];
    const distance = Math.hypot(dx, dz);
    let hint = arrow + ' ' + Math.round(distance) + ' m';
    const ahead = across(p, r.mark === 'none' ? PRESS : RAIL);
    if (jump && ahead > 1 && distance <= 9 && player.grounded)
      hint = jumpHint(g) + ' now';
    if (horse && x === KIT.x && distance < 18 && player.speed2d > 7) name = 'Slow down';
    if (r.landing) name = 'Land it';
    if (r.ink > 0) name = r.mark === 'double' ? 'Double seal' : 'Stamped';
    g.hud.setTimer(name, Math.ceil(r.left) + 's', hint, undefined, system);
  }

  const yards = Object.values(PADS);
  function onPad() {
    return yards.some(a => p.x >= a.x0 && p.x <= a.x1 && p.z >= a.z0 && p.z <= a.z1);
  }
  const system = g.addSystem({
    update(dt: number) {
      if ((run || receipt) && (interrupted() || p.x > -101 || p.z > 96 || (run && run.prev.distanceToSquared(p) > 36))) stop();
      if (run && playing(g) && !screenBusy(g)) {
        if ((run.left -= dt) <= 0) {
          stop();
          receipt = 4;
          elapsed = '';
          g.sfx('ui_deny');
        } else {
          run.ink -= dt;
          ride(run);
          if (onPad()) g.hud.clearTimer(system);
          else aim(run);
          run.prev.copy(p);
        }
      }
      if (receipt > 0 && playing(g)) {
        receipt -= dt;
        if (receipt <= 0 || onPad()) stop();
        else if (elapsed) g.hud.setTimer(result, elapsed, 'Delivered', undefined, system);
        else g.hud.setTimer('Mail late', 'Retry', 'Lake post', undefined, system);
      }
      works.update(dt, !!run && !onPad(), run?.mark !== 'none');
    },
  });
  if (g.dev) (window as any).waPost = { system, run: () => run };
  g.state.events.on('playerDeath', stop);
  g.interact.add({
    id: 'petition_take', pos: box, radius: 3.6, icon: 'horse', saddle: true,
    label: () => g.state.flag(FLAG) ? 'Repeat post · 95s' : 'Post for Kit · 95s',
    enabled: () => !run && free() && player.grounded,
    onUse() {
      if (run || !free() || p.distanceToSquared(box) > 16) return;
      receipt = 0;
      run = { left: LIMIT, prev: p.clone(), mark: 'none', ink: 0, landing: null };
      g.hud.log('“Kit, open our tap!” — Biscuit, in hoofprints', 'npc');
      g.sfx('lever');
      g.haptic(12);
    },
  });
  function handStamp() {
    return run?.mark === 'none' && free() && player.grounded && across(p, PRESS) < -.35;
  }
  g.interact.add({
    id: 'petition_stamp', pos: lever, radius: 3.4, priority: 1.6, icon: 'hammer', label: 'Stamp by hand',
    enabled: handStamp,
    onUse() { if (run?.mark === 'none' && free() && p.distanceToSquared(lever) < 25) mark(run, 'hand'); },
  });
  g.interact.add({
    id: 'petition_deliver', pos: kit, radius: 4.8, priority: 1.6, icon: 'note', label: 'Hand Kit the letter',
    enabled: () => !!run && run.mark !== 'none' && free() && player.grounded,
    onUse() {
      if (!run || run.mark === 'none' || !free() || p.distanceToSquared(kit) > 42) return;
      const level = run.mark === 'double' ? 2 : 1;
      result = level === 2 ? 'Flying post' : 'Lake post';
      elapsed = (LIMIT - run.left).toFixed(1) + 's';
      stop();
      if (g.state.flag(FLAG) < level) g.state.commitReward(() => g.state.setFlag(FLAG, level));
      receipt = 5;
      works.open(g.state.flag(FLAG));
      g.hud.log('Kit · “Four signatures. All hers.”  ' + result + ' · ' + elapsed, 'npc');
    },
  });
  g.plateFns.push(() => {
    if (p.x > -101 || !free() || onPad()) return;
    if (!run && p.distanceToSquared(box) < 14 ** 2)
      g.hud.plate('petition_box', label.copy(box).setY(box.y + 3.45), { name: 'Biscuit’s petition', title: 'Open the horses’ tap', cls: 'npc' });
    if (run?.mark === 'none' && p.distanceToSquared(lever) < 22 ** 2)
      g.hud.plate('petition_press', label.copy(lever).setY(lever.y + 3.56), { name: 'West Road', title: 'Jump or stamp by hand', cls: 'npc' });
    if (p.distanceToSquared(kit) < 13 ** 2)
      g.hud.plate('petition_kit', label.copy(kit).setY(kit.y + 2.2), { name: 'Kit Bell', title: receipt > 0 && elapsed ? '“Four signatures. All hers.”' : 'Water keeper', cls: 'npc' });
  });
}
