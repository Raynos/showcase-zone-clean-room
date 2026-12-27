import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { CameraRig } from '../src/core/camera';
import { CameraContinuity } from '../src/core/camera-continuity';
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

test('dragging down in an elevated passage cannot flip the bearing on release', () => {
  for (const aspect of [393/852,852/393]) {
    const r=rig(aspect), occ=r.occ=new CamOccluders(), dt=1/60;
    occ.addBox(0,2,1.1,5,2,.2);
    for (const x of [-1.2,1.2]) occ.addBox(x,2,0,.2,2,4);
    occ.finish();
    r.setStick(0,1);
    const opts={...duel,danger:true};
    for(let i=0;i<120;i++) r.update(dt,focus,opts);
    const sight=new Vector3();
    assert.ok(r.cam.getWorldDirection(sight).y<-.94);
    for(let i=0;i<60;i++) {
      r.update(dt,focus,{...opts,lookHeld:i<45,lookY:i<30?-.02:0});
      assert.ok(r.cam.getWorldDirection(sight).z<0,'crossed vertical on frame '+i);
      assert.ok(Math.abs(r.moveYaw)<1e-6);
    }
    assert.ok(Math.abs(r.yaw)<.4);
  }
});

test('a drag past a gate post uses the full gesture without adding a cover turn', () => {
  for(const hz of [30,60,120]) {
    const r=rig(), occ=r.occ=new CamOccluders(), dt=1/hz;
    occ.addBox(0,1.85,1.1,1.4,1.85,.25);
    occ.finish();
    r.setStick(0,1);
    const opts={...duel,danger:true};
    for(let i=0;i<2*hz;i++) r.update(dt,focus,opts);
    const view=r.cam.quaternion.clone(), ray=new Vector3();
    const yaw=new Quaternion().setFromAxisAngle(up,-1.68*dt);
    const pitch=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-1.08*dt);
    for(let i=0;i<hz;i++) {
      const drag=i<hz/2;
      r.update(dt,focus,{...opts,lookHeld:true,lookX:drag?-1.68*dt:0,lookY:drag?-1.08*dt:0});
      if(drag) view.premultiply(yaw).multiply(pitch);
      assert.ok(view.angleTo(r.cam.quaternion)<1e-6,'extra turn at '+hz+' frame '+i);
      const d=ray.subVectors(focus,r.cam.position).length();
      assert.equal(occ.wall(r.cam.position,ray.normalize(),d-.1),null);
      assert.ok(Math.abs(focus.clone().project(r.cam).x)<.96);
    }
    assert.ok(Math.abs(r.moveYaw+.84)<1e-6);
  }
});

test('alternating close targets share one bearing through a combo', () => {
  for(const aspect of [393/852,852/393]) for(const hz of [30,60,120]) {
    const r=rig(aspect), target=new Vector3(), threat=new Vector3(-1,.5,0);
    const q=r.cam.quaternion.clone();
    let travel=0;
    for(let i=-hz;i<4*hz;i++) {
      target.set(.2,0,i%hz<hz/2?-1.65:1.3);
      q.copy(r.cam.quaternion);
      r.update(1/hz,focus,{...duel,aimTarget:target,danger:i>0,packThreat:i>0?threat:null});
      if(i<0) continue;
      travel+=q.angleTo(r.cam.quaternion);
      for(const p of [focus,target.clone().setY(.5),threat]) {
        const v=p.clone().project(r.cam);
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.8 && v.z>0 && v.z<1);
      }
    }
    assert.ok(travel<1,'repeated swings through '+travel+' radians');
  }
});

test('the phone makes room as the selected machine and a warning spread apart', () => {
  for(const hz of [30,60,120]) {
    const r=rig(), target=new Vector3(), threat=new Vector3();
    for(let i=-hz;i<2*hz;i++) {
      const x=3.7*Math.max(0,Math.min(1,1.5*i/hz));
      target.set(x,0,-1.2); threat.set(-x,.5,-1);
      const eye=r.cam.position.clone();
      r.update(1/hz,focus,{...duel,aimTarget:target,danger:i>=0,packThreat:i>=0?threat:null});
      if(i<0) continue;
      assert.ok(eye.distanceTo(r.cam.position)<25/hz);
      for(const p of [focus,target.clone().setY(.5),threat]) {
        const v=p.clone().project(r.cam);
        assert.ok(Math.max(Math.abs(v.x),Math.abs(v.y))<.96 && v.z>0 && v.z<1,
          'missed at '+hz+' frame '+i);
      }
    }
    assert.equal(r.zoom,1);
  }
});

test('a roll towards a closing passage takes up the spare boom before the wall arrives', () => {
  for (const hz of [30,60,120]) {
    const c = new CameraContinuity(), cam = new PerspectiveCamera(65,393/852,.3,840);
    const view = cam.quaternion.clone(), dt = 1/hz;
    let room = 8, last = 7.5;
    const frame = (resume: boolean, limit: number) => {
      // The lens still has a view out through a gap while Rook moves
      // past the side of the stack. The next post shuts it completely.
      cam.position.copy(focus); cam.position.z += Math.min(7.5, room);
      c.update(cam, focus, dt, resume, (_p,_dir,d) => Math.min(room,d),
        view, .04, null, () => true, limit);
      const next = cam.position.distanceTo(focus);
      assert.ok(next <= room && last-next < 2, hz+' Hz moved '+(last-next)+' m');
      last = next;
    };
    frame(false, Infinity);
    for (let k=0; k<Math.ceil(.11*hz); k++) frame(true, 3.3);
    room = 2.7; frame(true, 3.3);
    room = 8; frame(true, Infinity);
    assert.ok(last <= 2.7 + CameraContinuity.speed*dt + 1e-6);
  }
});

test('a fast crossing anticipates the side post before the orbit itself is pinched', () => {
  for (const hz of [30,60,120]) {
    const c = new CameraContinuity(), cam = new PerspectiveCamera(52,852/393,.3,840);
    const view = cam.quaternion.clone(), dt = 1/hz, at = focus.clone();
    const reach = (p: Vector3, _dir: Vector3, d: number) => p.x >= 1.25 ? Math.min(2.8,d) : d;
    let last = 8;
    for (let i=0; i<=Math.ceil(hz*.22); i++) {
      at.x = 13*i*dt-1.25;
      cam.position.copy(at); cam.position.z += reach(at,at,8);
      c.update(cam, at, dt, i>0, reach, view, 2.55*dt, duel.aimTarget, () => true, Infinity, null, true);
      const d = cam.position.distanceTo(at);
      assert.ok(last-d < 2, hz+' Hz moved '+(last-d)+' m');
      assert.ok(at.x < 1.25 || d <= 2.8 + 1e-6);
      last = d;
    }
  }
});

test('a gap at the top of a stack keeps the lens on the near shoulder', () => {
  const c = new CameraContinuity(), cam = new PerspectiveCamera(52,852/393,.3,840);
  const view = cam.quaternion.clone();
  const old = new Vector3(.8,.25,1).setLength(4).add(focus);
  cam.position.copy(old);
  c.update(cam,focus,1/30,false,(_p,_v,d)=>d,view,.085,duel.aimTarget,()=>true,Infinity);
  cam.position.copy(focus); cam.position.z += 4;
  // The old boom is blocked. Both the top edge and the opposite
  // shoulder have clearance, but the second cuts across Rook.
  const reach = (_p: Vector3,v: Vector3,d: number) =>
    v.x < -.8*v.z || (v.y > .44*v.z && Math.abs(v.x) < .27*v.z) ? d : 0;
  c.update(cam,focus,1/30,true,reach,view,.085,duel.aimTarget,()=>true,Infinity);
  assert.ok(cam.position.distanceTo(old) < 2);
  assert.ok(reach(focus,cam.position.clone().sub(focus),4) > 0);
});

test('a post reaching the margin of a long shot leaves room for one more frame', () => {
  const c=new CameraContinuity(), cam=new PerspectiveCamera(64,393/852,.3,840);
  const occ=new CamOccluders();
  occ.addBox(-1.22,2,1.5,1.5,2,.1);
  occ.finish();
  const reach=(h:Vector3,d:Vector3,len:number)=>occ.sweep(h,d,len,.12)??len;
  const ray=new Vector3(), threat=new Vector3(.3,.45,-2);
  const visible=(to:Vector3,from:Vector3)=>{
    const d=ray.subVectors(to,from).length();
    return occ.wall(from,ray.normalize(),d-.1)===null;
  };
  const prior=focus.clone().setX(.1), view=cam.quaternion.clone();
  const width=cam.aspect*Math.tan(cam.fov*Math.PI/360);
  const eye=new Vector3(.86*width,0,1).normalize().multiplyScalar(5.6).add(prior);
  cam.position.copy(eye);
  c.update(cam,prior,1/120,false,reach,view,.02,threat,visible,Infinity);
  // A roll moves Rook past the post. The ordinary sweep now wants a
  // short view about 22 degrees away from the old line of sight.
  cam.rotateY(.39);
  cam.position.set(0,0,1.95).applyQuaternion(cam.quaternion).add(focus);
  c.update(cam,focus,1/120,true,reach,view,.02,threat,visible,Infinity);
  cam.updateMatrixWorld();
  assert.ok(cam.position.distanceTo(eye)<.4);
  assert.ok(cam.quaternion.angleTo(view)<.021);
  assert.ok(visible(focus,cam.position) && visible(threat,cam.position));
  for (const p of [focus,threat]) assert.ok(Math.abs(p.clone().project(cam).x)<.96);
});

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

test('Route aligns a fresh push with the next leg even before the lens has settled', () => {
  for (const hz of [30,60,120]) for (const reduced of [false,true]) {
    const r=rig(), dt=1/hz;
    r.snap(Math.PI/2);
    r.setStick(0,0);
    r.faceRoute(focus,new Vector3(10,1,0),reduced);
    if (!reduced) for(let i=0;i<4;i++) r.update(dt,focus,still);
    r.setStick(0,1);
    const heading=new Vector3();
    for(let i=0;i<hz;i++) {
      assert.ok(r.forward(heading).x>.999,'a new press stays east');
      r.update(dt,focus,still);
    }
    r.faceRoute(focus,new Vector3(-10,1,0),reduced);
    for(let i=0;i<hz;i++) {
      r.update(dt,focus,still);
      assert.ok(r.forward(heading).x>.999,'an existing walk holds its bearing');
    }
    assert.ok(r.viewForward(heading).x<-.999,'lens now looks west');
    r.setStick(0,0);
    r.setStick(0,1);
    assert.ok(r.forward(heading).x<-.999,'release and push adopts west');
  }
});

test('an explicit Route press can point a held forward run down a clear leg exactly once', () => {
  for (const hz of [30,60,120]) for (const reduced of [false,true]) {
    const r=rig(), dt=1/hz, east=new Vector3(10,1,0);
    const cases = [
      [0,1,true], [.14,.85,true], [0,.56,true],
      [0,-1,false], [1,0,false], [-.4,.8,false], [0,.15,false],
    ] as const;
    for (const [x,y,aligned] of cases) {
      r.snap(Math.PI/2);
      r.setStick(x,y);
      r.faceRoute(focus,east,reduced,true);
      const direction = aligned ? -1 : 1;
      for(let i=0;i<hz;i++) {
        // Sliding a strafe around to forward after the press is still one
        // continuous gesture. The camera cannot turn it partway through.
        r.setStick(i ? 0 : x,i ? 1 : y);
        assert.ok(Math.sin(r.moveYaw)*direction > .999,'on input '+[hz,reduced,x,y,i]);
        r.update(dt,focus,still);
        assert.ok(Math.sin(r.moveYaw)*direction > .999,'after moving the lens');
      }
      r.setStick(0,0);
      assert.ok(Math.sin(r.moveYaw)<-.999);
    }
  }
});
