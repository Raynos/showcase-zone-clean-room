// Stage phase two to isolate the four overload signals and the moving receiving gate.
// Activate each switch with the proximity prompt. In phase three, sample the warning, damage and slot emissions.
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

  // Advance just the vent director so the Titan's other attacks cannot produce a false hit.
  const center = a.pylons[0].pos.clone().lerp(a.pylons[2].pos, .5);
  a.titan.phase = 3;
  a.titan.state = 'chase';
  a.transT = 0;
  const vent = result.vents = { banks: [], marks: 0, emissions: 0, outsideSlot: 0, damage: [] };
  const originalEmit = g.fx.emit, originalMark = g.fx.telegraph, originalHit = g.combat.hurtPlayer;
  let hits = 0;
  try {
    g.combat.hurtPlayer = () => { hits++; };
    g.fx.telegraph = function (opts) {
      if (opts.hold) vent.marks++;
      return originalMark.call(this, opts);
    };
    g.fx.emit = (pos) => {
      const x = pos.x - center.x, z = pos.z - center.z;
      const yaw = Math.round(Math.atan2(x,z) / (Math.PI/4)) * Math.PI/4;
      const r = x*Math.sin(yaw) + z*Math.cos(yaw);
      const side = Math.abs(x*Math.cos(yaw) - z*Math.sin(yaw));
      // Sixteen service panels from r=12 to 54; nine louvres and two banks per panel.
      const withinPanel = (r-12) % 2.625;
      const pitch = (2.625-.12)/9, withinPitch = (withinPanel-.18) % pitch;
      vent.emissions++;
      if (r <= 12 || r >= 54 || side <= .085 || side >= .98 ||
          withinPitch <= .121 || Math.abs(pos.y-center.y-.07) > .02) vent.outsideSlot++;
    };
    for (const [k, elapsed] of [0,42,86].entries()) {
      a.ventT = 0; a.ventK = k; a.p3T = elapsed; hits = 0;
      const place = (angle) => g.player.pos.set(center.x+30*Math.sin(angle),center.y+.3,center.z+30*Math.cos(angle));
      const advance = (frames) => { for(let n=0;n<frames;n++)a.updateVents(1/60); };
      place(k*Math.PI/4); advance(97);
      vent.banks.push(a.vents.length);
      const warning = hits;
      advance(26);
      const hot = hits;
      place((k+1)*Math.PI/4); advance(134);
      vent.damage.push([warning,hot,hits,a.vents.length,a.ductBeds.some(b=>b.visible)]);
    }
  } finally {
    g.fx.emit = originalEmit; g.fx.telegraph = originalMark; g.combat.hurtPlayer = originalHit;
  }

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
  assert.deepEqual(r.vents.banks,[2,3,4]);assert.equal(r.vents.marks,9);
  assert(r.vents.emissions > 500);assert.equal(r.vents.outsideSlot,0);
  for (const [warning,hot,safe,active,lit] of r.vents.damage) {
    assert.equal(warning,0);assert(hot>=1);assert.equal(safe,hot);assert.equal(active,0);assert.equal(lit,false);
  }
}finally{page.close();execFileSync('agent-browser',['--session',pageSession,'close']);}
