// node --import tsx tools/v4/route.mts > /tmp/routes.jsonl
// Isolated navigation fixtures, not a playthrough. Seed each objective and door;
// no combat, jump, path hints, unstuck or rescue. Steer only at the live Guide's
// next diamond. Goal coordinates and interaction prompts are scoring oracles only.
// ROUTE_TURNS=1 adds a 2s diversion for each job. ROUTE_FOCUS=1 replays
// risky gate approaches from the audit. ROUTE_TRACE=1 keeps each second.
import { buildGame, close, load } from '../../tests/built-world';
import type { Destination } from '../../src/systems/navigation';

type Place = { x:number; z:number; y?:number };
const gap = (a:Place,b:Place) => Math.hypot(a.x-b.x,a.z-b.z);
const point = ({x,y,z}:Place) => [x,y,z].map(n => n == null ? null : +n.toFixed(2));
const print = (obj:unknown) => console.log(JSON.stringify(obj));
const fps = Number(process.env.ROUTE_FPS || 30), dt = 1/fps;
const speed = Number(process.env.ROUTE_TILT || 1);
let failures = 0;
try {
  const {game} = await buildGame();
  const g = game as any, pl = g.player, p = pl.pos, st = g.state, d = st.d;
  const { MAIN_QUESTS, QUEST_BY_ID } = await load<typeof import('../../src/data/quests')>('/src/data/quests.ts');
  const { ELITES } = await load('/src/data/enemies.ts');
  const { BEACONS, TITAN_YARD } = await load('/src/world/east.ts');
  const { navigation, pin } = await load<typeof import('../../src/systems/navigation')>('/src/systems/navigation.ts');
  const { Guide } = await load('/src/systems/guide.ts');
  const guide = g.systems.find((s:any)=>s instanceof Guide);
  const nav = navigation(game);
  pl.controllable = true;
  g.cameraRig.snap(0,.15);
  const forward = g.cameraRig.forward(p.clone());
  const npc = (id:string) => g.town.npcs.find((n:any)=>n.id===id);
  function walk(name:string, from:Place, reached:(goal:Destination)=>boolean, wrongTurn = false) {
    pl.teleport(from.x, from.y ?? g.terrain.h(from.x,from.z),from.z);
    g.physics.step(dt);
    nav.refresh!();
    const start = point(p), trace:any[] = [];
    let anchor = p.clone(), last = 0, result = 'timeout', frame = 0;
    for (;frame<fps*240;frame++) {
      g.time += dt; g.simTime += dt;
      // Populate real camp slots so the guide sees living mites.
      if(name.startsWith('q_welcome/')) g.mobs.manageCamps(dt);
      guide.update(dt,dt);
      const t = nav.trail;
      if (!t) { result = 'no marker'; break; }
      const {next,goal} = t;
      if(g.interior && next.y===undefined) { result='missing interior height'; break; }
      g.interact.update();
      if (reached(goal)) { result = 'near'; break; }
      if (gap(anchor,p)>1) { anchor.copy(p); last = frame; }
      if (frame-last>5*fps) { result = 'stall'; break; }
      if (frame%fps===0) {
        trace.push([frame/fps,point(p),next.label,point(next),+t.distance.toFixed(1)]);
        if (!process.env.ROUTE_TRACE && trace.length>7) trace.shift();
      }
      const turn = wrongTurn && frame>=fps*3 && frame<fps*5;
      const dx = turn ? 0 : next.x-p.x, dz = turn ? -1 : next.z-p.z;
      const mag = speed/Math.max(.01,Math.hypot(dx,dz));
      g.input.moveX = (-forward.z*dx+forward.x*dz)*mag;
      g.input.moveY = (forward.x*dx+forward.z*dz)*mag;
      pl.update(dt); g.physics.step(dt); g.input.endFrame();
    }
    const t = nav.trail;
    if(result!=='near') failures++;
    print({name,result,seconds:+(frame/fps).toFixed(2),start,end:point(p),goal:t?.goal.label,
      aim:t && point(t.goal),blocked:t?.blocked,prompt:g.interact.current?.id,
      trace:result==='near'&&!process.env.ROUTE_TRACE?undefined:trace});
    return {x:p.x,y:p.y,z:p.z};
  }
  function openDoors() {
    for(let j=0;j<5;j++) g.east.update(.5,.5);
    g.physics.step(dt);
  }
  // Resume a saved interior via its normal stage reset, with the same world
  // coordinates as enter(). Benches are scored after clearing their robots.
  g.interior='workings';
  for(const stage of [1,2,3]){
    st.setFlag('hw_stage',stage);
    g.workings.reset();
    walk('workings/reenter/'+stage,{x:128,y:150.15,z:95},()=>gap(p,{x:119.4,z:78.4})<1.5 && p.y<151);
    if(stage>1) walk('workings/resume-gallery/'+stage,{x:119.4,y:157.1,z:75},()=>p.z<33 && p.y>167);
    if(stage===1){
      walk('workings/gallery',{x:119.4,y:157.1,z:75},()=>p.z<70.3);
      for(const [i,z] of [67,58,49].entries()){
        const y=157+3.5*i;
        for(const x of [124,117.2]) walk('workings/stair/'+i+'/'+x,{x,y:y+.1,z:x===124?z:z+2},
          ()=>p.y>y+3.3 && p.z<z-5);
      }
    }
  }
  g.workings.shutdown();
  g.interior='locks';
  g.locks.reset();
  walk('locks/stairs',g.locks.startAt(0),()=>g.interact.current?.id?.startsWith('dl_'));
  g.locks.shutdown();
  g.interior='vault';
  g.vault.reset();
  g.vault.stage='combatWait';
  g.vault.setDoor(0,true,true);
  walk('vault/logic-door',{x:193.5,y:-69.8,z:38.5},()=>p.z<21.5);
  g.vault.stage='ascent';
  g.vault.setDoor(2,true,true);
  walk('vault/ascent-door',{x:212,y:-69.8,z:2},()=>p.z<-12);
  walk('vault/exam-door',{x:203.5,y:-53.8,z:-39.4},()=>p.z<-45.5);
  g.vault.shutdown();
  g.interior=null;
  // The direct line from the bench to town crosses the deck rail. Use
  // the live Guide to walk out, around both bends and through Range Gate.
  const { rockWalk } = await load<typeof import('../../src/world/west/rock')>('/src/world/west/rock.ts');
  const { deck, stations } = rockWalk();
  const yard = npc('quest1');
  const entry = stations[0];
  pin(game, {x:yard.x, z:yard.z, label:'Yardmaster Odell'});
  walk('rock/bench to yard', {x:deck.x+2, z:deck.z+1.755, y:deck.h+.05}, () => gap(p,yard)<2.4);
  walk('rock/bench rail', {x:-177.51, z:-197.81, y:deck.h+.03}, () => gap(p,yard)<2.4);
  walk('rock/descend rail', {x:-172.76, z:-190.85, y:34.74}, () => gap(p,entry)<1.5 && Math.abs(p.y-entry.h)<1);
  for (const i of [stations.length-1, Math.floor(stations.length/2)]) {
    const s = stations[i];
    walk('rock/descend/'+i, {x:s.x, y:s.h+.06, z:s.z}, () => gap(p,entry)<1.5 && Math.abs(p.y-entry.h)<1);
  }
  pin(game,{x:deck.x, z:deck.z, label:'Rock lookout'});
  walk('rock/ascend', {x:entry.x-1.6, y:entry.h+.2, z:entry.z+2.6}, () => gap(p,deck)<2.3 && Math.abs(p.y-deck.h)<1);
  pin(game,null);
  // West Gate: a detour past the stable lamp used to gain a full block
  // when the local search refreshed near the mouth of this alley.
  pin(game,{x:-194,z:-66,label:'Map pin'});
  for (const [x,z] of [[-102.31,8.49],[-96.64,10.49],[-96.64,11.1]]) {
    walk('west/alley/'+z,{x,z},()=>p.x < -105 && Math.abs(p.z)<4);
  }
  pin(game,null);
  // Test the pre-unlock map POI from the approach. Belt gates do not
  // describe this door, which lies inside a single belt.
  pin(game,{x:TITAN_YARD.x,z:TITAN_YARD.z,label:'Titan Works'});
  walk('titan/sealed',{x:38,z:-130},goal=>nav.trail?.blocked!=='' && goal.lock==='titan' &&
    gap(p,goal)<1.6 && gap(p,TITAN_YARD)>TITAN_YARD.side/2);
  pin(game,null);
  function arenaExit() {
    g.interior='arena'; g.arena.stage='done'; g.arena.exitRise=1; st.setFlag('titan_dead');
    walk('titan/exit',{x:80,y:-179.8,z:-140},()=>g.interact.current?.id==='arena_exit');
    g.interior=null;
  }
  if (process.env.ROUTE_INSIDE) {
    d.quests.q_titan={state:'active',prog:[1]};
    arenaExit();
  } else if (process.env.ROUTE_FOCUS) {
    for (const flag of ['g12','g23','g34']) st.setFlag('gate_'+flag);
    d.level=8;
    // Real cases at the elbow of the east quay. Check both a free
    // approach and recovery from pushing against the low corner.
    d.quests.q_prime={state:'active',prog:[0,0]};
    d.track = 'q_prime';
    openDoors();
    for (const [x,z] of [[90.12,145.72],[90.56,142.67],[85,131],[66,82]]) {
      walk('quay/'+x,{x,z},()=>p.x>121 && Math.abs(p.z-165)<5);
    }
    d.quests.q_prime.prog=[1,1];
    for(const [x,z] of [[125,165],[183.05,107.21],[174.93,-58.72]]) {
      walk('Ines/'+x,{x,z},goal=>gap(p,goal)<2.4);
    }
    d.quests.q_prime.state='done';
    d.level=14;
    st.setFlag('gate_g45');
    d.track = 'q_reliable';
    d.quests.q_reliable={state:'active',prog:[0,0]};
    openDoors();
    walk('service/wrong',npc('quest3'),()=>g.interact.current?.id==='shift_props',true);
    d.quests.q_reliable.prog=[1,1];
    walk('Rivet Row/return',{x:136.87,z:-163.97},goal=>gap(p,goal)<2.4);
  } else for (const id of MAIN_QUESTS) {
    const q = QUEST_BY_ID[id];
    d.level = q.level; d.track = id;
    const job = d.quests[id] = {state:'active',prog:q.objectives.map(()=>0)};
    if(id==='q_vault') st.setFlag('vault_open');
    if(id==='q_titan') st.setFlag('shift_road');
    openDoors();
    let from:Place = npc(q.giver);
    for (const [index,o] of q.objectives.entries()) {
      const key = o.on, [type,target] = key.split(':');
      const elite = ELITES.find((e:any)=>e.id===target);
      for(let j=0;j<o.n;j++){
        const name = [id,key,j].join('/');
        const done = (goal:Destination) => {
          if (target==='shift_trail') return gap(p,{x:22,z:1})<5.5;
          if (type==='flag') return g.interact.current?.id===(target==='gauntlet_clear'?'gauntlet_start':target);
          if (target==='beacon') return g.interact.current?.id==='beacon#'+BEACONS.findIndex((b:Place)=>gap(b,goal)<.1);
          if (target==='warden'||target==='titan') return g.interact.current?.id===(target==='warden'?'vault_portal':'boss_portal');
          return gap(p,goal)<(elite?5:9);
        };
        if(index===0 && j===0 && process.env.ROUTE_TURNS) walk(name+'/wrong',from,done,true);
        const end = walk(name,from,done);
        const goal = nav.trail?.goal;
        if(!goal) break;
        from = gap(end,goal)<6 ? end : {x:goal.x,z:goal.z};
        if(target==='warden') from={x:210,z:8};
        if(target==='titan') from={x:TITAN_YARD.x+15*Math.sin(TITAN_YARD.yaw),z:TITAN_YARD.z+15*Math.cos(TITAN_YARD.yaw)};
        if(target==='gauntlet_clear'){
          for (const [wave,x] of [[1,88],[3,62]]){
            g.east.gState='between'; g.east.gWave=wave;
            walk('gauntlet/cross/'+wave,{x,z:-197},goal=>gap(p,goal)<3);
          }
          g.east.gState='idle';
          from={x:36,z:-203};
        }
        if(target==='beacon'){
          const b = BEACONS.findIndex((b:Place)=>gap(b,goal)<.1);
          if(b<0) throw Error('Unexpected beacon');
          st.setFlag('beacon_'+b); g.east.beaconLit[b]=true;
        }
        if(type==='flag') st.setFlag(target);
        if(elite?.gate) { st.setFlag('gate_'+elite.gate); openDoors(); }
        job.prog[index]=j+1;
      }
    }
    if(id==='q_titan') arenaExit();
    walk(id+'/return',from,goal=>gap(p,goal)<2.4);
    job.state='done';
    if(id==='q_welcome') g.mobs.clear();
  }
  print({failures,fps,speed});
  if(failures) process.exitCode=1;
} finally { await close(); }
