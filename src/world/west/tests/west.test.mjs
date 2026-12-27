// Run with node --test --import tsx src/world/west/tests/west.test.mjs
// The .mjs tests stay outside content.ts's west/*.ts preload.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, load, close } from '../../../../tests/built-world.ts';

const dt = 1 / 60;
let g, p, mounts, track, Course, pars, yard, stable;
before(async () => {
  ({ game: g } = await buildGame({ save: d => { d.flags.gate_g12 = d.flags.gate_g23 = 1; }, game: game => { game.dev = true; } }));
  p = g.player;
  ({ Course } = await load('/src/systems/world.ts'));
  ({ COURSE_PARS: pars } = await load('/src/data/overtime.ts'));
  const kit = await load('/src/world/west/kitB.ts');
  track = kit.TRACK;
  mounts = kit.B.mounts;
  stable = g.town.stableGate;
  yard = waPhysics.system;
});
after(close);
function use(id) {
  const item = g.interact.list.find(i => i.id === id);
  assert.ok(item && (!item.enabled || item.enabled()), id);
  item.onUse();
}
function frame(x = 0, z = 0, jump = false, step = dt) {
  const f = g.cameraRig.forward(p.pos.clone());
  g.input.moveX = -x * f.z + z * f.x;
  g.input.moveY = x * f.x + z * f.z;
  if (jump) g.input.press('jump');
  p.update(step);
  const at = p.pos.clone();
  g.watchStuck(step);
  assert.ok(p.pos.distanceTo(at) < 1e-5, 'unexpected rescue at ' + at.toArray());
  g.physics.step(step);
  g.input.endFrame();
  if (jump) g.input.release('jump');
}
function put(x, z, yaw = 0, mount = '', h = g.terrain.h(x,z)) {
  p.setMode(null);
  g.activeCourse?.cancel(true);
  p.teleport(x,h + .07,z,yaw);
  g.physics.step(dt);
  if (mount === 'horse') {
    mounts.hPos.copy(p.pos);
    mounts.hYaw = yaw;
    use('horse_mount');
  } else if (mount === 'board') assert.ok(mounts.rideBoard());
  for (let i=0; i<10; ++i) frame();
}
function go(x,z,seconds,reach=.55,step=dt) {
  let slow = 0, maxStop = 0;
  for (let t=0; t<seconds; t+=step) {
    const dx=x-p.pos.x, dz=z-p.pos.z, d=Math.hypot(dx,dz);
    if (d < reach) return maxStop;
    const at=p.pos.clone();
    frame(dx/d, dz/d, false, step);
    slow = p.pos.distanceTo(at) < step*.25 ? slow+step : 0;
    maxStop=Math.max(maxStop,slow);
  }
  assert.fail('missed '+[x,z]+' from '+p.pos.toArray()+' stop '+maxStop);
}

test('first gold and incremental medals announce the actual payment and total 150 per course', async t => {
  const { B } = await load('/src/world/west/kitB.ts');
  const hud=g.hud, notices=[];
  t.after(()=>{ g.hud=hud; });
  g.hud=new Proxy(hud,{ get(target,key) {
    if(key!=='toast') return target[key];
    return (_name,_type,detail,icon)=>{ if(icon==='trophy' && detail?.includes('scrip')) notices.push(detail); };
  } });
  const totals=[];
  for (const c of pars) {
    const initial=g.state.d.scrip;
    const runs=c.id==='riding' ? [c.gold,c.gold]
      : c.id==='range' ? [c.bronze+1,c.silver,c.gold]
      : c.id==='grapple' ? [c.silver,c.silver,c.gold]
      : [c.bronze,c.bronze,c.silver,c.gold,c.gold];
    for (const result of runs) {
      const wallet=g.state.d.scrip;
      notices.length=0;
      if (c.score) {
        put(-34.2,159.6);
        use('hover_session');
        B.onBank(result, 'Flip');
        g.activeCourse.update(61);
      } else {
        const course=new Course(g,c.id,c.name);
        course.start(); course.time=result; course.finish();
      }
      const paid=g.state.d.scrip-wallet;
      assert.equal(notices.length,paid ? 1 : 0,c.id+' '+result);
      if(paid) assert.equal(Number(notices[0].match(/(\d+) scrip/)[1]),paid,c.id+' '+result);
    }
    totals.push(g.state.d.scrip-initial);
  }
  assert.deepEqual(totals,pars.map(()=>150));
  assert.equal(g.state.constructor.load()?.scrip,g.state.d.scrip);
});

test('plate gauge follows weight off and on again',()=>{
  const plate=waPhysics.plates[0];
  put(plate.x,plate.z);
  const readings=[];
  for (const offset of [0,2,0,2,0]) {
    p.pos.x=plate.x+offset;
    yard.update(dt);
    readings.push(g.activeCourse.progress);
    assert.equal(waPhysics.lamps[0].material.color.getHex(),offset ? 0x482e1a : 0x59efff);
    assert.equal(plate.glow.material.color.getHex(),waPhysics.lamps[0].material.color.getHex());
    assert.equal(g.activeCourse.hint,offset ? '' : 'Leave a crate');
  }
  assert.deepEqual(readings,[1,0,1,0,1]);
});

test('Movers Run cannot skip straight to the last checkpoint',()=>{
  const {CPS,course}=waMovers;
  course.start();
  const last=CPS.at(-1);
  g.triggers.list.find(t=>t.x===last.x && t.z===last.z && t.half?.[0]===1.7).onEnter();
  assert.equal(waMovers.cp(),-1);
  course.cancel(true);
});
test('the summit bell requires both climbs for a timed finish',()=>{
  g.activeCourse?.cancel(true);
  const {course,surfaces}=waClimb;
  surfaces.find(s=>s.id==='wallA').onGrab();
  use('climb_bell');
  assert.ok(course.running);
  course.cancel(true);
});

test('100 offset rides through the stable arch and yard fence, both directions',()=>{
  const {x,z}=stable;
  const errors=[];
  for(const sign of [-1,1]) for(let i=0;i<50;i++) {
    const offset=-3.15+6.3*i/49;
    try {
      put(x+offset,sign===1?16:54,sign===1?0:Math.PI,'horse');
      // Approach the opening, keeping a slightly imperfect line on the stick.
      const tx=x+offset*.65;
      const stuck=go(tx, sign===1?z+10:16, 6,1.1,1/30);
      assert.ok(stuck<.5,'stopped '+stuck);
    } catch(e) { errors.push([sign,offset,e.message]); }
  }
  assert.deepEqual(errors,[]);
});
test('Rock ascent and descent on foot without a jump or rescue',()=>{
  const s=waRock.stations;
  put(s[0].x,s[0].z,0,'',s[0].h);
  for (const point of [...s.slice(1), ...s.slice(0,-1).reverse()]) {
    assert.ok(go(point.x,point.z,1.5,.48)<.5);
    assert.ok(Math.abs(p.pos.y-point.h)<.6,'walkway missed at '+p.pos.toArray());
  }
});

test('the ball runs down the real chute, both crates latch the gate and the lock-up lets a reloaded player out',()=>{
  const {dyns, plates, resetAll, state}=waPhysics;
  resetAll();
  put(-125,-116.7);
  const events=[];
  g.state.events.on('course',e=>{ if(e.id==='physics') events.push(e); });
  use('physics_lever');
  function step(dx=0) { frame(dx,0); yard.update(dt); g.activeCourse?.update(dt); }
  for(let i=0;i<720;i++) step();
  assert.ok(plates[2].down, 'ball stopped at '+waPhysics.ball.mesh.position.toArray());
  const weights=dyns.filter(d=>d.kind==='crate');
  for(const i of [1,0]) {
    const d=weights[i], plate=plates[i];
    d.body.setTranslation({x:plate.x,y:d.hy,z:plate.z},true);
    for(let tick=0; tick<40; tick++) step();
    assert.equal(state().solved,i===0);
  }
  for(let i=0;i<130;i++) step();
  assert.equal(state().gateOpen,1);
  assert.equal(events.length,1);
  resetAll();
  for(let i=0;i<90;i++) step();
  assert.equal(state().gateOpen,0);
  put(-163,-100);
  for(let i=0;i<170;i++) step(1);
  assert.ok(p.pos.x>-157,'behind gate at '+p.pos.toArray());
  assert.equal(events.length,1);
});

test('all six loading orders open only after the third cargo arrives',()=>{
  const {dyns, plates, ball, resetAll, state}=waPhysics;
  const loads=[...dyns.filter(d=>d.kind==='crate').slice(0,2), ball];
  put(-125,-116.7);
  for(const order of ['012','021','102','120','201','210']){
    resetAll();
    for(const [n,i] of [...order].entries()){
      const d=loads[i], {x,z}=plates[i];
      d.body.setTranslation({x,y:d===ball ? loads[0].hy+.23 : d.hy,z},true);
      yard.update(dt);
      assert.equal(state().solved,n===2,order);
    }
  }
  resetAll();
});

test('real track obstacles stop a gallop and a timed jump clears each at 30 and 60 Hz',()=>{
  const errors=[];
  for (const hz of [30,60]) for (const i of [2,5,8,11]) {
    const q=track[Math.round(34+i*(track.length-44)/12)];
    const along=()=> (p.pos.x-q.x)*q.dx+(p.pos.z-q.z)*q.dz;
    for (const jumping of [false,true]) {
      put(q.x-17*q.dx,q.z-17*q.dz,Math.atan2(q.dx,q.dz),'horse');
      let pressed=false, height=0;
      for(let j=0;j<hz*4 && along()<8;j++){
        const jump=jumping && along()>-6.1 && !pressed;
        if(jump)pressed=true;
        frame(q.dx,q.dz,jump,1/hz);
        if(Math.abs(along())<.7) height=Math.max(height,p.pos.y-g.terrain.h(q.x,q.z));
      }
      if(jumping ? along()<7 || height<1.1 : along()>0 || mounts.hPose.speed>.3) errors.push({hz,i,jumping,along:along(),height,speed:mounts.hPose.speed});
    }
  }
  assert.deepEqual(errors,[]);
});

test('a held jump, air jump and ollie return to flat ground with no extra launch',()=>{
  const runs=[];
  for(const kind of ['tap','hold','double','board']){
    put(stable.x,stable.z+8,0,kind==='board'?kind:'');
    const y=p.pos.y;
    let apex=0;
    if(kind!=='tap') g.input.press('jump');
    for(let i=0;i<120;i++) {
      if(i===20) g.input.release('jump');
      frame(0,0,(kind==='tap' && i===0) || (kind==='double' && i===23));
      apex=Math.max(apex,p.pos.y-y);
    }
    g.input.release('jump');
    assert.ok(p.grounded,kind);
    runs.push(apex);
  }
  const [tap,hold,double,board]=runs;
  assert.ok(tap>.7 && hold>tap+.65 && double>hold+.45 && board>1.2, runs.join('/'));
});

test('dismounting on a short drop does not charge the descent before the jump',()=>{
  put(stable.x,stable.z+8,0,'horse');
  // Same history as an uninterrupted ride down from a high path.
  p.fallStart=p.pos.y+36;
  const landings=[]; p.onLand=meters=>landings.push(meters);
  for(let i=0;i<28;i++) frame(0,0,i===0);
  assert.ok(!p.grounded);
  mounts.dismount();
  for(let i=0;i<75;i++) frame();
  p.onLand=null;
  assert.ok(landings.length && landings.every(m=>m<4),String(landings));
});

test('Rock bends hold off-centre walkers and jumping approaches on both edges',()=>{
  const s=waRock.stations, errors=[];
  for (const side of [-1,1]) for (const jumping of [false,true]) {
    for(let i=5;i<s.length-1;i+=2) {
      const a=s[i];
      try {
        put(a.x,a.z,0,'',a.h);
        const dx=-side*a.tz, dz=side*a.tx;
        for(let j=0;j<37;j++) {
          if(j===0 && jumping)g.input.press('jump');
          frame(dx,dz,false,1/30);
          if (j===13) g.input.release('jump');
        }
        assert.ok(p.pos.y>a.h-1.5, 'fell '+(a.h-p.pos.y).toFixed(2));
        assert.ok(go(a.x,a.z,2,.5,1/30)<.5);
      }catch(e){errors.push([side,jumping,i,e.message]);}
      finally{g.input.release('jump');}
    }
  }
  assert.deepEqual(errors,[]);
});

test('walk up from both Rock shelves in under 20 seconds without jumping',()=>{
  const s=waRock.stations;
  for (const dt of [1/30,1/60,1/120]) for(const [start,via,i] of [
    [[-165.3,-211.5],[-165.52,-209.6],34],
    [[-168.3,-197],[-168.32,-198.5],47],
  ]){
    const a=s[i], b=s[i+1];
    put(...start);
    const centre=(a.x+b.x)/2, z=(a.z+b.z)/2;
    const x=centre+Math.sign(a.tz)*2.25;
    assert.ok(go(...via,4,.4,dt)<.5);
    assert.ok(go(x,z,10,.45,dt)<.5);
    assert.ok(go(centre,z,5,.4,dt)<.5);
    assert.ok(Math.abs(p.pos.y-(a.h+b.h)/2)<.55);
  }
});

test('Rock approach slides along both rails through the shelf junction',()=>{
  for (const step of [1/30,1/60]) {
    put(-159.27,-176.23,Math.PI,'',11.51);
    for (let t=0;t<10 && p.pos.z>-207;t+=step) {
      frame(p.pos.z < -194.12 ? .135 : -.215,-.95,false,step);
    }
    assert.ok(p.pos.z<=-207 && p.pos.y>26,'stuck on diagonal '+p.pos.toArray());
  }
});

test('both sides of every Rock span accept a drop and a walk back to centre without rescue',()=>{
  const s=waRock.stations, step=1/30;
  p.setMode(null);
  for(let i=0;i<s.length-1;i++) for(const side of [-1,1]){
    const a=s[i], b=s[i+1], x=(a.x+b.x)/2, z=(a.z+b.z)/2, y=(a.h+b.h)/2;
    // Start in the air without the safe-ground search moving the test point.
    p.placeUnchecked(x-side*.85*a.tz,y+2.55,z+side*.85*a.tx,0);
    g.physics.step(step);
    for(let tick=0;tick<30;tick++) frame(0,0,false,step);
    go(x,z,2,.28,step);
    for(let tick=0;tick<10;tick++) frame(0,0,false,step);
    assert.ok(p.grounded && Math.abs(p.pos.y-y)<.85,'span '+i+' side '+side+' at '+p.pos.toArray());
  }
});

test('a jump and trick together score only after landing, including at the buzzer',()=>{
  const step=1/30;
  const old=g.state.d.pbs.hover_score;
  try {
    for (const [button,frames,points] of [['skill1',17,0],['skill1',32,300],['skill2',32,400],['dodge',32,800]]) {
      g.state.d.pbs.hover_score=0;
      put(-34.2,159.6);
      use('hover_session');
      for(let i=0;i<15;i++) frame(0,1,false,step);
      g.input.press(button);
      frame(0,0,true,step);
      g.input.release(button);
      for(let i=1;i<frames;i++) frame(0,0,false,step);
      assert.ok(mounts.boardFeedback().includes(points ? 'pending' : 'Land'));
      g.activeCourse.update(60);
      assert.equal(g.state.d.pbs.hover_score,points);
    }
  } finally { mounts.stowBoard(true); g.state.d.pbs.hover_score=old; }
});

test('the stand accepts an issued board and stationary grabs cannot build a combo',()=>{
  const step=1/30;
  put(-34.2,159.6,0,'board');
  const issued=p.mode;
  g.input.press('interact');
  g.interact.update();
  g.input.release('interact');
  assert.equal(g.activeCourse?.id,'hover');
  assert.ok(p.mode===issued);
  // Hold the buyer's exact patch of flat ground for five jumps. A trick
  // pressed 200 ms after each launch still plays, but earns no points.
  mounts.c.set(-65.27,mounts.c.y,218.13);
  const pb=g.state.d.pbs.hover_score;
  for(let rep=0;rep<5;rep++){
    for(let i=0;i<34;i++){
      if(i===6) g.input.press('skill2');
      frame(0,0,i===0,step);
      if(i===6) {
        g.input.release('skill2');
        assert.equal(p.action,'boardTrick2');
        assert.equal(mounts.boardFeedback(),'Roll to score');
      }
      g.activeCourse.update(step);
    }
    assert.equal(mounts.combo.pts,0);
    assert.ok(p.grounded);
  }
  g.activeCourse.update(60);
  assert.equal(g.state.d.pbs.hover_score,pb);
  mounts.stowBoard(true);
});

test('arrival past the start cannot launch a lap, a missed ring costs three seconds once',()=>{
  const {system,course,rings}=waRiding;
  const sample=(i,off=0)=>{
    const q=track[i];
    p.pos.set(q.x-off*q.dz,g.terrain.h(q.x,q.z),q.z+off*q.dx);
    system.update(dt);
  };
  put(track[0].x,track[0].z,0,'horse');
  sample(0); sample(12);
  assert.ok(!course.running);
  for(let i=12;i>=5;i--) sample(i);
  for(let i=6;i<=rings[0].d.s+13;i++) sample(i,i>18?4:0);
  assert.ok(course.running);
  assert.equal(course.progress,0);
  assert.equal(course.time,3);
  course.cancel(true);
});

test('a complete lap through twelve rings with all four jumps',()=>{
  const {system,course,rings}=waRiding;
  const point=i=>track[(i+track.length)%track.length];
  const q=point(0);
  put(q.x,q.z,Math.atan2(q.dx,q.dz),'horse');
  let index=0, obstacle=0, jumpCues=0;
  const jumps=rings.filter(r=>r.d.jump).map(r=>r.d.s);
  const step=1/30;
  system.update(step);
  for(let i=0;i<60/step;i++){
    let best=Infinity, nearest=index;
    for(let j=index-3;j<=index+7;j++){
      const t=point(j), d=Math.hypot(t.x-p.pos.x,t.z-p.pos.z);
      if(d<best) { best=d; nearest=j; }
    }
    index=nearest;
    const goal=point(index+5);
    const dx=goal.x-p.pos.x, dz=goal.z-p.pos.z, d=Math.hypot(dx,dz);
    const jump=jumps[obstacle]-index<=6;
    if(jump && course.cue==='Jump now') jumpCues++;
    if(jump) obstacle++;
    frame(dx/d,dz/d,jump,step);
    system.update(step);
    g.activeCourse?.update(step);
    if(index>track.length && !course.running) break;
  }
  assert.ok(index>=track.length+7,'stopped at '+index+' '+p.pos.toArray());
  assert.equal(course.progress,12);
  assert.equal(jumpCues,4);
  assert.ok(!course.running);
});

test('the striped crates can be pushed onto the plates from stock',()=>{
  const {dyns,plates,resetAll}=waPhysics;
  resetAll();
  const cargo=dyns.filter(d=>d.kind==='crate');
  for(const i of [0,1]){
    const crate=cargo[i], plate=plates[i];
    const pos=crate.body.translation();
    put(pos.x+1.7,pos.z,-Math.PI/2);
    for(let t=0;t<300;t++){
      frame(crate.mesh.position.x>plate.x+.7?-1:0);
      yard.update(dt);
    }
    assert.ok(plate.down && Math.abs(crate.mesh.position.x-plate.x)<1.25,'crate '+crate.mesh.position.toArray()+' player '+p.pos.toArray());
  }
});

test('ride the East Gate and Docks roads to the first camps in both directions',()=>{
  const roads=[
    [[8,0],[34,0],[45,1],[55,-3],[64,-8]],
    // Pass the cargo on the west side, round the inside of the quay,
    // then stay on the lane through the crown of the Heights gate.
    [[65,77],[65,94],[54.5,111],[54.5,124],[62,141],[71,154],[78,158],[88,163],
      [104,165],[125,165],[160,172],[190,150],[191,142],[186,135],[179,132]],
  ];
  const errors=[];
  for(const road of roads) for(const points of [road,[...road].reverse()]){
    const [[x,z],[nx,nz]]=points;
    put(x,z,Math.atan2(nx-x,nz-z),'horse');
    try {
      for(const [tx,tz] of points.slice(1)) assert.ok(go(tx,tz,9,3,1/30)<.5);
    } catch(e) {errors.push(e.message);}
  }
  assert.deepEqual(errors,[]);
});
