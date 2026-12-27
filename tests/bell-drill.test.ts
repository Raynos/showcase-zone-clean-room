import assert from 'node:assert/strict';
import test from 'node:test';
import { Object3D, Vector3 } from 'three';
import type { Game } from '../src/game';
import { BellDrill } from '../src/systems/bell-drill';
import { BELL_DRILL, BELL_TARGET, BELL_XP } from '../src/data/range';
import { navigation, pin } from '../src/systems/navigation';
import { State } from '../src/systems/state';
import type { Interactable } from '../src/systems/interact';
import { installStorage } from './fake-storage';

test('using the bell from the edge clears just the drill directions', () => {
  for (const target of [BELL_TARGET, {...BELL_TARGET}]) {
    const { g, prompt } = fixture();
    g.player.pos.x = 5;
    pin(g,target);
    prompt.onUse();
    assert.equal(g.hud.drillAction,'wait');
    assert.equal(navigation(g).pin, target === BELL_TARGET ? null : target);
  }
});

function fixture() {
  installStorage();
  const state = new State();
  const timer: string[] = [], messages: string[] = [];
  let prompt!: Interactable, chimes = 0, marks = 0;
  const g = {
    started:true, paused:false, interior:false, activeCourse:false, state, cameraRig:{ cine:false },
    player:{ pos:new Vector3(), grounded:true, controllable:true, rolling:false, rollCd:0, invuln:0, rollT:0, dead:false },
    interact:{ add(i: Interactable) { prompt = i; } }, combat: { busy:false, inCombat:false },
    quests: { status: () => 'ready' },
    hud:{ drillAction:null as string | null, touchUi:true, setTimer(a:string,b:string,c:string) { timer.splice(0,3,a,b,c); },
      clearTimer() { timer.length=0; }, log(line:string) { messages.push(line); } },
    sfx() {}, haptic() {}, fx:{ telegraph() { marks++; return {mesh:new Object3D()}; }, ring() {}, endTelegraph() { marks--; } },
  };
  const drill = new BellDrill(g as unknown as Game, new Vector3(), () => chimes++);
  const advance = (n:number) => { for(let i=0;i<n;i++) drill.update(1/60); };
  const begin = () => { assert.ok(prompt.enabled!()); prompt.onUse(); advance(70); assert.equal(timer[1], 'Roll now'); };
  const evade = () => {
    assert.equal(g.hud.drillAction, 'dodge');
    advance(10);
    Object.assign(g.player,{ rolling:true, invuln:.2, rollT:.22/.52 });
    advance(14);
    Object.assign(g.player,{ rolling:false, invuln:0 });
    assert.equal(timer[0], 'Dodged');
    assert.equal(g.hud.drillAction, 'hit');
    assert.equal(marks,0);
  };
  return { g, prompt, drill, advance, begin, evade, timer, messages, chimes:()=>chimes, marks:()=>marks };
}

test('bell pays once even when the hit levels up, saves and other impacts arrive that tick', () => {
  const { g, prompt, drill, begin, evade, advance, timer, messages, chimes } = fixture();
  const {state} = g;
  state.d.level = 2; state.d.xp = 540 - 93;
  state.events.on('levelUp', () => state.save());
  assert.match((prompt.label as () => string)(), /180 XP/);
  begin(); drill.hit();
  assert.equal(state.flag(BELL_DRILL), 0);
  evade(); drill.hit(); drill.hit(); advance(1);
  assert.equal(g.hud.drillAction,'result');
  assert.equal(timer[1], '+' + BELL_XP + ' XP');
  assert.equal(chimes(),2);
  assert.equal(messages.length,1);
  const after = new State();
  assert.equal(after.flag(BELL_DRILL),1);
  assert.equal(after.d.level,3); assert.equal(after.d.xp,BELL_XP-93);
  advance(130);
  assert.equal(g.hud.drillAction,null);
  g.player.pos.x=4;
  assert.ok(!prompt.enabled!());
  g.player.pos.x=2;
  assert.match((prompt.label as () => string)(), /Practice/);
  begin(); evade(); drill.hit();
  assert.match(messages[1],/Practice/);
  assert.equal(state.d.xp, BELL_XP-93);
});

test('early, late, respawn grace, held pose and timeout need a fresh roll and reply', () => {
  for (const reason of ['early','late','grace','expired','timeout']) {
    const { g, drill, advance, begin, evade, timer, prompt, marks } = fixture();
    begin();
    if (reason === 'timeout') { evade(); advance(421); }
    else {
      if (reason !== 'late' && reason !== 'grace') g.player.rolling=true;
      if (reason !== 'early') g.player.invuln=5;
      if (reason === 'expired') g.player.rollT=.45/.52;
      advance(24);
    }
    drill.hit();
    assert.equal(g.state.flag(BELL_DRILL),0,reason);
    assert.equal(marks(),0);
    assert.equal(timer[0],reason === 'timeout' ? 'Dodged' : g.player.rolling ? 'Early' : 'Miss');
    advance(110); g.player.rolling=false;
    assert.ok(prompt.enabled!());
    assert.match((prompt.label as () => string)(), /Retry/);
  }
});

test('courses, combat, travel from ring and loss of control cancel and release the owned UI', () => {
  for (const cause of ['course','combat','away','dead','interior','film']) {
    const { g, drill, advance, begin, timer, marks } = fixture();
    begin(); g.paused=true; advance(60);
    assert.equal(timer[1],'Roll now'); assert.equal(marks(),1);
    g.paused=false;
    if(cause==='course') g.activeCourse=true;
    if(cause==='combat') g.combat.inCombat=true;
    if(cause==='away') g.player.pos.z=16;
    if(cause==='dead') g.player.dead=true;
    if(cause==='interior') g.interior=true;
    if(cause==='film') g.cameraRig.cine=true;
    advance(1); drill.hit();
    assert.equal(marks(),0); assert.equal(timer.length,0); assert.ok(!drill.live);
    assert.equal(g.hud.drillAction,null);
    assert.equal(g.state.flag(BELL_DRILL),0);
  }
});

test('an active dummy commission and a cooling roll have priority over a stale drill press', () => {
  const {g,drill,prompt} = fixture();
  g.quests.status=()=> 'active';
  assert.ok(!prompt.enabled!()); prompt.onUse(); assert.ok(!drill.live);
  g.quests.status=()=> 'ready';
  assert.ok(prompt.enabled!()); g.player.rollCd=.2; prompt.onUse(); assert.ok(!drill.live);
  g.player.rollCd=0; g.player.pos.x=7; prompt.onUse(); assert.ok(!drill.live);
});
