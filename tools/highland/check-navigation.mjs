// Run against a local production build, e.g. node tools/highland/check-navigation.mjs http://localhost:5173
// Exercises the shipping orbit with real collision data, then the walking route with a physical gate open.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { connect, browserUrl } from '../media/cdp.mjs';

const session = process.env.MEDIA_SESSION || 'highland-navigation-check';
const browser = await connect(browserUrl(session));
async function probe() {
  const g = game;
  const vec = (x,y,z) => g.player.pos.clone().set(x,y,z);
  const occ = g.chunks.camOcc;
  function orbit(points) {
    let total = 0, occluded = 0;
    for (const point of points) {
      const cam = g.camera.clone(), rig = new g.cameraRig.constructor(cam,g.physics);
      rig.occ = occ; rig.setAspect(402/874); rig.snap(0,0.18);
      for (let i=0; i<48; i++) {
        rig.update(1/60,point,{lookX:Math.PI/24,lookY:0,zoom:0,moveHeading:null,speed:0});
        const ray = cam.position.clone().sub(rig.target), length = ray.length();
        total++;
        if (length <= 0.1) continue;
        ray.normalize();
        const solid = g.physics.raycast(rig.target,ray,length-0.08,0xffff0001)?.dist;
        const triangles = occ.sweep(rig.target,ray,length-0.08,0.01);
        if (length-Math.min(solid ?? length,triangles ?? length)>0.08) occluded++;
      }
    }
    return {total,occluded};
  }
  const rock = waRock.CAVE, floor = waRock.caveY(), cs = Math.cos(rock.ry), sn = Math.sin(rock.ry);
  const bend = [[0,2.3],[0,4.45],[1.24,4.48],[1.24,6]].map(([x,z]) =>
    vec(rock.x+x*cs+z*sn,floor+1,rock.z-x*sn+z*cs));
  const rows = [];
  for (let x=137; x<225; x+=6.5) for (let z=-169; z< -107; z+=8.6) {
    const point=vec(x,g.terrain.h(x,z)+1,z);
    if(g.physics.raycast(point,vec(0,1,0),0.18,0xffff0001)?.dist!==0) rows.push(point);
  }
  const rockOrbit = orbit(bend), rivetOrbit = orbit(rows);
  const titan = [402/874,1440/900].map(aspect=>{
    const cam = g.camera.clone(), rig = new g.cameraRig.constructor(cam,g.physics);
    rig.setAspect(aspect); rig.snap(0,0.21);
    const hero=vec(80,-179,-135), target=vec(80,-180,-140);
    for(let i=0;i<360;i++) rig.update(1/60,hero,{lookX:0,lookY:0,zoom:0,moveHeading:null,speed:0,aimTarget:target,aimHeight:15});
    return {aspect,feet:hero.clone().add(vec(0,-1,0)).project(cam).y,head:target.clone().add(vec(0,15,0)).project(cam).y};
  });

  // Let the real scale, pans and portcullis respond to the two crates and the ball.
  const wait=ms=>new Promise(ok=>setTimeout(ok,ms)), yard=waPhysics;
  g.player.teleport(-152,0.70,-94.2,1.55);
  await wait(700);
  const crates=yard.dyns.filter(d=>d.kind==='crate');
  [crates[0],crates[1],yard.ball].forEach((d,i)=>{
    const p=yard.plates[i];
    d.body.setTranslation({x:p.x,y:0.66+d.r,z:p.z},true);
    d.body.setLinvel({x:0,y:0,z:0},true);
  });
  for(let i=0;i<100 && yard.state().gateOpen<1;i++)await wait(100);
  const gate=yard.state(), guide=g.systems.find(s=>s.poi?.id==='quest_target');
  const route=guide.router, pos=g.player.pos.clone();
  let x=-165,z=-115,steps=0,corners=0;
  while(Math.hypot(x+165,z+99)>2.5 && steps<100){
    g.player.pos.set(x,g.terrain.h(x,z),z);
    const hop=route.next(-165,-99), dx=hop.x-x,dz=hop.z-z, len=Math.hypot(dx,dz);
    if(len<0.01)break;
    const next={x:x+dx/Math.max(1,len),z:z+dz/Math.max(1,len)};
    if(!route.clear({x,z},next))throw Error('Marker directed the walker into the lock-up wall');
    if(hop.detour)corners++;
    x=next.x; z=next.z; steps++;
  }
  g.player.pos.copy(pos);
  return {rockOrbit,rivetOrbit,titan,gate,route:{steps,corners,remaining:Math.hypot(x+165,z+99)}};
}

try {
  const url=process.argv[2] || 'http://localhost:5197';
  await browser.viewport(402,874,1);
  await browser.open(url.replace(/\/$/,'')+'/?dev&q=medium');
  for(let i=0;i<100;i++){
    if(await browser.eval('!!window.game?.started && !!window.waPhysics && !!window.waRock'))break;
    await new Promise(r=>setTimeout(r,300));
  }
  const result=await browser.eval('('+probe.toString()+')()',120000);
  console.log(JSON.stringify(result,null,2));
  assert.equal(result.rockOrbit.occluded,0);
  assert.equal(result.rivetOrbit.occluded,0);
  for(const t of result.titan)assert(t.feet> -0.85 && t.head<0.77 && t.head-t.feet>0.92);
  assert.equal(result.gate.gateOpen,1);
  assert(result.route.corners>0 && result.route.remaining<2.5);
} catch(error) {
  console.error(error);process.exitCode=1;
} finally {
  browser.close();
  execFileSync('agent-browser',['close'],{env:{...process.env,AGENT_BROWSER_SESSION:session},stdio:'ignore'});
}
process.exit(process.exitCode || 0);
