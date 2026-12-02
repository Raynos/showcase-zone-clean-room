// Follow the two moving rope endpoints, the container and its physics body through a complete shift.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function check(G, game) {
  G.noCamps(); G.clearMobs(); G.place(46.2,181,Math.PI);
  const crane=game.scene.getObjectByName('Pallet Docks travelling hoist');
  const trolley=crane.getObjectByName('Crane trolley');
  const load=crane.getObjectByName('Suspended freight');
  const cables=crane.getObjectByName('Hoist falls');
  const cargoBottom=load.geometry.boundingBox.min.y;
  let body;
  game.physics.world.forEachRigidBody(b=>{
    const p=b.translation();
    if (b.isKinematic() && Math.abs(p.x-crane.position.x)<.01 && Math.abs(p.z-crane.position.z)<.01) body=b;
  });
  if(!body)throw Error('Could not find the container collider at the start of the shift');
  const top=cables.geometry.boundingBox.max.y, foot=cables.geometry.boundingBox.min.y;
  const result=window.dockHoistResult={bottom:Infinity,top:0,physicsError:0,cableError:0,landedWest:false,landedEast:false};
  for(let frame=0;frame<3200;frame+=2){
    const height=cargoBottom+load.position.y, x=trolley.position.x, p=body.translation();
    result.bottom=Math.min(result.bottom,height);
    result.top=Math.max(result.top,height);
    result.physicsError=Math.max(result.physicsError,Math.hypot(p.x-crane.position.x-x,p.y-crane.position.y-height-1.3,p.z-crane.position.z));
    result.cableError=Math.max(result.cableError,
      Math.abs(cables.position.y+cables.scale.y*top-top),
      Math.abs(cables.position.y+cables.scale.y*foot-foot-load.position.y));
    if(Math.abs(height-5.20)<.008){
      if(Math.abs(x+3.69)<.005)result.landedWest=true;
      if(Math.abs(x-3.59)<.005)result.landedEast=true;
    }
    await G.frames(2);
  }
}

const session=process.env.MEDIA_SESSION||'dock-hoist', page=await connect(browserUrl(session));
try{
  const url=new URL(process.argv[2]||'http://localhost:5173');
  url.search='dev&golden&q=medium';
  const lib=name=>readFileSync(new URL('../golden/'+name,import.meta.url),'utf8');
  await page.initScript(lib('init.js')); await page.viewport(402,874,1); await page.open(url.href);
  await page.eval(lib('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:110,name:"hoist",setup:'+check+'}];GOLDEN.start("hoist")');
  for(let i=0;i<200 && await page.eval('GOLDEN.status')==='running';i++)await new Promise(resolve=>setTimeout(resolve,1000));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const result=await page.eval('window.dockHoistResult');
  console.log(result);
  assert(result.landedWest && result.landedEast);
  assert(result.bottom>3.5 && result.top>5.6);
  assert(result.physicsError<.025 && result.cableError<.02);
}finally{
  page.close();
  execFileSync('agent-browser',['--session',session,'close']);
}
