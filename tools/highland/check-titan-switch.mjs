// Stage phase two to isolate the four overload signals and the moving receiving gate.
// Activate each switch with the proximity prompt in a phone viewport.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

async function inspect(G,g) {
  const result = window.switchCheck = { switches: [] };
  G.level(20); G.god(true); g.hooks.enterArena();
  if (!await G.until(()=>g.interior==='arena' && !g.travelling && g.arena.titan,600)) throw Error('Arena arrival');
  const a=g.arena, d=a.door, midpoint=d.mesh.position.clone(), floor=a.titan.pos.y;
  const direction=midpoint.clone().set(0,0,-1);
  const blocked=(height)=>{
    const start=midpoint.clone().set(d.mesh.position.x,floor+height,d.mesh.position.z+2);
    return !!g.physics.raycast(start,direction,4);
  };
  result.open=blocked(1.5);
  a.setDoor(false);
  if (!await G.until(()=>d.open===0,120))throw Error('Gate did not close');
  result.closed=blocked(1.5);
  a.setDoor(true);
  if (!await G.until(()=>d.open>.37 && d.open<.70,60))throw Error('Gate did not rise');
  result.partOpen=[blocked(1.5),blocked(7.2),d.open];
  await G.until(()=>d.open===1,120);
  a.stage='fight'; a.titan.phase=2; a.titan.aggro=false;
  for (const p of a.pylons){
    G.place(p.pos.x,p.pos.z+4.15,Math.PI,p.pos.y+.4);
    a.openT=0; a.raiseShield();
    if (a.lit!==p.i)throw Error('Wrong active pylon');
    if(!await G.until(()=>p.signal.rotation.z>.68 && g.interact.current?.id==='arena_pylon#'+p.i,180))throw Error('Signal or prompt missing');
    const lit=p.glass.material.color.toArray();
    await G.tap('interact',2);
    if(!await G.until(()=>!a.shieldOn,30))throw Error('Switch input did not open shield');
    const duration=a.openT, multiplier=a.titan.dmgTakenMul;
    if(!await G.until(()=>p.signal.rotation.z < -1.17,180))throw Error('Arm did not lower');
    result.switches.push({i:p.i,lit,duration,multiplier});
  }
  const weight=a.drops[0], eye=weight.mesh.position.y;
  a.startDrop(weight);
  if (!await G.until(()=>weight.state===1 && weight.pin.position.z>.07,180))throw Error('Release pin never withdrew');
  result.suspended=weight.mesh.position.y===eye;
  if (!await G.until(()=>weight.state===2 && weight.mesh.position.y<eye-.5,180))throw Error('Test weight did not drop');
  result.travel=weight.pin.position.z;
  if (!await G.until(()=>weight.state===3 && !weight.mesh.visible,180))throw Error('Test weight did not land');
}

const pageSession=process.env.MEDIA_SESSION || 'titan-switch';
const page=await connect(browserUrl(pageSession));
const read=file=>readFileSync(new URL('../golden/'+file,import.meta.url),'utf8');
try{
  await page.viewport(402,874,1);await page.initScript(read('init.js'));
  await page.open((process.argv[2] || 'http://localhost:5173')+'/?dev&golden&q=medium&nosw');
  await page.eval(read('lib.js'));
  await page.eval('GOLDEN.scenes=[{name:"switches",n:23,setup:'+inspect+'}];GOLDEN.start("switches")');
  for(let i=0;i<180 && await page.eval('GOLDEN.status')==='running';i++)await new Promise(r=>setTimeout(r,500));
  const r=await page.eval('window.switchCheck');
  console.log(JSON.stringify(r));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  assert.equal(r.open,false);assert.equal(r.closed,true);
  assert.deepEqual(r.partOpen.slice(0,2),[false,true]);
  assert.equal(r.switches.length,4);assert.equal(r.suspended,true);assert.equal(r.travel,.4);
  for(const p of r.switches){assert(p.lit[1]>.75);assert(p.duration>6 && p.duration<=6.5);assert.equal(p.multiplier,1.5);}
}finally{page.close();execFileSync('agent-browser',['--session',pageSession,'close']);}
