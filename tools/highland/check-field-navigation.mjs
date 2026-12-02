// Run against a production build. Stage each location once and drive its shipping controls
// using Chromium touch input in a 402 x 874 viewport. The fixed clock samples every game frame.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

const session = process.env.MEDIA_SESSION || 'highland-phone-navigation';
const b = await connect(browserUrl(session));
const call = (name, ...args) =>
  b.eval('phone.' + name + '(' + args.map((a) => JSON.stringify(a)).join(',') + ')');
const step = (n) => call('step', n);
const touch = (type, point) =>
  b.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: point ? [{ x: point[0], y: point[1], id: 1, radiusX: 4, radiusY: 4, force: 0.7 }] : [],
  });

function setupPhone() {
  const g = game,
    G = GOLDEN,
    H = window.__golden,
    cam = g.cameraRig,
    p = g.player;
  const guide = g.systems.find((s) => s.poi?.id === 'quest_target');
  const vec = () => p.pos.clone();
  const round = (v) => Math.round(v * 1000) / 1000;
  const ground = (x, z) => g.terrain.h(x, z);
  let sample = null,
    enemy = null,
    goal = null,
    lastYaw = 0;
  const dir = vec(),
    torso = vec(),
    oldPick = guide.pick.bind(guide);
  guide.pick = () => goal || oldPick();
  G.hideDev();
  G.clearMobs();
  G.noCamps();
  G.level(14);
  G.heal();
  for (const k of [
    'move',
    'quest',
    'dodge',
    'kit',
    'night',
    'elite',
    'skills',
    'mount',
    'swap',
    'aim',
    'sprint',
    'map',
  ])
    g.state.d.flags['tip_' + k] = 1;
  g.coach?.queue.splice(0);

  function checkRay(origin) {
    dir.subVectors(g.camera.position, origin);
    const len = dir.length();
    if (len < 0.1) return false;
    dir.divideScalar(len);
    const hit = g.physics.raycast(origin, dir, len - 0.08, 0xffff0001)?.dist;
    const drawn = g.chunks.camOcc.sweep(origin, dir, len - 0.08, 0.01);
    return Math.min(hit ?? Infinity, drawn ?? Infinity) < len - 0.08;
  }
  function observe() {
    if (!sample) return;
    sample.frames++;
    const yawChange = cam.yaw - lastYaw;
    sample.turn += Math.atan2(Math.sin(yawChange), Math.cos(yawChange));
    lastYaw = cam.yaw;
    torso.copy(p.pos);
    torso.y += 1.0;
    const blocked = checkRay(torso);
    if (blocked || checkRay(cam.target)) {
      sample.occluded++;
      if (sample.examples.length < 3)
        sample.examples.push({
          frame: sample.frames,
          x: round(p.pos.x),
          z: round(p.pos.z),
          yaw: round(cam.yaw),
          eye: round(cam.eyeAmount),
          blocked,
        });
    }
    const d = g.camera.position.distanceTo(torso);
    sample.minLens = Math.min(sample.minLens, d);
    sample.maxLens = Math.max(sample.maxLens, d);
    sample.eyePeak = Math.max(sample.eyePeak, cam.eyeAmount);
    if (cam.aimBlend) sample.blendFrames++;
    if (enemy && enemy.state !== sample.states[sample.states.length - 1]) sample.states.push(enemy.state);
  }
  H.freeze();
  window.phone = {
    step(n) {
      const target = H.frame + n;
      return new Promise((resolve) => {
        H.post = () => {
          observe();
          if (H.frame >= target) {
            H.freeze();
            H.post = null;
            resolve();
          }
        };
        H.thaw();
      });
    },
    place(x, z, yaw = 0) {
      sample = null;
      goal = null;
      enemy = null;
      // Use the ground under the player; a market awning or suspended box may be overhead.
      const surface = g.physics.raycast(
        vec().set(x, ground(x, z) + 1.65, z),
        vec().set(0, -1, 0),
        3,
        0xffff0001,
      );
      G.place(x, z, yaw, surface?.point.y ?? ground(x, z));
      cam.snap(yaw + Math.PI, 0.2);
    },
    watch() {
      lastYaw = cam.yaw;
      sample = {
        frames: 0,
        occluded: 0,
        minLens: Infinity,
        maxLens: 0,
        turn: 0,
        eyePeak: 0,
        blendFrames: 0,
        states: [],
        examples: [],
      };
    },
    finish() {
      const out = {
        ...sample,
        turn: round(sample.turn),
        minLens: round(sample.minLens),
        maxLens: round(sample.maxLens),
        eye: round(cam.eyeAmount),
        rifleRounds: g.combat.shooter.mag,
      };
      sample = null;
      return out;
    },
    fight() {
      G.weapon('rivet_rifle');
      enemy = G.spawn('riveter', 181, -149, { level: 13, aggro: true, hpMul: 4 });
      p.invuln = 20;
      return enemy.hp;
    },
    aimCorrection() {
      const toward = enemy.center(vec()).sub(g.camera.position).normalize();
      const view = g.camera.getWorldDirection(vec());
      const yaw = Math.atan2(-toward.x, -toward.z) - Math.atan2(-view.x, -view.z);
      const pitch = Math.asin(view.y) - Math.asin(toward.y);
      const radiansPerPixel =
        (0.0052 * g.input.lookSensitivity * (g.state.d.settings.adsSens ?? 0.8) * g.camera.fov) /
        cam.fpFovNow;
      const clamp = (v) => Math.max(-145, Math.min(145, v));
      return {
        x: clamp(-Math.atan2(Math.sin(yaw), Math.cos(yaw)) / radiansPerPixel),
        y: clamp(pitch / radiansPerPixel),
        hp: enemy.hp,
      };
    },
    button(id) {
      const el = document.querySelector('[data-act="' + id + '"]'),
        r = el.getBoundingClientRect();
      if (!r.width || !r.height) throw Error('Hidden button ' + id);
      return [r.x + r.width / 2, r.y + r.height / 2];
    },
    goal(x, z) {
      goal = { x, z, label: 'Destination' };
      guide.refreshT = 0;
      return { direct: guide.router.clear(p.pos, goal), start: [round(p.pos.x), round(p.pos.z)] };
    },
    steer() {
      const t = guide.target,
        dx = t.x - p.pos.x,
        dz = t.z - p.pos.z,
        span = Math.hypot(dx, dz);
      cam.forward(dir);
      const strength = Math.min(48, span * 19),
        scale = strength / Math.max(0.0001, span);
      return {
        finger: [86 + (-dir.z * dx + dir.x * dz) * scale, 660 - (dir.x * dx + dir.z * dz) * scale],
        remaining: Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z),
        pos: [round(p.pos.x), round(p.pos.z)],
        hop: [round(t.x), round(t.z)],
        label: t.label,
        text: guide.mark.textContent,
        visible: guide.mark.classList.contains('on') && Number(getComputedStyle(guide.mark).opacity) > 0.5,
      };
    },
  };
}

async function place(x, z, yaw = 0) {
  await call('place', x, z, yaw);
  await step(40);
}
async function orbit(name) {
  await call('watch');
  for (let turn = 0; turn < 8; turn++) {
    await touch('touchStart', [329, 292]);
    for (let k = 1; k <= 6; k++) {
      await touch('touchMove', [329 - 28 * k, 292]);
      await step(3);
    }
    await touch('touchEnd');
    await step(2);
  }
  const result = await call('finish');
  console.log(name, JSON.stringify(result));
  return result;
}
async function tap(id) {
  await touch('touchStart', await call('button', id));
  await step(2);
  await touch('touchEnd');
}
async function walk(name, start, end) {
  await place(...start);
  const from = await call('goal', ...end);
  await step(3);
  await touch('touchStart', [86, 660]);
  let t = await call('steer'),
    distance = 0,
    gateSeen = false;
  const corners = new Set(),
    text = new Set();
  let frames = 0;
  for (; frames < 900 && t.remaining > 1.75; frames += 6) {
    const prev = t;
    if (t.label === 'East Gate') gateSeen = true;
    if (t.visible && t.label === 'East Gate') text.add(t.text);
    if (t.label === 'Path' || t.label === 'East Gate') corners.add(t.hop.join(','));
    await touch('touchMove', t.finger);
    await step(6);
    t = await call('steer');
    distance += Math.hypot(t.pos[0] - prev.pos[0], t.pos[1] - prev.pos[1]);
  }
  await touch('touchEnd');
  const result = {
    name,
    from,
    end,
    frames,
    travel: +distance.toFixed(2),
    remaining: +t.remaining.toFixed(2),
    pos: t.pos,
    gateSeen,
    gateCaption: [...text].slice(0, 3),
    corners: [...corners],
  };
  console.log('walk', JSON.stringify(result));
  return result;
}

try {
  const base = (process.argv[2] || 'http://127.0.0.1:5197').replace(/\/$/, '');
  await b.viewport(402, 874, 1);
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
  await b.initScript(readFileSync(new URL('../golden/init.js', import.meta.url), 'utf8'));
  await b.open(base + '/?golden&dev&nosw&q=low');
  for (let i = 0; i < 180 && !(await b.eval('!!window.game?.started && !!window.game?.mobs')); i++)
    await new Promise((r) => setTimeout(r, 200));
  await b.eval(readFileSync(new URL('../golden/lib.js', import.meta.url), 'utf8'));
  await b.eval('(' + setupPhone.toString() + ')()');

  const sweeps = [];
  for (const [name, x, z] of [
    ['Weaponsmith awning', -48, -5.85],
    ['Market parts stall', -39, -33.57],
    ['Docks west stack', 44.45, 164],
    ['Docks east stack', 48.0, 165],
  ]) {
    await place(x, z);
    sweeps.push(await orbit(name));
  }
  await place(173.6, -143.6, Math.atan2(181 - 173.6, -149 + 143.6));
  const initialHP = await call('fight');
  await step(70);
  const combat = await orbit('Rivet Row live orbit');
  await call('watch');
  await tap('aim');
  await step(42);
  const beforeFire = await b.eval('game.combat.shooter.mag');
  for (let i = 0; i < 12; i++) {
    const d = await call('aimCorrection');
    if (Math.hypot(d.x, d.y) < 3) break;
    await touch('touchStart', [220, 270]);
    await touch('touchMove', [220 + d.x, 270 + d.y]);
    await step(2);
    await touch('touchEnd');
  }
  await tap('fire');
  await step(14);
  const damage = initialHP - (await call('aimCorrection')).hp;
  await tap('aim');
  await step(45);
  const ads = await call('finish');
  console.log('aim and release', JSON.stringify({ ...ads, damage }));

  const walks = [];
  for (const [name, a, z] of [
    ['Blast Wall outbound', [-8, 8], [24, -9]],
    ['Blast Wall inbound', [24, -9], [-8, 8]],
    ['Blast Wall north approach', [-2, -18], [20, -17]],
    ['Blast Wall south approach', [20, 17], [-2, 18]],
    ['Docks stack outbound', [46.2, 170], [55.4, 157.5]],
    ['Docks stack inbound', [55.4, 157.5], [46.2, 170]],
    ['Plumb boulder outbound', [155.8, 122.17], [169.5, 122.17]],
    ['Plumb boulder inbound', [169.5, 122.17], [155.8, 122.17]],
  ])
    walks.push(await walk(name, a, z));

  for (const r of [...sweeps, combat]) {
    assert(Math.abs(r.turn) > Math.PI * 2, 'Incomplete touch orbit');
    assert.equal(r.occluded, 0, 'Occluded camera');
  }
  assert(
    combat.states.some((s) => s === 'active' || s === 'windup'),
    'Enemy never attacked',
  );
  assert(
    ads.eyePeak > 0.98 && ads.eye < 0.02 && ads.blendFrames > 0 && ads.rifleRounds < beforeFire && damage > 0,
    'ADS or aimed hit failed',
  );
  assert.equal(ads.occluded, 0, 'Camera crossed scenery while aiming');
  for (const r of walks) {
    assert(r.remaining <= 1.75, r.name);
    assert(r.corners.length > 0, r.name + ' had no intermediate guidance');
  }
  assert(
    walks.slice(0, 4).every((r) => r.gateSeen && r.gateCaption.some((c) => c.includes('East Gate'))),
    'East Gate entrance unidentified',
  );
  assert(
    walks.slice(2).every((r) => !r.from.direct),
    'Expected a genuinely obstructed approach',
  );
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  b.close();
  execFileSync('agent-browser', ['close'], {
    env: { ...process.env, AGENT_BROWSER_SESSION: session },
    stdio: 'ignore',
  });
}
