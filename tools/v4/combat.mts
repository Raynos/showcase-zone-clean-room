// A reproducible run through the opening fights. Run with node --import tsx tools/v4/combat.mts.
// To compare isolated starts, add --seeds=11,42,73 and optionally --json.
// Compare results on a fixed build. Changes to the world can change
// the initial conditions even with the same per-fight random seed.
// Same collision world, AI, equipment, rigs, moves and inputs as play.
// Screen framing and visible impact still need a rendered run.
import { buildGame, close } from '../../tests/built-world';
import { spawnSync } from 'node:child_process';

Object.assign(globalThis,{innerWidth:402,innerHeight:874});
const random = Math.random;
const seed = (n:number) => { Math.random = () => ((n = (Math.imul(n,1664525) + 1013904223) >>> 0) / 4294967296); };
const args = process.argv.slice(2);
const values = (args.find(s=>s.startsWith('--seeds='))?.slice(8) ?? '11').split(',');
if (values.some(v=>!/^\d+$/.test(v) || Number(v)>0xffffffff-20)) throw new Error('Expected --seeds=11,42,73');

// A new process per suite also resets shared module caches, object IDs
// and physics state. A listed seed must match running that seed alone.
if (values.length>1) {
  for (const value of values) {
    const child=spawnSync(process.execPath,[...process.execArgv,process.argv[1],
      ...args.filter(s=>!s.startsWith('--seeds=')),'--seeds='+value],{stdio:'inherit'});
    if (child.error) throw child.error;
    if (child.status!==0) throw new Error('Combat suite failed for seed '+value);
  }
} else try {
  const base=Number(values[0]);
  seed(106); // same world seed as camp-controls
  const { game, stamp } = await buildGame();
  const g = game as any, st = g.state, pl = g.player, ai = g.mobs, dt = 1/30;
  const camps = ai.camps.slice(0,5), gate = ai.elites[0];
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
    const row={stamp,seed:n,x,z,style,seconds:+(t*dt).toFixed(2),count,wind,cycles,hp:st.d.hp,max:st.maxHp,lost,
      alive:ai.list.filter((m:any)=>m.alive).length,enemyHp:elite ? gate.mob?.hp : undefined};
    console.log(args.includes('--json') ? JSON.stringify(row) : row);
  }
  if (!args.includes('--mash')) for (let i=0;i<5;i++) bout(camps[i],'stand',base+i);
  for (let i=0;i<5;i++) bout(camps[i],'mash',base+i);
  bout(gate,'answer',base+20);
  bout(gate,'mash',base+20);
} finally {Math.random=random; await close();}
