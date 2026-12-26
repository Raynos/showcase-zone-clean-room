// A reproducible run through the opening fights. Run with node --import tsx tools/v4/combat.mts.
// Same collision world, AI, equipment, rigs, moves and inputs as play.
// Screen framing and visible impact still need a rendered run.
import { buildGame, close } from '../../tests/built-world';

Object.assign(globalThis,{innerWidth:402,innerHeight:874});
const { game } = await buildGame();
const g = game as any, st = g.state, pl = g.player, ai = g.mobs, dt = 1/30;
const camps = ai.camps.slice(0,5), gate = ai.elites[0];
const random = Math.random;
const seed = (n:number) => { Math.random = () => ((n = (Math.imul(n,1664525) + 1013904223) >>> 0) / 4294967296); };
function frame(hit = false, skill = false, dodge = false) {
  const taps = [hit ? 'attack' : '',skill ? 'skill1' : '',dodge ? 'dodge' : ''].filter(Boolean);
  for (const b of taps) g.input.press(b);
  g.time += dt; g.simTime += dt; g.stopT -= dt;
  pl.update(dt); g.combat.update(dt,dt); ai.update(dt); g.physics.step(dt);
  g.input.endFrame();
  for (const b of taps) g.input.release(b);
}
function bout(camp:any,style:'stand'|'mash'|'answer',n:number) {
  seed(n);
  const elite = camp === gate, {x,z} = camp.def;
  ai.clear(); ai.attackers.clear(); ai.openingBeat = 0; ai.scanT = 0;
  ai.packSize = ai.playerStill = 0;
  ai.camps = elite ? [] : [camp]; ai.elites = elite ? [camp] : [];
  g.combat.resetForTest(); g.combat.damageLog.length = 0;
  g.input.moveX = g.input.moveY = 0;
  pl.dead = false; pl.invuln = 0; pl.controllable = true; pl.downT = -1;
  st.d.xp = 0; st.d.level = elite ? 3 : 1; st.d.energy = st.maxEnergy; st.d.hp = st.maxHp; st.god = false;
  g.combat.graceT = 0; g.env.hour = 11;
  g.cameraRig.snap(-Math.PI / 2,.12);
  pl.teleport(x-18,g.terrain.h(x-18,z),z,Math.PI/2);
  for (let i=0;i<54;i++) frame();
  pl.teleport(x,g.terrain.h(x,z+2),z+2,Math.PI);
  let t=0, wind=0, count=0, cycles=0, shield=false;
  for (;t < (elite ? 120 : 30)/dt && !pl.dead && st.d.hp > 0;t++) {
    const alive = ai.list.filter((m:any) => m.alive);
    const attacking = alive.filter((m:any) => m.state==='windup' || m.state==='active');
    if (!alive.length) break;
    if (elite && !gate.mob?.alive) break;
    if (elite && gate.mob.mech?.shielded && !shield) cycles++;
    shield = !!gate.mob?.mech?.shielded;
    wind = Math.max(wind,attacking.length); count = Math.max(count,alive.length);
    const answer = style==='answer';
    const dodge = answer && attacking.some((m:any) => m.state==='windup' && m.atk?.type!=='summon' && m.stT>m.atk.windup-.17);
    if (!elite && style==='mash') {
      // Walk up to the nearest surviving member, even when a crate blocks sight.
      const nearest = alive.sort((a:any,b:any) => a.pos.distanceToSquared(pl.pos)-b.pos.distanceToSquared(pl.pos))[0];
      const dx=nearest.pos.x-pl.pos.x,dz=nearest.pos.z-pl.pos.z,d=Math.hypot(dx,dz);
      const f=g.cameraRig.forward(pl.pos.clone());
      g.input.moveX=d>3.6 ? (-f.z*dx+f.x*dz)/d : 0;
      g.input.moveY=d>3.6 ? (f.x*dx+f.z*dz)/d : 0;
    }
    frame(style!=='stand' && t%6===0, answer && shield && t%5===0, dodge);
  }
  const lost=g.combat.damageLog.reduce((n:number,e:any) => n+e.amount,0);
  console.log({x,z,style,seconds:+(t*dt).toFixed(2),count,wind,cycles,hp:st.d.hp,max:st.maxHp,lost,
    alive:ai.list.filter((m:any)=>m.alive).length,enemyHp:elite ? gate.mob?.hp : undefined});
}
try {
  if (!process.argv.includes('--mash')) for (let i=0;i<5;i++) bout(camps[i],'stand',11+i);
  for (let i=0;i<5;i++) bout(camps[i],'mash',11+i);
  bout(gate,'answer',31);
  bout(gate,'mash',31);
} finally {Math.random=random; await close();}
