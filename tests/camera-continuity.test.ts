import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { CameraRig } from '../src/core/camera';
import { CamOccluders } from '../src/core/camocc';
import type { Physics } from '../src/core/physics';

const up = new Vector3(0, 1, 0);
const focus = new Vector3(0, 1, 0);
const still = { lookX: 0, lookY: 0, zoom: 0, speed: 0, moveHeading: null };
const duel = { ...still, aimTarget: new Vector3(0, 0, -2.8), aimHeight: .9,
  meleeDuel: true, campFight: true, distMul: 1.12 };

function rig(aspect = 393/852) {
  const cam = new PerspectiveCamera(64, aspect, .3, 840);
  const r = new CameraRig(cam, { spherecast: () => null, raycast: () => null } as unknown as Physics);
  r.setAspect(aspect);
  r.snap(0, .18);
  return r;
}

test('a drag takes the visible pack shot immediately, even against an unfinished turn', () => {
  for (const hz of [30,60,120]) {
    const r = rig(), dt = 1/hz;
    r.setStick(0,1);
    for (let i=0; i<hz; i++) r.update(dt,focus,duel);
    const flank = new Vector3(-3.5,.5,-.6);
    for (let i=0; i<hz/5; i++) r.update(dt,focus,{...duel, danger:true, packThreat:flank});
    const q = r.cam.quaternion.clone();
    for (const dx of [0, .006, -.02, 0]) {
      r.update(dt,focus,{...duel,lookHeld:true,lookX:dx});
      q.premultiply(new Quaternion().setFromAxisAngle(up,dx));
      assert.ok(q.angleTo(r.cam.quaternion)<1e-6, 'residual turn during look at '+hz);
    }
    assert.ok(Math.abs(r.moveYaw+.014)<1e-6);
    const released = q.clone();
    for (let i=0; i<hz; i++) {
      q.copy(r.cam.quaternion);
      r.update(dt,focus,still);
      assert.ok(q.angleTo(r.cam.quaternion)<3.11*dt);
      assert.ok(released.angleTo(r.cam.quaternion)<.01, 'fight exit unwound the drag');
      assert.ok(Math.abs(r.moveYaw+.014)<1e-6);
    }
  }
});

test('recenter leaves a shared shot smoothly and yields immediately to a drag', () => {
  const r = rig(), dt = 1/60;
  r.setStick(0,1);
  for (let i=0;i<60;i++) r.update(dt,focus,duel);
  const flank = new Vector3(-3.5,.5,-.6);
  for (let i=0;i<12;i++) r.update(dt,focus,{...duel,danger:true,packThreat:flank});
  const q = r.cam.quaternion.clone();
  r.recenter(focus,0,duel.aimTarget);
  r.update(dt,focus,duel);
  assert.ok(q.angleTo(r.cam.quaternion)<.055);
  assert.ok(Math.abs(r.moveYaw)<1e-6);
  q.copy(r.cam.quaternion).premultiply(new Quaternion().setFromAxisAngle(up,-.02));
  r.update(dt,focus,{...duel,lookX:-.02});
  assert.ok(q.angleTo(r.cam.quaternion)<1e-6);
  assert.ok(Math.abs(r.moveYaw+.02)<1e-6);
});

test('the first drag sample survives both shoulder-to-eye transitions', () => {
  function transition(enter:boolean, lookX:number, lookY:number) {
    const r = rig();
    r.setStance('shooter');
    const fp = {base:new Vector3(), off:new Vector3(0,1.6,0), anchor:focus,
      dip:0,roll:0,tilt:0,hRate:10,vRate:10,heading:null};
    r.adsEye = !enter;
    for (let i=0;i<90;i++) r.update(1/60,focus,{...still,fp});
    r.adsEye = enter;
    r.update(1/60,focus,{...still,fp,lookX,lookY});
    return r.cam.getWorldDirection(new Vector3());
  }
  for (const enter of [true,false]) {
    const a=transition(enter,0,0), b=transition(enter,.03,0), c=transition(enter,0,.025);
    assert.ok(a.x-b.x>.025 && c.y-a.y>.02, 'first sample entering ADS = '+enter);
  }
});

test('entering and leaving a pack does not punch the zoom in open ground', () => {
  for (const hz of [30,60,120]) {
    const r=rig();
    for (let i=0;i<hz;i++) r.update(1/hz,focus,still);
    for (const opts of [duel,still]) for (let i=0;i<hz;i++) {
      const range = r.cam.position.distanceTo(focus);
      r.update(1/hz,focus,opts);
      const step = Math.abs(range-r.cam.position.distanceTo(focus));
      assert.ok(step<8/hz, 'radial step '+step+' at '+hz);
    }
    assert.ok(r.cam.position.distanceTo(focus)<6.5);
  }
});

test('a low bank screening the other wind-up clears while the duel stays in view', () => {
  const r=rig(852/393), occ=r.occ=new CamOccluders();
  occ.addBox(0,.43,-4,.95,.43,.2);
  occ.finish();
  const threat = new Vector3(0,-.8,-7);
  const ray = new Vector3();
  const blocked = () => {
    const d = ray.subVectors(threat,r.cam.position).length();
    return occ.sweep(r.cam.position,ray.normalize(),d,0)!==null;
  };
  const opts = {...duel,aimTarget:new Vector3(0,0,-1.8)};
  for (let i=0;i<60;i++) r.update(1/60,focus,opts);
  assert.ok(blocked());
  let clear=0;
  for (let i=0;i<33;i++) {
    const before = r.cam.position.clone();
    r.update(1/60,focus,{...opts,danger:true,packThreat:threat});
    assert.ok(before.distanceTo(r.cam.position)<.4);
    for (const p of [focus,opts.aimTarget,threat]) {
      const q=p.clone().project(r.cam);
      assert.ok(Math.max(Math.abs(q.x),Math.abs(q.y))<.9 && q.z<1);
    }
    if (!blocked()) clear++;
  }
  assert.ok(clear>16,'clear samples '+clear);
});

test('a held strafe clears the end of a stack and returns without a side or zoom kick', () => {
  for (const aspect of [393/852,852/393]) {
    const r=rig(aspect), occ=r.occ=new CamOccluders();
    occ.addBox(0,1.2,1.6,.6,1.2,.35);
    occ.finish();
    r.snap(0,.24);
    const h=new Vector3(), target=new Vector3(), ray=new Vector3();
    for(let i=0;i<200;i++) {
      const x=Math.min(4,(i-80)*.085);
      const eye=r.cam.position, prior=eye.clone();
      r.setStick(1,0);
      r.update(1/60,h.set(x,1,0),{...duel,distMul:1,aimTarget:target.set(x,0,-2.6),
        speed:5.1,moveHeading:Math.PI/2,latch:true,danger:true});
      assert.ok(Math.abs(r.moveYaw)<1e-6);
      if (i) assert.ok(eye.distanceTo(prior)<.8,'step at '+i);
      const len=ray.subVectors(h,eye).length();
      assert.equal(occ.sweep(eye,ray.normalize(),len-.1,0),null);
      assert.ok(Math.abs(h.clone().project(r.cam).x)<.9);
    }
    assert.ok(r.cam.position.distanceTo(h)>5.5);
  }
});

test('a hit across the end of a raised rail keeps the horizon and the chest clear', () => {
  const r=rig(852/393), occ=r.occ=new CamOccluders();
  occ.addBox(0,1.45,0,.05,.45,.8);
  occ.finish();
  r.snap(1.4,.36);
  const h=new Vector3(), ray=new Vector3();
  const opts={...duel,aimTarget:new Vector3(1,0,-1),aimHeight:.8,distMul:1};
  for (let i=-30;i<55;i++) {
    const t=i<0 ? 0 : 1-Math.exp(-i/9);
    h.set(.75-.96*t,1.03-.04*t,.64);
    const q=r.cam.quaternion.clone(), eye=r.cam.position.clone();
    r.update(1/60,h,opts);
    if (i<0) continue;
    assert.ok(q.angleTo(r.cam.quaternion)<.18, 'cut at '+i);
    assert.ok(eye.distanceTo(r.cam.position)<2.5, 'side step at '+i);
    const d=ray.subVectors(h,r.cam.position).length();
    assert.equal(occ.wall(r.cam.position,ray.normalize(),d-.1),null);
    const p=h.clone().project(r.cam);
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<.96 && p.z>0 && p.z<1);
  }
});

test('the short view at rest in an alley stays put until the player moves', () => {
  const r=rig(852/393), occ=r.occ=new CamOccluders();
  occ.addBox(1.95,2,0,.2,2,10);
  occ.addBox(-1.2,2,0,.2,2,10);
  occ.finish();
  r.snap(.44,.18);
  for(let i=0;i<180;i++) r.update(1/60,focus,still);
  const eye=r.cam.position.clone();
  for(let i=0;i<120;i++) {
    r.update(1/60,focus,still);
    assert.ok(r.cam.position.distanceTo(eye)<.01);
  }
});

test('a giant still gets room for its head and reach within half a second', () => {
  for (const aspect of [393/852,852/393]) {
    const r=rig(aspect), feet=new Vector3(0,0,-8);
    for (let i=0;i<90;i++) r.update(1/60,focus,still);
    for (let i=0;i<120;i++) {
      r.update(1/60,focus,{...still,aimTarget:feet,aimHeight:11,meleeDuel:true});
      if (i<30) continue;
      assert.ok(new Vector3(0,11,-8).project(r.cam).y<.9);
      for (const x of [-5.39,5.39]) assert.ok(Math.abs(new Vector3(x,7,-8).project(r.cam).x)<.92);
      assert.ok(focus.clone().project(r.cam).y>-.7);
    }
  }
});
