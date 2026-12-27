// Run with node --test --import tsx src/world/vault.test.ts.
// Keep the headless harness and Node types outside the browser compilation.
const nodeTest = 'node:test', strict = 'node:assert/strict', harness = '../../tests/built-world.ts';
const { test, before, after } = await import(nodeTest);
const { default: assert } = await import(strict);
const { buildGame, close, load } = await import(harness);
let world: Awaited<ReturnType<typeof buildGame>>;
async function preloadWarden() {
  const models = await load('/src/gfx/models.ts');
  await models.loadModels(['warden'], 1);
  assert.ok(models.hasModel('warden'));
}
before(async () => { world = await buildGame(); });
after(close);

test('the Vault pit floor is walkable in both directions below the east shuttle', () => {
  const { player, physics } = world.game;
  for (const x of [197, 199.544, 202]) {
    for (const dir of [1, -1]) {
      player.placeUnchecked(x, -69.975, dir === 1 ? -28 : -21);
      const step = player.pos.clone().set(0, -0.02, dir * 0.08);
      for (let i = 0; i < 90; i++) {
        player.grounded = player.moveBy(step);
        physics.step(1 / 60);
      }
      assert.ok(dir === 1 ? player.pos.z > -21.4 : player.pos.z < -27.6, 'blocked at ' + player.pos.toArray());
      assert.ok(Math.abs(player.pos.y + 70) < 0.08);
    }
  }
});

test('Vault forgets partial answers but keeps the first certification across a supply trip', () => {
  const { game: g } = world;
  const v = g.vault;
  const guide = g.systems.find((s: { constructor: { name: string } }) => s.constructor.name === 'Guide');
  const target = () => guide.route(guide.pick());
  const prompt = (id: string) => g.interact.list.find((i: { id: string }) => i.id === id);
  const exit = prompt('vault_leave');
  g.travel = (trip: { interior: string | null; x: number; y: number; z: number; onArrive: () => void }) => {
    g.interior = trip.interior;
    g.player.placeUnchecked(trip.x, trip.y + 0.03, trip.z);
    trip.onArrive();
  };
  const plate = (i: number) => {
    g.player.grounded = true;
    g.player.pos.set(200, -70, 55);
    v.updateLogic(1 / 60);
    g.player.pos.set(i % 2 ? 206.5 : 193.5, -70, i < 2 ? 51.5 : 38.5);
    v.updateLogic(1 / 60);
  };

  v.enter();
  assert.equal(target().label, 'Repeat the lights');
  assert.ok(!target().mapOnly);
  plate(v.seq[0]);
  assert.ok(target().mapOnly, 'keep the marker off the pylon');
  assert.match(exit.label(), /reset/);
  plate((v.seq[1] + 1) % 4);
  assert.equal(v.step, 0);
  assert.ok(v.errT > 0);
  exit.onUse();
  v.enter();
  assert.equal(v.round, 0);
  assert.equal(target().label, 'Repeat the lights');
  g.player.pos.set(200, -70, 55);
  v.updateLogic(1);
  for (let round = 0; round < 3; round++) {
    for (const i of [...v.seq]) plate(i);
    assert.equal(v.round, round + 1);
  }
  assert.equal(target().label, 'Open passage');
  assert.doesNotMatch(exit.label(), /reset/);
  const xp = g.state.d.xp;
  exit.onUse();
  v.enter();
  assert.equal(v.round, 3);
  assert.equal(v.stage, 'combatWait');
  assert.equal(v.doors[0].col, null);
  assert.ok(v.doors[2].col);
  assert.equal(g.state.d.xp, xp);
  assert.equal(target().label, 'Open passage');
  assert.equal(v.step, 0);
  assert.equal(g.state.flag('vault_pass'), 1);

  // Start at the post-fight boundary and exercise the actual chest and lift.
  v.stage = 'done';
  g.state.setFlag('vault_clear');
  g.player.pos.set(200, -54, -77);
  assert.equal(target().label, "Examiner's chest");
  prompt('vault_chest').onUse();
  assert.equal(target().label, 'Return to the surface');
  prompt('vault_exit').onUse();
  v.enter();
  assert.equal(target().label, 'Surface lift');
  g.player.pos.z = 65;
  assert.equal(target().label, 'Repeat the lights');
  assert.ok(g.state.flag('vault_chest'));
});

test('Warden retries land on the fixed deck even with the shuttle at the far stop', async () => {
  await preloadWarden();
  const { game: g } = world, v = g.vault, p = g.player;
  g.interior = 'vault';
  v.reset();
  const old = g.hooks.wardenScene;
  g.hooks.wardenScene = () => true;
  try {
    v.startBoss();
    const cp = g.combat.checkpoint;
    cp.onRespawn();
    assert.equal(v.stage, 'bossWait');
    assert.ok(cp.z < -38.5 && cp.z > -42, 'checkpoint outside the fixed landing at ' + cp.z);
    p.placeUnchecked(cp.x, cp.y + .2, cp.z, cp.yaw);
    const down = p.pos.clone().set(0, -.05, 0);
    for (let i=0; i<20; i++) { p.grounded = p.moveBy(down); g.physics.step(1/60); }
    assert.ok(p.grounded && Math.abs(p.pos.y+54) < .12, 'solid exam floor at ' + p.pos.toArray());
  } finally { g.hooks.wardenScene = old; }
});

test('the gallery lift gives a true boarding window and holds both stops', async () => {
  const { game: g } = world;
  const { galleryPath, boarding } = await load('/src/world/vault-ascent.ts');
  const pos = g.player.pos.clone();
  const height = (t: number) => { galleryPath(t,pos); return pos.y + 70; };
  let lit = 0, top = 0;
  for (let i = 0; i < 900; i++) {
    const t = i / 100, h = height(t);
    assert.ok(h >= 4.199 && h <= 9.001);
    assert.ok(Math.abs(h-height(t+.01)) < .033, 'smooth drive through the rack');
    assert.ok(Math.abs(h-height(t+9)) < 1e-6);
    if (h === 9) top++;
    if (!boarding(t)) continue;
    lit++;
    assert.ok(h < 4.201 && height(t+.59) < 4.201, 'the brake stays on after a lit jump');
  }
  assert.ok(lit >= 164 && top >= 224);
});

test('a fall can return only to a ledge the hero actually stood on this visit', () => {
  const g = world.game, v = g.vault, pl = g.player;
  const prompt = g.interact.list.find((i: { id: string }) => i.id === 'vault_retry');
  const stand = (x: number, y: number, z: number, grounded = true) => {
    pl.placeUnchecked(200 + x, -70 + y + .03, z);
    pl.grounded = grounded;
    v.ascent.update();
  };
  const fall = () => stand(6,0,-35);
  g.interior = 'vault';
  v.reset();
  v.stage = 'ascent';
  fall();
  assert.equal(prompt.enabled(), false);
  stand(3,2.9,-24.2);       // moving shuttle
  stand(7.2,2.9,-24.3,false);
  fall();
  assert.equal(prompt.enabled(), false);
  const checkpoint = { ...g.combat.checkpoint };
  const before = JSON.stringify(g.state.d);
  for (const [x,y,z,label] of [[7,2.9,-23,'East landing'],[7.2,4.2,-31,'Lift steps'],[-1,12.6,-14,'South balcony']] as const) {
    stand(x,y,z);
    assert.equal(prompt.enabled(), false);
    stand(7.2,4.2,-36.2);   // not a new ledge
    fall();
    assert.equal(prompt.enabled(), true);
    assert.match(prompt.label(), new RegExp(label));
    pl.grounded = false;
    prompt.onUse();
    assert.ok(pl.pos.y < -69.9, 'airborne press ignored');
    pl.grounded = true;
    prompt.onUse();
    assert.ok(Math.abs(pl.pos.y - (-70 + y)) < .12);
    assert.equal(prompt.enabled(), false);
    const step = pl.pos.clone().set(0,-.042,0);
    for (let i = 0; i < 6; i++) { pl.grounded = pl.moveBy(step); g.physics.step(1/60); }
    assert.ok(pl.grounded && Math.abs(pl.pos.y - (-70 + y)) < .12, 'solid return at ' + label);
    assert.equal(v.stage, 'ascent');
  }
  assert.deepEqual(g.combat.checkpoint, checkpoint);
  assert.equal(JSON.stringify(g.state.d), before);
  fall();
  v.stage = 'bossWait';
  prompt.onUse();
  assert.ok(pl.pos.y < -69.9);
  v.reset();
  v.stage = 'ascent';
  fall();
  assert.equal(prompt.enabled(), false);
});

test('Jacks have a clear sight line across the old sparring pillars and stay inside the arcade', () => {
  const { game: g, mod } = world;
  const point = g.player.pos.clone(), direction = point.clone().set(1,0,0);
  for (const z of [1.6,2,16,16.4]) {
    point.set(188,-68.9,z);
    assert.ok(!g.physics.raycast(point,direction,24,mod.physics.RAY_WORLD), 'opaque obstruction at ' + z);
    for (const side of [-1,1]) {
      point.set(200+side*13.3,-70,z);
      g.vault.clamp(point,.75);
      assert.ok(Math.abs(point.x-200)+.75 < 12.5);
    }
  }
});

test('tap and held jumps on the signal reach the gallery at 30 and 60 Hz', () => {
  const g = world.game, pl = g.player, v = g.vault;
  g.interior = 'vault';
  v.reset();
  v.stage = 'ascent';
  const lift = v.ascent.lift, f = pl.pos.clone();
  for (const hz of [30,60]) for (const reaction of [.1,1.6]) for (const hold of [false,true]) {
    const frame = (dx=0,dz=0,jump=false) => {
      const dt = 1/hz;
      g.cameraRig.forward(f);
      g.input.moveX = dx * -f.z + dz * f.x;
      g.input.moveY = dx * f.x + dz * f.z;
      if (jump) g.input.press('jump');
      g.movers.update(dt);
      pl.update(dt);
      g.physics.step(dt);
      v.ascent.update();
      g.input.endFrame();
      if (jump && !hold) g.input.release('jump');
    };
    pl.placeUnchecked(207.2,-65.72,-32.94,Math.PI);
    lift.t = 6.375 + reaction - .2;
    for (let i = 0; i < hz*.2; i++) frame();
    assert.ok(pl.grounded && v.ascent.signal.visible);
    for (let i = 0; i < hz*.67; i++) frame(0,-1,i===0);
    g.input.release('jump');
    for (let i = 0; i < hz*.5; i++) frame();
    assert.ok(pl.grounded && Math.abs(pl.pos.y-lift.obj.position.y)<.15, 'board ' + pl.pos.toArray());
    for (let i = 0; i < hz*5 && lift.t < 11.1; i++) frame();
    assert.ok(pl.grounded && Math.abs(pl.pos.y+61)<.15, 'ride ' + pl.pos.toArray());
    for (let i = 0; i < hz*.67; i++) frame(-.707,-.707,i===0);
    g.input.release('jump');
    for (let i = 0; i < hz*.5; i++) frame();
    assert.ok(pl.grounded && pl.pos.x < 205.5 && pl.pos.z < -37.5 && Math.abs(pl.pos.y+61)<.15,
      'north gallery ' + pl.pos.toArray());
  }
});

test('the brass signal holds for a full press and release on all three shuttle runs', async () => {
  const { SHUTTLES } = await load('/src/world/vault-ascent.ts');
  const g = world.game, pl = g.player, v = g.vault;
  const signals = v.ascent.shuttles, f=pl.pos.clone();
  const msg: string[] = [];
  g.interior = 'vault';
  v.reset();
  v.stage = 'ascent';
  for (const hz of [30,60]) for (let i=0;i<3;i++) for (const style of ['tap','hold','retry']) {
    const hold = style==='hold';
    const dt = 1/hz, s = SHUTTLES[i], car = signals.cars[i];
    const dx = i===0?1:0, dz = i===1?1:i===2?-1:0;
    function frame(go=false,jump=false) {
      g.cameraRig.forward(f);
      g.input.moveX = go ? dx * -f.z + dz * f.x : 0;
      g.input.moveY = go ? dx * f.x + dz * f.z : 0;
      if (jump) g.input.press('jump');
      g.movers.update(dt);
      pl.update(dt);
      g.physics.step(dt);
      v.ascent.update();
      g.input.endFrame();
      if (jump && !hold) g.input.release('jump');
    }
    function leap(seconds=.4) {
      for (let j=0; j<hz*seconds; j++) frame(true,j===0);
      g.input.release('jump');
      for (let j=0; j<hz*.53; j++) frame();
    }
    const from = 1.02;
    pl.placeUnchecked(200+s.x-from*dx,-70+s.y+.04,s.z-from*dz,Math.PI);
    car.t = s.period*.91 - s.phase - .25;
    for (let j=0; j<hz*1.21; j++) frame();
    const id = [hz,i,style].join('/');
    assert.ok(signals.arrow.visible && pl.grounded, id+' board signal');
    leap();
    const on = pl.grounded && Math.abs(pl.pos.y-car.obj.position.y)<.15 &&
      Math.hypot(pl.pos.x-car.obj.position.x,pl.pos.z-car.obj.position.z)<1.85;
    if (!on) { msg.push(id+' board '+pl.pos.toArray().join(',')); continue; }
    assert.equal(car.speed,1);
    for (let j=0; j<hz*5 && !signals.arrow.visible; j++) frame();
    if (!signals.arrow.visible) {msg.push(id+' ride '+pl.pos.toArray().join(','));continue;}
    for (let j=0; j<hz*.92; j++) frame();
    assert.ok(signals.arrow.visible,id+' exit signal');
    // The cue says to hold forward. Also try stopping early on the car
    // and then stepping off on the same green light.
    if (style === 'retry') {
      for (let j=0; j<hz*.33; j++) frame(true,j===0);
      g.input.release('jump');
      for (let j=0; j<hz*.22; j++) frame();
      if (pl.grounded && signals.arrow.visible) leap(.46);
      else msg.push(id+' second chance '+pl.pos.toArray().join(','));
    } else leap(.67);
    const dest = [2.9,12.6,16][i];
    if (!pl.grounded || Math.abs(pl.pos.y+70-dest)>.15 || (i===0 ? pl.pos.x<=205 : i===1 ? pl.pos.z < -16 : pl.pos.z > -38.5))
      msg.push(id+' leave '+pl.pos.toArray().join(','));
  }
  assert.deepEqual(msg,[]);
  v.ascent.reset();
});

test('Express requires a gallery landing, outranks the lower retry and acknowledges a return visit once', () => {
  const g = world.game, v = g.vault, pl = g.player, hud = g.hud;
  const prompt = g.interact.list.find((i: { id: string }) => i.id === 'vault_retry');
  const notices: string[] = [];
  const stand = (x: number, y: number, z: number, grounded = true) => {
    pl.placeUnchecked(200+x,-70+y+.03,z);
    pl.grounded = grounded;
    v.update(1/60,1/60);
  };
  g.interior = 'vault';
  v.reset();
  v.stage = 'ascent';
  g.hud = { toast: (s:string) => notices.push(s), setTimer() {} };
  try {
    stand(7.2,4.2,-31);
    stand(7.2,9,-36.2);       // the lift at the top of its travel
    stand(3.6,9,-39.6,false); // descending over the gallery
    stand(6,0,-35);
    assert.equal(v.express.active, false);
    assert.equal(prompt.enabled(), true);
    stand(5.94,9,-39);        // boots on the brass return
    assert.equal(v.express.active, true);
    stand(6,0,-35);
    assert.equal(prompt.enabled(), false, 'the express is a better route');
    stand(-.5,12.6,-14);
    stand(6,0,-35);
    assert.match(prompt.label(), /South balcony/);
    assert.equal(prompt.enabled(), true);
    v.reset();
    v.stage = 'ascent';
    stand(0,0,-11);
    assert.deepEqual(notices, ['Express lift online']);
    stand(0,0,-13);
    stand(0,0,-14);
    assert.equal(v.express.active, true);
    assert.equal(prompt.enabled(), false, 'old landing cleared');
    assert.deepEqual(notices, ['Express lift online','Express lift still online']);
  } finally { g.hud = hud; }
});

test('a first exam survives supply trips, a lost connection and an unclaimed chest', async () => {
  const { game: g, mod } = await buildGame();
  await preloadWarden();
  const v = g.vault, st = g.state, p = g.player;
  const portal = g.interact.list.find((i: { id: string }) => i.id === 'vault_portal');
  st.setFlag('vault_open');
  g.travel = (trip: { interior: string | null; x: number; y: number; z: number; onArrive: () => void }) => {
    g.mobs.clear();
    g.interior = trip.interior;
    p.placeUnchecked(trip.x, trip.y+.03, trip.z);
    trip.onArrive();
  };
  const readBack = (pass: number) => {
    const saved = mod.state.State.load();
    assert.equal(saved.flags.vault_pass, pass);
    v.leave();
    v.reachedGallery = v.express.active = false; // a cold page has no session state
    assert.match(portal.label(), /Resume/);
    portal.onUse();
    const front = g.combat.checkpoint;
    assert.equal(p.pos.z, front.z);
    assert.equal(p.pos.x, front.x);
    const down = p.pos.clone().set(0,-.06,0);
    for (let i=0; i<12; i++) { p.grounded = p.moveBy(down); g.physics.step(1/60); }
    assert.ok(p.grounded && Math.abs(p.pos.y-front.y) < .13, 'solid landing at ' + p.pos.toArray());
  };
  for (const raw of [undefined, 4.1, 8, -1, '4']) {
    st.d.flags.vault_pass = raw;
    assert.doesNotMatch(portal.label(), /Resume/);
    portal.onUse();
    assert.equal(v.stage,'logic');
    v.leave();
  }
  delete st.d.flags.vault_pass;
  v.enter();
  v.stage = 'combat'; v.wave = 2; v.waveDelay = 0;
  v.updateCombat(1/60);
  readBack(2);
  assert.equal(v.stage, 'ascent');
  assert.equal(v.express.active, false);
  p.placeUnchecked(202,-60.97,-39);
  p.grounded = true;
  v.update(1/60,1/60);
  readBack(3);
  assert.equal(v.stage, 'ascent');
  assert.equal(v.express.active, true);
  assert.equal(g.combat.checkpoint.yaw, 0);
  g.hooks.wardenScene = () => true;
  v.startBoss();
  readBack(4);
  assert.equal(v.stage,'bossWait');
  assert.ok(v.doors.every((d: { col: unknown }) => !d.col));
  assert.equal(g.combat.checkpoint.yaw, Math.PI);
  assert.equal(st.flag('vault_clear'),0);
  v.startBoss();
  v.warden.onDeath();
  st.save();
  const xp = st.d.xp;
  readBack(4);
  assert.equal(v.stage,'done');
  assert.equal(v.chest.visible,true);
  assert.equal(st.d.xp, xp);
  v.loot();
  v.leave();
  assert.doesNotMatch(portal.label(), /Resume/);
  portal.onUse();
  assert.equal(v.stage,'logic');
  assert.equal(v.chest.visible,false);
  assert.equal(st.d.xp, xp);
});

export {};
