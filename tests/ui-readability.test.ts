import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Game } from '../src/game';
import { Coach } from '../src/systems/coach';
import { floorInfo, floorPlan } from '../src/ui/floor';
import { reservePlate } from '../src/ui/nameplates';
import { dialCentre, dialReach } from '../src/ui/dial';
import { burstIndex, reserveFloat } from '../src/ui/floats';
import { drawBoardwalk } from '../src/ui/survey';
import { healthPercent, levelStamp, threat } from '../src/ui/threat';
import { wheelLayout } from '../src/ui/quick-layout';
import { CTX_SEAT, pickLayout } from '../src/ui/layout';

test('the first blocked hit moves the Gatecrasher percentage and the last point stays alive', () => {
  const totals = [1421, 1420, 1414, 713, 1, 0];
  assert.deepEqual(totals.map(n => healthPercent(n / 1421)), [100, 99, 99, 50, 1, 0]);
});

test('one XP total per sweep without merging blows across robots, criticals or camp clears', () => {
  const a = {}, b = {}, p = {x:32, y:2, z:8};
  const hit = { ...p, kind:'', t:.12, amount:15, hits:1, target:a };
  const xp = { ...p, kind:'xp', t:.06, amount:1, hits:0 };
  const pile = [hit, xp, { ...hit, target:b }, { ...xp, amount:0 }];
  assert.equal(burstIndex(pile, { ...p, x:42 }, 'xp'), 1);
  assert.equal(burstIndex(pile, { ...p, z:23 }, 'xp'), -1);
  assert.equal(burstIndex([{ ...xp, t:.33 }], p, 'xp'), -1);
  assert.equal(burstIndex(pile, p, '', a), 0);
  assert.equal(burstIndex(pile, p, '', b), 2);
  assert.equal(burstIndex([...pile,{ ...hit, kind:'crit' }], p, '', a), -1);
  assert.equal(burstIndex([{ ...hit, hits:6 }], p, '', a), -1);
});


test('every touch stance reserves an identical lower repair position independent of the context seat', () => {
  assert.ok(!CTX_SEAT.includes('kit'));
  for (const form of ['landscape','portrait'] as const) for (const stance of ['melee','shooter'] as const) {
    for (const layout of ['classic','orbit'] as const) {
      const rows = pickLayout(form, stance, layout).acts.seats;
      assert.deepEqual(rows.filter(s=>s[0]==='kit'), [['kit',117,26,48]]);
      for (const [id, x, y, d] of rows) if (id !== 'kit') {
        assert.ok(Math.hypot(x-117, y-26) >= d/2+24+8, `${form} ${layout} ${id} next to kit`);
      }
    }
  }
});

test('the thumb wheel clears browser bars, notches and neighbouring actions in both hands', () => {
  for (const [w,h,t,r,b,l] of [[874,292,0,62,20,62],[874,402,0,62,20,62],[667,375,0,0,0,0],[402,874,62,0,34,0],[320,568,20,0,0,0]]) {
    for (let n=1; n<=11; n++) for (const side of [-1,1]) {
      const ox = side<0 ? w-r-56 : l+56;
      const { points, label, ring } = wheelLayout(n,ox,h-b-172,side,w>h ? 50 : 0,w,h,{ t,r,b,l });
      assert.equal(points.length,n);
      if (n===6 && h===292) assert.ok(ring);
      if (n===6 && h===874) assert.ok(!ring);
      for (let i=0; i<n; i++) {
        const p=points[i], note=`${w}×${h}, ${n} items, side ${side}, index ${i}`;
        assert.ok(p.y-30>=t && p.y+30<=h-b, note);
        assert.ok(p.x-30>=l && p.x+30<=w-r, note);
        const end = p.x+p.side*(33+label);
        assert.ok(end>=l && end<=w-r, note);
        for (let j=0; j<i; j++) assert.ok(Math.hypot(p.x-points[j].x,p.y-points[j].y)>53.9, note);
      }
    }
  }
});

// The iOS probe checks actual pixels and taps. This checks the boot-time
// contract: CSS loaded by the engine arrives too late on a home-screen launch.
test('only installed display modes request full screen height in the initial document', () => {
  const head = readFileSync(new URL('../index.html', import.meta.url),'utf8').split('</head>')[0];
  assert.match(head, /viewport-fit=cover/);
  const installed = head.match(/@media\s*\(display-mode:\s*fullscreen\),\s*\(display-mode:\s*standalone\)\s*\{\s*html,\s*body\s*\{\s*height:\s*100vh;?\s*\}\s*\}/);
  assert.ok(installed);
  assert.doesNotMatch(head.replace(installed[0],''), /height:\s*100vh/);
});

test('relative threat uses four distinct level silhouettes and accessible text', () => {
  assert.deepEqual([2,5,6,8].map(level=>threat(level,5)),['low','even','strong','danger']);
  assert.match(levelStamp(12,9), /class="rank danger" aria-label="Level 12, Dangerous">12</);
  assert.match(levelStamp(12,12), /class="rank even"/);
});

test('the dial keeps the playable berth visible and points from Rook to a distant goal at every rim', () => {
  assert.deepEqual(dialCentre(-35,4,250,55),{x:-35,z:4});
  assert.deepEqual(dialCentre(35,229,250,55),{x:35,z:195});
  for (const x of [-249,0,249]) for (const z of [-249,0,249]) {
    const c=dialCentre(x,z,250,55), ax=x-c.x, ay=z-c.z;
    assert.ok(Math.hypot(ax,ay)<35);
    for (const [dx,dy] of [[-108,30],[19,300],[55,-77],[11,0]]) {
      const toX=x+dx-c.x, toY=z+dy-c.z;
      const t=dialReach(ax,ay,toX,toY,46);
      assert.ok(t>0 && t<=1);
      const px=ax+dx*t, py=ay+dy*t;
      assert.ok(Math.abs(Math.hypot(px,py)-Math.min(46,Math.hypot(toX,toY)))<1e-7);
      assert.ok(Math.abs((px-ax)*dy-(py-ay)*dx)<1e-7);
    }
  }
});

test('the quest name stays attached from the street to the edge of the compass', () => {
  // Odell's measured 960×540 caption including the distance divider.
  const plate = { x:744, y:182, w:173, h:54, sc:1.15, marked:true, compact:false, canShift:true };
  const keep = [830.2,10.6,949.4,129.8, 835,134.8,949,153.2];
  for (const x of [744,768,797,815,832,875,931,952]) {
    plate.x = x;
    plate.y = 182 + (x-744)*.14;
    const box: number[] = [];
    const mode = reservePlate(plate,0,0,960,540,keep,box);
    assert.ok(mode, 'missing name at '+x);
    const [cx, bottom, w, h] = box;
    assert.ok(cx-w/2<=x && cx+w/2>=x && cx+w/2<=960);
    assert.ok(cx+w/2<=830.2 || bottom-h>=153.2);
    plate.compact = mode === 2;
  }
  // An off-screen actor does need an edge arrow.
  plate.x = 963;
  assert.equal(reservePlate(plate,0,0,960,540,keep,[]),0);
  // At a shallower pitch his crown sits level with the timed event.
  const event = [803.8,170.8,951.2,213.3];
  const box: number[] = [];
  assert.equal(reservePlate({ ...plate, x:741, y:220.5 },0,0,960,540,[...keep,...event],box),2);
  assert.ok(box[0]+box[2]/2<=event[0]);
});

test('near a HUD edge, enemy bars can slide and stack without obscuring the target frame', () => {
  const keep = [665,16,821,109], boxes:number[] = [];
  const bar = { x:659, y:74, w:44, h:4, sc:1.1, marked:false, compact:false, canShift:true };
  for (let i=0; i<3; i++) {
    assert.equal(reservePlate(bar,62,0,812,382,keep,boxes),1);
    const [x,y,w,h] = boxes.slice(-4);
    assert.ok(x+w/2>=bar.x && x+w/2<=665);
    if (i) assert.ok(y+h<boxes[boxes.length-7]);
  }
  bar.x = 65;
  assert.equal(reservePlate(bar,62,0,812,382,keep,boxes),1);
  assert.equal(boxes.at(-4)!-boxes.at(-2)!/2, 62);
});

test('a burst of hits fits round a nameplate, HUD and earlier hits, keeping its places across frames', () => {
  const bars = [185, 40, 340, 62], plates = [220, 110, 88, 35];
  const run = (previous: number[]) => {
    const occupied: number[] = [], slots: number[] = [];
    const avoid = [bars, [176, 75, 264, 110]];
    for (let i = 0; i < 8; i++) {
      const w = i === 2 ? 42 : 18, h = 15;
      const slot = reserveFloat(220, 140, w, h, 375, 667, occupied, plates, bars, previous[i]);
      assert.ok(slot >= 0);
      const [x, y] = occupied.slice(-4);
      for (const [l,t,r,b] of avoid) assert.ok(x+w <= l || y+h <= t || x-w >= r || y-h >= b);
      avoid.push([x-w,y-h,x+w,y+h]);
      slots.push(slot);
    }
    return slots;
  };
  const slots = run([]);
  assert.deepEqual(run(slots), slots);
  assert.equal(reserveFloat(10,10,20,20,35,35,[],[],[]), -1);
});

test('a long reward stays on screen and a shifting health bar moves a number just one row', () => {
  const caption: number[] = [];
  assert.equal(reserveFloat(308, 80, 108, 15, 320, 568, caption, [], []), 0);
  assert.equal(caption[0] + caption[2], 318);
  const burst: number[] = [];
  // Column two on the first upper row now belongs to a health bar.
  const slot = reserveFloat(160, 150, 16, 15, 320, 568, burst, [120,122,40,8], [], 4);
  assert.equal(slot, 1);
  assert.equal(burst[0], 120);
  assert.equal(burst[1], 150);
});

// Record actual survey commands in world coordinates. A change of captions
// alone cannot mask two floors drawn with the same geometry.
function floor(interior: string, x: number, y: number, z: number) {
  const g = { interior, player: { pos: { x,y,z } }, movers: { list: [] } } as unknown as Game;
  const pads: number[][] = [], lines: number[][] = [];
  let prev: number[] = [];
  const ink = {
    fillRect(...v: number[]) { pads.push(v); },
    moveTo(...v: number[]) { prev = v; },
    lineTo(...v: number[]) { lines.push([...prev,...v]); },
    measureText(s: string) { return { width: s.length * 7 }; },
    strokeRect() {}, beginPath() {}, stroke() {}, save() {}, restore() {}, setLineDash() {}, fillText() {}, strokeText() {},
  } as unknown as CanvasRenderingContext2D;
  floorPlan(g,ink,v=>v,v=>v,1);
  return { info: floorInfo(g), pads, lines };
}

test('the Inside map distinguishes overlapping decks even with all guide markers off', () => {
  const gallery = floor('vault',203,-61,-40), exam = floor('vault',203,-54,-40);
  assert.equal(gallery.info.name, 'North gallery');
  assert.match(gallery.info.hint, /shuttle/);
  assert.equal(exam.info.name, 'Upper landing');
  assert.match(exam.info.hint, /exam hall/);
  assert.notDeepEqual(gallery.pads, exam.pads);
  const pit = floor('workings',128,150,74.4), hoist = floor('workings',128,157,74.4);
  assert.equal(pit.info.name, 'Winding room');
  assert.equal(hoist.info.height, '+7 m');
  assert.notDeepEqual(pit.pads, hoist.pads);
});

test('Crown door, west stair flights and Locks stair occupy their actual approach lines', () => {
  const bench = floor('workings',117.2,160.5,59);
  assert.equal(bench.info.name, 'Bench 2 of 4');
  assert.ok(bench.lines.some(([x,z,dx]) => (x + dx)/2 === 124 && z === 35.2));
  assert.equal(bench.pads.filter(([x,,w]) => x + w/2 === 117.2).length, 3);
  const basin = floor('locks',58.5,-59,109);
  assert.ok(basin.pads.some(([x,z,w]) => x + w/2 === 58.5 && z === 108));
});

test('the Rock survey keeps every bend, crosspiece and landing when quest markers are off', () => {
  const stations = [
    {x:-160,z:-190,tx:0,tz:-1}, {x:-161,z:-204,tx:0,tz:-1},
    {x:-166,z:-209,tx:-1,tz:0}, {x:-171,z:-200,tx:0,tz:1},
  ];
  const deck = {x:-175,z:-199}, lines: number[][][] = [];
  let placement: number[] = [], box: number[] = [];
  const ink = {
    save(){}, restore(){}, scale(){}, translate(...xy: number[]) { placement = xy; },
    beginPath() { lines.push([]); }, stroke(){}, strokeRect(){},
    moveTo(...xy: number[]) { lines.at(-1)!.push(xy); },
    lineTo(...xy: number[]) { lines.at(-1)!.push(xy); },
    fillRect(...rect: number[]) { box = rect; },
  } as unknown as CanvasRenderingContext2D;
  drawBoardwalk(ink,{stations,deck},v=>v*7+225,v=>v*7+370);
  assert.deepEqual(placement,[225,370]);
  assert.deepEqual(lines[0].slice(1),[...stations,deck].map(p=>[p.x,p.z]));
  assert.equal(lines[1].length,stations.length*2);
  assert.deepEqual(lines[1].slice(4,6),[[-166,-210],[-166,-208]]);
  assert.deepEqual([box[0]+box[2]/2,box[1]+box[3]/2],[deck.x,deck.z]);
});

function coach() {
  const flags = new Set<string>(), shown: string[] = [];
  const notices = { state: { on: '' }, dismissTip() { this.state.on = ''; } };
  const g = {
    started: true, addSystem() {}, sfx() {}, cameraRig: {}, player: {controllable: true, pos: {x:-30}},
    state: {
      flag: (k: string) => flags.has(k), setFlag: (k: string) => flags.add(k),
      events: {on() {}}, d: {level:1, hp:100, quests:{}, loadout:[]}, maxHp:100, count: () => 1, weapon: {kind:'sword'},
    },
    hud: {touchUi:true, notices, canTeach: (_id:string) => true,
      tip(t: {title:string}) { notices.state.on = t.title; shown.push(t.title); return true; }},
    env: {isNight:()=>false}, input: {holdingMove:false, down:()=>false}, mobs:{inCombat:0}, combat:{enabled:false},
  };
  const c = new Coach(g as unknown as Game);
  return {g,c,shown,flags,notices};
}

test('the arrival stays clear, movement retires the prompt immediately and a walker never sees it', () => {
  const {g,c,shown,notices} = coach();
  c.update(8.9,8.9);
  assert.deepEqual(shown,[]);
  c.update(.3,.3);
  assert.equal(notices.state.on, 'Getting around');
  g.input.holdingMove = true;
  c.update(.1,.1);
  assert.equal(notices.state.on,'');
  const moving = coach();
  moving.g.input.holdingMove = true;
  moving.c.update(10,10);
  assert.deepEqual(moving.shown,[]);
  assert.ok(moving.flags.has('tip_move'));
});

test('a resting thumb or inspection keeps movement help until a real steering sample', () => {
  const {g,c,notices,flags} = coach();
  const input = Object.assign(g.input,{holdingMove:true,stick:{active:true},moveX:0,moveY:0});
  c.update(10,10);
  assert.equal(notices.state.on,'Getting around');
  input.moveY = .22;
  c.update(.02,.02);
  assert.equal(notices.state.on,'');
  const key = coach();
  Object.assign(key.g.input,{holdingMove:false,moveX:-1,moveY:0});
  key.c.update(.1,.1);
  assert.equal(key.flags.has('tip_move'),true);
  assert.equal(flags.has('tip_move'),true);
});

test('lost target help yields to a warning and leaves when the target comes back', () => {
  const {g,c,notices,flags} = coach();
  const engage = {danger:true};
  Object.assign(g,{engage});
  const hud = Object.assign(g.hud,{ needsCenter:true });
  c.update(2.1,2.1);
  assert.equal(notices.state.on,'');
  assert.equal(flags.has('tip_center'),false);
  engage.danger = false;
  c.update(.1,.1);
  assert.equal(notices.state.on,'Target out of view');
  hud.needsCenter = false;
  c.update(.1,.1);
  assert.equal(notices.state.on,'');
  assert.equal(flags.has('tip_center'),true);
});

test('combat tips wait for usable controls and expired conditions cancel them', () => {
  const {g,c,shown,flags} = coach();
  g.state.d.hp = 24;
  g.hud.canTeach = () => false;
  c.tip('fight');
  c.update(3,3);
  g.hud.canTeach = () => true;
  g.state.d.hp = 100;
  c.update(.1,.1);
  assert.deepEqual(shown,[]);
  assert.equal(flags.has('tip_kit'),false);
  assert.equal(flags.has('tip_fight'),false);
  g.combat.enabled = true;
  c.tip('fight');
  c.update(.1,.1);
  assert.deepEqual(shown,['Fighting']);
  Object.assign(g.combat,{target:{summoner:{mech:{shielded:true}}}});
  c.update(.1,.1);
  assert.equal(g.hud.notices.state.on,'','stop recommending light combos during the shell');
});

test('the ram owns its roll cue and a ready kit can interrupt a non-urgent lesson', () => {
  const {g,c,shown} = coach();
  g.mobs.inCombat = 1;
  Object.assign(g.combat, {target:{mech:{kind:'ram'}}});
  c.update(4,4);
  assert.deepEqual(shown,[]);
  Object.assign(g.combat, {target:null});
  c.update(.1,.1);
  assert.deepEqual(shown,['Read the floor']);
  g.state.d.hp = 24;
  c.update(.1,.1);
  assert.deepEqual(shown,['Read the floor','Repair kits']);
  c.update(.1,.1);
  assert.equal(g.hud.notices.state.on,'Repair kits');
});
