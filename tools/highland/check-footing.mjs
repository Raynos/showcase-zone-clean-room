// Measure the rendered boot soles against Rapier on a level road and a hillside.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {browserUrl,connect} from '../media/cdp.mjs';

async function footing(G,g) {
  const player=g.player;
  G.noCamps(); G.clearMobs();
  const vector=(x,y,z)=>player.pos.clone().set(x,y,z);
  const down=vector(0,-1,0);
  const ray=(x,y,z)=>g.physics.raycast(vector(x,y,z),down,1.5,undefined,player.collider);
  const h=(x,z)=>g.terrain.h(x,z);
  let slope;
  for(let x=36; x<150 && !slope; x+=1.3) for(let z=32; z<98 && !slope; z+=.84) {
    const hit=ray(x,h(x,z)+.7,z);
    if(hit && hit.normal.y>.89 && hit.normal.y<.95 && Math.abs(hit.point.y-h(x,z))<.22) {
      const yaw=Math.atan2(-hit.normal.x,-hit.normal.z);
      const ceiling=g.groundY(x,z,1e3);
      if(Math.abs(ceiling-hit.point.y)<.08) slope={x,z,yaw};
    }
  }
  if(!slope) throw Error('No walkable sidehill found');
  const boots=['foot_L','foot_R'].map(n=>player.rig.root.getObjectByName(n));
  const rows=window.footingResults=[];
  for (const [name,x,z,yaw] of [
    ['flat',-9,3,0],['uphill',slope.x,slope.z,slope.yaw],
    ['cross-slope',slope.x,slope.z,slope.yaw+Math.PI/2],['downhill',slope.x,slope.z,slope.yaw+Math.PI]]) {
    G.place(x,z,yaw);
    await G.secs(1.2);
    const gaps=[];
    for(const boot of boots) {
      for(const zFoot of [-.075,0,.19]) {
        const sole=boot.localToWorld(vector(0,-.094,zFoot));
        const ground=ray(sole.x,sole.y+.6,sole.z);
        if(!ground) throw Error('Boot missed the floor in '+name);
        gaps.push(+(sole.y-ground.point.y).toFixed(4));
      }
    }
    rows.push({name,gaps,grounded:player.grounded,position:player.pos.toArray()});
  }
  G.place(-9,3,0);
  await G.secs(.6);
  g.input.press('jump');
  await G.frames(10);
  g.input.release('jump');
  const jump=player.pose.locomotion==='air' && !player.pose.floorAt;
  await G.secs(1.3);
  const land=player.grounded && !!player.pose.floorAt;
  const started=player.startRoll(1,0);
  await G.frames(4);
  const roll=started && player.pose.locomotion==='roll' && !player.pose.floorAt;
  window.footingMoves={jump,land,roll};
}

const session=process.env.MEDIA_SESSION || 'highland-footing';
const page=await connect(browserUrl(session));
try {
  await page.viewport(1080,720,1);
  await page.initScript(readFileSync(new URL('../golden/init.js',import.meta.url),'utf8'));
  await page.open((process.argv[2]||'http://localhost:5284')+'/?golden&dev&nosw&q=medium');
  await page.eval(readFileSync(new URL('../golden/lib.js',import.meta.url),'utf8'));
  await page.eval("GOLDEN.scenes=[{n:96,name:'boots',setup:"+footing.toString()+"}];GOLDEN.start('boots')");
  for(let i=0;i<360;i++) {
    const state=await page.eval('GOLDEN.status');
    if(state==='done') break;
    if(state==='error') throw Error(await page.eval('GOLDEN.error'));
    await new Promise(r=>setTimeout(r,250));
  }
  assert.equal(await page.eval('GOLDEN.status'),'done');
  const rows=await page.eval('window.footingResults');
  console.log(JSON.stringify(rows,null,2));
  assert(rows.every(row=>row.grounded && row.gaps.every(gap=>Math.abs(gap)<.018)));
  const moves=await page.eval('window.footingMoves');
  console.log(moves);
  assert.deepEqual(moves,{jump:true,land:true,roll:true});
} finally {
  page.close();
  execFileSync('agent-browser',['--session',session,'close']);
}
