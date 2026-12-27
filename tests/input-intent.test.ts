import assert from 'node:assert/strict';
import test from 'node:test';
import { Input } from '../src/core/input';

function surface() {
  const canvas = new EventTarget();
  const page = Object.assign(new EventTarget(), { innerWidth: 402, innerHeight: 874 });
  const doc = Object.assign(new EventTarget(), { pointerLockElement: null as EventTarget | null });
  Object.assign(globalThis, { window: page, document: doc, matchMedia: () => ({ matches: true }) });
  const i = new Input(canvas as HTMLCanvasElement);
  function point(id: number, kind: string, x: number, y: number, mouse?: { button: number; buttons: number }) {
    const e = Object.assign(new Event(kind === 'lost' ? 'lostpointercapture' : 'pointer' + kind, { cancelable: true }), {
      pointerId: id, pointerType: mouse ? 'mouse' : 'touch', clientX: x, clientY: y, button: 0, ...mouse,
    });
    if (kind === 'down') page.dispatchEvent(e); // window capture includes HUD touches
    (kind === 'down' || kind === 'lost' ? canvas : page).dispatchEvent(e);
  }
  const mouse = (kind: string, x: number, buttons: number, button = -1) => point(1, kind, x, 200, { buttons, button });
  function key(code: string, down: boolean, props = {}) {
    const e = Object.assign(new Event(down ? 'keydown' : 'keyup', { cancelable: true }), { code, ...props });
    page.dispatchEvent(e);
    return e.defaultPrevented;
  }
  return { i, point, mouse, key, page, canvas, doc };
}

test('the middle button drops a lock without a melee tap, a drag or a weapon input', () => {
  for (const locked of [true, false]) {
    const { i, mouse, doc, canvas, key } = surface();
    if (locked) { doc.pointerLockElement = canvas; doc.dispatchEvent(new Event('pointerlockchange')); }
    mouse('down', 150, 4, 1);
    mouse('up', 150, 0, 1);
    assert.equal(i.pressed('releaseTarget'), true);
    assert.equal(i.down('releaseTarget'), false);
    assert.equal(i.pressed('attack'), false);
    assert.equal(i.taps.length, 0);
    assert.equal(i.pointerLocked, locked);
    i.endFrame();
    i.shooter = true;
    mouse('down', 150, 4, 1);
    mouse('up', 150, 0, 1);
    assert.equal(i.pressed('releaseTarget'), false);
    assert.equal(i.pressed('aim'), false);
    i.shooter = false;
    i.uiCapture = true;
    mouse('down', 150, 4, 1);
    assert.equal(key('Backquote', true), false);
    assert.equal(i.pressed('releaseTarget'), false);
    i.uiCapture = false;
    assert.equal(key('Backquote', true, {metaKey:true}), false);
    assert.equal(i.pressed('releaseTarget'), false);
    assert.equal(key('Backquote', true), true);
    assert.equal(i.pressed('releaseTarget'), true);
  }
});

test('both hands keep a slight diagonal after overshoot and stop at touchdown', () => {
  for (const mirror of [false, true]) {
    const { i, point } = surface();
    const x = mirror ? 320 : 82;
    i.mirror = mirror;
    point(-911294421, 'down', x, 654);
    const move = (dx: number, dy: number) => {
      point(-911294421, 'move', x + dx, 654 - dy);
      i.update(.016);
      return Math.hypot(i.moveX, i.moveY);
    };
    move(0, 116);
    assert.equal(move(0, 0), 0);
    assert.equal(move(1, 7), 0);
    assert.ok(move(1, 11) > .1);
    move(60, 70);
    assert.ok(Math.abs(move(3, 80) - 1) < 1e-8);
    assert.ok(Math.abs(i.moveX / i.moveY - 3 / 80) < 1e-8);
    assert.equal(move(0, 0), 0);
  }
});

test('only an unclaimed tap delivers its original target to the combat tick', () => {
  const {i,point}=surface();
  let at=7;
  const picks:number[]=[];
  i.prepareTap=()=>{const id=at;return ()=>{picks.push(id);};};
  for(const x of [65,310]) {
    at=7;
    point(1,'down',x,580);
    at=12;
    point(1,'up',x,580);
    point(2,'down',x,580);
    point(2,'move',x+30,580);
    point(2,'up',x,580);
    point(3,'down',x,580);
    point(3,'cancel',x,580);
    assert.equal(i.taps.length,1);
    i.taps[0].pick?.();
    i.endFrame();
    point(4,'down',x,580);
    i.uiCapture=true; i.uiCapture=false;
    point(4,'up',x,580);
    assert.equal(i.taps.length,0);
  }
  assert.deepEqual(picks,[7,7]);
});

test('a quiet world tap can pick on the stick side but a movement, chord or inspection cannot', () => {
  for (const mirror of [false,true]) {
    const { i,point,page }=surface();
    i.mirror=mirror;
    const x=mirror?260:142;
    point(-1,'down',x,580);
    point(-1,'move',x+2,581);
    point(-1,'up',x+1,580);
    assert.deepEqual(i.taps,[{x:x+1,y:580}]);
    i.endFrame();
    point(3,'down',x,640);
    point(3,'move',x+9,640);
    point(3,'move',x,640);
    point(3,'up',x,640);
    point(4,'down',x,640);
    point(4,'up',x+29,640);
    point(5,'down',x,640);
    point(5,'lost',x,640);
    point(6,'down',x,640);
    point(7,'down',302,141);
    point(7,'move',282,141);
    point(7,'up',282,141);
    point(6,'up',x,640);
    point(8,'down',x,640);
    const up = Object.assign(new Event('pointerup',{cancelable:true}),{
      pointerType:'touch',pointerId:8,clientX:x,clientY:640,
    });
    up.preventDefault();
    page.dispatchEvent(up);
    assert.equal(i.taps.length,0);
  }
});

test('a resting finger cannot steer by jitter, a small committed turn cannot tap', () => {
  const { i, point } = surface();
  point(0, 'down', 300, 400);
  for (let n = 0; n < 30; n++) point(0, 'move', 301 - n % 2, 401);
  assert.deepEqual([i.lookX, i.lookY, i.holdingLook], [0, 0, false]);
  point(0, 'move', 304, 401);
  assert.ok(i.holdingLook);
  i.endFrame();
  point(0, 'move', 305, 400);
  assert.deepEqual([i.lookX, i.lookY], [-.0052, .0052]);
  point(0, 'up', 305, 400);
  point(2, 'down', 300, 400);
  point(2, 'up', 310, 400); // no intermediate move delivered
  assert.equal(i.taps.length, 0);
  point(3, 'down', 300, 400);
  point(3, 'up', 300, 400);
  assert.deepEqual(i.taps, [{ x: 300, y: 400 }]);
});

test('the roll remembers only a deliberate direction and never keeps the thumb held', () => {
  for (const side of [-1,1]) {
    const { i,point } = surface();
    i.mirror = side>0;
    const x = i.mirror ? 304 : 98;
    point(-5,'down',x,725);
    point(-5,'move',x+side*55,725);
    i.press('dodge'); i.release('dodge');
    point(-5,'up',x+side*55,725);
    i.update(.05);
    assert.ok(i.rollStick && side*i.rollStick.x>.9);
    assert.deepEqual([i.moveX,i.moveY,i.holdingMove],[0,0,false]);
    i.endFrame();
    assert.equal(i.rollStick,null);
    point(-6,'down',x,711);
    point(-6,'move',x+side*7,711);
    i.press('dodge');
    assert.equal(i.rollStick,null);
    i.release('dodge');
    point(-6,'move',x+side*60,711);
    i.press('dodge'); i.cancel('dodge');
    assert.equal(i.rollStick,null);
    i.press('dodge'); i.uiCapture = true;
    assert.equal(i.rollStick,null);
  }
});

test('coalesced view swipes include the last lift exactly once, even opposite a held stick', () => {
  for (const mirror of [false,true]) for (const split of [false,true]) {
    const { i,point } = surface();
    i.mirror = mirror;
    const x = mirror ? 322 : 80, start = mirror ? 70 : 310;
    point(-2,'down',x,720);
    point(-2,'move',x,652);
    point(0,'down',start,420);
    if (split) point(0,'move',start+10,412);
    point(0,'up',start+54,399);
    point(0,'lost',start+54,399);
    i.update(1/30);
    assert.ok(Math.abs(i.lookX + 54*.0052)<1e-9 && Math.abs(i.lookY - 21*.0052)<1e-9);
    assert.deepEqual([i.moveY,i.holdingLook,i.taps.length],[1,false,0]);
    i.endFrame(); i.update(1/30);
    assert.deepEqual([i.lookX,i.lookY],[0,0]);
  }
});

test('a released look waits for the first touch layout, while a cancelled drag never turns', () => {
  const { i,point,mouse } = surface();
  i.stickZone = null;
  point(5,'down',310,240);
  point(5,'move',295,240);
  point(5,'up',230,240);
  point(5,'lost',0,0);
  i.cancelTouches();
  i.stickZone = { x:.5, y:.42 };
  i.update(.035);
  assert.ok(Math.abs(i.lookX-80*.0052)<1e-9);
  assert.equal(i.holdingLook,false);
  i.endFrame();
  point(6,'down',310,240);
  point(6,'cancel',0,0);
  point(7,'down',310,240);
  point(7,'lost',0,0);
  assert.equal(i.lookX,0);
  mouse('down',440,1,0);
  mouse('up',473,0,0);
  assert.equal(i.lookX,-33*.0042);
  assert.equal(i.taps.length,0);
});

test('pinch cannot target with either finger and hands off from the latest position', () => {
  const { i, point } = surface();
  point(-1, 'down', 60, 750);
  point(-1, 'move', 60, 670);
  point(0, 'down', 240, 230);
  point(5, 'down', 300, 230);
  point(5, 'move', 320, 230);
  point(7, 'down', 370, 230);
  point(7, 'up', 370, 230);
  point(5, 'move', 330, 230);
  i.update(.02);
  assert.deepEqual([i.zoom, i.lookX, i.moveY], [-.18, 0, 1]);
  point(5, 'cancel', 330, 230);
  point(0, 'move', 241, 230);
  assert.equal(i.lookX, -.0052);
  point(0, 'up', 241, 230);
  assert.equal(i.taps.length, 0);
});

test('capture loss, layout release and blur end ownership even with late movement', () => {
  const { i, point, page, canvas } = surface();
  point(0, 'down', 80, 650);
  point(0, 'lost', 80, 650);
  point(0, 'move', 80, 570);
  assert.equal(i.holdingMove, false);
  point(-2, 'down', 80, 650);
  i.cancelTouches();
  point(-2, 'move', 80, 570);
  assert.equal(i.holdingMove, false);
  point(4, 'down', 300, 300);
  point(4, 'move', 310, 300);
  canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: 100 }));
  assert.equal(i.zoom, .2);
  page.dispatchEvent(new Event('blur'));
  assert.deepEqual([i.holdingLook, i.lookX, i.zoom], [false, 0, 0]);
});

test('first thumb and first mouse drag survive the HUD switching to their layout', () => {
  const { i, point, mouse, page } = surface();
  page.innerWidth = 1440;
  i.isTouch = false;
  i.stickZone = null;
  point(2, 'down', 100, 700);
  point(2, 'move', 100, 610);
  i.cancelTouches(); // HUD.releaseAll, then applyLayout installs the new zone
  i.stickZone = { x: .42, y: .34 };
  i.update(.03);
  assert.deepEqual([i.moveY, i.lookY], [1, 0]);
  mouse('down', 450, 1, 0);
  assert.ok(i.isTouch);
  mouse('up', 450, 0, 0);
  point(2, 'up', 100, 610);
  mouse('down', 450, 1, 0);
  assert.equal(i.isTouch, false);
  i.cancelTouches();
  i.stickZone = null;
  mouse('move', 455, 1);
  mouse('up', 455, 0, 0);
  assert.equal(i.lookX, -5 * .0042);
  assert.equal(i.down('attack'), false);
});

test('fallback mouse chords, missing up and cancellation cannot leave fire held', () => {
  const { i, mouse } = surface();
  i.shooter = true;
  mouse('down', 200, 2, 2);
  mouse('move', 200, 3, 0);
  assert.ok(i.down('attack') && i.down('aim'));
  mouse('move', 205, 2, 0);
  assert.ok(!i.down('attack') && i.down('aim'));
  mouse('cancel', 205, 0);
  assert.equal(i.down('aim'), false);
  mouse('down', 50, 1, 0);
  mouse('move', 90, 0);
  assert.ok(!i.down('attack') && !i.holdingLook);
  assert.equal(i.lookX, 0);
});

test('granting lock retires the fallback drag without making a target tap', () => {
  const { i, mouse, canvas, doc } = surface();
  mouse('down', 200, 1, 0);
  doc.pointerLockElement = canvas;
  doc.dispatchEvent(new Event('pointerlockchange'));
  mouse('up', 200, 0, 0);
  assert.equal(i.taps.length, 0);
  assert.equal(i.down('attack'), false);
});

test('between-frame key taps get one sample, held keys stop on release and menus own new arrows', () => {
  const { i, key, page } = surface();
  key('KeyW', true);
  key('ArrowRight', true);
  key('ArrowRight', false);
  key('KeyW', false);
  i.update(.05);
  assert.equal(i.holdingMove, false);
  assert.ok(Math.abs(i.moveX - Math.SQRT1_2) < 1e-8 && i.moveX === i.moveY);
  i.endFrame();
  i.update(.05);
  assert.deepEqual([i.moveX, i.moveY], [0, 0]);
  key('KeyS', true);
  i.update(.05);
  key('KeyS', false);
  i.update(.05);
  assert.equal(i.moveY, 0);
  key('ArrowUp', true);
  key('ArrowUp', false);
  i.uiCapture = true;
  assert.equal(key('ArrowLeft', true), false);
  i.uiCapture = false;
  i.update(.05);
  assert.deepEqual([i.moveX, i.moveY], [0, 0]);
  key('ArrowRight', true);
  page.dispatchEvent(new Event('blur'));
  i.update(.05);
  assert.equal(i.moveX, 0);
});

test('a held HUD trigger survives mouse cancellation, and a panel cannot leak a drag', () => {
  const { i, mouse, point, canvas } = surface();
  i.press('attack');
  mouse('down', 50, 1, 0);
  mouse('cancel', 50, 0);
  assert.ok(i.down('attack') && !i.released('attack'));
  i.release('attack');
  point(0, 'down', 300, 300);
  point(0, 'move', 310, 300);
  i.uiCapture = true;
  i.dragLook(20, 30);
  canvas.dispatchEvent(Object.assign(new Event('wheel'), { deltaY: 120 }));
  i.uiCapture = false;
  point(0, 'move', 340, 300);
  point(0, 'up', 340, 300);
  assert.deepEqual([i.lookX, i.lookY, i.zoom, i.taps.length], [0, 0, 0, 0]);
});

test('a short turn decides against targeting even if it returns to touchdown', () => {
  const { i, point } = surface();
  i.lookSensitivity = 2;
  i.invertY = true;
  point(0, 'down', 300, 300);
  point(0, 'move', 303, 302);
  assert.deepEqual([i.holdingLook, i.lookX, i.lookY], [true, -6 * .0052, 4 * .0052]);
  point(0, 'move', 300, 300);
  point(0, 'up', 300, 300);
  assert.deepEqual([i.holdingLook, i.taps.length], [false, 0]);
});

test('a quick pinch before the touch layout arrives cannot leave a tap behind', () => {
  const { i, point } = surface();
  i.stickZone = null;
  point(2, 'down', 310, 210);
  point(3, 'down', 250, 210);
  point(3, 'move', 230, 210);
  point(3, 'up', 230, 210);
  i.cancelTouches();
  i.stickZone = { x: .5, y: .5 };
  i.update(.05);
  point(2, 'up', 310, 210);
  assert.equal(i.taps.length, 0);
});

test('event time excludes a long press delivered in one batch, inspection owns a prevented up', () => {
  const { i, point, page } = surface();
  point(2, 'down', 300, 400);
  const up = Object.assign(new Event('pointerup', { cancelable: true }), {
    pointerType: 'touch', pointerId: 2, clientX: 300, clientY: 400,
  });
  Object.defineProperty(up, 'timeStamp', { value: up.timeStamp + 900, configurable: true });
  page.dispatchEvent(up);
  point(3, 'down', 300, 400);
  up.pointerId = 3;
  up.preventDefault();
  Object.defineProperty(up, 'timeStamp', { value: performance.now() });
  page.dispatchEvent(up);
  assert.equal(i.taps.length, 0);
});

test('live direction wins over a stale opposite edge, repeat and composition never replay', () => {
  const { i, key } = surface();
  key('ArrowLeft', true);
  key('ArrowLeft', false);
  key('KeyD', true);
  key('KeyD', true, { repeat: true });
  i.update(.05);
  assert.equal(i.moveX, 1);
  key('KeyD', false);
  key('KeyD', true, { repeat: true });
  key('KeyA', true, { isComposing: true });
  key('KeyW', true, { metaKey: true });
  i.update(.05);
  assert.deepEqual([i.moveX, i.moveY, i.holdingMove], [0, 0, false]);
});
