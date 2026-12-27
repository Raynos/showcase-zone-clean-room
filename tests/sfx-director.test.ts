import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioDirector } from '../src/core/audio/director';
import { SCRIPT } from '../src/systems/scene-script';
import { TOWN } from '../src/world/layout';
import { Emitter } from '../src/core/util';
import { ContentSound } from '../src/core/audio/director-content';
import { MechSound } from '../src/core/audio/director-mech';
import { Grudge, Cling } from '../src/systems/mechanics/tricks';
import { speech } from '../src/ui/speech';
import { catOf, SFX } from '../src/core/audio/sfx';

function rig() {
  const played: Array<[string, any]> = [], stopped: string[] = [], loops = new Set<string>();
  const play = (name: string, o?: any) => { assert.ok(name in SFX, name); played.push([name, o]); };
  const e: any = {
    lx: 0, ly: 0, lz: 0, play, duckHit() {}, note() {},
    loopAt(id: string, _name: string, vol: number) { if (vol) loops.add(id); else loops.delete(id); },
    looping(id: string) { return loops.has(id); },
    loopStop(id: string) { stopped.push(id); loops.delete(id); },
  };
  const pos = { x: 0, y: 0, z: 0 };
  const events = new Emitter<any>();
  const hud = { banner(..._args: any[]) {}, toast(..._args: any[]) {}, damage(..._args: any[]) {}, setTimer(..._args: any[]) {} };
  const g: any = { hud, player: { pos }, started: true, state: { events, d: {flags: {}} }, mobs: { list: [] }, combat: {}, sfx() {} };
  const mech = new MechSound(e, g), content = new ContentSound(e, g, play);
  mech.wrap(); content.wrap();
  const mob: any = { alive: true, rig: {}, height: 2, dmg: 10, kind: 'drone', state: 'chase', pos: { ...pos, x: 3 },
    center(v: any) { return v.copy(this.pos); }, mech: { tricks: [] }, mobs: { game: g } };
  g.mobs.list.push(mob);
  function frame(dt = 0.016) {
    mech.poll(dt); content.poll(dt); content.lines();
    content.endFrame(); mech.endFrame();
    return played.splice(0);
  }
  return { g, e, hud, events, mech, content, mob, frame, loops, stopped, played };
}

test('HUD text, including the old trigger phrases, cannot manufacture a sound', () => {
  const { hud, frame } = rig();
  hud.damage({ x: 0, y: 1, z: 0 }, 'PLATE CRACKED');
  hud.toast('OVERTIME · anything', 'good', '', 'moon');
  hud.setTimer('Escort', '90%', 'Under attack');
  assert.deepEqual(frame(), []);
});

test('content events work without HUD output and simultaneous rewards keep their identities', () => {
  const { events, content, frame, played } = rig();
  events.emit('flag', {key: 'post_fields'});
  assert.equal(content.pre('beacon_lit'), true);
  assert.deepEqual(played.splice(0).map(([id]) => id), ['post_online']);
  events.emit('contentCue', { id: 'medal', tier: 2 });
  events.emit('contentCue', { id: 'tally_set' });
  events.emit('contentCue', { id: 'tally_cog' });
  assert.equal(content.pre('course_pb'), true);
  assert.deepEqual(frame().map(([id]) => id), ['medal_silver', 'tally_set', 'tally_cog']);
  assert.equal(content.pre('course_pb'), false);
});

test('numeric clocks count once per edge per objective, alarm repeats only for continuing danger', () => {
  const { events, frame } = rig();
  const timer = (key: string, left: number) => events.emit('contentCue', { id: 'countdown', key, left });
  const escort = (danger: boolean) => events.emit('contentCue', { id: 'escort', key: 'hob', danger });
  timer('cells', 10.1); timer('run', 3.1); escort(true);
  assert.deepEqual(frame().map(([n]) => n), ['fq_alarm']);
  timer('cells', 9.9); timer('run', 2.99); escort(true);
  assert.deepEqual(frame().map(([n,o]) => [n,o.pitch]), [['fq_count', 1], ['fq_count', 1.5]]);
  timer('run', 2.8); escort(true);
  assert.deepEqual(frame(), []);
  for (let i = 0; i < 7; i++) { escort(true); assert.deepEqual(frame(1), []); }
  escort(true); frame(1); escort(true);
  assert.deepEqual(frame().map(([n]) => n), ['fq_alarm']);
  escort(false); timer('run', 19); frame();
  timer('run', 2.5); // a stalled frame should never replay all the missed ticks
  assert.equal(frame().length, 1);
});

test('mechanics use the actual source, including stacks and a tether snap with no damage label', () => {
  const { g, mob, frame } = rig();
  g.mobs.list.unshift({ ...mob, pos: { ...mob.pos, x: 3.01 }, radius: 4 });
  const grudge = new Grudge(mob);
  for (const pitch of [1, 1.19, 1.41]) {
    grudge.landed();
    const sounds = frame();
    assert.equal(sounds.length, 1);
    assert.equal(sounds[0][0], 'mt_grudge_pip');
    assert.equal(sounds[0][1].pos.x, 3);
    assert.equal(sounds[0][1].pitch, pitch);
  }
  const cling = new Cling(mob);
  mob.mech.tricks.push(cling);
  mob.aggro = true; mob.sees = () => true; mob.run = { trick: 1 };
  cling.update(4);
  assert.deepEqual(frame().map(([n]) => n), ['mt_tether_on']);
  cling.onHit({heavy:true} as any);
  assert.deepEqual(frame().map(([n]) => n), ['mt_tether_snap']);
});

test('damage wrapper forwards attribution and avoidance and only plays a fail for a landed strike', () => {
  const { g, mob, mech, frame } = rig();
  const calls: unknown[][] = [];
  g.combat = { hurtPlayer(...args: unknown[]) { calls.push(args); return calls.length === 1; } };
  mech.wrap(); mech.wrap();
  mob.state = 'active'; mob.atk = { id: 'ram' };
  const args = [9, mob.pos, 1, mob, false, 'press', 'roll'];
  assert.equal(g.combat.hurtPlayer(...args), true);
  assert.equal(g.combat.hurtPlayer(...args), false);
  assert.deepEqual(calls, [args, args]);
  assert.deepEqual(frame().map(([n]) => n), ['mt_ram_hit']);
});

test('special windups use the night attack clock and removed actors release loops', () => {
  const { g, mob, frame, loops } = rig();
  mob.atk = { id: 'plumbline', type: 'channel', windup: 1 };
  mob.state = 'windup'; mob.variant = 'nightElite';
  const [tell] = frame();
  assert.equal(tell[0], 'mt_laser_lock'); assert.equal(tell[1].len, 0.9);
  mob.state = 'active'; frame();
  assert.equal(loops.size, 1);
  g.mobs.list.length = 0; frame();
  assert.equal(loops.size, 0);
});

test('a night warning joins the actual wind-up and only stretches the part in slow motion', () => {
  const {g,e,mob,played,frame}=rig();
  const director:any=new AudioDirector(e,g);
  mob.state='windup'; mob.variant='night';
  mob.atk={id:'bite',type:'melee',windup:1};
  mob.stT=.1; g.slowK=.25; g.slowT=.4;
  director.pollMobs(.016);
  // .8 left on the clock. The first .1 takes .4 wall seconds.
  assert.deepEqual(played.map(([sound,o])=>[sound,o.len]),[['tell_melee',1.1]]);
  played.length=0; director.pollMobs(.016);
  assert.equal(played.length,0,'one cue even when audio starts mid-attack');
  mob.state='active';director.pollMobs(.016);
  mob.state='windup';mob.atk={id:'pounce',type:'leap',windup:.55};
  mob.stT=0;mob.windupOf=()=>.792; g.slowT=0;
  director.pollMobs(.016);
  assert.deepEqual(played.splice(0).map(([sound,o])=>[sound,o.len]),[['tell_leap',.792]],'an announced span already includes jam and night haste');
  mob.atk={id:'plumbline',type:'channel',windup:1.3};mob.windupOf=()=>1.2;
  g.slowT=.2;g.slowK=.5;
  director.pollMobs(.016);const cues=frame();
  assert.deepEqual(cues.map(([sound,o])=>[sound,o.len]),[['mt_laser_lock',1.3]]);
});

test('both Big Pallet lane lengths use one horn with the original warning span', () => {
  const {g,e,mob,frame}=rig();
  const director:any=new AudioDirector(e,g);
  mob.kind='pallet';mob.mech.kind='ram';
  for(const [id,windup] of [['charge',.95],['ram',.9]]) {
    mob.state='windup';mob.stT=0;mob.atk={id,type:'charge',windup};
    director.pollMobs(.016);
    assert.deepEqual(frame().map(([sound,o])=>[sound,o.len]),[['mt_ram_tell',windup]]);
    mob.state='recover';director.pollMobs(.016);frame();
  }
});

test('speech cadence follows reveal progress in any script and skips do not burst', () => {
  try {
    for (const text of ['aaaaaaaaaaaaaaaa', '漢字仮名交じり文漢字仮名交じり文']) {
      const { frame } = rig();
      speech.set(text, 1);
      assert.equal(frame(0.12).length, 1);
      speech.set(text, 5);
      assert.equal(frame(0.12).length, 1);
      speech.set(text, text.length);
      assert.deepEqual(frame(), []);
    }
  } finally { speech.clear(); }
});

test('warnings outrank repeated impact accents on the protected bus', () => {
  assert.equal(catOf('fq_alarm'), 'tell');
  assert.equal(catOf('tell_slam'), 'tell');
  assert.equal(catOf('mt_fuse_tell'), 'tell');
  assert.equal(catOf('mt_open_hit'), 'impact');
  assert.equal(catOf('mt_plate_deflect'), 'impact');
});

test('scene cue IDs reach a live director and resolve once each', () => {
  const { g, e, played } = rig();
  g.camera = { position: g.player.pos };
  g.mobs.list = [];
  e.setListener = () => {};
  const director = new AudioDirector(e, g);
  director.update(0.016);
  for (const scene of Object.values(SCRIPT)) for (const [, id, vol] of scene.cues) {
    played.length = 0;
    director.cue(id, { vol });
    director.update(0.001);
    assert.deepEqual(played.map(([name]) => name), [id], id);
  }
});

test('a mechanic only replaces its own fallback at its own source', () => {
  const { events, mech, mob } = rig();
  const at = { pos: mob.pos };
  events.emit('mechCue', { id: 'mt_plate_deflect', mob });
  mech.poll(0.016);
  assert.equal(mech.pre('hit_metal', at), true);
  for (const other of ['tell_ring', 'tell_channel', 'kill_pop', 'arc_zap', 'enemy_crash']) {
    assert.equal(mech.pre(other, at), false, other);
  }
  assert.equal(mech.pre('hit_metal', {pos:{x:1,y:0,z:0}}), false);
  mech.endFrame();
  assert.equal(mech.pre('hit_metal', at), false);
});

test('a trap, storm and opening sequence replace only the intended drop cues', () => {
  const { g, content, played, frame } = rig();
  const on = new Emitter<any>();
  const ev = { phase: 'clear', variant: 'trap' };
  g.living = { events: { on, ev, trapTele: { t: 1.21 } } };
  content.wrap();
  on.emit('trap', ev);
  assert.equal(content.pre('enemy_attack_tell', { pos: g.player.pos }), false);
  assert.equal(content.pre('enemy_attack_tell'), true);
  assert.equal(played[0][1].len, 1.21);
  assert.equal(frame()[0][0], 'crate_trap');
  ev.phase = 'guarded'; ev.variant = 'storm';
  content.pre('enemy_attack_tell');
  ev.phase = 'opening'; content.pre('lever');
  ev.phase = 'revealing'; content.pre('chest_open');
  assert.deepEqual(frame().map(([name]) => name), ['crate_storm', 'crate_pawl', 'crate_burst']);
});

test('loaded flags stay quiet, rock responds to changes and the plaza yields to drops and scenes', () => {
  const { g, events, content, loops, frame } = rig();
  const flags = g.state.d.flags;
  flags.shift_crack = 2; flags.shift_party = 1;
  assert.deepEqual(frame(), []);
  for (const stage of [3, 4, 5]) {
    flags.shift_crack = stage;
    events.emit('flag', { key: 'shift_crack' });
    assert.deepEqual(frame().map(([name]) => name), [stage === 3 ? 'quarry_slip' : 'quarry_brace']);
  }
  const pos = { x: TOWN.plazaX, y: 0, z: TOWN.plazaZ };
  g.player.pos = pos; g.town = { lanterns: [pos] }; g.env = { isNight: () => true };
  g.cameraRig = { cine: true };
  content.sources();
  assert.ok(loops.has('lamp0'));
  assert.deepEqual(frame(), []);
  g.cameraRig.cine = false;
  g.living = { events: { ev: { phase: 'inbound', eta: 3 } } };
  content.sources();
  assert.ok(!loops.has('lamp0'));
  assert.deepEqual(frame(), []);
  g.living.events.ev = null;
  content.sources(); content.sources();
  assert.deepEqual(frame().map(([name]) => name), ['yard_applause']);
  g.travelling = true;
  content.sources();
  assert.ok(!loops.has('lamp0'));
});

test('Titan fist and chassis cues follow the encounter beats and release their held loop', () => {
  const { g, mob, mech, events, loops, played, frame } = rig();
  mob.kind = 'titan'; mob.isBoss = true;
  g.arena = { fistLeft: 2.6, stage: 'fight' };
  const at = { pos: mob.pos };
  mech.poll(0.016);
  assert.equal(mech.pre('tell_slam', at), true);
  assert.equal(mech.pre('crate_bump', at), false);
  assert.ok(loops.has('fist_hold'));
  assert.deepEqual(played.splice(0).map(([id]) => id), ['fist_slam']);
  mech.endFrame();
  g.arena.fistLeft = 0;
  events.emit('mechCue', { id: 'fist_topple', mob });
  mech.poll(0.016);
  assert.ok(!loops.has('fist_hold'));
  assert.equal(mech.pre('titan_step', at), true);
  assert.deepEqual(frame().map(([id]) => id), ['fist_topple']);
  g.arena.stage = 'dying';
  assert.equal(mech.pre('crate_bump', at), true);
  assert.equal(mech.pre('boss_slam', at), false);
  assert.equal(mech.pre('kill_big', at), true);
  assert.deepEqual(frame().map(([id]) => id), ['imp_blade_titan', 'quarry_brace']);
});

test('Game.sfx routes a hit exactly once and keeps the legacy player fallback', async () => {
  const { load, close } = await import('./built-world');
  try {
    const { Game } = await load('/src/game.ts');
    const calls: string[] = [];
    const play = (id: string) => calls.push('play ' + id);
    const cue = (id: string) => calls.push('cue ' + id);
    Game.prototype.sfx.call({ audio: { play, cue } }, 'hit_heavy');
    assert.deepEqual(calls.splice(0), ['cue hit_heavy']);
    Game.prototype.sfx.call({ audio: { play } }, 'hit_heavy');
    assert.deepEqual(calls, ['play hit_metal_heavy']);
  } finally { await close(); }
});
