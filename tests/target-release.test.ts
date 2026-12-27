import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { TargetHold } from '../src/ui/target-hold';
import { meleeScale } from '../src/ui/target-sight';
import { Engagement } from '../src/systems/engage';
import { inputCode, keyAction } from '../src/core/input';
import type { Game } from '../src/game';

test('melee brackets follow projected size without fading into a distant pack or filling a short screen', () => {
  const width = (d: number, f: number) => 64 * meleeScale(1, d, f, 1440, 900);
  assert.equal(width(36, 1.2), 46);
  assert.equal(width(20, 1.6), width(10, .8));
  assert.ok(width(20, 1.6) > width(23, 1.6));
  assert.equal(width(.31, 1.6), 84);
  for (const [w,h] of [[874,292],[320,568],[393,852],[852,393]]) {
    assert.equal(64 * meleeScale(4, .31, 1.8, w, h), .2 * Math.min(w,h));
    assert.equal(64 * meleeScale(.7, 26, 1.3, w, h), 46);
  }
});

function fight() {
  const mob = { alive:true, aggro:true, pos:new Vector3(0,0,2), radius:1, state:'chase' };
  const game = {
    player:{ pos:new Vector3(), moveHeading:null, speed2d:0 }, mobs:{ list:[mob], inCombat:1 },
    combat:{ target:mob as typeof mob | null, busy:false, autoTargetOff:false, stance:'melee' },
    input:{ button:'', pressed(b:string) { return this.button === b; } },
    cameraRig:{ view:'third', fp:false }, sfx() {}, haptic() {},
  };
  const e = new Engagement(game as unknown as Game);
  const step = (button='') => {
    game.input.button = button;
    // Combat runs before Engagement. Make the auto-target timer due every frame.
    if (!game.combat.autoTargetOff && !game.combat.target && game.mobs.inCombat) game.combat.target = mob;
    e.update(1/60);
  };
  step();
  return { game, mob, e, step };
}

test('a released target stays out of the camera even if an old swing is still recovering', () => {
  const { game, e, step } = fight();
  game.combat.busy = true;
  e.clearTarget();
  assert.equal(game.combat.autoTargetOff, true);
  assert.equal(e.framed, null);
  for (let i=0; i<150; i++) {
    if (i === 30) game.combat.busy = false;
    step();
    assert.equal(game.combat.target, null);
    assert.equal(e.framed, null);
    assert.equal(e.disengaged, true);
  }
});

test('a fresh attack, choice or end of combat restores normal targeting after a release', () => {
  for (const action of ['attack','skill1','skill2','skill3','overdrive','pick','leave']) {
    const { game, e, mob, step } = fight();
    e.clearTarget();
    step('dodge');
    assert.equal(game.combat.target, null);
    if (action === 'pick') { game.combat.target = mob; e.chooseTarget(); }
    if (action === 'leave') game.mobs.inCombat = 0;
    step(action);
    assert.equal(e.disengaged, false, action);
    assert.equal(game.combat.autoTargetOff, false, action);
    game.mobs.inCombat = 1;
    step();
    assert.equal(e.framed, mob, action);
  }
});

test('keyboard release works with a captured mouse and leaves the shooter alone', () => {
  const { game, e, step, mob } = fight();
  const code = inputCode({ key:'`', code:'' });
  assert.equal(code,'Backquote');
  assert.equal(keyAction(code,false),'releaseTarget');
  step('releaseTarget');
  assert.equal(e.disengaged, true);
  assert.equal(game.combat.target, null);
  game.combat.stance = 'shooter';
  game.combat.target = mob;
  step('releaseTarget');
  assert.equal(e.disengaged, false);
  assert.equal(game.combat.target, mob);
});


function bars(hint = '') {
  const {game,e,step,mob} = fight();
  const events:string[] = [];
  Object.assign(game, {
    engage:e, hud:{ toast:(n:string,t:string,s:string)=>events.push(s) },
  });
  Object.assign(game.input, {press:(b:string)=>events.push(b),release(){}});
  const hold = new TargetHold(game as unknown as Game);
  function bind() {
    let subject = Object.assign({...mob}, { name:'Pallet', mech:{ hint } });
    let owner:number | null = null;
    const node = Object.assign(new EventTarget(), {
      classList:{contains:()=>true}, dataset:{} as Record<string,string>,
      setPointerCapture(id:number){ owner = id; },
      releasePointerCapture(id:number){ assert.equal(owner,id); owner=null; },
      getBoundingClientRect:()=>({ left:0,top:0,right:98,bottom:50 }),
    });
    hold.bind(node as unknown as HTMLElement, () => subject);
    const send = (type:string, id=-7, x=36) => node.dispatchEvent(Object.assign(
      new Event('pointer'+type, {cancelable:true}), {pointerId:id,button:0,clientX:x,clientY:25}));
    return { node, send, captured:()=>owner, change:()=>{ subject={...subject}; } };
  }
  return { game,e,step,events,mob,hold,first:bind(),second:bind() };
}

test('a single bar tap cycles once, including negative iOS identifiers and two simultaneous touches', () => {
  const { first,second,events } = bars();
  first.send('down',-1); second.send('down',5);
  assert.equal(first.captured(),-1);
  assert.equal(second.captured(),null);
  second.send('up',5); first.send('up',5);
  assert.deepEqual(events,[]);
  first.send('up',-1); first.send('up',-1);
  assert.deepEqual(events,['target']);
  assert.equal(first.captured(),null);
});

test('holding gives the signature hint once and releases only on a longer hold', () => {
  for (const long of [false,true]) {
    const { first,hold,events,e } = bars('Read the charge');
    first.send('down');
    const start = performance.now();
    hold.update(start + 500);
    hold.update(start + 900);
    assert.deepEqual(events,['Read the charge']);
    assert.equal(e.disengaged,false);
    if (long) hold.update(start + 1250);
    first.send('up');
    assert.deepEqual(events,['Read the charge']);
    assert.equal(e.disengaged,long);
    assert.equal(first.captured(),null);
    assert.equal(first.node.dataset.targetHold,undefined);
  }
  const {first,hold,events,e} = bars();
  first.send('down'); hold.update(performance.now() + 500); first.send('up');
  assert.equal(e.disengaged,true);
  assert.deepEqual(events,[]);
});

test('ranged bars can show a hint but never promise a melee release', () => {
  for (const hint of ['', 'Wait for the lens']) {
    const { first, hold, events, game, e } = bars(hint);
    game.combat.stance = 'shooter';
    first.send('down');
    assert.equal(first.node.dataset.targetHold, hint ? 'read' : undefined);
    hold.update(performance.now() + 500);
    assert.equal(first.captured(), null);
    game.combat.stance = 'melee';
    first.send('up');
    assert.deepEqual(events, hint ? [hint] : []);
    assert.equal(e.disengaged, false);
  }
});

test('a lost press or a changing fight cannot run a stale selection command', () => {
  for (const action of ['releaseAll','pause','capture','swipe','hide','tap away','replacement','selection','swap','cancel']) {
    const { first,hold,events,e,game,mob } = bars();
    first.send('down');
    switch(action) {
      case 'releaseAll': hold.cancel(); break;
      case 'pause': Object.assign(game,{paused:true}); break;
      case 'capture': first.node.dispatchEvent(Object.assign(new Event('lostpointercapture'),{pointerId:-7})); break;
      case 'swipe': first.send('move',-7,120); break;
      case 'hide': first.node.classList.contains=()=>false; break;
      case 'tap away': first.send('up',-7,160); break;
      case 'replacement': first.change(); break;
      case 'selection': game.combat.target={...mob}; break;
      case 'swap': game.combat.stance='shooter'; break;
      case 'cancel': first.send('cancel'); break;
    }
    hold.update(performance.now()+3000);
    first.send('up');
    assert.deepEqual(events,[],action);
    assert.equal(first.captured(),null,action);
    assert.equal(e.disengaged,false,action);
  }
});
