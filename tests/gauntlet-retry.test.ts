// Exercise the actual courts, gates, delayed spawns, links, death and respawn.
// Battles are shortened by removing robots between waves, never by skipping a door.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from './built-world';

after(close);
test('the Gauntlet shelters the switch, holds earned courts and pays only a live finish', async () => {
  Object.assign(globalThis, { innerWidth: 852, innerHeight: 393 });
  const { game, mod } = await buildGame();
  const g = game as any, e = g.east, pl = g.player, st = g.state, mobs = g.mobs, combat = g.combat;
  const cp = mod.spots.courtCheckpoint;
  const lever = g.interact.list.find((i: any) => i.id === 'gauntlet_start');
  const desk = g.interact.list.find((i: any) => i.id === 'shift_crew');
  const job = st.d.quests.q_gauntlet = { state: 'active', prog: [0, 0] };
  const banners: string[] = [];
  g.hud = new Proxy(g.hud, { get: (hud, key) => key === 'banner' ? (a: string, b: string) => banners.push(a + ' ' + b) : hud[key] });
  mobs.outdoor = false;
  const place = (court: number) => {
    const p = cp(court);
    assert.equal(g.ground.check(p.x, p.y, p.z), 'ok', 'raised floor ' + court);
    pl.placeUnchecked(p.x, p.y, p.z, p.yaw);
  };
  const die = (src?: any) => {
    pl.invuln = 0;
    combat.hurtPlayer(100000, pl.pos, 0, src);
    assert.ok(pl.dead);
    const n = banners.length;
    e.updateGauntlet(5);
    mobs.update(.01);
    assert.equal(banners.length, n, 'DOWN owns the death screen');
    assert.equal(e.gMobs.length, 0);
    combat.respawn();
    assert.equal(pl.dead, false);
    assert.equal(st.d.hp, st.maxHp);
    assert.equal(combat.checkpoint, null);
    assert.equal(e.gState, 'idle');
    assert.ok(e.doors.every((d: any) => d.want));
    assert.ok(pl.pos.distanceTo(lever.pos) < lever.radius);
  };
  const wave = (n: number) => {
    assert.ok(e.gState === 'pre' || e.gState === 'between');
    e.updateGauntlet(3.3);
    assert.equal(e.gState, 'fight');
    assert.equal(e.gWave, n - 1);
    assert.ok(e.doors.every((d: any) => !d.want));
    const p = pl.pos.clone();
    pl.invuln = 6;
    for (let i = 0; i < 12; i++) mobs.update(.25);
    const enemies = [...e.gMobs];
    assert.equal(enemies.length, [9, 6, 4, 3, 10][n - 1]);
    for (const m of enemies) assert.ok(m.home.distanceTo(p) > 4, 'an open lane on arrival');
    return enemies;
  };
  const clear = (enemies: any[]) => {
    for (const m of enemies) if (m.alive) mobs.remove(m);
    e.updateGauntlet(3.3);
  };

  // The player can be under fire on the doorstep. Crossing cancels the shot, the warning
  // and the next queued shot, before interacting with the console.
  pl.placeUnchecked(88, .9, -190, Math.PI);
  const yard = mobs.spawn('sentry', { level: 18, x: 88, z: -184, aggro: true });
  mobs.update(.85);
  yard.forceAttack(yard.attacks.find((a: any) => a.id === 'arc'));
  assert.ok(yard.tele);
  let fired = false;
  mobs.after(.01, yard, () => { fired = true; });
  mobs.wave(yard, { radius: 14, speed: 8, dmg: 1 });
  combat.enemyShot(yard.pos, pl.pos.clone().sub(yard.pos).normalize(), 12, 200, .24, 0xff6666, yard);
  combat.strike(pl.pos.clone(), 1, 4, 999, 0xff6666, yard, 'bolt');
  const warning = combat.strikes.at(-1).tele;
  assert.ok(mobs.waves.length && combat.shots.length && combat.strikes.length);
  assert.ok(yard.targetable);
  pl.pos.z = -192.2;
  pl.invuln = 0;
  assert.equal(combat.hurtPlayer(70, yard.pos, 0, yard), false, 'first frame in the gate');
  assert.equal(yard.takeHit({ dmg: 50 }), 0, 'the same wall works both ways');
  mobs.update(.03);
  assert.equal(yard.tele, null);
  assert.equal(yard.aggro, false);
  assert.equal(yard.targetable, false);
  assert.equal(mobs.waves.length, 0);
  assert.equal(combat.shots.length, 0);
  assert.equal(combat.strikes.length, 0);
  assert.ok(warning.life >= warning.dur, 'no orphaned warning on the switch');
  assert.equal(fired, false);
  assert.equal(lever.enabled(), true);
  place(0);
  assert.equal(desk.enabled(), false);
  desk.onUse();
  assert.ok(!st.flag('shift_crew'));
  lever.onUse();
  die(); // the pre-fight delay must not declare a wave
  assert.match(lever.label(), /Court I · Waves 1/);
  lever.onUse();
  e.updateGauntlet(3.3);
  mobs.update(.26);
  assert.equal(e.gMobs.length, 1);
  die();
  mobs.update(3);
  assert.equal(e.gMobs.length, 0, 'the pending swarm was cancelled');
  lever.onUse();
  clear(wave(1)); clear(wave(2));
  assert.deepEqual(combat.checkpoint, cp(1));
  assert.ok(e.doors[1].want && !e.doors[2].want);
  e.updateGauntlet(7);
  assert.equal(e.gState, 'between', 'wait until the player enters the next court');
  place(1);
  clear(wave(3));
  const outsider = mobs.spawn('riveter', { level: 18, x: 62, z: -214.5 });
  const [volt, ...partners] = wave(4), link = volt.mech.tricks.find((t: any) => t.id === 'link');
  const { readMech } = await load('/src/ui/mechRead.ts');
  assert.ok(link);
  assert.equal(link.count, 2);
  assert.equal(readMech(g, volt).word, 'Linked');
  assert.ok(link.links.every((l: any) => partners.includes(l.o)), 'no links through the wall');
  assert.equal(link.takenMul(), .3);
  // Drive an actual roll across one line on the built floor, then walk
  // into the second one. Crossing costs health only without the roll.
  const middle = volt.pos.clone().lerp(partners[0].pos, .5);
  const dir = partners[0].pos.clone().sub(volt.pos).normalize();
  pl.placeUnchecked(middle.x - 2 * dir.z, .91, middle.z + 2 * dir.x);
  pl.invuln = pl.stunT = pl.rollCd = 0; pl.downT = -1;
  assert.ok(pl.startRoll(dir.z, -dir.x));
  const full = st.d.hp;
  for (let i = 0; i < 17; i++) { pl.update(1/30); g.physics.step(1/30); link.update(1/30); }
  assert.equal(st.d.hp, full);
  assert.equal(link.count, 1);
  assert.equal(pl.rolling, false);
  pl.pos.lerpVectors(volt.pos, partners[1].pos, .5);
  link.update(.01);
  assert.ok(st.d.hp < full);
  assert.equal(link.count, 0);
  assert.equal(link.takenMul(), 1);
  assert.match(e.waveHint(3), /Links return · 9s/);
  assert.equal(readMech(g, volt).word, 'Shield down');
  place(1);
  link.update(9.1);
  assert.equal(link.count, 2);
  assert.equal(readMech(g, volt).word, 'Linked');
  for (const m of partners) mobs.remove(m);
  link.update(1.1);
  assert.equal(link.count, 0, 'destroyed Riveters cannot power the shield again');
  assert.equal(readMech(g, volt).answer, 'Hit Volt');
  assert.equal(outsider.alive, true);
  // Volt may already be aiming its next beam when the earlier lightning lands.
  combat.clearShots();
  volt.atk = volt.attacks.find((a: any) => a.id === 'storm');
  combat.strike(pl.pos.clone(), .1, 3, 2, 0x7ff0ff, volt, 'bolt');
  volt.atk = volt.attacks.find((a: any) => a.id === 'arc');
  pl.invuln = 0;
  combat.updateStrikes(.2);
  assert.match(combat.lastHurt.by, /storm/);
  assert.match(combat.lastHurt.avoid, /lightning circles/);
  die(volt);
  assert.match(banners.at(-1)!, /DOWN.*Roll across the beam/);
  assert.match(lever.label(), /Court II · Waves 3/);
  assert.equal(lever.pos.x, cp(1).x);
  assert.equal(g.resolvePos(pl.pos.x, pl.pos.y, pl.pos.z, 0).z, -186, 'a reload still starts outside');
  const paid: number[] = [], xp: number[] = [];
  g.loot.scrip = (_: unknown, n: number) => paid.push(n);
  st.addXp = (n: number) => xp.push(n);
  lever.onUse();
  assert.equal(e.runWay().x, cp(1).x);
  clear(wave(3)); clear(wave(4));
  assert.deepEqual(combat.checkpoint, cp(2));
  place(2);
  for (const m of wave(5)) mobs.remove(m);
  die(); // simultaneous loss of the player and the last robot
  assert.ok(!st.flag('gauntlet_clear'));
  assert.equal(desk.enabled(), false);
  assert.deepEqual(paid, []);
  assert.match(lever.label(), /Court III · Wave 5/);
  lever.onUse();
  clear(wave(5));
  assert.ok(st.flag('gauntlet_clear'));
  assert.deepEqual(paid, [900]);
  assert.deepEqual(xp, [6000]);
  e.updateGauntlet(5);
  assert.equal(lever.pos.x, cp(0).x);
  assert.equal(e.retrying, false);
  assert.equal(combat.checkpoint, null);

  // The map pins the real apron, reached through both gates. Neither a stale
  // invocation from the old site nor a reload can certify an unearned roll.
  const { GUIDE_TARGETS } = await load('/src/systems/guide.ts');
  const route = () => GUIDE_TARGETS.map((f: Function) => f('flag:shift_crew')).find(Boolean);
  assert.deepEqual(job.prog, [1, 0]);
  assert.deepEqual(route().via, { x: 78, z: -203 });
  assert.equal(route().x, desk.pos.x);
  assert.equal(route().z, desk.pos.z);
  assert.equal(desk.enabled(), true);
  assert.equal(lever.enabled(), false, 'do not accidentally replay on the way to the desk');
  place(0);
  lever.onUse();
  assert.equal(e.gState, 'idle');
  // Both the old desk location and the fallback chosen for a different
  // world stamp lead in through the same open entrance.
  for (const current of [false, true]) {
    st.d.world = current ? st.world : 'before-desk-move';
    st.d.playTime = 3600;
    st.d.pos = [94, g.terrain.h(94, -186), -186];
    const at = g.placeFromSave();
    assert.equal(g.placed.how, current ? 'saved' : 'other-world');
    assert.equal(g.ground.check(at.x, at.y, at.z), 'ok');
    pl.placeUnchecked(at.x, at.y, at.z, at.yaw);
    assert.deepEqual(route().via, { x: 88, z: -194.5 });
    assert.deepEqual(job.prog, [1, 0]);
  }
  desk.onUse();
  assert.ok(!st.flag('shift_crew'));
  assert.ok(mod.state.State.load()!.flags.gauntlet_clear);
  const { CREW_ROLL } = await load('/src/data/shift.ts');
  pl.placeUnchecked(desk.pos.x, CREW_ROLL.floor, desk.pos.z, 0);
  assert.equal(route().via, undefined);
  assert.equal(mobs.insideCourt, true);
  assert.equal(g.ground.check(pl.pos.x, pl.pos.y, pl.pos.z), 'ok');
  g.interact.update();
  assert.equal(g.interact.current.id, 'shift_crew');
  desk.onUse();
  assert.equal(desk.enabled(), false);
  assert.deepEqual(job.prog, [1, 1]);
  assert.equal(lever.enabled(), true, 'replays remain available once the roll is signed');
  assert.ok(mod.state.State.load()!.flags.shift_crew);

  // Walking out abandons the held court. A replay earns only its ordinary replay loot.
  place(0);
  lever.onUse();
  clear(wave(1)); clear(wave(2));
  die();
  assert.equal(lever.pos.x, cp(1).x);
  pl.pos.set(88, .9, -190);
  e.updateGauntlet(.01);
  mobs.update(.01);
  assert.equal(e.retrying, false);
  assert.equal(yard.targetable, true);
  assert.equal(mobs.sealed, false);
  assert.equal(lever.pos.x, cp(0).x);
  place(0);
  lever.onUse();
  clear(wave(1)); clear(wave(2));
  place(1);
  clear(wave(3)); clear(wave(4));
  place(2);
  clear(wave(5));
  e.updateGauntlet(5);
  assert.deepEqual(paid, [900, 300]);
  assert.deepEqual(xp, [6000]);

  // The endless mode ends on a death. It does not retain waves or earn a story retry.
  const shift = g.overtime.shift;
  st.setFlag('titan_dead');
  st.setFlag('zone_card');
  const purse = st.d.scrip;
  place(0);
  assert.match(lever.label(), /Long Shift open/);
  shift.start();
  e.startGauntlet();
  assert.equal(e.gState, 'idle', 'no normal run on top of an endless one');
  assert.deepEqual(combat.checkpoint, cp(0));
  shift.update(3);
  die();
  assert.equal(shift.on, false);
  assert.equal(e.retrying, false);
  assert.deepEqual(paid, [900, 300]);

  // A real melee death dispatches playerDeath during Mobs.update. Removing the
  // entire wave from inside that callback used to crash before the next frame.
  mobs.clear();
  shift.start();
  shift.update(3);
  mobs.update(2);
  pl.invuln = 0;
  st.d.hp = 1;
  const mite = shift.mobs.find((m: any) => m.kind === 'mite' && mobs.list.indexOf(m) > 0);
  assert.ok(mite);
  mite.pos.set(pl.pos.x, pl.pos.y, pl.pos.z - 1.05);
  mite.yaw = 0;
  assert.ok(mite.forceAttack(mite.attacks.find((a: any) => a.type === 'melee')));
  mobs.update(.8);
  shift.update(.8);
  assert.ok(pl.dead);
  assert.equal(shift.on, false);
  assert.equal(mobs.list.length, 0);
  combat.respawn();
  assert.equal(combat.checkpoint, null);
  assert.ok(pl.pos.distanceTo(lever.pos) < lever.radius);
  assert.deepEqual(paid, [900, 300]);

  // Walking out after a clear still pays for that wave once and frees the court.
  assert.equal(st.d.scrip, purse);
  shift.start();
  shift.update(3);
  mobs.update(2);
  assert.ok(shift.mobs.length);
  for (const robot of shift.mobs) mobs.remove(robot);
  shift.update(2);
  pl.pos.set(88, .9, -190);
  shift.update(3);
  shift.update(3);
  assert.equal(shift.on, false);
  assert.equal(e.retrying, false);
  assert.equal(mobs.bounds, null);
  assert.equal(combat.checkpoint, null);
  const { SHIFT } = await load('/src/data/overtime.ts');
  assert.equal(st.d.scrip, purse + SHIFT.perWave);
  assert.deepEqual(paid, [900, 300]);
});
