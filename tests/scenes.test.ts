// Run the actual director with decoded rigs, character sockets and the built
// world's camera occluders. Only the DOM, sound device and clock are fakes.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from './built-world';
import { SCRIPT, SCENE_IDS, type SceneId } from '../src/systems/scene-script';

let game: any, director: any;
const inputs = new EventTarget();
const emit = (kind: string, fields = {}) => inputs.dispatchEvent(Object.assign(new Event(kind), fields));
let now = 0;
function tick(seconds = .05) {
  now += seconds * 1000;
  director.update(seconds, seconds);
}
function idle() {
  assert.equal(game.hooks.storyScene(), null);
  assert.equal(game.cameraRig.cine, null);
  assert.equal(game.scene.getObjectByName('Last Shift'), undefined);
  assert.equal(game.player.controllable, true);
  assert.equal(game.player.root.visible, true);
}
function hold() {
  emit('keydown', { code: 'Space' });
  tick(.78); tick();
  emit('keyup', { code: 'Space' });
}

before(async () => {
  const built = await buildGame({ game(g) { g.dev = true; location.search = '?dev&cine'; } });
  game = built.game;
  Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  const models = await load('/src/gfx/models.ts');
  await models.loadModels(models.LATE_MODELS, 1);
  director = game.systems.find((s: any) => typeof s.pose === 'function' && s.waiting instanceof Set);
  assert.ok(director, 'content starts the scene director');
  game.player.teleport(-30, .1, 6, -Math.PI / 2);
  game.player.grounded = true;
  game.cameraRig.occ = game.chunks.camOcc;
  game.camera.position.set(-24, 2, 6);
  game.camera.lookAt(game.player.pos);
  window.addEventListener = inputs.addEventListener.bind(inputs);
  // The ending panel removes its capture listener with the boolean shorthand.
  // Node's EventTarget needs the options object to match capture on removal.
  window.removeEventListener = (kind, listener, options) => inputs.removeEventListener(kind, listener,
    typeof options === 'boolean' ? { capture: options } : options);
  Object.defineProperty(performance, 'now', { value: () => now, configurable: true });
});
after(async () => {
  Reflect.deleteProperty(performance, 'now');
  await close();
});

test('all twelve cut lists fit the budget, with readable non-overlapping captions', () => {
  assert.equal(SCENE_IDS.length, 12);
  assert.equal(SCENE_IDS.reduce((n, key) => n + SCRIPT[key].duration, 0), 149);
  for (const [id, film] of Object.entries(SCRIPT)) {
    let prev = -1;
    assert.equal(film.cuts[0].at, 0);
    for (const s of film.cuts) {
      assert.ok(s.at > prev && s.at < film.duration, id);
      prev = s.at;
    }
    prev = 0;
    for (const [a, b, speaker, text] of film.lines) {
      assert.ok(a >= prev && b <= film.duration && b - a >= 1.9, id);
      assert.ok(text.length / (b - a) < 17, text);
      assert.ok(['Odell', 'Hob', 'Brask', 'Ines', 'Rook', 'Tally'].includes(speaker));
      prev = b;
    }
    assert.notDeepEqual(film.cuts[0].from, film.cuts[0].to);
    for (const [at] of film.cues) assert.ok(at >= 0 && at < film.duration);
  }
});

test('actual start, brief holds, focus loss, rotation, a sustained hold and no repeated arrival', () => {
  tick();
  assert.equal(game.hooks.storyScene(), 'arrival');
  assert.equal(game.state.flag('cine_open'), 2);
  emit('pointerdown', { button: 0, pointerId: 81 });
  tick(.3);
  emit('pointerup', { pointerId: 81 });
  tick(.8);
  emit('keydown', { code: 'Space' }); tick(.4);
  emit('blur');
  assert.equal(game.paused, true);
  const before = director.current.time;
  tick(8);
  assert.equal(director.current.time, before);
  emit('focus'); tick();
  assert.equal(game.paused, false);
  emit('pointerdown', { button: 0, pointerId: 12 });
  tick(.35); emit('resize'); tick(.81);
  assert.equal(game.hooks.storyScene(), 'arrival');
  emit('keydown', { code: 'Space' });
  now += 740;
  emit('keyup', { code: 'Space' });
  tick();
  assert.ok(game.cameraRig.cine.pos(0).distanceTo(game.player.pos) < 7);
  tick(); idle(); tick(); idle();
  assert.equal(game.state.flag('cine_open'), 1);
});

test('three frame shapes, every moving camera and every real set, without game-state writes', () => {
  const initial = JSON.stringify(game.state.d);
  const bad = new Set<string>();
  for (const id of SCENE_IDS) {
    game.interior = id === 'warden' ? 'vault' : id === 'titan' || id === 'release' ? 'arena' : null;
    game.chunks.camOcc.interior = game.interior;
    assert.equal(game.hooks.previewScene(id), true, id);
    const c = director.current;
    for (const aspect of [390 / 844, 844 / 390, 16 / 9]) {
      game.cameraRig.setAspect(aspect);
      for (let t = 0; t < SCRIPT[id].duration; t += 1 / 12) {
        director.pose(c, t, 1 / 12);
        const lens = game.cameraRig.cine;
        const eye = lens.pos(0), target = lens.look(0);
        const dir = target.clone().sub(eye).normalize();
        const blocked = game.chunks.camOcc.sweep(eye, dir, .32, .16);
        if (blocked !== null || !game.interior && eye.y - game.terrain.h(eye.x, eye.z) < .27
          || !(eye.distanceTo(target) > .4) || !(lens.fov > 20 && lens.fov < 90)) bad.add(id + '/' + c.cut + '/' + aspect);
      }
    }
    game.hooks.stopPreview();
    idle();
  }
  game.interior = game.chunks.camOcc.interior = null;
  assert.deepEqual([...bad], []);
  assert.equal(JSON.stringify(game.state.d), initial);
});

test('Arrival keeps the swinging mail and impellers in frame with the camera moving or parked', async () => {
  const { comfort } = await load('/src/ui/panels/common.ts');
  const oldAspect = game.camera.aspect, oldStill = comfort.still;
  const cam = game.camera.clone();
  try {
    assert.ok(game.hooks.previewScene('arrival'));
    const freight = game.scene.getObjectByName('Last freight');
    assert.ok(freight);
    const point = game.player.pos.clone();
    for (const still of [true, false]) for (const aspect of [390 / 844, 360 / 900, .97, 1, 4 / 3, 844 / 390]) {
      comfort.still = still;
      game.cameraRig.setAspect(aspect);
      let first;
      for (let frame = 0; frame < 120; frame++) {
        director.pose(director.current, frame / 30, 1 / 30);
        const lens = game.cameraRig.cine;
        cam.aspect = aspect;
        cam.fov = lens.fov;
        cam.position.copy(lens.pos(0));
        cam.lookAt(lens.look(0));
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld(true);
        if (!frame) first = cam.matrixWorld.clone();
        if (still) assert.ok(cam.matrixWorld.equals(first));
        assert.ok(freight.visible);
        freight.updateWorldMatrix(true, true);
        let minX = 1, maxX = -1, minY = 1, maxY = -1;
        freight.traverse((mesh: any) => {
          if (!mesh.isMesh) return;
          const positions = mesh.geometry.attributes.position;
          for (let i = 0; i < positions.count; i++) {
            point.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld).project(cam);
            minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
            minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
          }
        });
        assert.ok(minX < maxX && minX > -1 && maxX < 1 && minY > -.74 && maxY < .77,
          JSON.stringify({ still, aspect, frame, minX, maxX, minY, maxY }));
      }
    }
    director.pose(director.current, 4, 1 / 30);
    assert.equal(freight.visible, false);
  } finally {
    comfort.still = oldStill;
    game.hooks.stopPreview();
    game.cameraRig.setAspect(oldAspect);
  }
  assert.equal(game.scene.getObjectByName('Last freight'), undefined);
});

test('every quest edge waits for a free screen, skips cleanly, and ignores duplicate flags', () => {
  const st = game.state;
  const edges: Array<[string, number, SceneId]> = [
    ['shift_mite', 1, 'theft'], ['shift_crack', 1, 'crack'], ['shift_span', 1, 'span'],
    ['shift_crack', 3, 'storm'], ['shift_vault_log', 1, 'order'], ['shift_relieved_old_reliable', 1, 'reliable'],
    ['shift_rollcall', 1, 'rollcall'], ['shift_party', 1, 'return'],
  ];
  for (const [key, value, id] of edges) {
    game.cameraRig.cineBlend = 0;
    game.panels.current = 'talk';
    st.setFlag(key, value); tick(); idle();
    assert.equal(st.flag('film_' + id), 2);
    if (id === 'return') assert.equal(game.shiftScenePending, true);
    game.panels.current = null; game.mobs.inCombat = 1; tick(); idle();
    game.mobs.inCombat = 0; tick();
    assert.equal(game.hooks.storyScene(), id);
    assert.equal(st.flag('film_' + id), 2);
    const world = structuredClone(st.d);
    emit('pointerdown', { button: 0, pointerId: 13 }); tick(.8); tick();
    idle();
    world.flags['film_' + id] = 1;
    world.savedAt = st.d.savedAt;
    assert.deepEqual(st.d, world);
    st.events.emit('flag', { key }); tick(); idle();
    assert.equal(game.shiftScenePending, undefined);
  }
});

test('an interrupted preview yields to death, travel and a replacement camera', () => {
  const g = game;
  for (const mode of ['death', 'travel', 'replacement']) {
    assert.ok(g.hooks.previewScene('theft'));
    const foreign = { pos: () => g.player.pos, look: () => g.player.pos };
    if (mode === 'death') g.player.dead = true;
    if (mode === 'travel') g.travelling = true;
    if (mode === 'replacement') g.cameraRig.startCine(foreign);
    tick();
    assert.equal(g.hooks.storyScene(), null);
    assert.equal(g.cameraRig.cine, mode === 'replacement' ? foreign : null);
    assert.equal(g.player.root.visible, true);
    g.cameraRig.endCine(); g.player.dead = g.travelling = false; g.player.controllable = true;
  }
});

test('Warden cannot attack under the captions, begins the exam once, and never repeats on retry', () => {
  const g = game;
  g.interior = 'vault'; g.mobs.outdoor = false;
  g.player.teleport(200, -54, -46, Math.PI);
  g.vault.startBoss();
  assert.equal(g.hooks.storyScene(), 'warden');
  const m = g.vault.warden;
  for (let i = 0; i < 120; i++) { m.update(.05); tick(); }
  assert.equal(m.aggro, false);
  hold(); idle();
  assert.equal(m.aggro, true);
  assert.equal(g.vault.stage, 'boss');
  assert.equal(g.hooks.wardenScene(m, () => assert.fail('repeated exam')), false);
  g.mobs.clear(); g.interior = null;
});

test('the arena retains its live intro, payout clock and exit through holds at both ends', () => {
  const g = game, a = g.arena;
  g.interior = 'arena'; g.mobs.outdoor = false;
  a.reset();
  const post = g.interact.list.find((p:any) => p.id === 'arena_supplies');
  const st = g.state, n = st.count('kit'), paid = st.d.scrip, previous = g.panels.open;
  const orders: unknown[] = [];
  try {
    g.panels.open = (panel:string,arg:unknown) => orders.push([panel,arg]);
    if (n) st.removeItem('kit',n);
    const cp = g.combat.checkpoint;
    g.player.teleport(cp.x,cp.y,cp.z,cp.yaw);
    assert.equal(post.enabled(),true,'empty on the landing');
    post.onUse();
    assert.deepEqual(orders,[['shop',{tab:'supplies',from:'vend_b6'}]]);
    assert.equal(st.d.scrip,paid,'browsing is free');
    assert.equal(st.count('kit'),0);
    g.travelling = true;
    post.onUse();
    g.travelling = false;
    g.player.dead = true;
    post.onUse();
    g.player.dead = false;
    st.addItem('kit',4,true);
    assert.equal(post.enabled(),false,'a stocked player can walk straight in');
    g.player.teleport(post.pos.x+1.6,cp.y,cp.z,cp.yaw);
    assert.equal(post.enabled(),true,'deliberate bench visit');
    g.player.teleport(80, -180, -91, Math.PI);
    post.onUse();
    a.startIntro(); tick();
    assert.equal(post.enabled(),false);
    post.onUse();
    assert.equal(orders.length,1);
  } finally {
    g.panels.open = previous;
    st.removeItem('kit',st.count('kit'));
    if (n) st.addItem('kit',n,true);
  }
  assert.equal(g.hooks.storyScene(), 'titan');
  hold(); idle();
  assert.equal(a.stage, 'fight');
  assert.equal(a.titan.aggro, true);
  const awards: string[] = [], saved = g.state.constructor;
  const delivery = g.loot.showDelivery;
  g.loot.showDelivery = (_: unknown, ids: string[]) => awards.push(...ids);
  const before = g.state.d.scrip, cores = g.state.count('core'), cells = g.state.count('cell');
  a.onTitanDeath(); tick();
  assert.equal(g.hooks.storyScene(), 'release');
  const durable = new saved();
  assert.equal(durable.flag('film_release'),2);
  assert.equal(durable.d.scrip,before + 1560);
  assert.equal(durable.count('core'),cores+3);
  assert.equal(durable.count('cell'),cells+6);
  for (let i = 0; i < 340; i++) { a.updateDying(.05, .05); tick(); }
  assert.ok(Math.abs(director.current.time - 17) < .01);
  assert.ok(awards.length && awards.length < 6);
  hold(); idle();
  assert.equal(a.stage, 'done');
  assert.equal(a.exitGate.visible, true);
  assert.equal(a.chest.visible, true);
  assert.equal(g.hooks.skipArenaScene(), false);
  assert.equal(new saved().flag('film_release'),1);
  assert.equal(new saved().d.scrip,before + 1560);
  assert.equal(awards.filter(v => v === 'core').length, 3);
  assert.equal(awards.filter(v => v === 'cell').length, 3);
  g.loot.showDelivery = delivery;
  g.mobs.clear(); g.interior = null;
});

test('skipping the Titan collapse releases the rig and faces the box without firing missed effects', () => {
  const g = game, a = g.arena, fx = g.fx, chunks = fx.chunks, punch = g.cameraRig.punch;
  const paid = g.state.d.scrip;
  g.interior = 'arena';
  try {
    for (const elapsed of [0, 4, 15, 19]) {
      a.reset(); a.replayRelease();
      const m = a.titan;
      let plates = 0, kicks = 0;
      fx.chunks = (_: unknown, n: number) => { plates += n; };
      g.cameraRig.punch = () => { kicks++; };
      for (let i = 0; i < elapsed * 20; i++) a.updateDying(.05,.05);
      if (elapsed >= 4) assert.ok(plates > 0, 'normal playback still sheds armour');
      plates = kicks = 0;
      g.player.teleport(98,-180,-134,0);
      assert.equal(g.hooks.skipArenaScene(), true);
      assert.equal(plates,0);
      assert.equal(kicks,0);
      assert.equal(a.holdDead,false);
      // A dead mob left in the list would explode on the first controllable frame.
      assert.equal(g.mobs.list.includes(m),false);
      assert.ok(a.chest.visible && a.exitGate.visible && g.player.controllable);
      const p = g.player.pos, c = a.chest.position;
      assert.equal(g.cameraRig.yaw,Math.atan2(p.x-c.x,p.z-c.z));
      assert.equal(g.state.d.scrip,paid);
      assert.equal(g.hooks.skipArenaScene(),false);
    }
  } finally {
    fx.chunks = chunks;
    g.cameraRig.punch = punch;
    a.shutdown(); g.mobs.clear(); g.interior = null;
  }
});

test('normal playback stops voice on every out point, restores the camera and releases its temporary rigs', () => {
  const g = game;
  g.player.grounded = true; g.mobs.inCombat = 0;
  let opened = 0, closed = 0;
  g.hooks.sceneVoice = () => { opened++; return () => closed++; };
  for (const id of SCENE_IDS) {
    assert.ok(g.hooks.previewScene(id), id);
    for (let i = 0; i <= (SCRIPT[id].duration + .35) * 10; i++) tick(.1);
    idle();
    assert.equal(opened, closed, id);
  }
  assert.equal(opened, SCENE_IDS.reduce((n, id) => n + SCRIPT[id].lines.length, 0));
});

test('victory uses the bell in Hob’s hand until the tower has its heart', () => {
  const g = game;
  for (const repaired of [false, true]) {
    g.state.setFlag('shift_bell', Number(repaired));
    assert.ok(g.hooks.previewScene('return', 11.3));
    tick();
    const c = director.current;
    assert.equal(c.stage.handBell, !repaired);
    const target = c.camera.look(0);
    assert.ok(target.distanceTo(c.stage.focus(repaired ? 'clock' : 'bell')) < (repaired ? 22 : 2));
    g.hooks.stopPreview(); idle();
  }
});

// Keep the decoded world, but construct each controller from a new State
// read from storage. No in-memory queue or presentation state survives.
function reloadDirector() {
  const g = game;
  if (director.current) director.finish();
  delete g.shiftScenePending;
  g.state = new g.state.constructor();
  g.cameraRig.endCine(); g.cameraRig.cineBlend = 0;
  g.player.controllable = g.player.grounded = true;
  g.player.dead = g.travelling = g.paused = g.fadeHold = false;
  g.mobs.inCombat = 0;
  director = new director.constructor(g);
}

test('an interrupted Titan release resumes the cleared hall without another kill or reward', () => {
  const g=game, a=g.arena;
  const travel = g.travel;
  // This time go through the actual hit path. A lethal weapon and a burn
  // must both stop at the same grip, jack and final crew transfer.
  g.state.setFlag('titan_dead',0);
  g.state.setFlag('film_release',0);
  g.interior='arena';
  a.reset(); a.startIntro();
  const titan=a.titan;
  const hit=()=>titan.takeHit({dmg:1e9,dirX:0,dirZ:-1,crit:false,knock:0,poise:0,heavy:false,source:'melee'});
  const floor=(phase:number,hp:number)=>{
    hit(); titan.takeDot(1e9,0); hit();
    assert.equal(titan.phase,phase);
    assert.equal(titan.hp,hp);
    assert.equal(titan.alive,true);
  };
  const prompt=(id:string)=>g.interact.list.find((i:any)=>i.id===id);
  // A player can lock a jack long before the damage threshold. Exercise the
  // production skeleton while still in the SAME phase and read its joints.
  const pose = (frames: number) => {
    for (let i=0;i<frames;i++) titan.rig.update(1/60,{
      action:'idle', t:0, phase:titan.phase, time:i/60, aimPitch:0, aimYaw:0, charge:0, damage:0
    });
    titan.rig.root.updateMatrixWorld(true);
  };
  const joint = (name:string) => titan.rig.root.getObjectByName(name);
  const height = (name:string) => joint(name).matrixWorld.elements[13] - titan.floor;
  const use=(id:string)=>{
    const it=prompt(id);
    assert.equal(it.enabled(),true,id);
    const hud = g.hud, queued:string[] = [], log:string[] = [];
    g.hud = new Proxy(hud, { get: (h,key) => key === 'banner' ? (title:string) => queued.push(title)
      : key === 'log' ? (text:string) => log.push(text) : Reflect.get(h,key) });
    try { it.onUse(); }
    finally { g.hud = hud; }
    assert.deepEqual(queued,[], 'the boss bar owns the next action, with no instruction queued for after the fight');
    assert.equal(log.length,1,'the action is acknowledged once');
    assert.equal(it.enabled(),false,id+' used once');
  };
  assert.equal(a.stage,'fight');
  floor(1,Math.ceil(titan.maxHp*.67));
  assert.equal(prompt('arena_grip').enabled(),false);
  pose(1);
  const braced = height('shoeR');
  a.plantT=2; pose(1); use('arena_grip');
  assert.equal(a.fistLeft,0,'the invitation disappears on the transfer frame');
  assert.match(g.bossSub,/Legs to 67%/);
  pose(120);
  assert.equal(titan.phase,1);
  assert.ok(height('shoeR') < braced-6,'the locked left jack takes the ram out of service');
  assert.ok(height('foreL') > 12,'the second arm stays on the beam');
  assert.equal(joint('shellA').scale.x,1,'the casing remains until the damage threshold');
  assert.match(g.hooks.reliefRead().answer,/Titan’s legs/);
  hit(); a.update(4.8,4.8);
  floor(2,Math.ceil(titan.maxHp*.34));
  assert.ok(a.lit>=0);
  use('arena_pylon#'+a.lit);
  assert.match(g.bossSub,/Casing to 34%/);
  pose(12);
  assert.ok(height('foreL') > 12,'the second hand waits for the jack to seat');
  pose(108);
  assert.equal(titan.phase,2);
  assert.ok(height('foreL') < 9,'powering the right jack releases the other arm');
  assert.ok(joint('furnace').scale.x<.01,'the furnace stays closed until the casing breaks');
  assert.match(g.hooks.reliefRead().answer,/casing/);
  hit(); a.update(5.4,5.4);
  floor(3,1);
  use('arena_bell');
  assert.equal(prompt('arena_vent').enabled(),false);
  assert.match(g.bossSub,/Crew crossing/);
  assert.equal(g.hooks.reliefRead().secs,6);
  for(let i=0;i<61;i++) a.update(.1,.1);
  assert.match(g.bossSub,/Open the vent/);
  use('arena_vent');
  assert.match(g.bossSub,/Core exposed/);
  assert.match(g.hooks.reliefRead().answer,/front.*\+30%/i);
  const oldKills=g.state.d.kills.titan??0;
  hit(); tick(); a.updateDying(.05,3); tick();
  assert.equal(g.hooks.storyScene(),'release');
  const save=new g.state.constructor();
  const paid=save.d.scrip, kills=save.d.kills.titan, earned=save.d.xp;
  assert.equal(kills,oldKills+1);
  assert.equal(save.flag('film_release'),2);
  director.finish(); a.shutdown(); g.mobs.clear(); g.interior=null;
  // Stand in for the fade clock and the late download, just as after Start.
  g.travel = (o:any) => {
    g.travelling=true; g.interior=o.interior; g.mobs.outdoor=false;
    g.player.teleport(o.x,o.y,o.z,o.yaw);
    o.onArrive?.();
    g.travelling=false;
  };
  try {
    reloadDirector(); tick();
    assert.equal(g.interior,'arena');
    a.update(.05,.05); tick();
    assert.equal(g.hooks.storyScene(),'release');
    assert.equal(a.titan.alive,false);
    assert.equal(a.relief.crewClear,true);
    assert.equal(a.relief.vented,true);
    assert.equal(g.state.flag('film_release'),2);
    for(let i=0;i<410 && a.stage==='dying';i++) { a.updateDying(.05,.05); tick(); }
    idle();
    assert.equal(a.stage,'done');
    assert.equal(a.exitGate.visible,true);
    const completed=new g.state.constructor();
    assert.equal(completed.flag('film_release'),1);
    assert.equal(completed.flag('titan_manifest'),1);
    const route=g.systems.find((s:any)=>typeof s.vaultSteps==='function');
    const crate = prompt('arena_chest'), lift = prompt('arena_exit');
    assert.deepEqual(route.pick(),{x:crate.pos.x,y:crate.pos.y+1.2,z:crate.pos.z,label:'Strongbox',plate:crate.id});
    assert.equal(completed.d.scrip,paid);
    assert.equal(completed.d.kills.titan,kills);
    assert.equal(completed.d.xp,earned);
    a.loot(); a.loot();
    const claimed=new g.state.constructor();
    assert.equal(claimed.d.scrip,paid+2500);
    assert.equal(claimed.flag('titan_chest'),1);
    assert.equal(claimed.flag('titan_manifest'),0);
    for (let i=0;i<20;i++) a.update(.05,.05);
    assert.equal(route.pick(),null,'the lift is still below the floor');
    for (let i=0;i<21;i++) a.update(.05,.05);
    assert.deepEqual(route.pick(),{x:lift.pos.x,y:lift.pos.y+1.2,z:lift.pos.z,label:'Way out',plate:lift.id});
  } finally {
    g.travel=travel;
    a.shutdown(); g.mobs.clear(); g.interior=null;
  }
});

test('return survives a pending save, an interruption and a mid-shot reload before normal completion', () => {
  const g=game;
  g.state.d.quests.q_titan={state:'done',prog:[1]};
  g.state.setFlag('film_return',2);
  g.state.save();
  const paid=g.state.d.scrip;
  reloadDirector();
  assert.equal(g.shiftScenePending,true);
  tick(); tick(.2);
  assert.equal(g.hooks.storyScene(),'return');
  g.travelling=true; tick();
  assert.equal(g.hooks.storyScene(),null);
  assert.equal(g.shiftScenePending,true);
  assert.ok(director.waiting.has('return'));
  g.travelling=false; g.player.controllable=true; g.cameraRig.cineBlend=0;
  tick(); tick(.2); g.state.save();
  assert.equal(g.hooks.storyScene(),'return');
  reloadDirector();
  assert.equal(g.state.flag('film_return'),2);
  assert.equal(g.shiftScenePending,true);
  tick();
  assert.equal(g.hooks.storyScene(),'return');
  for (let i=0;i<(SCRIPT.return.duration+.6)*5;i++) tick(.2);
  idle();
  assert.equal(g.shiftScenePending,undefined);
  reloadDirector(); tick(); idle();
  assert.equal(g.state.flag('film_return'),1);
  assert.equal(g.state.flag('zone_card'),0);
  assert.equal(g.state.d.scrip,paid);
});

test('After Hours waits for a visible card and a pending frame cannot consume it on reload', async () => {
  const g=game, p=g.panels;
  const { Ending }=await load('/src/systems/ending.ts');
  const { afterHours }=await load('/src/systems/shift-progress.ts');
  const frames: FrameRequestCallback[]=[];
  const raf=globalThis.requestAnimationFrame, css=globalThis.getComputedStyle, body=p.body;
  const paint=()=>{ now+=17; for(const cb of frames.splice(0)) cb(now); };
  let on=false, opacity='0';
  const sheet={parentElement:{classList:{contains:()=>on}}};
  const card={isConnected:true,offsetWidth:320,offsetHeight:350,closest:()=>sheet};
  p.body={querySelector:()=>card};
  globalThis.requestAnimationFrame=cb=>frames.push(cb);
  globalThis.getComputedStyle=()=>({opacity} as CSSStyleDeclaration);
  try {
    const ending=new Ending(g);
    ending.update(0,2);
    assert.equal(p.current,'ending');
    assert.ok(frames.length);
    assert.equal(new g.state.constructor().flag('zone_card'),0);
    assert.equal(afterHours(g.state),false);
    p.close(); reloadDirector();
    const resumed=new Ending(g);
    resumed.update(0,2);
    assert.equal(p.current,'ending');
    paint(); on=true; paint(); paint();
    assert.equal(afterHours(g.state),false,'the sheet remains transparent');
    opacity='1';
    Object.defineProperty(document,'hidden',{value:true,configurable:true});
    paint(); paint();
    assert.equal(afterHours(g.state),false,'a background tab has not presented the card');
    Object.defineProperty(document,'hidden',{value:false,configurable:true});
    paint();
    assert.equal(afterHours(g.state),false,'visible style precedes paint');
    paint();
    assert.equal(afterHours(g.state),true);
    p.close(); reloadDirector();
    new Ending(g).update(0,2);
    assert.equal(g.state.flag('zone_card'),1);
    assert.equal(p.current,null);
  } finally {
    p.close(); p.body=body; globalThis.requestAnimationFrame=raf; globalThis.getComputedStyle=css;
    Object.defineProperty(document,'hidden',{value:false,configurable:true});
  }
});

test('all twelve films keep the caption and discard a half-held skip on rotation and lost focus', () => {
  const g = game;
  const speak = g.hooks.sceneVoice, aspect = g.camera.aspect;
  // The built-world DOM normally discards writes. Give the overlay its own
  // elements so that reading the caption actually checks the displayed line.
  const create = document.createElement;
  document.createElement = ((tag: string) => tag === 'div' || tag === 'button'
    ? { style: {}, setAttribute() {}, append() {}, remove() {} }
    : create(tag)) as typeof document.createElement;
  try {
    for (const id of SCENE_IDS) {
      let active = 0;
      g.hooks.sceneVoice = () => { active++; return () => { active--; }; };
      const [start, , , words] = SCRIPT[id].lines[0];
      assert.ok(g.hooks.previewScene(id, start + .2), id); tick();
      const c = director.current;
      assert.equal(active, 1, id);
      assert.equal(c.overlay.words.textContent, words);
      emit('pointerdown', { button: 0, pointerId: -17 }); tick(.2);
      g.camera.aspect = 393 / 852;
      emit('resize'); tick(.81);
      emit('pointerup', { pointerId: -17 });
      assert.equal(director.current, c, id);
      emit('keydown', { code: 'Space' }); tick(.2);
      emit('blur');
      assert.equal(g.paused, true, id);
      assert.equal(active, 0, id);
      tick(6); emit('keyup', { code: 'Space' });
      g.camera.aspect = 852 / 393;
      emit('focus'); tick(); tick();
      assert.equal(g.paused, false, id);
      assert.equal(director.current, c, id);
      assert.equal(c.overlay.caption.hidden, false, id);
      assert.equal(c.overlay.words.textContent, words);
      assert.equal(active, 0, 'do not replay the opening words over the end of a line');
      g.hooks.stopPreview(); idle();

      // The same line must also work when the clip is absent on first play.
      g.hooks.sceneVoice = undefined;
      assert.ok(g.hooks.previewScene(id, start + .2), id); tick();
      assert.equal(director.current.overlay.caption.hidden, false, id);
      assert.equal(director.current.overlay.words.textContent, words);
      hold(); idle();
    }
  } finally {
    document.createElement = create;
    g.camera.aspect = aspect;
    g.hooks.sceneVoice = speak;
    g.hooks.stopPreview();
  }
});

test('death, travel and a mid-shot reload keep each outdoor film pending until deliberately skipped', () => {
  const g = game;
  for (const id of SCENE_IDS) {
    // Live exam and arena sequences defer to the corresponding boss, tested above.
    if (id === 'warden' || id === 'titan' || id === 'release') continue;
    const key = id === 'arrival' ? 'cine_open' : 'film_' + id;
    g.state.setFlag(key, 2);
    g.state.save();
    const paid = { scrip: g.state.d.scrip, pack: structuredClone(g.state.d.inv), xp: g.state.d.xp };
    reloadDirector();
    for (const stop of ['death', 'travel', 'reload'] as const) {
      g.cameraRig.cineBlend = 0;
      tick(); tick(.22);
      assert.equal(g.hooks.storyScene(), id, stop);
      assert.equal(g.state.flag(key), 2);
      if (stop === 'reload') {
        g.state.save();
        reloadDirector();
      } else {
        if (stop === 'death') g.player.dead = true;
        else g.travelling = true;
        tick();
        assert.equal(g.hooks.storyScene(), null);
        assert.equal(g.state.flag(key), 2);
        g.player.dead = g.travelling = false;
        g.player.controllable = true;
      }
      idle();
      assert.ok(director.waiting.has(id), id);
    }
    tick();
    assert.equal(g.hooks.storyScene(), id);
    hold(); idle();
    reloadDirector(); tick(); idle();
    assert.equal(g.state.flag(key), 1, id);
    assert.deepEqual({ scrip: g.state.d.scrip, pack: g.state.d.inv, xp: g.state.d.xp }, paid, id);
  }
});

test('an interrupted exam or Titan introduction belongs to its own room on the next visit', () => {
  const g = game;
  const wallet = () => [g.state.d.scrip, g.state.d.xp, g.state.count('core'), g.state.count('cell')];
  const before = wallet();
  for (const id of ['warden', 'titan'] as const) {
    const flag = 'film_' + id;
    const room = id === 'warden' ? g.vault : g.arena;
    const enter = () => {
      g.mobs.outdoor = false;
      if (id === 'warden') {
        g.interior = 'vault';
        g.player.teleport(200, -54, -46, Math.PI);
        room.startBoss();
      } else {
        g.interior = 'arena';
        g.player.teleport(80, -180, -91, Math.PI);
        room.reset(); room.startIntro(); tick();
      }
    };
    g.state.setFlag(flag, 0);
    if (id === 'titan') g.state.setFlag('titan_seen', 0);
    enter();
    if (id === 'warden') {
      const first = room.warden;
      tick(.1);
      g.player.dead = true; tick();
      assert.equal(g.hooks.storyScene(), null);
      assert.equal(first.aggro, false);
      room.onRespawn();
      assert.equal(room.stage, 'bossWait');
      g.player.dead = false; g.player.controllable = true;
      room.startBoss();
      assert.notEqual(room.warden, first);
    }
    assert.equal(g.hooks.storyScene(), id);
    tick(.2);
    assert.equal(g.state.flag(flag), 2);
    g.state.save();
    g.travelling = true; tick();
    room.shutdown(); g.mobs.clear(); g.interior = null;
    reloadDirector(); tick(); idle();
    assert.equal(g.state.flag(flag), 2);
    assert.equal(director.waiting.has(id), false);
    enter();
    assert.equal(g.hooks.storyScene(), id);
    assert.equal((id === 'warden' ? room.warden : room.titan).aggro, false);
    hold(); idle();
    assert.equal(room.stage, id === 'warden' ? 'boss' : 'fight');
    assert.equal((id === 'warden' ? room.warden : room.titan).aggro, true);
    assert.equal(new g.state.constructor().flag(flag), 1);
    room.shutdown(); g.mobs.clear(); g.interior = null;
    assert.deepEqual(wallet(), before);
  }
});
