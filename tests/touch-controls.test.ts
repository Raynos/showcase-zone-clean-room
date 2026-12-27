import assert from 'node:assert/strict';
import { test } from 'node:test';
import { landscapeSeat, pickLayout, type Seat } from '../src/ui/layout';
import { wheelChoice } from '../src/ui/quick-layout';
import { QuickWheel } from '../src/ui/quick';
import { steerTouch } from '../src/ui/touch-controls';

test('a single delivered look sample steers as far as a series, including the final lift', () => {
  const swipe = (steps: number[]) => {
    const press = { sx: 150, sy: 100, lx: 150, ly: 100, aim: false };
    let x = 0, y = 0;
    const input = { dragLook(dx: number, dy: number) { x += dx; y += dy; } };
    for (const step of steps) steerTouch(press, 150 + 3 * step, 100 - 4 * step, input);
    return [x, y].map(n => Math.round(n * 10) / 10);
  };
  assert.deepEqual(swipe([1, 0]), [0, 0]);
  assert.deepEqual(swipe([10]), [25.2, -33.6]);
  assert.deepEqual(swipe([1, 3, 5, 10, 10]), swipe([10]));
  assert.deepEqual(swipe([10, 9]), [22.2, -29.6]);
});

test('the wheel ignores jitter on a prompt and picks the nearer overlapping margin', () => {
  for (const side of [-1, 1]) {
    const start = { x: 280, y: 300 };
    const choices = [90, 144].map(d => ({ x: start.x + d * side, y: 300 }));
    const pick = (dx: number, ring = true) => wheelChoice(choices, ring, start, start.x + side * dx, 300);
    assert.equal(pick(18, false), -1);
    assert.equal(pick(45, false), 0);
    assert.equal(pick(45), -1);
    assert.equal(pick(116), 0);
    assert.equal(pick(118), 1);
  }
});

test('losing a wheel hold cancels the highlighted action, a normal lift uses the final point', () => {
  const events: string[] = [];
  const wheel = Object.assign(Object.create(QuickWheel.prototype), {
    close() { events.push('close'); },
    move(x: number, y: number) { events.push(x + ',' + y); },
    release() { events.push('pick'); },
  });
  for (const type of ['pointercancel','lostpointercapture','pointerup']) wheel.endHold({type,clientX:74,clientY:321});
  assert.deepEqual(events,['close','close','74,321','pick']);
});

test('swapping weapons leaves both thumbs in place with 44 px targets and 8 px between actions', () => {
  for (const [w,h,inset] of [[320,568,0],[393,852,0],[568,320,0],[667,375,0],[852,393,59],[874,292,62],[932,430,59]]) {
    const form = w < h ? 'portrait' : 'landscape';
    const anchors = new Map<string, number[]>();
    for (const mode of ['melee','orbit','classic'] as const) {
      const layout = mode === 'melee' ? pickLayout(form,'melee') : pickLayout(form,'shooter',mode);
      const k = layout.scale(w,h).acts;
      const seen: Seat[] = [];
      for (const seat of layout.acts.seats) {
        const [id,x,y,d] = form === 'landscape' ? landscapeSeat(seat,(w * .3 - inset) / k) : seat;
        const label = w + ' ' + mode + ' ' + id;
        const r = Math.max(44, d*k)/2;
        assert.ok(Math.min(x*k,y*k) >= r, label);
        if (['attack','fire','dodge','kit','swap','overdrive','mount','grapple'].includes(id)) {
          const key = id === 'fire' ? 'attack' : ['mount','grapple','overdrive'].includes(id) ? 'swap' : id;
          if (!anchors.has(key)) anchors.set(key,[x,y]);
          assert.deepEqual([x,y], anchors.get(key), label);
        }
        // Board tricks and Jump take over the sight's seat when mounted.
        if (['mount','grapple','overdrive'].includes(id) || layout.acts.wheel?.includes(id) || layout.acts.fan?.items.includes(id)) continue;
        for (const [other,u,v,size] of seen) {
          const gap = Math.hypot(x-u,y-v)*k - r - Math.max(44,size*k)/2;
          assert.ok(gap >= 8, label + ' vs ' + other + ' gap ' + gap);
        }
        seen.push([id,x,y,d]);
      }
    }
  }
});
