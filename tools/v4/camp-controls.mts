// node --import tsx tools/v4/camp-controls.mts [--wide] [--reverse] [--idle] [--night] [--hz=60]
// Same level-one blade, 30 Hz default, unchanged starter inventory. Idle,
// basic attacks, an evasive roll, then the same roll with a follow-through.
// Read counts centres inside 96% of the frame. Clear also excludes world
// collisions and opaque camera walls. Check labels, particles, actors and
// smaller scenery against the HUD in a rendered run.
// Compare Forge I with --forge=0 --sample=11-mash then --forge=1 --sample=11-mash.
// Both start a fresh world at level two with the same Shop Blade. A wider
// sweep reuses its world, so hit rolls may differ after the first fight.
import { buildGame, close, load } from '../../tests/built-world';
const hz=Number(process.argv.find(a=>a.startsWith('--hz='))?.slice(5) ?? 30);
if (![30,60,120].includes(hz)) throw Error('Use 30, 60 or 120 Hz');
const fitting = process.argv.find(a => a.startsWith('--forge='));
if (fitting && !/^--forge=[01]$/.test(fitting)) throw Error('Use --forge=0 or --forge=1');
const forge = fitting ? Number(fitting.slice(8)) : undefined;
const sample = process.argv.find(a => a.startsWith('--sample='))?.slice(9);
if (sample !== undefined && !/^\d+-(idle|mash|roll|counter)$/.test(sample)) throw Error('Expected --sample=11-mash');
const ratio=hz/30, real=1/hz, random=Math.random;
const reverse=process.argv.includes('--reverse'),night=process.argv.includes('--night');
function seed(n:number){ Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296); }
seed(106);
Object.assign(globalThis,{innerWidth:852,innerHeight:393});
const {game,stamp}=await buildGame();
const g:any=game;
const {mobs:ai,combat:c,cameraRig:r,player:p,input:i,state:st,camera:cam,engage:eng}=g;
// This binding normally happens in Game.boot, outside the headless world build.
r.occ=g.chunks.camOcc;
if (!r.occ) throw Error('Missing scenery occluders');
const {RAY_WORLD}=await load('/src/core/physics.ts');
const camps=ai.camps.slice(0,5), h=p.pos, v=h.clone(),incoming=h.clone(),ray=h.clone();
function clearLine(){
  const distance=ray.subVectors(v,cam.position).length();
  if(distance<.15)return false;
  ray.divideScalar(distance);
  return !g.physics.raycast(cam.position,ray,distance-.15,RAY_WORLD) &&
    r.occ.wall(cam.position,ray,distance-.15) === null;
}
const inView=()=>Math.abs(v.x)<.96 && Math.abs(v.y)<.96 && v.z>0 && v.z<1;
function remaining(m:any) {
  const a=m.atk;
  if (!a) return Infinity;
  if (m.state==='windup') return m.windupOf(a)-m.stT+(a.type==='leap'?a.active:0);
  return m.state==='active' && a.type==='leap' ? a.active-m.stT : Infinity;
}
function trial(index:number,style:string,angle:number,n:number,width:number) {
  seed(n);
  const camp=camps[index],{x,z}=camp.def, height=width===852?393:852;
  Object.assign(globalThis,{innerWidth:width,innerHeight:height});
  ai.clear();ai.spawnQueue=[];ai.camps=[camp];ai.elites=[];ai.attackers.clear();
  ai.packSize=ai.inCombat=ai.openingBeat=ai.playerStill=ai.scanT=0;
  for(const slot of camp.slots)slot.respawn=0;
  c.resetForTest();c.target=null;c.graceT=0;c.autoTargetOff=false;c.damageLog.length=0;c.sinceHurt=99;
  eng.framed=eng.lastThreat=null;eng.disengaged=eng.danger=eng.manual=false;
  eng.fleeT=eng.awayT=eng.hold=eng.travelT=eng.fightT=eng.calmT=eng.openSide=eng.sideTime=eng.flee=0;
  i.discardActions();i.moveX=i.moveY=0;i.endFrame();
  p.dead=p.rolling=false;p.stunT=p.rollCd=p.invuln=0;p.downT=-1;p.controllable=true;
  st.god=false;st.d.level=forge === undefined ? 1 : 2;
  if (forge !== undefined) st.d.upgrades.forge=forge;
  st.d.hp=st.maxHp;st.d.energy=st.maxEnergy;st.d.xp=0;
  const kit = forge === undefined ? undefined : { forge, weapon:st.weapon.id, power:st.attackPower, first:0, firstFrame:-1 };
  g.env.hour=night?23:11;g.stopT=g.slowT=0;r.autoFollow=true;r.shakeScale=0;r.setAspect(width/height);
  const pos=(d:number)=>{
    const px=x-Math.sin(angle)*d,pz=z-Math.cos(angle)*d;
    p.teleport(px,g.terrain.h(px,pz)+.1,pz,angle);
    r.setStick(0,0);r.snap(angle-Math.PI,.18);
  };
  pos(18);
  let f=-54*ratio,lastRoll=-60*ratio,rolls=0,perfect=0,counterHits=0,hits=0;
  let wind=0,read=0,hero=0,total=0,leaps=0,bites=0,spawns=0,delay=-1;
  const prevView=cam.quaternion.clone(),prevEye=cam.position.clone();
  let clear=0,heroClear=0,selected=0,shown=0,maxTurn=0,maxStep=0,overTwo=0;
  // Count consecutive frames per actual attack as well as raw samples.
  // An entire unseen warning matters much more than a clipped frame on an
  // invulnerable roll. A ray to the centre does not measure HUD overlap.
  let outsideVulnerable=0, firstOutside=0, firstBlocked=0;
  const warnings: {read:boolean; clear:boolean}[]=[];
  const last=new Map<any,{read:boolean;clear:boolean;frame:number}>();
  const strike=c.strikeTarget;
  c.strikeTarget=function(m:any,mult:number,o:any){
    const struck=strike.call(this,m,mult,o);
    if(kit && !kit.first && struck>0){kit.first=struck;kit.firstFrame=f;}
    if(struck>0){hits++;if(o.move==='counter')counterHits++;}
    return struck;
  };
  for(;f<30/real&&!p.dead;f++) {
    if(f===0){pos(6);spawns=ai.list.length;}
    let attack=false,roll=false;
    if(f>=0) {
      const alive=ai.list.filter((m:any)=>m.alive);
      if(!alive.length)break;
      const nearest=alive.sort((a:any,b:any)=>a.pos.distanceToSquared(h)-b.pos.distanceToSquared(h))[0];
      const dx=nearest.pos.x-h.x,dz=nearest.pos.z-h.z,d=Math.hypot(dx,dz),forward=r.forward(v);
      const danger=alive.some((m:any)=>remaining(m)<.19);
      // Respond to the warning 190 ms before contact. A basic attack every
      // 200 ms resumes after the roll, or answer the opening after 100 ms.
      const respond=style==='counter' && c.counterT>0 && delay>=3*ratio;
      roll=(style==='roll'||style==='counter') && danger && p.rollCd<=0 && f-lastRoll>20*ratio;
      if(roll){lastRoll=f;rolls++;}
      const walk=style!=='idle' && d>3.5;
      i.moveX=roll ? (reverse ? -.90 : .90) : walk ? (-forward.z*dx+forward.x*dz)/d : 0;
      i.moveY=!roll && walk ? (forward.x*dx+forward.z*dz)/d : 0;
      attack=respond || style!=='idle' && f%(6*ratio)===0 && f-lastRoll>=24*ratio;
      if(attack)i.press('attack');
      if(roll)i.press('dodge');
    }
    const prev=c.counterT;
    r.setStick(i.moveX,i.moveY);
    const dt=real*(g.slowT>0?g.slowK:1);
    g.time+=real;g.simTime+=dt;g.stopT-=real;g.slowT-=real;
    p.update(dt);c.update(dt,real);ai.playerHostile=!p.dead && c.enabled;ai.update(dt);g.physics.step(dt);
    eng.update(real);
    const t=eng.framed;
    r.update(real,v.copy(h).setY(h.y+1),{lookX:0,lookY:0,zoom:0,moveHeading:p.moveHeading,speed:p.speed2d,
      aimTarget:t?.pos??null,aimHeight:t?t.height+(t.lift??0):0,meleeDuel:!!t,campFight:eng.travelling||!!t?.camp,
      openSide:eng.openSide,packThreat:eng.packThreat?.center(incoming),danger:eng.danger,flee:eng.flee,latch:!!i.moveX||!!i.moveY,distMul:ai.inCombat>2?1.12:1});
    cam.updateMatrixWorld();
    if(f>=0) {
      if(c.counterT>prev){perfect++;delay=0;}
      if(c.counterT>0)delay++;else delay=-1;
      // Reset at the staged approach. No step across the teleport counts.
      if(f>0) {
        const step=prevEye.distanceTo(cam.position);
        maxStep=Math.max(maxStep,step);
        maxTurn=Math.max(maxTurn,prevView.angleTo(cam.quaternion)*180/Math.PI);
        if(step>2)overTwo++;
      }
      prevView.copy(cam.quaternion);prevEye.copy(cam.position);
      v.copy(h).setY(h.y+1);
      const open=clearLine();
      v.project(cam);
      if(inView()){hero++;if(open)heroClear++;}
      if(t){t.center(v).project(cam);selected++;if(inView())shown++;}
      total++;
      for(const m of ai.list)if(m.alive && m.state==='windup'){
        m.center(v);
        const unobstructed=clearLine();
        v.project(cam);
        wind++;
        const framed=inView();
        let seq=last.get(m);
        if(!seq || seq.frame!==f-1) {
          seq={read:false,clear:false,frame:f};
          warnings.push(seq);
          last.set(m,seq);
          if(!framed)firstOutside++;
          else if(!unobstructed)firstBlocked++;
        }
        seq.frame=f;
        if(framed){
          seq.read=true; read++;
          if(unobstructed){seq.clear=true; clear++;}
        } else if(p.invuln<=0)outsideVulnerable++;
        if(m.stT===0){if(m.atk.type==='leap')leaps++;else bites++;}
      }
    }
    i.endFrame();
    if(attack)i.release('attack');
    if(roll)i.release('dodge');
  }
  c.strikeTarget=strike;
  if(spawns!==camp.slots.length)throw Error('Incomplete spawn at station '+index);
  console.log(JSON.stringify({stamp,index,style,n,width,kit,t:+(f*real).toFixed(2),spawns,kills:spawns-ai.list.filter((m:any)=>m.alive).length,
    lost:c.damageLog.reduce((s:number,d:any)=>s+d.amount,0),hp:st.d.hp,rolls,perfect,counterHits,hits,wind,read,clear,hero,heroClear,total,bites,leaps,
    warnings:warnings.length,neverInFrame:warnings.filter(w=>!w.read).length,
    neverClear:warnings.filter(w=>!w.clear).length,firstOutside,firstBlocked,outsideVulnerable,
    hz,reverse,night,selected,shown,maxTurn:+maxTurn.toFixed(3),maxStep:+maxStep.toFixed(3),overTwo}));
}
try {
  const directions=reverse ? [Math.PI,Math.PI+.5,Math.PI-.5,2,-2] : [0,.45,-.45,1.3,-1.3];
  const starts=sample || process.argv.includes('--wide') ? directions : directions.slice(0,2);
  const styles=sample ? [sample.split('-')[1]] : process.argv.includes('--idle') ? ['idle'] : ['mash','roll','counter'];
  let runs = 0;
  for(const [k,offset] of starts.entries())for(let ix=0;ix<camps.length;ix++)for(const style of styles) {
    const n = (reverse?211:11) + ix + 31*k;
    if (sample && sample !== n+'-'+style) continue;
    trial(ix,style,Math.PI/2+offset,n,!!(k%2)!==reverse?393:852);
    runs++;
  }
  if (!runs) throw Error('No such sample for this approach. Check the seed and --reverse.');
}finally{Math.random=random;await close();}
