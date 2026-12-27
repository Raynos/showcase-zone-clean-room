// Run node --import tsx tools/v4/camera-combat.mts. Uses the real game,
// physics, rigs and collision camera. Checks rotation of the final lens
// as well as the movement frame read by a held thumb. No manual look.
import { buildGame, close, load } from '../../tests/built-world';

const dt = 1/30, degrees=180/Math.PI;
const delta = (a:number,b:number) => Math.abs(Math.atan2(Math.sin(a-b), Math.cos(a-b)));
const round = (v:number) => +v.toFixed(1);
const widths=[375,812];
const random=Math.random;
let buildSeed=106;
Math.random=()=>((buildSeed=(Math.imul(buildSeed,1664525)+1013904223)>>>0)/4294967296);
Object.assign(globalThis,{innerWidth:375,innerHeight:812});
const g:any=(await buildGame()).game;
const {mobs:ai,combat:c,cameraRig:r,player:pl,input:inp,state:st,camera:cam,engage:eng}=g;
r.occ=g.chunks.camOcc;
if (!r.occ) throw Error('Missing scenery occluders');
const {RAY_WORLD}=await load('/src/core/physics.ts');
const camps=ai.camps.slice(), incoming=pl.pos.clone(), ray=pl.pos.clone();
function clear(point:typeof ray) {
  const len=ray.subVectors(point,cam.position).length();
  if(len<=.15)return false;
  ray.multiplyScalar(1/len);
  if(g.physics.raycast(cam.position,ray,len-.15,RAY_WORLD) || r.occ.wall(cam.position,ray,len-.15)!==null)return false;
  point.project(cam);
  return Math.abs(point.x)<.96 && Math.abs(point.y)<.96 && point.z>0 && point.z<1;
}
function run(name:string,width:number,seed:number) {
  const gallery = name.startsWith('Gallery'), move = name.endsWith('run');
  const camp = camps.find((s:any)=>s.def.x===(gallery?46:26) && s.def.z===(gallery?26:14));
  let n=seed;
  Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
  const hero = pl.pos, q = cam.quaternion.clone(), v = hero.clone();
  const height=widths.find(w=>w!==width)!;
  Object.assign(globalThis,{innerWidth:width,innerHeight:height});
  ai.clear(); ai.attackers.clear(); ai.spawnQueue=[]; ai.camps=[camp]; ai.elites=[];
  ai.packSize=ai.inCombat=ai.openingBeat=ai.playerStill=ai.scanT=0;
  for(const slot of camp.slots)slot.respawn=0;
  c.resetForTest(); c.target=null; c.graceT=0; c.autoTargetOff=false;
  eng.lastThreat=eng.framed=null;eng.disengaged=false; eng.fleeT=eng.awayT=eng.hold=0;
  pl.dead=false; pl.invuln=0; pl.downT=-1; pl.controllable=true;
  st.god=true; st.d.level=1; st.d.hp=st.maxHp; g.env.hour=11;
  g.stopT=g.slowT=0; r.autoFollow=true; r.shakeScale=0; r.setAspect(width/height);
  const {x,z}=camp.def, yaw=Math.PI/2-(gallery?.38:0);
  pl.teleport(x-18,g.terrain.h(x-18,z)+.1,z,yaw); r.snap(yaw-Math.PI,.18);
  const turns:number[]=[], orbit:number[]=[];
  let simultaneous=0,warnings=0,clearWarnings=0;
  let prevDrift=0, visible=0, named=0, drift=0, lastMove=-1, start=0, switches=0, lastTarget=null;
  for(let i=-65;i<285;i++){
    if(i===0) {
      pl.teleport(x-6,g.terrain.h(x-6,z)+.1,z,yaw);
      r.snap(yaw-Math.PI,.18);
    }
    const phase=i<0?0:move?1:i<32?1:i<70?0:i<106?2:i<142?0:i<174?3:i<195?0:1;
    const hold=phase>0;
    inp.moveX=phase===2?.86:0;inp.moveY=phase===1?.86:phase===3?-.86:0;
    r.setStick(inp.moveX,inp.moveY);
    if(hold) {
      if(phase!==lastMove)start=r.moveYaw;
      drift=Math.max(drift,delta(r.moveYaw,start)*degrees);
    }
    lastMove=phase;
    const attack=!move && i>=23&&i<190&&i%8===0;
    if(attack)inp.press('attack');
    g.time+=dt;g.simTime+=dt;g.stopT-=dt;
    pl.update(dt);c.update(dt,dt);ai.playerHostile=c.enabled;ai.update(dt);g.physics.step(dt);
    eng.update(dt);
    const t=eng.framed,before=r.yaw;
    r.update(dt,v.copy(hero).setY(hero.y+1),{lookX:0,lookY:0,zoom:0,moveHeading:pl.moveHeading,speed:pl.speed2d,
      aimTarget:t?.pos??null,aimHeight:t?t.height+(t.lift??0):0,meleeDuel:!!t,campFight:eng.travelling||!!t?.camp,
      openSide:eng.openSide,packThreat:eng.packThreat?.center(incoming),danger:eng.danger,flee:eng.flee,latch:hold,distMul:ai.inCombat>2?1.12:1});
    cam.updateMatrixWorld();
    if(i>1){
      turns.push(q.angleTo(cam.quaternion)*degrees/dt);orbit.push(delta(before,r.yaw)*degrees/dt);
      const d=delta(r.moveYaw,start)*degrees;
      if(process.env.TRACE && (turns.at(-1)!>198||orbit.at(-1)!>120||hold&&Math.abs(d-prevDrift)>1)) console.error(name,width,i,'p',hero.toArray().map(round).join(','),'lens/orbit',round(turns.at(-1)!),round(orbit.at(-1)!),'stick',phase,'drift',round(d),'aggro',ai.inCombat,'travel',eng.travelling,'lock',!!t,'cover',round(r.coverBlend),'frame',round(r.frameTurn),'cramp',round(r.crampHold),'anchor',r.anchor,'offset',round(r.effOff));
      prevDrift=d;
      // Count only centres with a clear line past scenery. HUD and character
      // coverage require a rendered run. A flanker can be the only attacker.
      const rook=clear(v.copy(hero).setY(hero.y+1));
      for(const m of ai.list)if(m.alive && m.state==='windup'){
        warnings++;
        if(rook && clear(m.center(v)))clearWarnings++;
      }
      if(t){
        if(rook && clear(t.center(v)))simultaneous++;
        if(lastTarget&&lastTarget!==t)switches++;
        lastTarget=t;
        named++;
        t.center(v).project(cam);
        if(Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1&&v.z>0)visible++;
      }
    }
    q.copy(cam.quaternion);
    inp.endFrame();if(attack)inp.release('attack');
  }
  turns.sort((a,b)=>a-b);
  return {name,width,seed,peak:round(turns.at(-1)!),p95:round(turns[Math.floor(turns.length*.95)]),
    orbitPeak:round(Math.max(...orbit)),totalDegrees:round(turns.reduce((a,b)=>a+b)*dt),heldDrift:round(drift),
    switches,visible,named,simultaneous,warnings,clearWarnings,x:round(hero.x),z:round(hero.z)};
}
try {
  for (const width of widths) for(const name of ['Mites run','Mites fight','Gallery run','Gallery fight'])
    console.log(JSON.stringify(run(name,width,name.startsWith('Mites')?11:13)));
} finally { Math.random=random;await close(); }
