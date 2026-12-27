import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { WindupArrows } from '../src/systems/warn';
import { WindupLayout } from '../src/systems/windup-layout';
import { formFor, pickLayout } from '../src/ui/layout';
import type { Game } from '../src/game';

function screen(w: number, h: number, mirror = false, touch = true) {
  const view = {
    layout: pickLayout(formFor(w,h,touch), 'melee'), viewWidth: w, viewHeight: h,
    safe: { t: 0, r: 0, b: 0, l: 0 }, markerBounds: [] as number[],
    stickRest: { x: mirror ? w-92 : 92, y: h-124, scale: 1 },
  };
  const grip = { isTouch: touch, mirror, stick: { active: false, ox: 0, oy: 0, x: 0, y: 0 } };
  return { view, grip };
}

test('the west-facing Sentry clears Quick and Center on its own bearing, even before the HUD measures', () => {
  const lane = new WindupLayout();
  for (const left of [false, true]) {
    const { view, grip } = screen(393,852,left);
    const sign = left ? -1 : 1;
    const length = Math.hypot(166,235);
    lane.begin(view,grip);
    lane.place(166*sign/length,235/length,true);
    const x = left ? 393-lane.x : lane.x;
    assert.ok(x > 260 && lane.y > 520);
    assert.ok(Math.abs((x-196.5)*235-(lane.y-426)*166) < .01);
    assert.ok(Math.hypot(x-343,lane.y-671) > 25+30);
    assert.ok(Math.hypot(x-363,lane.y-604) > 22+30);
  }
});

test('a floating stick and a new HUD rectangle displace a warning on the next frame', () => {
  const lane = new WindupLayout(), { view, grip } = screen(393,852);
  for (const active of [false,true,false]) {
    Object.assign(grip.stick, { active, ox: 77, oy: 469 });
    lane.begin(view,grip);
    lane.place(-1,0,false);
    assert.equal(lane.x < 30 && lane.y === 426, !active);
    if (active) assert.ok(Math.hypot(lane.x-77,lane.y-469) >= 66+25);
  }
  view.markerBounds.push(0,390,86,456);
  lane.begin(view,grip);
  lane.place(-1,0,false);
  assert.ok(lane.x >= 111 || lane.y < 365 || lane.y > 481);
});

test('short phones keep a rear attack on its own flank, clear of the firing thumb', () => {
  const lane = new WindupLayout();
  for (const [w,h] of [[320,568],[568,320]]) for (const left of [false,true]) {
    const { view, grip } = screen(w,h,left);
    view.layout = pickLayout(view.layout.form,'shooter','orbit');
    const k = view.layout.scale(w,h).acts;
    const sign = left ? -1 : 1;
    for (const degrees of [20,45,55,70]) {
      const a = degrees*Math.PI/180;
      lane.begin(view,grip);
      lane.place(sign*Math.cos(a),Math.sin(a),true);
      const x = left ? w-lane.x : lane.x;
      assert.ok(x > w/2 && lane.y > h/2);
      assert.ok(Math.hypot(w-110*k-x,h-104*k-lane.y) >= 42*k+30);
      assert.ok(Math.hypot(w-50*k-x,h-181*k-lane.y) >= 25*k+30);
    }
  }
});

test('a rear elite beside off-hand Fire stays below the scope on a 320px phone', () => {
  const lane = new WindupLayout();
  for (const left of [false,true]) {
    const { view, grip } = screen(320,568,left);
    view.layout = pickLayout('portrait','shooter','orbit');
    view.safe.t = 20;
    // Measured ADS hit area plus the two pixels the HUD reserves for it.
    const x = left ? 285 : 35;
    view.markerBounds.push(x-24.1,313.9,x+24.1,362.1);
    view.stickRest = { x: left ? 258.4 : 61.6, y: 454, scale: .944 };
    lane.begin(view,grip);
    lane.place(left ? .6 : -.6,.8,true);
    assert.ok(lane.y > 284);
    assert.ok(left ? lane.x > 160 : lane.x < 160);
    assert.ok(Math.hypot(lane.x-x,lane.y-338) >= 52);
  }
});

test('four rear wind-ups stay distinct outside cutouts, Rook and the bottom bars after rotation', () => {
  const lane = new WindupLayout();
  for (const [w,h,side,bottom] of [[393,852,0,0],[874,292,62,20],[852,393,59,21],[1440,900,0,0]]) {
    for (const left of [false,true]) {
      const { view, grip } = screen(w,h,left,w<900);
      Object.assign(view.safe,{ l: side, r: side, b: bottom });
      lane.begin(view,grip);
      const points: number[][] = [];
      for (const angle of [90,88,95,92]) {
        const a = angle*Math.PI/180;
        lane.place(Math.cos(a),Math.sin(a),false);
        const { x,y } = lane, label = [w,h,left,x,y].join(' ');
        assert.ok(x >= side+25 && x <= w-side-25 && y >= 25, label);
        assert.ok(y <= h-bottom-(w>=900 ? 98 : 54), label);
        assert.ok(Math.abs(x-w/2) > Math.min(w*.1,h*.075)+24 || y >= h*.78+24, label);
        for (const [u,v] of points) assert.ok(Math.hypot(x-u,y-v) > 50,label);
        points.push([x,y]);
      }
    }
  }
});

test('the same four arrows grow and pulse for the entire wind-up, then disappear', () => {
  const { view, grip } = screen(393,852);
  const list = Array.from({length:5}, (_,i) => ({
    alive: true, aggro: true, state: 'windup', stT: 0, atk: {}, isBoss: i === 1,
    rig: { root: { visible: false } }, pos: new Vector3(0,0,10),
    windupOf: () => 1, center: (v: Vector3) => v.set(1.66,-2.35,10),
  }));
  const game = {
    hud: { ...view, slots: { chat: {} } }, input: grip, fx: {}, time: 1,
    player: { pos: new Vector3() }, camera: new PerspectiveCamera(), cameraRig: {}, mobs: { list },
  };
  const arrows = new WindupArrows(game as unknown as Game);
  const els = list.slice(0,4).map(() => ({ style: { display: '', transform: '', opacity: '' } }));
  Object.assign(arrows,{ root: {}, els });
  const anchors: string[] = [];
  for (const t of [0,.5,1]) {
    for (const m of list) m.stT = t;
    arrows.update();
    els.forEach(({style},i) => {
      assert.equal(style.display,'block');
      const [point,rotation] = style.transform.split(' rotate');
      if (!t) anchors.push(point);
      assert.equal(point,anchors[i]);
      assert.equal(rotation, '('+Math.atan2(2.35,1.66).toFixed(3)+'rad) scale('+
        (.85+.5*t+(i === 1 ? .25 : 0)).toFixed(2)+')');
      assert.equal(Number(style.opacity),.65+.35*Math.abs(Math.sin(8+t*10)));
    });
  }
  assert.equal(new Set(anchors).size,4);
  for (const m of list) m.state = 'active';
  arrows.update();
  assert.ok(els.every(e => e.style.display === 'none'));
});
