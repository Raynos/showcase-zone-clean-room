// A progression fixture against the actual built world. Walks are substituted
// with placement and battles with kill events. Work sites, proximity prompts,
// chapter changes, payment, physical gate rules and save/reload are live.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from './built-world';

after(close);

test('First Day keeps 412 ahead of a sprint and credits either side of the gate under attack', async () => {
  for (const z of [-5.8, 5.8]) {
    const { game: g } = await buildGame();
    const { LastShift } = await load('/src/systems/last-shift.ts');
    const delivery = g.systems.find(s => s instanceof LastShift)!;
    const dt = 1/30, p = g.player, st = g.state;
    const step = () => delivery.update!(dt, dt);
    assert.ok(g.quests.accept('q_welcome'));
    let crossings = 0;
    st.events.on('flag', e => { if (e.key === 'shift_trail') crossings++; });
    p.pos.set(-35,0,1);
    p.vel.x = p.sprintSpeed;
    step();
    const courier = g.scene.getObjectByName('relief-mite')!;
    for (let i=1; p.pos.x < 15.9; i++) {
      p.pos.x = -35 + p.sprintSpeed*i*dt;
      if (p.pos.x > 10) g.mobs.inCombat = 2;
      if (p.pos.x > 13) p.pos.z = z;
      step();
      assert.ok(courier.position.x - p.pos.x > 2, 'the sprinting hero can still see 412 ahead');
      assert.equal(st.flag('shift_trail'), 0);
    }
    p.pos.x = 18;
    p.controllable = false; step();
    assert.equal(st.flag('shift_trail'), 0);
    p.controllable = true; step();
    assert.equal(st.flag('shift_trail'), 1, 'passing the guard counts during combat');
    assert.equal(g.quests.status('q_welcome'),'active','still need to defeat a mite');
    for (let i=0;i<115;i++) step();
    assert.equal(courier.visible, false, '412 leaves the fighting lane');
    assert.equal(crossings, 1);
    st.events.emit('kill', { id:'mite', kind:'mite', variant:'normal', level:1, name:'Crate Mite' });
    assert.equal(g.quests.status('q_welcome'),'ready');
  }
});

test('Last Shift from the square through all work sites to the delayed card', async () => {
  const { game: g, mod } = await buildGame();
  const { MAIN_QUESTS, QUEST_BY_ID } = await load<typeof import('../src/data/quests')>('/src/data/quests.ts');
  const { STATIONS } = await load<typeof import('../src/data/shift')>('/src/data/shift.ts');
  const { CAST_MARK, DRIVE_MARK, WEDGE_FACE, HOB } = await load<typeof import('../src/data/rescue')>('/src/data/rescue.ts');
  const { LastShift } = await load('/src/systems/last-shift.ts');
  const { Ending } = await load('/src/systems/ending.ts');
  const { afterHours } = await load('/src/systems/shift-progress.ts');
  const { GUIDE_TARGETS } = await load('/src/systems/guide.ts');
  const { NORTH_FACE } = await load('/src/world/northface.ts');
  const shift = g.systems.find(s => s instanceof LastShift)!;
  assert.ok(shift);
  const st = g.state, quests = g.quests;
  const prompt = (id: string) => {
    const it = g.interact.list.find(i => i.id === id);
    assert.ok(it, 'prompt ' + id);
    return it;
  };
  const portal = prompt('boss_portal');
  const { workshops, loadPose } = await load<typeof import('../src/systems/load-test')>('/src/systems/load-test.ts');
  const bench = workshops.get(g)!;
  assert.ok(bench, 'the model is installed in Brasswick');
  const model = g.scene.getObjectByName('Ines • span model')!;
  assert.equal(model.children.length, 1, 'one idle batch');
  const at = bench.centre;
  const eye = g.player.pos.clone().set(at.x, at.y + 1.02, at.z + 2.13);
  const aim = g.player.pos.clone().set(at.x, at.y + .65, at.z);
  assert.equal(g.physics.raycast(eye, aim.clone().sub(eye).normalize(), eye.distanceTo(aim), mod.physics.RAY_WORLD), null,
    'the stone rail does not cut through the close-up');
  bench.show(loadPose(1,0));
  const fork = model.getObjectByName('forks')!, deck = model.getObjectByName('span')!;
  const pressed = fork.position.y;
  assert.ok(deck.rotation.z < 0);
  assert.ok(model.getObjectByName('needle')!.rotation.z < 0);
  bench.show(loadPose(1,1));
  assert.ok(fork.position.y > pressed);
  assert.equal(Math.abs(deck.rotation.z),0);
  assert.ok(model.getObjectByName('needle')!.rotation.z > 0);
  const under = fork.position.x;
  bench.show(loadPose(1,1,1));
  assert.ok(fork.position.x > under + .30);
  assert.equal(Math.abs(deck.rotation.z),0, 'the deck stays level when the forks slide away');
  bench.close();
  assert.equal(model.children.filter(m => m.visible).length, 1);
  const glass = prompt('survey_sight');
  assert.equal(glass.enabled?.(), false);
  const line = (g.scene.getObjectByName('yard-line') as import('three').Mesh).geometry.attributes;
  const bright = () => {
    const result: number[] = [];
    for (let i = 0; i < line.aEmit.count; i++) if (line.aEmit.getX(i) > 3.5) result.push(line.position.getZ(i));
    return result;
  };
  assert.equal(bright().length, 0);
  const span = g.scene.getObjectByName('shift_hob')!;
  const coilMark = span.getObjectByName('Rescue footing')!, keyMark = g.scene.getObjectByName('Wedge footing')!;
  assert.ok(!coilMark.visible && !keyMark.visible);
  assert.deepEqual(span.children.map(m => m.visible), [true, false]);
  const clearances: string[] = [];
  for (const station of STATIONS) {
    const it = prompt(station.flag), { x, z } = it.pos;
    assert.equal(it.enabled?.(), false, station.flag);
    const target = GUIDE_TARGETS.map((f: Function) => f('flag:' + station.flag)).find(Boolean);
    assert.equal(target?.x, x);
    assert.equal(target?.z, z);
    const result = g.ground.check(x, station.floor ?? g.terrain.h(x, z) + .08, z, { surface: true });
    if (result !== 'ok') clearances.push(station.flag + ' ' + result);
  }
  assert.deepEqual(clearances, []);
  const standing = (x: number, z: number) => {
    g.player.pos.set(x, g.terrain.h(x, z), z);
    shift.update?.(.03, .03);
    g.interact.update();
    return g.interact.current?.id;
  };
  const escortConflict = (x: number, z: number, action: string) => {
    const egan = g.interact.add({
      id: 'fq_b2_freight_go', label: 'Go on with Egan', pos: g.player.pos.clone().set(x,g.terrain.h(x,z)+.9,z),
      radius: 3, priority: 3, onUse: () => assert.fail('wrong action'),
    });
    quests.track(null);
    assert.equal(standing(x,z), egan.id, 'an untracked rescue leaves the nearest prompt available');
    quests.track('q_bigpallet');
    assert.equal(standing(x,z), action, 'tracked rescue beats a waiting escort even on the same spot');
    g.interact.remove(egan);
  };
  const use = (id: string) => {
    const it = prompt(id);
    assert.equal(it.enabled?.(), true, 'reachable next action ' + id);
    // Use the yellow key where it appears on screen, not a stand-in checkpoint.
    const { x, z } = id === 'shift_wedge' ? WEDGE_FACE : it.pos;
    g.player.pos.set(x, STATIONS.find(s => s.flag === id)?.floor ?? g.terrain.h(x, z), z);
    shift.update?.(.03, .03);
    const lamp = id.startsWith('shift_') && !['shift_hob', 'shift_wedge', 'shift_stack'].includes(id);
    const glass = lamp ? (g.scene.getObjectByName(id)!.children[0] as import('three').Mesh).geometry.attributes.color : null;
    if (glass) assert.ok(glass.getX(glass.count - 1) > glass.getY(glass.count - 1), 'amber work light ' + id);
    g.input.press('interact');
    g.interact.update();
    g.input.release('interact');
    assert.equal(g.interact.current?.id, id, 'nearest enabled prompt at ' + id);
    assert.equal(it.enabled?.(), false, 'one use only ' + id);
    if (glass) {
      shift.update?.(1, 1);
      assert.ok(glass.getY(glass.count - 1) > glass.getX(glass.count - 1), 'green after use ' + id);
    }
  };
  const kill = (id: string) => {
    st.d.kills[id] = (st.d.kills[id] ?? 0) + 1;
    st.events.emit('kill', { id, kind: id, variant: 'normal', level: 1, name: id });
  };
  st.setFlag('gauntlet_clear'); // cleared in the field before Brask offered the quest
  assert.equal(portal.enabled?.(), false);
  st.d.kills.slag_boss = st.d.kills.old_reliable = 1; // a visitor from the level 10 road
  for (const [i, id] of MAIN_QUESTS.entries()) {
    const q = QUEST_BY_ID[id];
    st.d.level = Math.max(st.d.level, q.level);
    assert.equal(quests.accept(id), true, 'accept ' + id);
    if (id === 'q_welcome') {
      g.player.pos.set(-24, 0, 1);
      shift.update?.(.03, .03);
      assert.equal(st.flag('shift_trail'), 0);
      assert.ok(g.scene.getObjectByName('relief-mite'));
      assert.equal(g.mobs.list.some(m => m.rig.root.name === 'relief-mite'), false);
      g.player.pos.set(22, 0, 1);
      shift.update?.(.03, .03);
      assert.equal(st.flag('shift_trail'), 1);
    }
    if (id === 'q_bigpallet') {
      assert.deepEqual(span.children.map(m => m.visible), [false, true]);
      assert.equal(prompt('shift_wedge').enabled?.(), false);
      escortConflict(HOB.x,HOB.z,'shift_hob');
      assert.equal(standing(WEDGE_FACE.x, WEDGE_FACE.z), 'shift_hob', 'approaching the key first offers the rescue');
      assert.ok(coilMark.visible && !keyMark.visible, 'one working position at a time');
      prompt('shift_wedge').onUse();
      assert.deepEqual(quests.progress(q), [0,0,0]);
      g.travelling = true;
      prompt('shift_hob').onUse();
      assert.equal(st.flag('shift_hob'), 0, 'a departing rider cannot trigger the rescue');
      g.travelling = false;
      standing(76, 101);
      prompt('shift_hob').onUse();
      assert.equal(st.flag('shift_hob'), 0, 'a stale prompt at Berth Nine does nothing');
      assert.equal(standing(CAST_MARK.x, CAST_MARK.z), 'shift_hob');
    }
    if (id === 'q_storm') assert.equal(st.count('beacon_fuse'), 4);
    if (id === 'q_vault') assert.equal(st.count('vault_key'), 1);
    if (id === 'q_slag' || id === 'q_reliable') {
      assert.deepEqual(quests.progress(q), [0, 1], 'a prior kill still needs the repair');
    }
    for (const [index, o] of q.objectives.entries()) {
      if (quests.progress(q)[index] === o.n) continue;
      const [action, key] = o.on.split(':');
      if (action === 'kill') kill(key);
      else if (action === 'use') {
        for (let k = 0; k < 4; k++) {
          assert.equal(st.flag('shift_crack'), 2);
          use('beacon#' + k);
        }
        assert.equal(st.flag('storm'), 0);
        assert.equal(st.flag('shift_crack'), 3);
        assert.equal(st.count('beacon_fuse'), 0);
      } else use(key);
      if (key === 'shift_hob') {
        const wedge = prompt('shift_wedge'), rope = prompt(key);
        assert.equal(st.flag(key), 1, 'persist before the cast');
        assert.equal(mod.state.State.load()!.flags[key], 1, 'durable before the cast');
        const guide = () => GUIDE_TARGETS.map((f: Function) => f('flag:shift_wedge')).find(Boolean);
        assert.equal(guide().mapOnly, true, 'no action marker over the throw');
        assert.ok(rope.pos.distanceTo(wedge.pos) > wedge.radius, 'the coil is outside the wedge prompt');
        const wait = (dt: number) => shift.update?.(dt, dt);
        for (const dt of [.23, .65, .34, .54, .58, .55]) {
          wait(dt);
          assert.ok(!coilMark.visible && !keyMark.visible);
          assert.equal(wedge.enabled?.(), false, 'Hob must land and take a step clear');
          wedge.onUse();
          assert.equal(st.flag('shift_wedge'), 0);
        }
        wait(.14);
        assert.ok(!guide().mapOnly);
        assert.equal(wedge.enabled?.(), true);
        assert.ok(!coilMark.visible && keyMark.visible);
        const hob = g.scene.getObjectByName('Hob')!;
        assert.ok(hob && hob.position.distanceTo(wedge.pos) > wedge.radius, 'Hob leaves the work area');
        assert.equal(g.player.action, null);
        const { x, z } = WEDGE_FACE;
        const slide = g.scene.getObjectByName('shift_wedge')!.children[1];
        const face = slide.getWorldPosition(g.player.pos.clone());
        assert.ok(Math.hypot(face.x - x, face.z - z) < .001);
        assert.equal(Math.round(Math.hypot(guide().x - face.x, guide().z - face.z)), 0, 'no distance left on the yellow key');
        escortConflict(x,z,'shift_wedge');
        for (const [px, pz] of [[DRIVE_MARK.x, DRIVE_MARK.z], [x, z], [x-.58, z-.22], [x+.58, z+.22],
            [x-1.95,z-.11], [74.15,140.08], [75.1,142.14]]) {
          assert.equal(standing(px,pz), 'shift_wedge', 'can reach the key at ' + [px,pz]);
        }
        g.travelling = true;
        wedge.onUse();
        assert.equal(st.flag('shift_wedge'), 0);
        g.travelling = false;
        standing(76, 101);
        assert.equal(keyMark.visible, false, 'no paint following the player to the mast');
        wedge.onUse();
        assert.equal(st.flag('shift_wedge'), 0, 'no remote wedge after fast travel');
        assert.equal(standing(x,z), 'shift_wedge');
        assert.ok(keyMark.visible, 'the same work position returns on arrival');
      }
      if (key === 'shift_wedge') {
        const timber = span.getObjectByName('Hinged timber')!;
        const slide = g.scene.getObjectByName('shift_wedge')!.children[1];
        const pitch = timber.rotation.z, start = slide.position.x;
        shift.update?.(.34, .34);
        assert.ok(!keyMark.visible);
        const catch1 = slide.position.x;
        assert.ok(start > catch1 && Math.abs(timber.rotation.z - pitch) < .007, 'the first strike takes up slack');
        shift.update?.(.51, .51);
        assert.ok(catch1 > slide.position.x && slide.position.x < 0 && timber.rotation.z > pitch);
        shift.update?.(.50, .50);
        assert.equal(g.player.action, null);
        assert.equal(timber.rotation.z, -.326, 'the support now bears the load');
      }
      if (key === 'shift_lens') {
        assert.equal(glass.enabled?.(), true);
        const before = JSON.stringify(st.d);
        glass.onUse();
        const sight = g.cameraRig.cine;
        assert.ok(sight);
        const eye = sight.pos(0), end = sight.look(0), dir = end.clone().sub(eye).normalize();
        assert.deepEqual(end.toArray(), [NORTH_FACE.x, NORTH_FACE.y, NORTH_FACE.z]);
        const barrel = g.scene.getObjectByName('shift_lens')!.children[1];
        const forward = dir.clone().set(0,0,1).applyQuaternion(barrel.quaternion);
        assert.ok(forward.dot(dir) > .99999, 'tripod and lens have the same bearing');
        assert.equal(g.physics.raycast(eye, dir, eye.distanceTo(end), mod.physics.RAY_WORLD), null, 'clear optical path');
        g.input.moveX = 1;
        shift.update?.(.02, .02);
        g.input.moveX = 0;
        assert.equal(g.cameraRig.cine, null);
        glass.onUse();
        g.mobs.inCombat = 1;
        shift.update?.(.02, .02);
        assert.equal(g.cameraRig.cine, null);
        assert.equal(glass.enabled?.(), false, 'lower the glass before a fight');
        g.mobs.inCombat = 0;
        glass.onUse();
        shift.update?.(7, 7);
        assert.equal(g.cameraRig.cine, null);
        assert.equal(JSON.stringify(st.d), before, 'repeat visits leave story, rewards and films untouched');
      }
      if (key === 'shift_props') {
        const jack = g.scene.getObjectByName('shift_props')!;
        const shoe = jack.children[1];
        assert.ok(Math.abs(shoe.position.y + .1185 - 2.8) < .00001, 'no daylight beneath the lintel');
        assert.ok(jack.getObjectByName('Windlass')!.rotation.z < -7);
        assert.equal(Math.abs(jack.getObjectByName('Safety catch')!.rotation.z),0);
        assert.ok(g.hooks.jackTurning?.(), 'read the locked catch before automatic aggro');
        shift.update?.(.56,.56);
        assert.equal(g.hooks.jackTurning?.(),false);
      }
      if (key === 'shift_splice') {
        const from = bright();
        assert.ok(from.length > 0);
        shift.update?.(1.45, 1.45);
        const to = bright();
        assert.ok(to.length > 0 && Math.min(...to) > Math.max(...from) + 6, 'pulse moves towards relay');
      }
      if (key === 'shift_relay') {
        assert.equal(bright().length, 0);
        assert.ok(line.aEmit.getX(0) > .5, 'wire carries steady current');
      }
    }
    if (id === 'q_titan') {
      st.setFlag('titan_dead');
      assert.equal(afterHours(st), false);
    }
    assert.equal(quests.status(id), 'ready', id);
    assert.equal(quests.forGiver(q.turnIn ?? q.giver).ready[0]?.id, id);
    assert.equal(portal.enabled?.(), id === 'q_titan', 'door before ' + id);
    assert.equal(quests.turnIn(id), true, id);
    const paid = st.d.scrip;
    assert.equal(quests.turnIn(id), false);
    assert.equal(st.d.scrip, paid);
    const checkpoint = mod.state.State.load()!;
    assert.equal(checkpoint.quests[id].state, 'done');
    assert.equal(checkpoint.flags.shift_chapter, i + 1);
    assert.equal(checkpoint.flags.shift_crack ?? 0, [0,0,1,2,2,3,3,3,4,4,4,4,5][i]);
    if (id === 'q_411') assert.equal(st.d.level, 2);
    if (id === 'q_foreman') assert.equal(portal.enabled?.(), true);
  }
  assert.equal(st.count('shift_heart'), 1);
  assert.equal(st.flag('shift_party'), 1);
  assert.equal(st.flag('zone_card'), 0);
  assert.equal(afterHours(st), false);

  // A reload in the hand-off window, then a panel and a film. The first
  // attempt to open fails. None of them may consume the card or pay again.
  const state = new mod.state.State();
  const paid = state.d.scrip;
  let shown = 0, available = false;
  let present: (() => void) | undefined;
  const game = {
    state, started: true, player: { dead: false }, cameraRig: { cine: true }, shiftScenePending: true,
    addSystem() {}, panels: { specs: {}, current: 'dialog', open(id: string, arg: {presented: () => void}) {
      if (available) { shown++; this.current = id; present = arg.presented; }
    } },
  };
  const ending = new Ending(game);
  ending.update(0, 2);
  game.panels.current = '';
  ending.update(0, 2);
  game.cameraRig.cine = false;
  ending.update(0, 2);
  game.shiftScenePending = false;
  ending.update(0, 2);
  assert.equal(state.flag('zone_card'), 0);
  available = true;
  ending.update(0, 2);
  assert.equal(game.panels.current, 'ending');
  assert.equal(afterHours(state), false, 'a scheduled frame is still pending');
  assert.ok(present);
  present();
  assert.equal(afterHours(state), true);
  game.panels.current = '';
  const resumed = new mod.state.State();
  new Ending({ ...game, state: resumed }).update(0, 2);
  assert.equal(shown, 1);
  assert.equal(resumed.d.scrip, paid);
  assert.equal(resumed.flag('zone_card'), 1);

  // Tally's counterfoil is optional. The gesture and the Tally Book replay
  // must never call the reward or presentation paths.
  const { endingPanel } = await load('/src/ui/panels/ending.ts');
  const beforeStamp = JSON.stringify(resumed.d);
  let stampSounds = 0, closed = 0;
  const entry = { innerHTML: '' };
  const host = {
    game: { state: resumed, sfx(id: string, opts?: {delay?: number}) {
      if (id === 'tally_stamp' && !opts?.delay) stampSounds++;
    } },
    close: () => closed++,
    body: { innerHTML: '', querySelector: (key: string) => key === '.zc-entry' ? entry : null },
  };
  for (const first of [true, false]) {
    const panel = endingPanel.make(host, { first, presented: () => assert.fail('stamp acknowledged the card') });
    try {
      panel.render();
      assert.match(host.body.innerHTML, /data-a="done"/);
      assert.match(host.body.innerHTML, /data-a="stamp412"/);
      panel.act('stamp412');
      panel.act('stamp412');
      assert.match(entry.innerHTML, /Received/);
      panel.render();
      assert.match(host.body.innerHTML, /zc-slip inked/);
      assert.doesNotMatch(host.body.innerHTML, /data-a="stamp412"/);
      panel.act('done');
    } finally {
      panel.dispose();
    }
  }
  assert.equal(stampSounds, 2);
  assert.equal(closed, 2);
  const skip = endingPanel.make(host, { first: false });
  try { skip.render(); skip.act('done'); } finally { skip.dispose(); }
  assert.equal(closed, 3, 'leaving never requires a stamp');
  assert.equal(stampSounds, 2);
  assert.equal(JSON.stringify(resumed.d), beforeStamp);
  assert.equal(new mod.state.State().d.scrip, paid);
  st.setFlag('clock_repair', 5);
  assert.equal(st.count('shift_heart'), 0);
  assert.equal(st.flag('shift_bell'), 1);
  g.env.hour = 9;
  shift.update?.(.03, .03);
  assert.equal(st.flag('shift_party'), 0);

  // Read the actual meshes, independently of the quest fixture's synthetic
  // kill event. Neither bearer is allowed to move until its own shoe seats.
  const { Relief } = await load<typeof import('../src/systems/relief')>('/src/systems/relief.ts');
  const { Arena } = await load<typeof import('../src/world/arena')>('/src/world/arena.ts');
  const arena = g.systems.find(s => s instanceof Arena) as import('../src/world/arena').Arena;
  const hardware = arena.support, attempt = new Relief(), flashes: string[] = [];
  const fx = { play: (id: string) => flashes.push(id), strobe:1 } as unknown as import('../src/gfx/fx').FX;
  const shoulder = g.scene.getObjectByName('Relief • shoulder -1')!;
  const far = g.scene.getObjectByName('Relief • shoulder 1')!;
  const lamps = (g.scene.getObjectByName('Relief • pressure gauges') as import('three').Mesh).geometry.attributes.aEmit;
  const pressure = () => lamps.getX(lamps.count - 1);
  hardware.reset(g);
  const rest = shoulder.position.clone(), other = far.position.clone();
  const low = hardware.shoe('left').y;
  assert.equal(attempt.release(3,'vent'),false);
  assert.ok(attempt.release(1,'fist'));
  hardware.update(.24,0,attempt,fx);
  assert.ok(hardware.shoe('left').y > low);
  assert.equal(shoulder.position.distanceTo(rest),0);
  assert.equal(flashes.length,0);
  hardware.update(.12,.36,attempt,fx);
  assert.ok(Math.abs(hardware.shoe('left').y - low - 3) < .001);
  assert.deepEqual(flashes,['jack.seat']);
  hardware.update(.58,.94,attempt,fx);
  assert.ok(shoulder.position.distanceTo(rest) > .94);
  assert.equal(far.position.distanceTo(other),0);
  hardware.reset(g);
  assert.equal(shoulder.position.distanceTo(rest),0, 'a failed attempt re-engages both struts');
  assert.equal(hardware.shoe('left').y,low);
  const retry = new Relief();
  assert.ok(retry.release(1,'fist'));
  assert.ok(retry.release(2,'pylon'));
  hardware.update(1,1,retry,fx);
  assert.ok(far.position.distanceTo(other) > .94);
  assert.deepEqual(flashes,['jack.seat','jack.seat','jack.seat']);
  assert.ok(retry.release(3,'bell'));
  retry.advance(3);
  hardware.update(.01,4,retry,fx);
  assert.ok(pressure() < .1, 'the crew still needs the vent shut');
  assert.equal(retry.release(3,'vent'),false);
  retry.advance(3);
  hardware.update(.01,7,retry,fx);
  assert.ok(pressure() > .45, 'transfer reaches the handwheel after the last runner');
  assert.ok(retry.release(3,'vent'));
  hardware.clear();
});
