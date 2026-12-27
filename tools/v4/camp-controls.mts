// node --import tsx tools/v4/camp-controls.mts [--wide] [--idle]
// Same level-one blade, 30 Hz inputs, unchanged starter inventory. Idle,
// basic attacks, an evasive roll, then the same roll with a follow-through.
// Visibility measures projected centres. Check HUD and occlusion in a render.
import { buildGame, close } from '../../tests/built-world';
const real=1/30, random=Math.random;
function seed(n:number){ Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296); }
seed(106);
Object.assign(globalThis,{innerWidth:852,innerHeight:393});
const {game,stamp}=await buildGame();
const g:any=game;
const {mobs:ai,combat:c,cameraRig:r,player:p,input:i,state:st,camera:cam,engage:eng}=g;
const camps=ai.camps.slice(0,5), h=p.pos, v=h.clone();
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
  eng.framed=null;eng.disengaged=eng.danger=eng.manual=false;
  eng.fleeT=eng.awayT=eng.hold=eng.travelT=eng.fightT=eng.calmT=eng.openSide=eng.sideTime=eng.flee=0;
  i.discardActions();i.moveX=i.moveY=0;i.endFrame();
  p.dead=p.rolling=false;p.stunT=p.rollCd=p.invuln=0;p.downT=-1;p.controllable=true;
  st.god=false;st.d.level=1;st.d.hp=st.maxHp;st.d.energy=st.maxEnergy;st.d.xp=0;
  g.env.hour=11;g.stopT=g.slowT=0;r.autoFollow=true;r.shakeScale=0;r.setAspect(width/height);
  const pos=(d:number)=>{
    const px=x-Math.sin(angle)*d,pz=z-Math.cos(angle)*d;
    p.teleport(px,g.terrain.h(px,pz)+.1,pz,angle);
    r.setStick(0,0);r.snap(angle-Math.PI,.18);
  };
  pos(18);
  let f=-54,lastRoll=-60,rolls=0,perfect=0,counterHits=0,hits=0;
  let wind=0,read=0,hero=0,total=0,leaps=0,bites=0,spawns=0,delay=-1;
  const strike=c.strikeTarget;
  c.strikeTarget=function(m:any,mult:number,o:any){
    const struck=strike.call(this,m,mult,o);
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
      const respond=style==='counter' && c.counterT>0 && delay>=3;
      roll=(style==='roll'||style==='counter') && danger && p.rollCd<=0 && f-lastRoll>20;
      if(roll){lastRoll=f;rolls++;}
      const walk=style!=='idle' && d>3.5;
      i.moveX=roll ? .90 : walk ? (-forward.z*dx+forward.x*dz)/d : 0;
      i.moveY=!roll && walk ? (forward.x*dx+forward.z*dz)/d : 0;
      attack=respond || style!=='idle' && f%6===0 && f-lastRoll>=24;
      if(attack)i.press('attack');
      if(roll)i.press('dodge');
    }
    const prev=c.counterT;
    r.setStick(i.moveX,i.moveY);
    const dt=real*(g.slowT>0?g.slowK:1);
    g.time+=real;g.simTime+=dt;g.stopT-=real;g.slowT-=real;
    p.update(dt);c.update(dt,real);ai.playerHostile=c.enabled;ai.update(dt);g.physics.step(dt);
    eng.update(dt);
    const t=eng.framed;
    r.update(real,v.copy(h).setY(h.y+1),{lookX:0,lookY:0,zoom:0,moveHeading:p.moveHeading,speed:p.speed2d,
      aimTarget:t?.pos??null,aimHeight:t?t.height+(t.lift??0):0,meleeDuel:!!t,campFight:eng.travelling||!!t?.camp,
      openSide:eng.openSide,danger:eng.danger,flee:eng.flee,latch:!!i.moveX||!!i.moveY,distMul:ai.inCombat>2?1.12:1});
    cam.updateMatrixWorld();
    if(f>=0) {
      if(c.counterT>prev){perfect++;delay=0;}
      if(c.counterT>0)delay++;else delay=-1;
      v.copy(h).setY(h.y+1).project(cam);
      if(inView())hero++;
      total++;
      for(const m of ai.list)if(m.alive && m.state==='windup'){
        m.center(v).project(cam);
        wind++;
        if(inView())read++;
        if(m.stT===0){if(m.atk.type==='leap')leaps++;else bites++;}
      }
    }
    i.endFrame();
    if(attack)i.release('attack');
    if(roll)i.release('dodge');
  }
  c.strikeTarget=strike;
  if(spawns!==camp.slots.length)throw Error('Incomplete spawn at station '+index);
  console.log(JSON.stringify({stamp,index,style,n,width,t:+(f*real).toFixed(2),spawns,kills:spawns-ai.list.filter((m:any)=>m.alive).length,
    lost:c.damageLog.reduce((s:number,d:any)=>s+d.amount,0),hp:st.d.hp,rolls,perfect,counterHits,hits,wind,read,hero,total,bites,leaps}));
}
try {
  const starts=process.argv.includes('--wide') ? [0,.45,-.45,1.3,-1.3] : [0,.45];
  const styles=process.argv.includes('--idle') ? ['idle'] : ['mash','roll','counter'];
  for(const [k,offset] of starts.entries())for(let ix=0;ix<camps.length;ix++)for(const style of styles)
    trial(ix,style,Math.PI/2+offset,11+ix+31*k,k%2?393:852);
}finally{Math.random=random;await close();}
