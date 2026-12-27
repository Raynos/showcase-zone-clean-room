import assert from 'node:assert/strict';
import test from 'node:test';
import { Mob, Mobs } from '../src/systems/mobs';
import { Relief } from '../src/systems/relief';
import { ENEMIES } from '../src/data/enemies';
import { SKILL_BY_ID } from '../src/data/weapons';
import { Loot } from '../src/systems/loot';
import { Color, Raycaster, Vector2, Vector3 } from 'three';
import { buildGame, close, load } from './built-world';
import { clearDrops, dropBetween, skirtDrop } from '../src/world/vista/drop-cover';
import { Statuses, applyStatus } from '../src/systems/status';
import { liveCurrent, reticle } from '../src/gfx/vfx/tells';
import { whirlwind } from '../src/gfx/vfx/recipes';
import { Trail, TRAIL_LOOKS } from '../src/gfx/vfx/ribbons';
import { SPEAR, SWORD } from '../src/data/moves';
import { stroke, strokeTime } from '../src/systems/strike-pose';
import { Engagement } from '../src/systems/engage';

test('the lens holds the joust through crossing larvae without stealing the attack target', () => {
  const boss = {alive:true,aggro:true,targetable:true,mech:{kind:'brood'},state:'windup',
    pos:new Vector3(0,0,12),radius:1,atk:{id:'joust',type:'charge',range:[4,26]}};
  const larva = {alive:true,aggro:true,targetable:true,summoner:boss,state:'windup',
    pos:new Vector3(-1,0,0),radius:.4,atk:{id:'bite',type:'melee',range:[0,2]}};
  const game:any = {player:{pos:new Vector3(),moveHeading:null},mobs:{list:[boss,larva],inCombat:2},
    combat:{target:larva,stance:'melee',busy:true},cameraRig:{fp:false,view:'third'}};
  const engagement = new Engagement(game);
  for (const state of ['windup','active','recover']) {
    boss.state=state;
    engagement.update(1/30);
    assert.equal(engagement.framed,boss);
    assert.equal(engagement.danger,true);
    assert.equal(game.combat.target,larva);
  }
  game.cameraRig.view='first'; game.cameraRig.fp=true;
  engagement.update(1/30);
  assert.equal(engagement.framed,null);
});

test('running through an ordinary camp keeps the route until a stop, attack or explicit selection', () => {
  const chosen={alive:true,aggro:true,camp:{},pos:new Vector3(-4,0,0),radius:1,state:'chase'};
  const flanker={...chosen,pos:new Vector3(1,0,0),state:'windup',atk:{type:'melee',range:[0,2]}};
  const game:any={player:{pos:new Vector3(),moveHeading:0,speed2d:5},input:{holdingMove:true},
    mobs:{list:[chosen,flanker],inCombat:2},combat:{target:chosen,stance:'melee',busy:false},
    terrain:{h:(_x:number,z:number)=>Math.max(0,z)*1.8},cameraRig:{fp:false,view:'third',autoFollow:true}};
  const eng=new Engagement(game);
  const tick=(n=1)=>{while(n-->0)eng.update(1/30)};
  tick(65);
  assert.equal(eng.framed,null);
  assert.equal(eng.travelling,true);
  game.player.moveHeading=null; game.input.holdingMove=false;
  tick(5);
  assert.equal(eng.framed,null,'a flinch is not an invitation to orbit');
  game.interact={current:{id:'shift_stack'}};
  tick(35);
  assert.equal(eng.framed,null,'inspect the seal without turning back to the pursuers');
  game.interact.current={id:'fq_b6_drop_cell2'};
  tick(35);
  assert.equal(eng.framed,null,'a field pickup also holds the arriving view');
  game.interact.current=null;
  tick(15);
  assert.equal(eng.framed,chosen);
  assert.equal(eng.openSide,-1,'look past the pack toward low ground');
  game.player.moveHeading=0;game.input.holdingMove=true;
  tick();
  assert.equal(eng.framed,null);
  game.interact.current={id:'shift_stack'};
  eng.chooseTarget(); tick(8);
  assert.equal(eng.framed,chosen,'a flank attack does not override a tap');
  assert.equal(eng.packThreat,flanker);
  assert.equal(game.combat.target,chosen);
  flanker.alive=false;
  assert.equal(eng.packThreat,null,'a defeated flanker cannot keep the camera');
  flanker.alive=true;
  game.cameraRig.steering=true; tick();
  assert.equal(eng.openSide,0,'manual look owns the camera');
  tick(72);
  assert.equal(eng.framed,null);
  game.combat.busy=true;tick();
  assert.equal(eng.framed,chosen);
});

test('a variable step cannot carry the held blade through the contact pose', () => {
  for (const set of [SWORD,SPEAR]) for (const move of [...set.light,set.heavy,set.breaker,set.sweep,set.entry,set.counter]) {
    const start = move.from ?? move.holdAt ?? 0;
    const at = stroke(move)?.time ?? move.hitAt;
    assert.equal(strokeTime(move,start,false),start);
    for (const hz of [20,30,60,120]) {
      const skip = 1 / hz / move.dur;
      assert.equal(strokeTime(move,move.hitAt+skip,true),at);
      assert.ok(strokeTime(move,move.hitAt-skip,false) < at);
      assert.ok(strokeTime(move,move.hitAt+skip,false) > at);
    }
    assert.equal(strokeTime(move,1,false),1);
  }
});

test('safe ground changes on the crossing frame, even when actions are queued', async () => {
  try {
    const { Combat } = await load('/src/systems/combat.ts');
    const pos = new Vector3(64,0,-14);
    const game = {player:{pos},interior:null as string|null};
    const c = Object.assign(Object.create(Combat.prototype),{game,enabledByMode:true});
    assert.equal(c.safeGround,true);
    assert.equal(c.enabled,false);
    assert.equal(c.strikeTarget({takeHit:()=>assert.fail('hit in the outpost')},1,{source:'melee'}),0);
    assert.equal(c.hurtPlayer(30,pos),false);
    pos.x = 26; pos.z = 14;
    assert.equal(c.enabled,true);
    c.enabled=false;
    pos.set(64,0,-14);
    game.interior='vault';
    assert.equal(c.safeGround,false);
    assert.equal(c.enabled,false,'leaving the outpost cannot re-enable a disabled mode');
  } finally { await close(); }
});

test('a fall records its height and actual health lost, with no extra damage on dismount', async () => {
  try {
    const { Combat } = await load('/src/systems/combat.ts');
    const game = {
      time:4,player:{pos:new Vector3(-120,13,42),mode:null as unknown},
      state:{maxHp:120,d:{hp:23},touch(){}},hud:{damage(){},log(){}},sfx(){},haptic(){},renderer:{post:{}},
    };
    const c=Object.assign(Object.create(Combat.prototype),{game,damageLog:[]});
    game.player.mode={};
    c.landHard(24);
    assert.equal(game.state.d.hp,23);
    game.player.mode=null;
    c.landHard(13);
    assert.equal(c.damageLog.length,0);
    c.landHard(24);
    assert.equal(game.state.d.hp,1);
    assert.equal(c.lastHurt.amount,22);
    assert.equal(c.lastHurt.x,-120);
    assert.match(c.lastHurt.by,/24 m/);
  } finally { await close(); }
});

test('already delivered chest visuals cannot pay again on collection or pool overflow', () => {
  let paid = 0;
  const pos = new Vector3();
  const game = {
    player:{pos}, fx:{pickup(){}}, sfx(){},
    state:{addItem(){ paid++; return 1; },addScrip(){ paid++; }},
  };
  const loot = Object.assign(Object.create(Loot.prototype),{game,orbs:[],meshes:new Map(),chime:0,chain:0});
  for (let i=0; i<20; i++) loot.showDelivery(pos,['cell','core'],.75);
  assert.ok(loot.orbs.length > 0);
  loot.update(.6);
  assert.equal(loot.orbs.length,0);
  assert.equal(paid,0);
  loot.item(pos,'core',1);
  loot.update(.6);
  assert.equal(paid,1,'loose salvage still pays on pickup');
});

test('both relief jacks require a separate action even against a lethal hit', () => {
  for (const max of [100,101,173414]) {
    const r = new Relief();
    assert.equal(r.release(1,'pylon'),false);
    assert.ok(r.minHp(1,max) / max >= .67);
    assert.equal(r.release(1,'fist'),true);
    assert.equal(r.release(1,'fist'),false);
    assert.ok(r.minHp(1,max) / max < .67);
    assert.ok(r.minHp(1,max) / max > .34);
    assert.ok(r.minHp(2,max) / max >= .34);
    assert.equal(r.release(2,'bell'),false);
    assert.equal(r.release(2,'pylon'),true);
    assert.ok(r.minHp(2,max) / max < .34);
    assert.ok(r.minHp(2,max) > 0);
    assert.equal(r.minHp(3,max),1);
    assert.equal(r.release(3,'vent'),false);
    assert.equal(r.release(3,'bell'),true);
    r.advance(5);
    assert.equal(r.release(3,'bell'),false);
    assert.equal(r.release(3,'vent'),false,'crew still crossing the arena');
    r.advance(1);
    assert.equal(r.release(3,'vent'),true);
    assert.equal(r.minHp(3,max),0);
    assert.equal(r.release(3,'vent'),false);
  }
});

test('a new Titan attempt forgets a failed transfer and released arms never sweep or track', () => {
  const failed = new Relief();
  failed.release(1,'fist');
  const fresh = new Relief();
  assert.equal(fresh.release(2,'pylon'),false);
  assert.equal(fresh.release(3,'bell'),false);
  for (const a of ENEMIES.titan.attacks) {
    assert.ok(['slam','rain','ring'].includes(a.type),a.id);
    if (a.id==='fist') assert.equal(a.maxPhase,1);
  }
});

test('direct and damage-over-time paths respect the same floor even on overkill', () => {
  const m = Object.assign(Object.create(Mob.prototype), {
    alive:true, state:'chase', kind:'titan', def:ENEMIES.titan, hp:67, maxHp:100,
    aggro:true, dmgTakenMul:1, run:{taken:1}, damageFloor:() => 67, mobs:{game:{}},
  });
  assert.equal(m.takeHit({dmg:1e9}),0);
  m.takeDot(1e9,0);
  assert.equal(m.hp,67);
});

test('camp alarms cannot jump to a neighbour or engage more than three in the first fields', () => {
  const camp:any = {def:{band:1},slots:[]};
  const make = () => ({alive:true,aggro:false,state:'idle',pos:{x:1,z:2},camp});
  const group = Array.from({length:6}, make);
  const neighbour = {...make(),camp:{def:{band:1}}};
  camp.slots = group.map(mob => ({mob}));
  group[0].aggro = true;
  const ai:any = Object.assign(Object.create(Mobs.prototype),{list:[...group,neighbour], attackers:new Set(),openingBeat:0});
  ai.alertNear(group[0]);
  ai.alertNear(group[1]);
  assert.equal(neighbour.aggro,false);
  assert.equal(group.filter(m=>m.aggro).length,3);
  ai.claim(group[0]);
  assert.equal(ai.canAttack(group[1]),false);
  ai.release(group[0]);
  assert.equal(ai.canAttack(group[1]),false,'a second wind-up waits a beat');
  ai.openingBeat=0;
  assert.equal(ai.canAttack(group[1]),true);
  camp.def.band=2;
  ai.claim(group[0]);
  assert.equal(ai.canAttack(group[1]),true);
  ai.claim(group[1]);
  assert.equal(ai.canAttack(group[2]),false);
});

test('a job shortens the retry after an early elite kill without duplicating pending spawns', () => {
  const e = {def:{id:'foreman',respawn:420},respawn:420,mob:null};
  const ai:any = Object.assign(Object.create(Mobs.prototype),{elites:[e]});
  assert.equal(ai.jobElite('foreman').respawn,4);
  e.respawn = 2;
  assert.equal(ai.jobElite('foreman').respawn,2);
  e.respawn = 9999;
  assert.equal(ai.jobElite('foreman').respawn,9999);
});

test('shift workers ignore passers-by until their hand-off and still retaliate against early attacks', () => {
  const flags = new Set<string>(), quests: Record<string, {state:string}> = {};
  const state = {flag:(id:string)=>flags.has(id),d:{quests}};
  for (const [id,flag] of [['slag_boss','shift_bypass'],['old_reliable','shift_props'],['foreman','']]) {
    const m = Object.assign(Object.create(Mob.prototype), {elite:{id},floor:null,mobs:{game:{state}},aggro:false});
    assert.equal(m.watchesRoad,false,id);
    m.aggro=true;
    assert.equal(m.watchesRoad,true,'a hit opens the fight');
    m.aggro=false;
    if (flag) flags.add(flag); else quests.q_foreman = {state:'active'};
    assert.equal(m.watchesRoad,true,id);
  }
});

test('a relieved gate stops chasing travellers but a challenge still starts a rematch', () => {
  for (const id of ['gatecrasher','big_pallet','plumb_prime','slag_boss','old_reliable','foreman']) {
    const flags = new Set(['shift_bypass','shift_props']);
    const state = {flag:(id:string)=>flags.has(id),d:{quests:{q_foreman:{state:'done'}}}};
    const m = Object.assign(Object.create(Mob.prototype), {elite:{id},floor:null,mobs:{game:{state}},aggro:false});
    assert.equal(m.watchesRoad,true,id);
    flags.add('shift_relieved_' + id);
    assert.equal(m.watchesRoad,false,id);
    m.aggro=true;
    assert.equal(m.watchesRoad,true,id);
  }
});

test('a rotated supply drop allows a natural path around either side without hiding the target', () => {
  const goal = new Vector3(45.2,-.13,0);
  for (const yaw of [0,.4,Math.PI/4,1.3,2*Math.atan2(.91178,.41068),3.12]) {
    const drops = [{x:42,y:-.217,z:0,yaw,col:true}];
    const p = new Vector3(38,-.1,0), dir = new Vector3(), vel = new Vector3();
    assert.ok(dropBetween(drops,goal,p,.58));
    for (let i=0; i<105 && p.distanceTo(goal)>1.3; i++) {
      if (!skirtDrop(drops,p,goal,.65,dir)) dir.copy(goal).sub(p).normalize();
      const prev = p.clone();
      p.addScaledVector(vel.lerp(dir,.28),.11);
      clearDrops(drops,p,.65);
      assert.ok(prev.distanceTo(p)<.125,'no teleport at a corner');
      assert.equal(clearDrops(drops,p.clone(),.65),false);
    }
    assert.ok(p.distanceTo(goal)<=1.3, String(yaw));
    assert.equal(dropBetween(drops,goal,p,.58),false);
    drops[0].col=false;
    assert.equal(dropBetween(drops,goal,new Vector3(38,-.1,0),.58),false,'the player can see through a removed drop');
  }
});

test('a wide chassis reaches a player backed against either side of a shored wall', () => {
  // The third survey post, where the last mite oscillated at the near corner.
  const b={x:71.942,z:22.592,y:-.68,yaw:-2.897,halfX:.66,halfZ:1.42,col:true};
  const cs=Math.cos(b.yaw),sn=Math.sin(b.yaw),wall=[b];
  const point=(x:number,z:number)=>new Vector3(b.x+x*cs+z*sn,-.45,b.z-x*sn+z*cs);
  for(const side of [-1,1]) for(const end of [-1,1]) for(const radius of [.47,.7,.84]) {
    const p=point(side*(b.halfX+radius+.1),end*(b.halfZ+radius+.19));
    const goal=point(-side*(b.halfX+.33),end*.89);
    const vel=new Vector3(),dir=new Vector3();
    assert.ok(dropBetween(wall,goal,p,.58));
    for(let i=0;i<68 && p.distanceTo(goal)>1.3;i++) {
      if(!skirtDrop(wall,p,goal,radius,dir)) dir.copy(goal).sub(p).normalize();
      p.addScaledVector(vel.lerp(dir,.28),.11);
      clearDrops(wall,p,radius);
      assert.equal(clearDrops(wall,p.clone(),radius),false);
    }
    assert.ok(p.distanceTo(goal)<=1.3,'round the corner instead of seeking the same one');
    assert.equal(dropBetween(wall,goal,p,.58),false);
  }
});

test('a cutting edge holds still through hit-stop and spinning wakes leave the first-person sightline clear', () => {
  const origin = new Vector3(), tip = new Vector3(1.2,1,-1);
  const trail = new Trail();
  trail.start(0xffc86c,TRAIL_LOOKS.sword);
  trail.feed(origin,tip,origin); trail.tick(1/30);
  tip.z=1;
  trail.feed(origin,tip,origin); trail.tick(1/30);
  trail.feed(origin,tip,origin);
  assert.equal(trail.count,2);
  trail.stop(); trail.tick(.3);
  assert.equal(trail.busy,false);
  let strips=0, samples=0;
  const fx:any = {eye:0,cam:new Vector3(5,1,7),time:1,strobe:1,thick:()=>.05,ribbons:{
    imBegin(){strips++;},
    imPoint(...v:number[]){assert.ok(v.every(Number.isFinite)); samples++;},
  }};
  whirlwind(fx,origin,tip,.4,0xffc86c,4.4);
  assert.equal(strips,3);
  assert.ok(samples<90,'the complete wake fits in the existing batch');
  fx.calm=true;
  whirlwind(fx,origin,tip,.4,0xffc86c,4.4);
  assert.equal(strips,4);
  fx.eye=1;
  whirlwind(fx,origin,tip,.4,0xffc86c,4.4);
  assert.equal(strips,4);
  liveCurrent(fx,origin,1,1.6,1);
  assert.equal(strips,6);
});

test('each wet shock arc connects the original robot to a distinct nearby recipient', () => {
  const beams:number[][]=[];
  const game = {env:{weather:'rain'},state:{perk:()=>0,events:{emit(){}}},sfx(){},
    fx:{emit(){},flash(){},beam(a:Vector3,b:Vector3){beams.push([a.x,b.x]);}}};
  const mobs:any = {game};
  mobs.list = [12,14,15,17,24].map(x=>({
    mobs,alive:true,targetable:true,pos:new Vector3(x,0,11),radius:.6,status:new Statuses(),floor:null,
    center(out:Vector3){return out.set(x,.55,11);},interrupt(){},takeDot(){},
  }));
  applyStatus(mobs.list[0],'shock',8);
  assert.deepEqual(beams,[[12,14],[12,15],[12,17]]);
  assert.equal(mobs.list[4].status.t.shock,0);
});

test('a close camera keeps the incoming lock inside 128 pixels while it closes', () => {
  const samples:number[]=[];
  const fx:any={time:.5,strobe:1,thick:(_:Vector3,px:number)=>px*.003,
    spot:(_:Vector3,opt:any)=>samples.push(opt.size/.003)};
  for(const k of [0,.5,1]) reticle(fx,new Vector3(),0xff4d3a,k);
  assert.ok(samples[0]<=128 && samples[0]>samples[1] && samples[1]>samples[2]);
  assert.ok(samples[2]>=30);
});

test('combat in the built world', async t => {
  const random = Math.random;
  Object.assign(globalThis,{innerWidth:852,innerHeight:393});
  try {
    const g:any = (await buildGame()).game;
    let seed = 311;
    Math.random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const ai = g.mobs, dt = 1/30;
    ai.clear(); ai.camps=[]; ai.elites=[]; ai.spawnQueue=[]; ai.attackers.clear();
    g.state.god = true;
    await t.test('the road mite clears the landed drop after a push and reacquires from the same side', () => {
      g.player.teleport(45,g.terrain.h(45,0),0,-Math.PI/2);
      const id = g.cratefall.placeLanded(42,0,160);
      const crate = g.cratefall.cover.find((b:any)=>b.id===id);
      assert.ok(crate?.col);
      const yaw = crate.yaw = 2*Math.atan2(.91178,.41068);
      g.physics.remove(crate.col);
      crate.col = g.physics.addBox(42,.733,0,1.15,1.15,1.15,yaw);
      g.physics.step(dt);
      const m = ai.spawn('mite',{level:1,x:40.785,z:-.316,aggro:true});
      m.state = 'chase'; m.gcd = 5;
      g.combat.target = m;
      const hp = m.hp;
      assert.equal(g.combat.strikeTarget(m,1,{source:'melee'}),0);
      assert.equal(m.hp,hp);
      let visible = false;
      for(let i=0;i<120;i++) {
        g.time += dt; g.simTime += dt;
        g.combat.update(dt,dt); ai.update(dt); g.physics.step(dt);
        const dx = m.pos.x-42, dz = m.pos.z;
        const x = Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));
        const z = Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw));
        assert.ok(Math.hypot(Math.max(0,x-1.15),Math.max(0,z-1.15)) >= m.radius-.001,'chassis clears the box at frame '+i);
        if (i === 0) assert.equal(g.combat.target,null);
        if (g.combat.target===m && m.pos.x>42) { visible=true; break; }
      }
      assert.ok(visible,'the robot leaves cover and can be targeted again');
    });
    await t.test('a flanking Gatecrasher follows the west wall without climbing out of frame', () => {
      ai.clear();
      const m=ai.spawn('mite',{level:3,x:57.9,z:75.6,aggro:true,scale:2.1});
      const start=m.pos.clone();
      for(let i=0;i<42;i++) {
        m.stepGround(-.1,.04);
        m.pos.y=g.terrain.h(m.pos.x,m.pos.z);
        assert.ok(m.pos.y<start.y+1.5,'a ground step cannot scale the quarry face');
      }
      assert.ok(Math.abs(m.pos.z-start.z)>.4,'the wall allows motion along the contour');
      const along=m.pos.x;
      m.stepGround(.5,0);
      assert.ok(m.pos.x>along+.45,'downhill movement remains free');
    });
    await t.test('a bad Docks spawn roll places the whole patrol on the playable side of the bank', () => {
      const camp=new Mobs(g).camps.find(c=>c.def.x===28&&c.def.z===226)!;
      const rng=Math.random;
      ai.clear();ai.camps=[camp];ai.scanT=0;
      g.player.teleport(99,g.terrain.h(99,204),204,0);
      // Roll near the top edge of this camp on all four posts. Retrying
      // random positions alone can leave a home up the vertical face.
      try {
        for(const s of camp.slots){
          let count=0;
          Math.random=()=>count++===0?.25:.96;
          ai.manageCamps(.03);
          const m=s.mob!;
          assert.ok(m,'queued spawn runs once');
          assert.ok(g.terrain.reachable(m.home.x,m.home.z));
          assert.ok(g.terrain.slope(m.home.x,m.home.z)<=.085);
          for(let i=0;i<70;i++) {
            m.stepGround(0,.1);m.pos.y=g.terrain.h(m.pos.x,m.pos.z);
            assert.ok(g.terrain.slope(m.pos.x,m.pos.z)<.21);
          }
        }
      } finally { Math.random=rng;ai.clear();ai.camps=[];ai.spawnQueue=[]; }
    });
    await t.test('a held thumb survives a pack changing sides and a manual swipe still turns immediately', () => {
      const r=g.cameraRig, cam=g.camera;
      const focus=new Vector3(31,g.terrain.h(31,-17)+1,-17);
      const target=focus.clone().add(new Vector3(2,-1,-4));
      const opts={lookX:0,lookY:0,zoom:0,speed:3,moveHeading:Math.PI,
        aimTarget:target,aimHeight:.8,campFight:true,meleeDuel:true,latch:true,danger:true};
      const aspect=cam.aspect;
      try {
        r.setAspect(375/812);
        r.snap(0,.22);
        const prior=cam.quaternion.clone();
        for(let i=0;i<62;i++) {
          if(i===16) target.set(focus.x-3,focus.y-1,focus.z+1.1);
          if(i===41) target.set(focus.x+2,focus.y-1,focus.z-3);
          r.setStick(0,.86);
          assert.ok(Math.abs(r.moveYaw)<.001,'held heading frame '+i);
          const yaw=r.yaw;
          r.update(dt,focus,opts);
          assert.ok(Math.abs(r.yaw-yaw)<=2*dt,'capped orbit frame '+i);
          if(i)assert.ok(prior.angleTo(cam.quaternion)<2.7*dt,'final lens frame '+i);
          prior.copy(cam.quaternion);
        }
        const yaw=r.yaw;
        r.update(dt,focus,{...opts,lookX:.31});
        assert.ok(Math.abs(r.yaw-yaw-.31)<.001,'no rate limit for player look');
      } finally {r.setStick(0,0);r.setAspect(aspect);r.snap(0);}
    });
    await t.test('the west gatehouse and the back of the stable keep the held direction and clear the timber', () => {
      const {input:i,camera:cam,player:p,cameraRig:rig}=g;
      const prev=cam.quaternion.clone(),saved=cam.clone(),focus=new Vector3(),at=new Vector3();
      const start=p.pos.clone(),yaw=p.yaw;
      try {
        p.controllable=true;
        const cases=[
          [-102.31,8.49,1.86,-40],[-96.64,10.49,1.57,0],
          // The western timber wall narrows at z26 and z32. Crossing
          // its trim used to cut a 4m sightline to almost zero for a frame.
          [-101.64,22.2,2.7,76],[-101.64,29,2.45,66],
          [-101.64,29,1.83,60],[-101.64,38.1,0,76],
        ];
        for(const aspect of [852/393,393/852])for(const [x,z,bearing,walk] of cases) {
          const r=g.cameraRig=new rig.constructor(cam,g.physics);
          r.occ=g.chunks.camOcc;r.setAspect(aspect);r.snap(bearing);
          p.teleport(x,.05,z);g.physics.step(dt);
          for(let f=0;f<90;f++){
            const moving=f<Math.abs(walk);
            i.moveX=0;i.moveY=moving?Math.sign(walk):0;
            r.setStick(0,i.moveY);prev.copy(cam.quaternion);
            p.update(dt);g.physics.step(dt);i.endFrame();
            focus.copy(p.pos);focus.y++;
            r.update(dt,focus,{lookX:0,lookY:0,zoom:0,moveHeading:p.moveHeading,speed:p.speed2d,latch:moving});
            if(moving) assert.ok(Math.abs(r.moveYaw-bearing)<.001,'a held direction never turns with the wall');
            assert.ok(cam.position.distanceTo(focus)>1.65);
            assert.ok(cam.getWorldDirection(at).y>-.82,'the clear side of the stable leaves room for a shallow shot');
            if(f)assert.ok(prev.angleTo(cam.quaternion)<3.16*dt,'stable turn at '+aspect+' frame '+f);
          }
          if(walk<0)assert.ok(p.pos.x>-97,'backing out clears the gatehouse wall');
          if(walk>0)assert.ok(Math.abs(p.pos.z-z)>3,'advance through the gap');
        }
      } finally {
        i.moveX=i.moveY=0;i.endFrame();g.cameraRig=rig;cam.copy(saved);
        p.teleport(start.x,start.y,start.z,yaw);g.physics.step(dt);
      }
    });
    await t.test('a counter beside the Tallyline road derrick holds both fighters without a cut to overhead', () => {
      const camera=g.camera, saved=camera.clone(), rig=g.cameraRig;
      const focus=new Vector3(), target=new Vector3(), ray=new Vector3(), up=new Vector3(0,1,0);
      const prev=camera.quaternion.clone();
      const visible=(point:Vector3)=>{
        ray.subVectors(point,camera.position);
        const length=ray.length(), ndc=point.clone().project(camera);
        ray.normalize();
        return length>1.8 && Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z))<1 &&
          !g.physics.raycast(camera.position,ray,length-.1) && g.chunks.camOcc.wall(camera.position,ray,length-.1)===null;
      };
      try {
        g.physics.step(dt);
        for(const aspect of [852/393,393/852]){
          const r=new rig.constructor(camera,g.physics);
          r.occ=g.chunks.camOcc;r.setAspect(aspect);r.snap(-Math.PI/2,.19);
          for(let i=0;i<94;i++) {
            // Enter from the road, roll along the drum's actual stone
            // footing, settle for the bite and then lunge out to answer.
            const u=Math.min(1,i/31),v=Math.min(1,Math.max(0,(i-40)/9));
            const dx=.4+1.7*u+1.5*v, dz=-2.72+.97*u+.5*v;
            const clearance=Math.max(1,2.74/Math.hypot(dx,dz));
            const x=15.6+dx*clearance,z=15.6+dz*clearance;
            focus.set(x,g.terrain.h(x,z)+1,z);
            target.set(20.2,g.terrain.h(20.2,13.15),13.15);
            prev.copy(camera.quaternion);
            r.update(dt,focus,{lookX:0,lookY:0,zoom:0,speed:0,moveHeading:null,
              aimTarget:target,aimHeight:.84,meleeDuel:true,danger:i>18&&i<70,campFight:true,distMul:1.12});
            const label='aspect '+aspect+' frame '+i;
            assert.ok(visible(focus) && visible(target.addScaledVector(up,.47)),label+' occluded');
            assert.ok(camera.getWorldDirection(ray).y>-.82,label+' overhead');
            if(i) assert.ok(prev.angleTo(camera.quaternion)<=2.6*dt,label+' automatic turn');
          }
        }
      } finally {camera.copy(saved);}
    });
    await t.test('a second wind-up shares the portrait shot without changing selection or manual look', () => {
      const up=new Vector3(0,1,0);
      const focus=new Vector3(31,g.terrain.h(31,-17)+1,-17);
      const target=focus.clone().add(new Vector3(0,-1,-2.8));
      const flank=focus.clone().add(new Vector3(-2.95,-.5,-.6));
      function view(warn:boolean,follow:boolean,held:boolean) {
        const cam=g.camera.clone(),r=new g.cameraRig.constructor(cam,g.physics);
        r.occ=g.chunks.camOcc;r.combatFollow=follow;r.setAspect(393/852);r.snap(0,.18);
        for(let i=0;i<85;i++) {
          r.update(dt,focus,{lookX:0,lookY:0,zoom:0,moveHeading:null,speed:0,
            aimTarget:target,aimHeight:.9,meleeDuel:true,campFight:true,distMul:1.12,
            lookHeld:held,danger:i>=60,packThreat:i>=60 && warn?flank:null});
          cam.updateMatrixWorld();
        }
        return {cam,yaw:r.yaw};
      }
      const before=view(false,true,false),during=view(true,true,false);
      assert.ok(flank.clone().project(before.cam).x < -1,'a threat beyond the left edge');
      assert.ok(Math.abs(flank.clone().project(during.cam).x)<.8,'warning moves inside the frame');
      assert.ok(Math.abs(focus.clone().project(during.cam).x)<.7);
      assert.ok(Math.abs(target.clone().addScaledVector(up,.5).project(during.cam).x)<.7);
      assert.equal(before.yaw,during.yaw,'movement keeps its bearing');
      for(const [follow,held] of [[false,false],[true,true]]) {
        const plain=view(false,follow,held),warn=view(true,follow,held);
        assert.deepEqual(warn.cam.matrixWorld.elements,plain.cam.matrixWorld.elements);
      }
    });
    await t.test('the first roadside cases leave the gate-side bite visible through a roll', async () => {
      const { RAY_WORLD } = await load('/src/core/physics.ts');
      // Approaching from the road and rolling back towards the gate. At
      // both ends of the bite the attacking mite used to be inside a case.
      for (const [x,z,mx,mz,cx,cy,cz] of [
        [25.076,8.441,25.050,6.436,28.998,4.945,11.620],
        [23.319,9.196,24.966,6.150,26.072,5.037,13.282],
      ]) {
        const bite = new Vector3(mx,g.terrain.h(mx,mz)+.43,mz);
        for (const from of [new Vector3(x,g.terrain.h(x,z)+1,z),new Vector3(cx,cy,cz)]) {
          const aim = bite.clone().sub(from);
          const range = aim.length();
          assert.ok(!g.physics.raycast(from,aim.normalize(),range,RAY_WORLD), 'clear to the attacking mite');
        }
      }
    });
    await t.test('rolling past the roadside freight and changing targets at the survey trench keep the horizon steady', () => {
      const lines=[
        {aspect:393/852,yaw:.87,keys:[
          [25.33,15.34,21.47,11.30],[22.97,12.86,21.5,11.26],[23.16,11.11,23.26,13.19],
          [24.37,9.01,23.32,13.26],[25.47,6.98,23.32,13.26],[23.91,10.94,23.09,12.7],
          [23.60,11.57,23.03,12.7],[20.93,11.11,23.01,12.74],[18.05,10.62,23.01,12.75],
        ]},
        {aspect:852/393,yaw:-2.88,keys:[
          [47.42,-33.9,47.52,-32.11],[47.5,-33.05,47.55,-31.44],[47.57,-32.1,47.56,-30.62],
          [47.6,-32,47.56,-30.47],[47.6,-32,48.78,-34.91],[48.23,-33.53,48.45,-35],
          [48.26,-33.58,48.49,-35.37],
        ]},
      ];
      g.physics.step(dt);
      for(const {aspect,yaw,keys} of lines) {
        const cam=g.camera.clone(),r=new g.cameraRig.constructor(cam,g.physics);
        r.occ=g.chunks.camOcc;r.setAspect(aspect);r.snap(yaw,.18);
        const prev=cam.quaternion.clone(),focus=new Vector3(),target=new Vector3();
        for(let i=0;i<12*(keys.length-1);i++) {
          const j=Math.floor(i/12);
          const [x,z,tx,tz]=keys[j].map((v,k)=>v+(keys[j+1][k]-v)*(i%12)/12);
          focus.set(x,g.terrain.h(x,z)+1,z);target.set(tx,g.terrain.h(tx,tz),tz);
          prev.copy(cam.quaternion);
          r.update(dt,focus,{lookX:0,lookY:0,zoom:0,speed:0,moveHeading:null,
            aimTarget:target,aimHeight:.84,meleeDuel:true,campFight:true,danger:true,distMul:1.12});
          const at=aspect+' frame '+i;
          if(i)assert.ok(prev.angleTo(cam.quaternion)<3.2*dt,'automatic turn '+at);
          const point=focus.clone().project(cam);
          assert.ok(Math.abs(point.x)<.96 && Math.abs(point.y)<.96 && point.z<1,'Rook in shot '+at);
        }
      }
    });
    await t.test('the three survey cribs have two walkable ends and no mite can hide in a shored bank', async () => {
      const { FIELD_QUESTS } = await load('/src/data/quests-field.ts');
      const scan=FIELD_QUESTS.find((q:any)=>q.id==='b1_holes').steps[0];
      const {player:p,input:i,combat:c,cameraRig:r}=g;
      const start=p.pos.clone(), savedYaw=p.yaw, savedSeed=seed;
      assert.equal(ai.cribs.length,scan.pts.length*2);
      const walk=(x:number,z:number,heading:number,frames:number)=>{
        p.teleport(x,g.terrain.h(x,z)+.05,z,heading);
        r.snap(heading-Math.PI,.13);
        for(let f=0;f<frames;f++){
          i.moveX=0;i.moveY=1;r.setStick(0,1);
          p.update(dt);g.physics.step(dt);i.endFrame();
        }
      };
      try {
        ai.clear();c.resetForTest();p.controllable=true;
        for(const [j,[x,z]] of scan.pts.entries()) {
          const [sx,sz]=scan.lookouts[j];
          const yaw=Math.atan2(sx-x,sz-z),cs=Math.cos(yaw),sn=Math.sin(yaw);
          for (const side of [-1,1]) {
            walk(x-side*sn*3,z-side*cs*3,yaw+(side<0?Math.PI:0),35);
            assert.ok(side*((p.pos.x-x)*sn+(p.pos.z-z)*cs)>2.5,'walk the full bore at '+j+' from '+side);
          }
          i.moveX=i.moveY=0;r.setStick(0,0);
          // A retreating mite behind the retaining timbers should come
          // round an end before either combatant can land another hit.
          for (const side of [-1,1]) {
            ai.clear();c.resetForTest();
            p.teleport(x,g.terrain.h(x,z)+.04,z,yaw+side*Math.PI/2);
            r.snap(p.yaw-Math.PI,.1);g.physics.step(dt);
            const m=ai.spawn('mite',{level:2,x:x+side*cs*4,z:z-side*sn*4,aggro:true});
            m.state='chase';m.gcd=0;c.target=m;
            assert.equal(c.strikeTarget(m,1,{source:'melee'}),0);
            let close=false;
            for (let f=0;f<120;f++) {
              g.time+=dt;g.simTime+=dt;c.update(dt,dt);ai.update(dt);g.physics.step(dt);
              if (!f) assert.equal(c.target,null,'no lock through a retaining wall');
              for (const b of ai.cribs) {
                const dx=m.pos.x-b.x,dz=m.pos.z-b.z;
                const u=Math.abs(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw))-b.halfX;
                const v=Math.abs(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))-b.halfZ;
                assert.ok(Math.hypot(Math.max(0,u),Math.max(0,v))>=m.radius-.001,'clear of shoring');
              }
              if (m.pos.distanceTo(p.pos)<3 && !ai.covered(p.pos,m.pos,m.height*.55) && m.sees()) {close=true;break;}
            }
            assert.ok(close,'reach the open end of crib '+j+' from side '+side);
          }
        }
        // The exact uphill seam in the third opening stalled a pursuit.
        walk(75.14,23.22,Math.PI,20);
        assert.ok(p.pos.z<20.5,'walk north through the uphill seam');
      } finally {
        ai.clear();c.resetForTest();seed=savedSeed;
        i.moveX=i.moveY=0;r.setStick(0,0);i.endFrame();
        p.teleport(start.x,start.y,start.z,savedYaw);g.physics.step(dt);
      }
    });
    await t.test('Count the Holes swaps from a sword at all three safe lookouts and returns to the giver', async () => {
      const { FieldRunner } = await load('/src/systems/objectives/runner.ts');
      const { QUEST_BY_ID } = await load('/src/data/quests.ts');
      const { FIELD_QUESTS } = await load('/src/data/quests-field.ts');
      const field = g.systems.find((s:any)=>s instanceof FieldRunner);
      const id='b1_holes', quest=QUEST_BY_ID[id], scan=FIELD_QUESTS.find((q:any)=>q.id===id).steps[0];
      const st=g.state, c=g.combat, pl=g.player, inp=g.input;
      ai.clear(); c.resetForTest();
      st.d.level=2; st.d.active=0;
      st.giveWeapon('trainer_bow'); st.equip('trainer_bow',1);
      st.d.settings.view='third'; st.d.settings.adsMode='hold';
      assert.ok(g.quests.accept(id));
      const tick = (n=1) => {
        for (let i=0;i<n;i++) {
          g.time+=dt; g.simTime+=dt;
          c.update(dt,dt);
          g.view.sync();
          field.update(dt);
          inp.endFrame();
        }
      };
      for(const [i,[sx,sz]] of scan.lookouts.entries()) {
        const [x,z]=scan.pts[i];
        pl.teleport(sx,g.terrain.h(sx,sz),sz,Math.atan2(x-sx,z-sz));
        g.camera.position.copy(pl.pos); g.camera.position.y+=1.6;
        g.camera.lookAt(x,g.terrain.h(x,z)+.9,z); g.camera.updateMatrixWorld(true);
        tick(38);
        assert.equal(c.kind,'sword');
        assert.equal(c.safeGround,true,'lookout '+(i+1));
        assert.equal(c.enabled,false);
        assert.equal(g.quests.progress(quest)[0],i,'looking in third person earns no credit');
        inp.press('swap'); tick(); inp.release('swap'); tick(3);
        assert.equal(c.kind,'bow');
        assert.equal(g.cameraRig.view,'first');
        inp.press('aim'); inp.press('attack'); tick(12);
        assert.equal(c.shooter.ads,true);
        assert.equal(c.shooter.drawing,false,'surveying cannot fire in the outpost');
        assert.equal(g.quests.progress(quest)[0],i,'a glance is too short');
        tick(28);
        assert.equal(g.quests.progress(quest)[0],i+1,'clear view through the actual station '+(i+1));
        inp.release('attack'); inp.release('aim'); tick();
        inp.press('swap'); tick(); inp.release('swap'); tick(3);
        assert.equal(c.kind,'sword');
        assert.equal(g.cameraRig.view,'third');
      }
      assert.equal(g.quests.status(id),'ready');
      const giver=g.interact.list.find((p:any)=>p.id==='npc_'+quest.giver);
      assert.ok(giver);
      pl.teleport(giver.pos.x,giver.pos.y,giver.pos.z,0);
      g.quests.turnIn(id);
      assert.equal(g.quests.status(id),'done');
    });
    await t.test('the actual sword and pike meet the shell on a 50 ms contact frame', () => {
      const pl = g.player, c = g.combat, fx = g.fx, oldImpact = fx.impact;
      const p = new Vector3(31,g.terrain.h(31,-17),-17);
      pl.pos.copy(p); pl.root.position.copy(p); pl.root.rotation.set(0,0,0);
      pl.yaw = 0;
      g.state.d.level = 12;
      let contact:Vector3|null = null;
      fx.impact = (v:Vector3)=>{contact=v.clone();};
      try {
        for(const [id,set] of [['shop_blade',SWORD],['rebar_pike',SPEAR]] as const) {
          g.state.giveWeapon(id);
          g.state.equip(id,g.state.d.active);
          const wm = pl.weaponModel;
          pl.pose.drawn=true; pl.pose.weapon=g.state.weapon.kind; pl.pose.action=null;
          pl.rig.update(.2,pl.pose);
          for(const kind of ['mite','pallet']) for(const move of set.light) {
            ai.clear(); c.resetForTest(); g.stopT=0;
            const m=ai.spawn(kind,{level:12,x:p.x,z:p.z+1,floor:p.y,aggro:true});
            m.state='chase'; m.yaw=Math.PI; m.gcd=1;
            m.pos.z=p.z+m.radius+stroke(move)!.gap;
            m.update(dt);
            m.rig.root.updateMatrixWorld(true);
            c.target=m; c.startSwing(move);
            pl.pose.action=move.anim; pl.pose.actionT=move.hitAt-.1;
            pl.rig.update(.2,pl.pose);
            c.swingT=move.hitAt-.001;
            contact=null;
            c.updateMelee(.05,true);
            const what=kind+' / '+move.anim;
            assert.ok(contact,what);
            assert.equal(pl.actionT,stroke(move)!.time,what);
            const a=wm.base.getWorldPosition(new Vector3()), tip=wm.tip.getWorldPosition(new Vector3());
            if(id==='rebar_pike') a.lerp(tip,-2.55);
            const axis=tip.sub(a), toHit=new Vector3().subVectors(contact,a);
            const dist=a.addScaledVector(axis,Math.max(0,Math.min(1,toHit.dot(axis)/axis.lengthSq()))).distanceTo(contact);
            assert.ok(dist<.27,what+' edge to impact '+dist.toFixed(3)+' m');
            c.updateMelee(.01,true);
            assert.equal(pl.actionT,stroke(move)!.time,what+' stays planted through the hit');
          }
        }
      } finally { fx.impact=oldImpact; c.resetForTest(); ai.clear(); g.stopT=0; }
    });
    await t.test('the Foreman keeps his reinforcements and sends nearby unprovoked shifts home', () => {
      ai.clear();
      const ward = new Mobs(g);
      const slot = ward.elites.find(e=>e.def.id==='foreman')!;
      const camp = ward.camps.find(c=>c.def.x===98 && c.def.z===-136)!;
      ai.elites = [slot];
      ai.camps = [camp];
      ai.scanT = 2;
      g.player.teleport(92,g.terrain.h(92,-133),-133,0);
      const boss = slot.mob = ai.spawn('foreman',{level:18,x:78,z:-118,aggro:true,elite:slot.def});
      const guard = ai.spawn('riveter',{level:17,x:88,z:-128,aggro:true});
      guard.summoner = boss;
      const patrol = camp.slots.map((s,i)=>s.mob=ai.spawn('sentry',{level:16,x:97+i,z:-136,camp,aggro:i===0}));
      for (const m of ai.list) { m.state = 'chase'; m.gcd = 5; }
      patrol[1].state = patrol[2].state = 'idle';
      ai.update(dt);
      assert.equal(ai.namedFight,true);
      assert.equal(boss.aggro,true);
      assert.equal(guard.aggro,true);
      assert.ok(patrol.every(m=>!m.aggro));
      patrol[0].state='idle';
      assert.ok(g.combat.strikeTarget(patrol[1],1,{source:'melee'})>0);
      ai.update(dt);
      assert.deepEqual(patrol.map(m=>m.aggro),[false,true,false],'only the robot struck retaliates');
      g.player.teleport(116,g.terrain.h(116,-133),-133,0);
      ai.update(dt);
      assert.equal(ai.namedFight,false,'a distant tag cannot suppress the next camp');
    });
    await t.test('each daylight gate has a working counter to the mechanic shown on its bar', async () => {
      const { readMech, hasInlineCounter } = await load('/src/ui/mechRead.ts');
      const defs = new Mobs(g).elites.map(e=>e.def);
      const meet = (id:string) => {
        ai.clear();
        const def=defs.find(d=>d.id===id)!;
        const m=ai.spawn(def.kind,{...def,elite:def,aggro:true,noLoot:true});
        m.state='chase'; m.yaw=0;
        g.player.teleport(def.x,g.terrain.h(def.x,def.z+3),def.z+3,Math.PI);
        return m;
      };
      const blow={dmg:20,crit:false,dirX:0,dirZ:-1,knock:0,heavy:false,source:'melee',color:0xffcb69};
      const gate=meet('gatecrasher');
      const brood=[0,1].map(i=>ai.spawn('mite',{level:1,x:65+i,z:72,aggro:true,noLoot:true}));
      for(const m of brood) m.summoner=gate;
      gate.pose.broodPacked=0;
      assert.match(readMech(g,gate).word,/2 larvae/);
      assert.equal(readMech(g,gate).action,undefined,'larvae still emerging cannot take a hit');
      for(const m of brood) m.state='chase';
      const scene={...g,camera:g.camera.clone(),hud:{touchUi:false}};
      scene.camera.position.copy(g.player.pos);scene.camera.position.y+=2;
      scene.camera.lookAt(brood[0].pos);scene.camera.updateMatrixWorld();
      g.state.d.energy=g.state.maxEnergy;
      for (const [id,binding,skill] of [['shop_blade','Q','Whirlwind'],['rebar_pike','R','Great Sweep']]) {
        g.state.equip(id,g.state.d.active);
        scene.hud.touchUi=true;
        for (const m of brood) m.pos.z = 64;
        assert.equal(readMech(scene,gate).answer,'Close on a larva');
        assert.equal(readMech(scene,gate).action,undefined,'do not light a skill beyond its reach');
        for (const m of brood) m.pos.z = 73.5;
        scene.hud.touchUi=false;
        const read=readMech(scene,brood[0]);
        assert.equal(read.answer,binding+' · Sweep larvae','the instruction survives selecting a larva');
        assert.equal(read.at,undefined,'a visible larva needs no edge arrow');
        scene.hud.touchUi=true;
        assert.ok(readMech(scene,gate).answer.endsWith(skill));
        assert.equal(readMech(scene,gate).action,binding==='Q'?'skill1':'skill2');
        g.state.d.energy=0;
        assert.equal(readMech(scene,gate).answer,'Hold Attack');
        g.state.d.energy=g.state.maxEnergy;
      }
      scene.camera.rotateY(Math.PI);scene.camera.updateMatrixWorld();
      assert.ok(readMech(scene,gate).at,'a brood behind the camera gets one direction');
      const shell=gate.takeHit(blow);
      ai.remove(brood[0]);
      assert.equal(readMech(scene,brood[1]).answer,'Hit Gatecrasher','one remaining larva no longer powers the shell');
      gate.name='Stand-in · Gatecrasher';
      assert.equal(readMech(scene,gate).answer,'Hit Gatecrasher','keep the action short for a relief shift');
      assert.ok(gate.takeHit(blow)>=shell*4);
      const knight=meet('sir_nibbles');
      knight.pose.broodPacked=0;
      assert.equal(readMech(scene,knight).answer,'Hit Sir Nibbles');
      for(let i=0;i<2;i++) ai.spawn('mite',{level:4,x:92+i,z:-37,aggro:true,noLoot:true}).summoner=knight;
      knight.mech.trick('joust').onCrash({id:'joust'});
      assert.equal(readMech(scene,knight).kind,'shield','a crash cannot turn off the brood');
      const jack=meet('big_pallet');
      jack.atk=jack.attacks.find((a:any)=>a.id==='ram');
      jack.state='recover'; jack.stT=.1; jack.mech.update(dt);
      jack.takeHit({...blow,forced:true,poise:3});
      assert.equal(jack.broken,true,'a perfect counter breaks the ram');
      const drone=meet('plumb_prime');
      drone.atk=drone.attacks.find((a:any)=>a.id==='plumbline');
      drone.state='windup'; drone.stT=.48;
      assert.equal(readMech(g,drone).word,'Laser lock');
      drone.takeHit({...blow,weak:'LENS',source:'arrow'});
      assert.equal(readMech(g,drone).word,'Line cut');
      const slag=meet('slag_boss');
      assert.equal(readMech(g,slag).word,'Plated');
      g.combat.target=slag;
      assert.equal(hasInlineCounter(g,slag),true,'an inline answer takes the place of the repeated banner');
      g.combat.target=null;
      assert.equal(hasInlineCounter(g,slag),false,'unselected enemies can still announce their mechanic');
      const plated=slag.takeHit({...blow,breaker:true});
      assert.equal(readMech(g,slag).word,'Plate cracked');
      assert.ok(slag.takeHit(blow)>=plated*4);
      const old=meet('old_reliable');
      assert.equal(readMech(g,old).word,'Front shield');
      const front=old.takeHit(blow);
      assert.ok(old.takeHit({...blow,dirZ:1})>=front*4);
      const foreman=meet('foreman'), clock=foreman.mech.trick('deadline');
      clock.clock=.9;
      assert.equal(readMech(g,foreman).word,'Deadline');
      foreman.takeHit({...blow,weak:'WHISTLE',source:'arrow'});
      assert.ok(Math.abs(clock.clock-.7)<.001);
      foreman.forceBreak();
      assert.equal(clock.clock,0);
      ai.clear();
    });
    await t.test('taking out the third generator buys an opening once, after any airborne pounce', async () => {
      const { readMech }=await load('/src/ui/mechRead.ts');
      const defs=new Mobs(g).elites;
      for(const mode of ['attack','pounce','return','break','despawn','knight']){
        ai.clear();
        const def=defs.find(e=>e.def.id===(mode==='knight'?'sir_nibbles':'gatecrasher'))!.def;
        const gate=ai.spawn(def.kind,{...def,elite:def,aggro:true,noLoot:true});
        g.player.teleport(def.x,g.terrain.h(def.x,def.z+3),def.z+3,Math.PI);
        gate.state='chase';gate.pose.broodPacked=0;
        const brood=[0,1,2,3].map(i=>ai.spawn('mite',{level:2,x:def.x+i,z:def.z+1,aggro:true,noLoot:true}));
        for (const m of brood) {m.summoner=gate;m.state='chase';}
        const kill=(i:number)=>brood[i].takeDot(10000,0xffffff);
        kill(0);kill(1);gate.mech!.update(dt);
        assert.equal(gate.mech!.shielded,true);
        assert.equal(gate.state,'chase');
        if (mode==='pounce' || mode==='attack') {
          gate.atk=gate.attacks.find((a:any)=>a.id==='pounce')!;
          gate.state=mode==='pounce'?'active':'windup';
        }
        if(mode==='return') gate.aggro=false;
        if(mode==='break') gate.forceBreak();
        if(mode==='despawn') ai.remove(brood[2]);else kill(2);
        gate.mech!.update(dt);
        assert.equal(gate.mech!.shielded,false);
        if (mode==='knight'||mode==='return'||mode==='despawn'){
          assert.equal(gate.state,'chase',mode);
          continue;
        }
        if (mode==='break') {
          assert.equal(gate.broken,true,'never end an earned break early');
          assert.ok(gate.breakLeft>=2.4);
          continue;
        }
        if(mode==='pounce'){
          assert.equal(gate.state,'active','the pounce still lands');
          gate.state='recover';gate.mech!.update(dt);
        }
        assert.equal(gate.state,'stun');
        assert.equal(gate.atk,null);
        assert.equal(gate.stunTaken,1.25);
        const cue=readMech(g,gate);
        assert.equal(cue.word,'Shell down');
        assert.equal(cue.answer,'Hit Gatecrasher');
        assert.equal(cue.frac,1);
        gate.stT+=.9;
        kill(3);gate.mech!.update(dt);
        assert.ok(readMech(g,gate).frac<.7,'the last kill cannot refresh the opening');
        for(let i=0;i<48;i++) gate.update(dt);
        assert.equal(String(gate.state),'chase');
        assert.equal(gate.stunTaken,1);
      }
      ai.clear();
    });
    await t.test('a brood hatching against the west wall stays reachable on the same shelf', () => {
      const def=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!.def;
      ai.clear();
      const gate=ai.spawn(def.kind,{...def,x:57.9,z:75.6,elite:def,aggro:true,noLoot:true});
      gate.state='chase'; gate.yaw=-Math.PI/2-.5;
      gate.onActiveStart(gate.attacks.find((a:any)=>a.id==='unpack'));
      for (const q of ai.pending) q.fn();
      const brood=ai.list.filter((m:Mob)=>m.summoner===gate);
      assert.equal(brood.length,4);
      for (const larva of brood) {
        const {x,y,z}=larva.pos;
        assert.ok(Math.abs(y-gate.pos.y)<=1.6,'larva cannot land on a ledge');
        assert.ok(g.terrain.reachable(x,z)&&g.terrain.slope(x,z)<=.15);
        assert.equal(g.ground.overlaps(x,y,z),null);
        assert.ok(larva.pos.distanceTo(gate.pos)>gate.radius,'larvae land outside the shell');
      }
      ai.clear();
    });
    await t.test('Gatecrasher and his shell follow the road home after disengaging along a quarry wall', () => {
      const def=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!.def;
      ai.clear();
      const gate=ai.spawn(def.kind,{...def,elite:def,aggro:true,noLoot:true});
      gate.pos.set(31.7,g.terrain.h(31.7,70.4),70.4);
      gate.state='chase'; gate.yaw=-Math.PI/2;
      gate.onActiveStart(gate.attacks.find((a:any)=>a.id==='unpack'));
      for(const q of ai.pending) q.fn();
      ai.pending.length=0;
      const robots=[...ai.list];
      assert.equal(robots.length,5);
      for (const m of robots) {
        assert.ok(m.home.distanceTo(gate.home)<7);
        m.state='return';m.aggro=false;
      }
      g.player.teleport(-30,g.terrain.h(-30,6),6,0);
      try {
        const home=new Set<Mob>();
        for(let i=0;i<300 && home.size<5;i++) {
          g.time+=dt;
          for (const m of robots) if(!home.has(m)) {
            const before=m.pos.clone();
            m.update(dt);
            assert.ok(m.pos.distanceTo(before)<.5,'walk back without warping');
            if(m.state==='idle' && m.pos.distanceTo(m.home)<2) home.add(m);
          }
        }
        for(const m of robots) assert.ok(home.has(m),m.name+' stuck at '+m.pos.toArray().join(','));
      } finally { ai.clear(); }
    });
    await t.test('a spear sweep picks one effective contact regardless of pack order', () => {
      const c=g.combat, p=g.player, st=g.state;
      const old={hit:g.hitStop,sfx:g.sfx,pulse:g.haptic};
      ai.clear(); c.resetForTest(); st.giveWeapon('rebar_pike'); st.equip('rebar_pike',st.d.active);
      p.teleport(65,g.terrain.h(65,66),66,0); p.yaw=0;
      const pulse:number[]=[], hits:number[]=[], sound:string[]=[], poses:string[]=[];
      const dummy=(id:string,x:number,taken:number)=>({
        name:id,pos:p.pos.clone().add(new Vector3(x,0,2)),height:1,radius:.45,
        alive:true,targetable:true,takeHit(){return taken;},holdPose(){poses.push(id);},
        center(out:Vector3){return out.copy(this.pos);}
      });
      const immune=dummy('immune',-.7,0), near=dummy('near',.1,8), chosen=dummy('chosen',.85,9);
      const extras=c.extras;
      try {
        g.hitStop=(v:number)=>hits.push(v);g.haptic=(n:number)=>pulse.push(n);
        g.sfx=(v:string)=>sound.push(v);
        for(const order of [[immune,chosen,near],[near,immune,chosen],[chosen,near,immune],[immune]]) {
          pulse.length=hits.length=sound.length=poses.length=0;
          c.extras=order; c.target=chosen; g.time+=1; st.d.energy=0;
          c.meleeHit(c.melee.sweep);
          const live=order.length>1;
          assert.deepEqual(poses,live?['chosen']:[]);
          assert.deepEqual(hits,live?[.105]:[]);
          assert.equal(pulse.length,live?1:0);
          assert.equal(sound.filter(id=>id==='hit_heavy').length,live?1:0);
          assert.equal(st.d.energy,live?7:0,'immune objects cannot pay contact energy');
          pulse.length=hits.length=sound.length=poses.length=0;
          c.skill='sweep';c.skillT=.40;c.skillDur=.6;g.time+=1;
          c.updateSkill(.03);
          assert.deepEqual(poses,live?['chosen']:[],'the skill also elects the effective selected contact');
          assert.deepEqual(hits,live?[.105]:[]);
          assert.equal(pulse.length,live?1:0);
          assert.equal(sound.filter(id=>id==='hit_heavy').length,live?1:0);
          c.skill=null;
        }
      } finally {
        g.hitStop=old.hit;g.haptic=old.pulse;g.sfx=old.sfx;c.extras=extras;c.target=null;
      }
    });
    await t.test('the Rebar Hook primes only caught targets and the Great Sweep spends the opening once', () => {
      const c=g.combat,p=g.player,s=g.state,extras=c.extras;
      ai.clear();s.giveWeapon('rebar_pike');s.equip('rebar_pike',s.d.active);c.resetForTest();
      p.teleport(65,g.terrain.h(65,66),66,0);p.yaw=0;
      const seen:any[]=[];
      const sled=(x:number)=>({
        name:'test',alive:true,targetable:true,height:1,radius:.45,
        pos:p.pos.clone().add(new Vector3(x,0,2)),center(out:Vector3){return out.copy(this.pos);},
        takeHit(h:any){seen.push(h);return 4;}
      });
      const a=sled(-.85),b=sled(.85);
      const sweep=()=>{c.skill='sweep';c.skillT=.4;c.skillDur=.6;p.yaw=0;c.updateSkill(.03);c.skill=null;};
      try {
        c.extras=[a];c.meleeHit(c.melee.sweep);
        assert.ok(seen[0].knock<0 && c.hookOpen);
        c.extras.push(b);sweep();
        assert.ok(seen[1].hookClear && !seen[2].hookClear);
        assert.ok(seen[1].poise>seen[2].poise && seen[1].knock>seen[2].knock);
        assert.equal(c.hookOpen,false);
        c.meleeHit(c.melee.sweep);
        for(let i=0;i<94;i++){g.time+=dt;c.update(dt,dt);}
        assert.equal(c.hookOpen,false,'the opening is temporary');
        sweep();
        assert.equal(seen.at(-1).hookClear,false);
        c.meleeHit(c.melee.sweep);c.cancel();
        assert.equal(c.hookOpen,false,'a scene or teleport clears it');
      } finally { c.extras=extras;c.target=null;c.resetForTest(); }
    });
    await t.test('the shell counter favours a visible larva between swings and respects an explicit pick', () => {
      const c=g.combat, p=g.player;
      const def=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!.def;
      ai.clear(); c.resetForTest();
      const gate=ai.spawn(def.kind,{...def,elite:def,aggro:true,noLoot:true});
      p.teleport(65,g.terrain.h(65,71),71,0);p.moveHeading=null;
      g.cameraRig.snap(Math.PI,.2);g.camera.position.set(65,3,65);g.camera.lookAt(gate.pos);g.camera.updateMatrixWorld();
      const a=ai.spawn('mite',{level:2,x:66,z:73,aggro:true,noLoot:true});
      const b=ai.spawn('mite',{level:2,x:65,z:65,aggro:true,noLoot:true});
      a.summoner=b.summoner=gate; c.target=gate;
      gate.state='chase';
      assert.equal(c.ensureTarget(9)===gate,true,'both larvae are still spawning and cannot take a hit');
      a.state=b.state='chase';
      assert.equal(c.ensureTarget(9)===a,true,'pick the reachable larva in front');
      c.target=c.chosen=gate;
      assert.equal(c.ensureTarget(9)===gate,true,'retain a manual selection');
      c.chosen=null; c.target=a; ai.remove(b);
      assert.equal(c.ensureTarget(9)===gate,true,'return to the exposed unit');
      ai.clear(); c.target=null;
    });
    await t.test('steering in short bursts keeps a fixed bearing and manual pitch until run follow is selected', () => {
      const r=g.cameraRig, focus=new Vector3(65,g.terrain.h(65,57)+1,57);
      const step=(x:number,y:number,lookX=0)=>{
        r.setStick(x,y);
        r.update(dt,focus,{lookX,lookY:0,zoom:0,speed:y?6:0,
          moveHeading:y ? r.moveYaw+Math.PI-Math.atan2(x,y) : null,latch:!!y});
      };
      const old=r.followRun;
      r.snap(0,.36);r.autoFollow=true;
      try {
        for(let i=0;i<6;i++){
          for(let f=0;f<32;f++)step(.7,.7);
          step(0,0);
          assert.ok(Math.abs(r.moveYaw)<1e-6,'repressing forward would change direction at burst '+i);
          assert.ok(Math.abs(r.pitch-.36)<1e-6);
        }
        step(0,1,.29);
        for(let i=0;i<72;i++)step(.7,.7);
        assert.ok(Math.abs(r.moveYaw-.29)<1e-6);
        assert.ok(Math.abs(r.yaw-.29)<1e-6,'walking must not unwind a manual pan');
        r.followRun=true;
        for(let i=0;i<60;i++)step(.7,.7);
        assert.ok(Math.abs(r.yaw-.29)>.2,'selectable follow still swings behind the runner');
        assert.ok(Math.abs(r.moveYaw-.29)<1e-6,'the held movement basis is intact');
      } finally {r.followRun=old;r.setStick(0,0);r.snap(0);}
    });
    await t.test('combat and movement assists respect direct control and preserve a continuous chord', () => {
      const r=g.cameraRig, focus=new Vector3(65,g.terrain.h(65,57)+1,57);
      const target=focus.clone().add(new Vector3(2,-1,4));
      const opts={lookX:0,lookY:0,zoom:0,speed:6,moveHeading:Math.PI,
        aimTarget:target,aimHeight:2.6,meleeDuel:true,latch:true,danger:true};
      const step=(x:number,y:number)=>{r.setStick(x,y);r.update(dt,focus,opts);};
      r.snap(0,.2);r.autoFollow=false;r.combatFollow=undefined;
      try {
        for(let i=0;i<40;i++)step(.7,.7);
        assert.equal(r.yaw,0,'an older follow-off save keeps its choice');
        r.combatFollow=true;
        for(let i=0;i<60;i++) {
          const before=r.yaw;
          step(i<20?.7:0,i<20?.7:1);
          assert.ok(Math.abs(r.yaw-before)<=2*dt);
          assert.ok(Math.abs(r.moveYaw)<1e-6);
        }
        assert.ok(Math.abs(r.yaw)>.2,'independent combat assist can turn the view');
        r.combatFollow=false;
        r.recenter(focus,0,target);
        for(let i=0;i<18;i++)step(0,1);
        assert.ok(Math.abs(r.moveYaw)<1e-6,'a held heading survives recentering');
        const yaw=r.yaw;
        for(let i=0;i<30;i++)step(0,1);
        assert.equal(r.yaw,yaw,'recovery terminates without re-enabling follow');
        r.recenter(focus,Math.PI/2,null);
        r.update(dt,focus,{...opts,lookX:.33});
        assert.ok(Math.abs(r.yaw-yaw-.33)<1e-6);
        assert.equal(r.recovery,null,'a manual drag ends the requested turn');
      } finally {r.autoFollow=true;r.combatFollow=undefined;r.setStick(0,0);r.snap(0);}
    });
    await t.test('a held R releases its original action across stance changes and touch input can resume', () => {
      const i=g.input;
      const key=(code:string,down:boolean,typing=false)=>i.onKey({code,repeat:false,target:{tagName:typing?'INPUT':'DIV'},isTrusted:true,preventDefault(){}},down);
      i.isTouch=true; key('KeyR',true,true);assert.equal(i.isTouch,true,'typing keeps touch mode');
      i.shooter=false; key('KeyR',true);assert.equal(i.isTouch,false);
      i.shooter=true; key('KeyR',false,true);
      assert.equal(i.down('skill2'),false);assert.equal(i.down('reload'),false);
      key('KeyR',true);i.shooter=false;key('KeyR',false);
      assert.equal(i.down('reload'),false);
      i.isTouch=true;i.touches.add(31);key('KeyW',true);
      assert.equal(i.isTouch,true,'an active thumb must not lose its layout');
      key('KeyW',false);i.touches.clear();
      let blocked=0;
      const external={key:'w',code:'',target:{tagName:'DIV'},isTrusted:true,preventDefault(){blocked++;}};
      i.onKey(external,true);
      assert.equal(i.isTouch,false,'a keyboard with no physical code still switches input');
      assert.equal(i.keys.has('KeyW'),true);
      i.onKey(external,false);assert.equal(i.keys.has('KeyW'),false);
      i.onKey({...external,code:'KeyW',repeat:true},true);
      assert.equal(blocked,2,'claim movement key and repeat in play');
      i.onKey({...external,metaKey:true},true);
      assert.equal(i.keys.has('KeyW'),false,'Command-W is not forward');
      i.onKey({...external,target:{tagName:'SELECT'}},true);
      assert.equal(i.keys.has('KeyW'),false);
      i.uiCapture=true;
      i.onKey({...external,code:'ArrowDown'},true);
      i.onKey({...external,code:'ArrowDown'},false);
      i.uiCapture=false;
      assert.equal(blocked,2,'browser and panel keys left alone');
      i.endFrame();
    });
    await t.test('the last physical edge wins, and a dodge waits exactly 200 real ms at 30, 60 and 120 Hz', () => {
      const c=g.combat,p=g.player,s=g.state,i=g.input;
      const loadout=s.d.loadout.slice(), active=s.d.active;
      ai.clear();
      p.teleport(65,g.terrain.h(65,53),53,0);
      p.controllable=p.grounded=true;
      s.giveWeapon('rebar_pike');s.equip('shop_blade',0);s.equip('rebar_pike',1);
      const tap=(b:string)=>{i.press(b);i.release(b);};
      const reset=()=>{
        i.endFrame();c.resetForTest();s.d.active=0;
        p.rollCd=p.stunT=0;p.rolling=false;p.downT=-1;
      };
      try {
        for (const hz of [30,60,120]) {
          const tick=(scale=1)=>{g.time+=1/hz;i.update(1/hz);c.update(scale/hz,1/hz);i.endFrame();};
          for (const reverse of [false,true]) {
            reset();tick();
            tap(reverse?'dodge':'swap');tap(reverse?'swap':'dodge');tick();
            assert.equal(p.rolling,!reverse);
            assert.equal(s.d.active,reverse?1:0);
            assert.equal(c.buf,null);
            tick();
            assert.equal(p.rolling,!reverse,'no second action on the next tick');
          }
          for (const scale of [1,.25]) for (const extra of [-1,0,1]) {
            reset();tick();p.rollCd=.5;
            tap('dodge');
            for (let f=0;f<hz/5+extra;f++) { tick(scale);assert.equal(p.rolling,false); }
            p.rollCd=0;tick(scale);
            assert.equal(p.rolling,extra<=0,`${hz} Hz, ×${scale}, ${extra} ticks from the deadline`);
          }
          reset();tick();i.press('attack');
          for (let f=0;f<hz/2;f++) tick();
          assert.ok(c.charging);
          g.hitStop(.08);i.release('attack');tick();
          assert.ok(!c.charging && c.swing?.heavy,'release survives the held impact pose');
          g.stopT=0;
        }
      } finally {
        i.discardActions();reset();s.d.loadout=loadout;s.d.active=active;g.stopT=0;
      }
    });
    await t.test('opening a panel discards held and buffered actions without turning a held direction into a new press', () => {
      const c=g.combat,p=g.player,i=g.input;
      const tick=()=>{i.update(dt);c.update(dt,dt);i.endFrame();};
      c.resetForTest();p.grounded=true;p.rollCd=.1;
      try {
        i.keys.add('KeyW');i.press('dodge');tick();assert.equal(c.buf,'dodge');
        i.uiCapture=true;
        for (const b of ['attack','fire2','swap','skill3','potion']) i.press(b);
        tick();assert.equal(i.moveY,0);
        i.uiCapture=false;p.rollCd=0;tick();
        assert.equal(i.moveY,1);assert.ok(!c.buf && !c.busy && !p.rolling);
        for (const b of ['attack','fire2','swap','skill3','potion']) assert.equal(i.down(b),false);
        i.press('attack');for(let f=0;f<16;f++) tick();
        assert.ok(c.charging);
        i.uiCapture=true;i.uiCapture=false;tick();
        assert.ok(!c.busy && !c.buf);
      } finally { i.keys.delete('KeyW');i.uiCapture=false;i.discardActions();c.resetForTest();tick(); }
    });
    await t.test('aim and both fire buttons share one draw until the final finger lifts', () => {
      const c=g.combat, s=g.state, i=g.input, p=g.player;
      ai.clear(); c.resetForTest(); s.d.settings.adsMode='hold';
      s.giveWeapon('trainer_bow');s.equip('trainer_bow',s.d.active);c.setHolster(false);
      p.teleport(65,g.terrain.h(65,53),53,0);p.controllable=true;p.grounded=true;
      const tick=(n=1)=>{for(let j=0;j<n;j++){g.time+=dt;c.update(dt,dt);i.endFrame();}};
      const loose=c.shooter.loose;
      let releases=0;c.shooter.loose=()=>{releases++;};
      try {
        tick(3); i.press('aim');tick(4);i.press('fire2');tick(8);
        assert.equal(c.shooter.ads,true);assert.equal(c.drawing,true);
        i.press('attack');tick(2);i.release('attack');tick(6);
        assert.equal(c.drawing,true);assert.equal(releases,0);
        i.release('fire2');tick(3);assert.equal(c.drawing,false);assert.equal(releases,1);
        i.press('fire2');tick(4);assert.equal(c.drawing,true);
        i.uiCapture=true;i.uiCapture=false;tick(4);
        assert.equal(c.drawing,false);assert.equal(releases,1,'a menu never fires a held arrow');
      } finally {
        c.shooter.loose=loose; i.release('aim');i.release('attack');i.release('fire2');i.endFrame();
        s.equip('shop_blade',s.d.active);c.resetForTest();tick(1);
      }
    });
    await t.test('a ranged counter keeps its plate break on the leading bolt and on a weak spot', () => {
      const {player:p,state:s,input:i,combat:c}=g;
      const shots:{crit:boolean;poise:number;weakPoise:number}[]=[], original=c.spawnShot;
      const tick=()=>{g.time+=dt;c.update(dt,dt);i.endFrame();};
      ai.clear();c.resetForTest();p.teleport(65,g.terrain.h(65,53),53,0);p.controllable=p.grounded=true;
      const def=new Mobs(g).elites.find(e=>e.def.id==='big_pallet')!.def;
      const m=ai.spawn('pallet',{...def,elite:def,aggro:true,noLoot:true});
      m.atk=m.attacks.find((a:any)=>a.id==='ram');m.state='recover';
      try {
        c.spawnShot=(...args:any[])=>shots.push(args.at(-1));
        for(const weapon of ['bolt_driver','trainer_bow']){
          c.resetForTest();s.giveWeapon(weapon);s.equip(weapon,s.d.active);c.setHolster(false);
          tick();c.perfectT=0;
          c.evaded(m);assert.equal(c.skiddingRam,m);
          const triggers=()=>c.actionBar().filter((a:any)=>['fire','attack','fire2'].includes(a.id));
          const crosshair=c.shooter.aim;
          assert.equal(c.counterFraction,1);
          c.shooter.aim=null;
          assert.ok(!triggers().some((a:any)=>a.label==='Counter'),'face the ram first');
          c.shooter.aim={h:m};
          assert.equal(triggers().length,3);
          assert.ok(triggers().every((a:any)=>a.label==='Counter' && a.state==='active' && a.charge===1));
          c.shooter.aim=crosshair;
          for(let j=0;j<36;j++)tick();
          assert.ok(c.canAnswer(m),'a turn and a fresh sight picture fit inside the counter');
          assert.ok(c.counterFraction>0 && c.counterFraction<1,'ranged cue drains through the turn');
          shots.length=0;
          const trigger=weapon==='trainer_bow'?'fire2':'attack';
          const before = c.shooter.mag;
          i.press(trigger);tick();
          if (weapon==='bolt_driver') {
            tick();
            assert.equal(shots.length,1,'a real tap spanning two frames opens with the free critical alone');
            assert.ok(shots[0].crit);
          }
          i.release(trigger);
          assert.ok(!triggers().some((a:any)=>a.label==='Counter'),'one press spends both cues');
          for(let j=0;j<9;j++)tick();
          assert.equal(c.skiddingRam,null);
          const first=shots.find(o=>o.crit);
          assert.ok(first,weapon);
          assert.ok(first.poise>=3 && first.weakPoise>=3,weapon+' counter must crack the plate on either hit zone');
          if(weapon==='bolt_driver') {
            assert.equal(shots.filter(o=>o.crit).length,1);
            assert.equal(c.shooter.mag,before,'the held edge cannot spend an extra round during the burst');
            assert.equal(shots.length,3);
            assert.ok(shots.some(o=>!o.crit && o.poise<3),'ordinary follow-up bolts stay light');
            i.press('fire2');tick();
            assert.equal(c.shooter.mag,before-1,'a new press still fires');
            i.release('fire2');tick();

            for(let j=0;j<12;j++)tick();
            c.perfectT=0;c.evaded(m);
            shots.length=0;
            const full=c.shooter.mag;
            i.press('fire2');tick();
            for(let j=0;j<16 && shots.length<3;j++)tick();
            assert.equal(c.shooter.mag,full);
            assert.equal(shots.length,3);
            tick();
            assert.equal(c.shooter.mag,full-1,'holding through the counter resumes normal fire');
            i.release('fire2');tick();

            shots.length=0;
            c.shooter.burst(3,.95,true);tick();
            assert.equal(shots.length,1);
            c.shooter.reset();
            for(let j=0;j<16;j++)tick();
            assert.equal(shots.length,1,'leaving the stance cancels any remaining free bolts');
            c.shooter.lastKind='rifle';
            c.shooter.burst(3,.5,false);
            for(let j=0;j<16;j++)tick();
            assert.equal(shots.length,4,'the incoming weapon retains its swap strike');
          }
        }
      } finally {
        c.spawnShot=original;i.release('attack');i.release('fire2');ai.clear();c.resetForTest();
        s.equip('shop_blade',s.d.active);c.setHolster(false);tick();
      }
    });
    await t.test('Piercer keeps the drawn bow and its limbs out of the reticle through release', () => {
      const {state:s,input:i,player:p,combat:c,camera:cam,cameraRig:r}=g;
      const saved=cam.clone(),view=r.view,vm=c.shooter.vm,cast=new Raycaster(),ndc=new Vector2();
      ai.clear();p.teleport(65,g.terrain.h(65,53),53,0);p.controllable=p.grounded=true;
      s.giveWeapon('trainer_bow');s.equip('trainer_bow',s.d.active);c.setHolster(false);
      const tick=()=>{
        g.time+=dt;c.update(dt,dt);i.endFrame();
        p.pose.locomotion='ground';p.pose.drawn=true;
        p.pose.action=p.action;p.pose.actionT=p.actionT;p.rig.update(dt,p.pose);
        vm.update(dt);
      };
      try {
        for(const [w,h] of [[852,393],[393,852],[1440,900],[960,960]])for(const sighted of [false,true]) {
          if (sighted) i.press('aim'); else i.release('aim');
          c.resetForTest();s.d.energy=s.maxEnergy;
          r.setView('first',true);r.setAspect(w/h);
          cam.fov=r.fpFovNow;cam.near=.035;cam.updateProjectionMatrix();
          cam.position.copy(p.pos);cam.position.y+=1.58;
          cam.lookAt(cam.position.x,cam.position.y,cam.position.z+1);cam.updateMatrixWorld();
          for(let j=0;j<30;j++)tick();
          cam.fov=r.fpFovNow*(sighted?r.adsZoom:1);cam.updateProjectionMatrix();
          for(const x of [-.12,-.08,-.04,0,.04,.08,.12])for(const y of [-.12,0,.12]){
            cast.setFromCamera(ndc.set(x,y),cam);
            assert.equal(cast.intersectObject(p.weaponModel.object,true).length,0,w+' clear at rest '+x+','+y);
          }
          assert.ok(c.cast(SKILL_BY_ID.piercer));
          let drawn=0;
          for(let j=0;j<24;j++) {
            tick();
            assert.equal(r.adsEye,sighted);
            if (sighted) assert.equal(c.shooter.adsK,1);
            assert.ok(vm.active && p.pose.fpHold,'the first-person bow stays in hand');
            if(p.pose.fpHold.phase==='draw')drawn=Math.max(drawn,p.pose.fpHold.t);
            for(const [x,y] of [[0,0],[9,0],[-9,0],[0,9],[0,-9]]) {
              cast.setFromCamera(ndc.set(2*x/w,2*y/h),cam);
              assert.equal(cast.intersectObject(p.weaponModel.object,true).length,0,w+' frame '+j+' pixel '+x+','+y);
            }
          }
          assert.ok(drawn>.9,'the string follows the charged shot');
        }
      } finally {
        i.release('aim');vm.release();r.setView(view,true);r.setAspect(saved.aspect);cam.copy(saved);
        s.equip('shop_blade',s.d.active);c.resetForTest();c.update(dt,dt);i.endFrame();
      }
    });
    await t.test('touch aim drops both pull and friction on the exact frame cover enters the sight line', () => {
      const sh=g.combat.shooter, a=sh.assist, cam=g.camera, i=g.input, prefs=g.state.d.settings;
      const eye=cam.position.clone(), q=cam.quaternion.clone(), slow=prefs.assistSlow, pull=prefs.assistPull;
      ai.clear();
      const m=ai.spawn('mite',{level:3,x:65,z:70,floor:14,noLoot:true});
      m.state='idle';m.yaw=m.rig.root.rotation.y=0;
      m.rig.root.updateMatrixWorld(true);
      const maw=g.combat.weak.centre(g.combat.weak.zones(m)[0],new Vector3());
      cam.position.set(65,15.6,80);cam.lookAt(maw.clone().add(new Vector3(.2,0,0)));cam.updateMatrixWorld();
      prefs.assistSlow=.7;prefs.assistPull=.8;sh.adsK=1;i.lookX=.02;
      let cover;
      try {
        const free=a.update(1/120,true);
        assert.ok(free.slow<1 && Math.abs(free.x)>.00001,'both available on the exposed maw');
        cover=g.physics.addBox(65,15,75,1.15,1.15,1.15);
        g.physics.step(1/120);
        const blocked=a.update(1/120,true);
        assert.deepEqual(blocked,{slow:1,x:0,y:0});
        assert.equal(a.on,'');
        prefs.assistPull=0;
        assert.deepEqual(a.update(1/120,true),blocked,'slowdown checks sight even with no pull');
        g.physics.remove(cover);cover=null;g.physics.step(1/120);
        assert.ok(a.update(1/120,true).slow<1,'sight returns without waiting on a stale cache');
        prefs.assistPull=.8;i.lookX=0;
        assert.equal(a.update(1/120,true).x,0,'an idle thumb stays still');
      } finally {
        if(cover) g.physics.remove(cover);
        cam.position.copy(eye);cam.quaternion.copy(q);cam.updateMatrixWorld();
        prefs.assistSlow=slow;prefs.assistPull=pull;sh.adsK=0;i.lookX=0;ai.clear();
      }
    });
    await t.test('uphill touch aim follows the visible body of Gatecrasher and ignores the bank over its feet', () => {
      const sh=g.combat.shooter, a=sh.assist, cam=g.camera, prefs=g.state.d.settings;
      const eye=cam.position.clone(), q=cam.quaternion.clone(), slow=prefs.assistSlow, pull=prefs.assistPull;
      const gate=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!.def;
      ai.clear();
      const m=ai.spawn('mite',{...gate,elite:gate,noLoot:true});
      // Let the chassis lift from its compact arrival before aiming.
      m.yaw=Math.PI;
      for(let f=0;f<26;f++)m.update(dt);
      m.rig.root.updateMatrixWorld(true);
      const start=g.player.pos.clone(),heading=g.player.yaw;
      const centre=m.center(new Vector3());
      prefs.assistSlow=.7;prefs.assistPull=0;
      try {
        g.player.teleport(66.0216,g.terrain.h(66.0216,61.4248),61.4248,0);
        cam.position.set(66.0216,1.8085,61.4248);
        const sample=(lift:number)=>{
          cam.lookAt(centre.clone().add(new Vector3(0,lift,0)));cam.updateMatrixWorld();
          const shot=sh.solve(new Vector3())[0], result=a.update(dt,true);
          assert.equal(result.x,0);assert.equal(result.y,0);
          return {h:shot.h,slow:result.slow,d:shot.t};
        };
        const bank=sample(0),cab=sample(.67);
        assert.ok(!bank.h && bank.slow===1,'no slowdown over the hill');
        assert.ok(cab.h===m,'a shot can reach the exposed body, got '+cab.h?.name+' at '+cab.d);
        assert.ok(cab.slow<1,'the actual visible metal holds the thumb');
      } finally {
        g.player.teleport(start.x,start.y,start.z,heading);
        cam.position.copy(eye);cam.quaternion.copy(q);cam.updateMatrixWorld();
        prefs.assistSlow=slow;prefs.assistPull=pull;ai.clear();
      }
    });
    await t.test('rolling clear of the actual bite or landing late earns the same counter as rolling through it', () => {
      const p=g.player,i=g.input,c=g.combat,cam=g.camera;
      const eye=cam.position.clone(),q=cam.quaternion.clone(),stop=g.stopT;
      const start=(range:number,age:number)=>{
        ai.clear(); c.resetForTest(); c.chosen=c.target=null;
        p.teleport(65,g.terrain.h(65,53),53,0);p.grounded=p.controllable=true;
        p.rolling=false;p.invuln=p.rollCd=p.stunT=0;p.downT=-1;
        const m=ai.spawn('mite',{level:1,x:65,z:53+range,aggro:true,noLoot:true});
        m.state='active'; m.yaw=Math.PI;
        cam.position.set(65,p.pos.y+2,46);cam.lookAt(m.pos);cam.updateMatrixWorld();
        i.moveX=1;i.moveY=0;i.press('dodge');c.update(dt,dt);
        i.release('dodge');i.endFrame();i.moveX=0;
        assert.ok(p.rolling && p.invuln>0,'each trial begins a fresh dodge');p.rollT=age/.52;
        p.pos.x+=age*13.2;
        return m;
      };
      const [bite,leap]=ENEMIES.mite.attacks;
      try {
        const m=start(1.8,.18);
        m.onActiveStart(bite);
        assert.ok(c.counterT>0 && c.counterSource===m);
        const other=ai.spawn('mite',{level:1,x:68,z:54,aggro:true,noLoot:true});
        other.state='chase'; c.target=other;
        i.press('attack');i.release('attack');c.update(dt,dt);i.endFrame();
        assert.ok(c.target===m && c.swing===c.melee.counter,'the counter answers the machine that missed');
        start(3.9,.18).onActiveStart(bite);
        assert.equal(c.counterT,0,'there was no danger at the old position');
        start(1.8,.30).onActiveStart(bite);
        assert.equal(c.counterT,0,'an early escape leaves time to walk away');
        const jumper=start(4,.18);
        jumper.startPos.copy(jumper.pos);jumper.aimPt.copy(c.rollFrom);
        jumper.updateActive(leap,dt,1,4,Math.PI);
        assert.ok(c.counterT>0 && c.counterSource===jumper);
      } finally {
        ai.clear();c.resetForTest();p.rolling=false;p.invuln=p.rollCd=0;
        c.target=null;cam.position.copy(eye);cam.quaternion.copy(q);cam.updateMatrixWorld();
        g.stopT=stop;g.slowT=0;i.endFrame();
      }
    });
    await t.test('a stationary newcomer has room between repeated pounces until they answer', () => {
      const packs:any=new Mobs(g);
      const post={camp:packs.camps[0],state:'active'};
      packs.playerStill=2;
      packs.claim(post);
      assert.ok(packs.openingBeat>=3.75,'leave room between unanswered leaps once stationary');
      packs.release(post);
      assert.equal(packs.canAttack(post),false);
      packs.answerHit();
      assert.ok(packs.openingBeat<=.3,'the next opening still follows a hit');
      packs.playerStill=0;
      packs.claim(post);
      assert.equal(packs.openingBeat,3.16,'walking keeps the existing spacing');
      packs.release(post);
      const later={camp:packs.camps[5],state:'active'};
      packs.playerStill=2;
      packs.claim(later);
      assert.equal(packs.openingBeat,2.2,'regular patrols keep their timing');
    });
    await t.test('a field mite tries to enter frame but looking at the sky cannot stall it forever', () => {
      const p=g.player,cam=g.camera,rig=g.cameraRig;
      const eye=cam.position.clone(),q=cam.quaternion.clone(),yaw=rig.yaw,hostile=ai.playerHostile;
      const camp=new Mobs(g).camps[0];
      const {x,z}=camp.def;
      const near=ai.nearCamp,named=ai.namedFight;
      ai.clear();ai.attackers.clear();ai.openingBeat=0;ai.playerHostile=true;
      ai.nearCamp=camp;ai.namedFight=false;
      try {
        p.teleport(x,g.terrain.h(x,z),z,0);
        cam.position.copy(p.pos).add(new Vector3(0,3,0));
        cam.lookAt(x,p.pos.y+8,z+1);cam.updateMatrixWorld();rig.yaw=Math.PI;
        const m=ai.spawn('mite',{level:1,x,z:z+4,camp,slot:0,aggro:true,noLoot:true});
        m.state='chase';m.gcd=0;m.yaw=Math.PI;
        for(let i=0;i<30;i++)m.update(dt);
        assert.equal(m.state,'chase','an unseen flank gets a chance to walk into view');
        for(let i=0;i<90 && m.state==='chase';i++)m.update(dt);
        assert.equal(m.state,'windup','the normal visible warning still precedes the attack');
      } finally {
        ai.clear();ai.attackers.clear();ai.openingBeat=0;ai.playerHostile=hostile;
        ai.nearCamp=near;ai.namedFight=named;
        cam.position.copy(eye);cam.quaternion.copy(q);cam.updateMatrixWorld();rig.yaw=yaw;
      }
    });
    await t.test('a flanking mite closes a blind gap before pouncing into a duel', () => {
      const p=g.player, cam=g.camera, rig=g.cameraRig, camp=new Mobs(g).camps[0];
      const {x,z}=camp.def, eye=cam.position.clone(), q=cam.quaternion.clone();
      const focus=g.engage.framed, yaw=rig.yaw, follow=rig.combatFollow, steering=rig.steering;
      const hostile=ai.playerHostile, near=ai.nearCamp, named=ai.namedFight;
      const setup=(age:number) => {
        ai.clear(); ai.attackers.clear(); ai.openingBeat=0; ai.playerHostile=true;
        ai.nearCamp=camp; ai.namedFight=false;
        p.teleport(x,g.terrain.h(x,z),z,0);
        cam.position.set(x,p.pos.y+2,z+4.8); cam.lookAt(x,p.pos.y+1,z); cam.updateMatrixWorld();
        rig.combatFollow=true; rig.yaw=0; rig.steering=false;
        g.engage.framed=ai.spawn('mite',{level:1,x:x+1,z:z-2,camp,slot:0,aggro:true,noLoot:true});
        const flanker=ai.spawn('mite',{level:1,x,z:z+6,camp,slot:1,aggro:true,noLoot:true});
        flanker.state='chase'; flanker.approachT=age; flanker.gcd=0; flanker.yaw=Math.PI;
        return flanker;
      };
      try {
        const m=setup(2), from=m.pos.z;
        for(let n=0;n<6;n++) m.update(dt);
        assert.equal(m.state,'chase','no pounce while the warning would be behind the lens');
        assert.ok(m.pos.z < from-.03,'the attacker still closes on the player');
        cam.position.set(x,p.pos.y+2,z-4.8); cam.lookAt(x,p.pos.y+1,z+2); cam.updateMatrixWorld();
        rig.yaw=Math.PI;
        m.update(dt);
        assert.equal(m.state,'windup','attack as soon as the warning fits');
        const timeout=setup(4);
        timeout.update(dt);
        assert.equal(timeout.state,'windup','a wall cannot hold the attacker indefinitely');
        const manual=setup(2); rig.steering=true;
        manual.update(dt);
        assert.equal(manual.state,'windup','manually turning away keeps the normal timer');
      } finally {
        ai.clear(); ai.attackers.clear(); ai.openingBeat=0; ai.playerHostile=hostile;
        ai.nearCamp=near; ai.namedFight=named; g.engage.framed=focus;
        cam.position.copy(eye); cam.quaternion.copy(q); cam.updateMatrixWorld();
        rig.yaw=yaw; rig.combatFollow=follow; rig.steering=steering;
      }
    });
    await t.test('a launch across the shoring waits for a sightline from the lens', () => {
      const p=g.player, cam=g.camera, rig=g.cameraRig, camp=new Mobs(g).camps[3];
      const eye=cam.position.clone(), q=cam.quaternion.clone(), focus=g.engage.framed;
      const yaw=rig.yaw, follow=rig.combatFollow, steering=rig.steering;
      const hostile=ai.playerHostile, near=ai.nearCamp, named=ai.namedFight;
      ai.clear(); ai.attackers.clear(); ai.openingBeat=0; ai.playerHostile=true;
      ai.nearCamp=camp; ai.namedFight=false;
      try {
        p.teleport(47.12,.64,-30.38,Math.PI);
        const m=ai.spawn('mite',{level:1,x:47.22,z:-34.92,camp,slot:1,aggro:true,noLoot:true});
        m.state='chase'; m.gcd=0; m.yaw=0;
        const point=m.center(new Vector3());
        rig.combatFollow=true; rig.steering=false; rig.yaw=0; g.engage.framed=null;
        cam.position.set(44.2,4.26,-25.23); cam.lookAt(point); cam.updateMatrixWorld();
        const ray=point.clone().sub(cam.position);
        assert.notEqual(g.chunks.camOcc.wall(cam.position,ray.clone().normalize(),ray.length()-.15),null);
        assert.ok(m.sees(),'clear from the attacker to Rook');
        m.update(dt);
        assert.equal(m.state,'chase','the timber screens the warning, even at the centre of the frame');
        cam.position.set(47.12,5,-25.23); cam.lookAt(point); cam.updateMatrixWorld();
        m.update(dt);
        assert.equal(m.state,'windup','the launch starts on a clear shot');
      } finally {
        ai.clear(); ai.attackers.clear(); ai.openingBeat=0; ai.playerHostile=hostile;
        ai.nearCamp=near; ai.namedFight=named; g.engage.framed=focus;
        cam.position.copy(eye); cam.quaternion.copy(q); cam.updateMatrixWorld();
        rig.yaw=yaw; rig.combatFollow=follow; rig.steering=steering;
      }
    });
    await t.test('a pounce reads the end of a lunge without projecting the attack speed through the whole leap', () => {
      ai.clear();
      const p=g.player;
      p.teleport(65,g.terrain.h(65,53),53,0);
      const m=ai.spawn('mite',{level:1,x:65,z:57,aggro:true,noLoot:true});
      const jump=m.attacks.find((a:any)=>a.id==='pounce');
      try {
        p.vel.set(0,0,15);p.lungeT=.075;p.action='sword1';
        m.updateTelegraphAim(jump,4,false);
        assert.ok(Math.abs(m.aimPt.z-p.pos.z-1.125)<.001);
        p.lungeT=0;p.action=null;p.vel.z=6;
        m.updateTelegraphAim(jump,4,false);
        assert.ok(m.aimPt.z-p.pos.z>2.5,'continued running still leads the landing');
      } finally {
        p.vel.set(0,0,0);p.lungeT=0;p.action=null;ai.clear();
      }
    });
    await t.test('a night mite keeps its announced launch clock and red landing through a jam wearing off', () => {
      ai.clear();
      const p=g.player;
      p.teleport(65,g.terrain.h(65,53),53,0);
      const m=ai.spawn('mite',{level:1,x:65,z:57,aggro:true,noLoot:true,variant:'night'});
      m.state='chase';m.yaw=Math.PI;m.status.t.jam=.15;
      const jump=m.attacks.find((a:any)=>a.id==='pounce');
      assert.ok(m.forceAttack(jump));
      const span=jump.windup*1.6*.9, tele=m.tele;
      assert.ok(Math.abs(tele.dur-span-jump.active)<1e-6);
      for(let f=0;f<Math.floor(span/dt);f++)m.update(dt);
      assert.equal(m.state,'windup');assert.ok(tele.hold && tele.mesh.visible);
      assert.equal(m.windupOf(jump),span);m.update(dt);
      assert.equal(m.state,'active');assert.ok(tele.hold);
      for(let f=0;f<Math.ceil(jump.active/dt);f++)m.update(dt);
      assert.equal(m.state,'recover');assert.equal(tele.hold,false);
      ai.clear();
    });
    await t.test('pack use repairs once under UI capture, then respects field cooldown and defeat', () => {
      const {state:s,combat:c,input:i,player:p}=g;
      const capture=i.uiCapture,hp=s.d.hp,kits=s.d.inv.kit;
      try {
        i.uiCapture=true;s.d.inv.kit=3;s.d.hp=1;c.potionCd=0;
        c.usePotion();assert.ok(s.d.hp>1 && c.potionCd>0);
        c.usePotion();assert.equal(s.count('kit'),2);
        c.potionCd=0;p.dead=true;s.d.hp=0;c.usePotion();
        assert.equal(s.d.hp,0);assert.equal(s.count('kit'),2);
      } finally {
        p.dead=false;i.uiCapture=capture;s.d.hp=hp;s.d.inv.kit=kits;c.resetForTest();
      }
    });
    await t.test('a failed gate attempt clears the old brood and gives a safe road retry without credit', () => {
      const c=g.combat, s=g.state, p=g.player;
      ai.clear(); c.resetForTest(); c.checkpoint=null;
      const slot=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!;
      const prior=s.d.quests.q_gatecrasher, xp=s.d.xp, hud=g.hud;
      const messages:string[]=[];
      g.hud=new Proxy(hud,{get:(target,key)=>key==='log' ? (text:string)=>messages.push(text) : Reflect.get(target,key)});
      try {
        s.d.quests.q_gatecrasher={state:'active',prog:[0]};
        ai.elites=[slot];
        const owner=slot.mob=ai.spawn('mite',{...slot.def,elite:slot.def,noLoot:true,aggro:true});
        const larva=ai.spawn('mite',{level:2,x:65,z:71,aggro:true,noLoot:true});
        larva.summoner=owner;
        p.teleport(65,g.terrain.h(65,70),70,0);
        s.d.hp=2;
        c.recordDamage(1,larva.pos,'Gate larva','Sweep the brood');
        c.recordDamage(10,owner.pos,'Gatecrasher','Dodge the pounce');
        c.die();c.respawn();
        assert.equal(c.lastDefeat.at(-1).amount,1,'recap only counts HP actually lost');
        assert.equal(c.lastDefeat.at(-2).by,'Gate larva');
        assert.deepEqual(messages.filter(text=>text.includes('Gatecrasher')),['Downed by Gatecrasher · Dodge the pounce']);
        assert.ok(Math.hypot(p.pos.x-69,p.pos.z-50)<2);
        assert.equal(s.d.hp,s.maxHp);
        assert.equal(s.d.energy,s.maxEnergy);
        assert.equal(owner.alive||larva.alive,false);
        assert.equal(slot.respawn,0,'a full machine may return immediately');
        assert.equal(s.d.xp,xp);
        assert.equal(g.quests.status('q_gatecrasher'),'active');
        for(let i=0;i<180;i++) c.update(dt,dt);
        assert.ok(c.graceT>0,'a player reading tips stays safe');
        p.teleport(69,g.terrain.h(69,55),55,0);
        for(let i=0;i<20;i++) c.update(dt,dt);
        assert.ok(c.graceT<=0,'setting out ends retry protection');
      } finally {
        g.hud=hud;
        ai.clear();ai.elites=[];
        if(prior) s.d.quests.q_gatecrasher=prior; else delete s.d.quests.q_gatecrasher;
        c.retrySpot=null;c.graceT=0;g.slowT=0;
      }
    });
    await t.test('a dive keeps the fight visible without making Barnacle a valid target', async () => {
      ai.clear();
      const { readMech } = await load('/src/ui/mechRead.ts');
      const locks = g.systems.find((s:any)=>s.constructor.name==='Locks');
      g.interior = 'locks';
      locks.startBoss();
      const barnacle = locks.boss;
      assert.equal(g.selectBoss(),barnacle);
      assert.equal(readMech(g,barnacle).word,'Shell');
      locks.startDive();
      assert.equal(barnacle.aggro,false);
      assert.equal(barnacle.targetable,false);
      assert.equal(g.selectBoss(),barnacle);
      assert.equal(readMech(g,barnacle).answer,'Leave the ring');
      assert.equal(g.combat.strikeTarget(barnacle,1,{source:'melee'}),0);
      g.interior = null;
      assert.equal(g.selectBoss(),null);
      g.interior = 'locks';
      locks.landBoss(false);
      assert.equal(readMech(g,barnacle).word,'Stranded');
      ai.clear();
      assert.equal(g.selectBoss(),null,'a stale encounter cannot hold the bar');
      g.interior=null;
    });
    await t.test('danger marks keep attack time during a pause or slow motion', () => {
      const mark = g.fx.telegraph({shape:0,x:98,y:-210,z:180,radius:3,dur:1.5});
      const tick = (dt:number)=>g.fx.update(.05,g.camera,new Color(0),.002,dt);
      for(let i=0;i<40;i++) tick(0);
      assert.ok(mark.active);
      assert.equal(mark.life,0);
      for(let i=0;i<60;i++) tick(.0125);
      assert.ok(Math.abs(mark.u.uT.value-.5)<.001);
      for(let i=0;i<20;i++) tick(.05);
      assert.equal(mark.active,false);
    });
    await t.test('Hob gets a clear working deck, the dock patrols retaliate, and the retry leads into Big Pallet alone', () => {
      const {player:p,combat:c,state:s,env}=g;
      const hour=env.hour,force=env.forcedHour,job=s.d.quests.q_bigpallet;
      const oldFlags=s.d.flags,home=p.pos.clone(),yaw=p.yaw;
      const dock=g.mobs=new Mobs(g) as any;
      dock.camps=dock.camps.filter((q:any)=>q.def.band===2 && Math.hypot(q.def.x-71,q.def.z-144)<48);
      dock.elites=dock.elites.filter((e:any)=>e.def.id==='big_pallet');
      const step=(x:number,z:number)=>{
        p.teleport(x,g.terrain.h(x,z)+.04,z,Math.atan2(21,4.5));
        g.time+=dt;g.simTime+=dt;c.update(dt,dt);dock.update(dt);g.physics.step(dt);
      };
      const active=()=>dock.list.filter((m:any)=>m.camp && m.aggro);
      try {
        seed=327;env.forcedHour=env.hour=2;
        s.d.quests.q_bigpallet={state:'active',prog:[0,0,0]};
        s.d.flags={...oldFlags,shift_span:1,shift_hob:0,shift_wedge:0};
        c.resetForTest();p.controllable=true;p.dead=false;s.god=true;s.d.level=5;
        for (let f=0;f<90;f++) step(72,183);
        let followed=false;
        for (let f=0;f<260;f++){
          step(72,Math.max(143,183-f*.2));
          if (f<150 && active().length) followed=true;
          if (f>=200) assert.equal(active().length,0,'no passive chase through the working deck');
        }
        assert.ok(followed,'the boat ramp crew still defends its post');
        assert.ok(dock.rescuing);
        const guard=dock.list.find((m:any)=>m.camp?.def.x===80);
        assert.ok(guard);
        guard.takeHit({dmg:1,source:'melee',knock:0,poise:0});
        step(72,143);
        assert.ok(guard.aggro,'engaging a guard intentionally still earns a reply');
        s.d.flags.shift_hob=s.d.flags.shift_wedge=1;
        for (const h of [2,11]){
          dock.clear();dock.spawnQueue=[];dock.scanT=0;dock.attackers.clear();
          for (const camp of dock.camps) for(const slot of camp.slots) slot.respawn=0;
          env.forcedHour=env.hour=h;c.resetForTest();
          for(let f=0;f<90;f++) step(53,140);
          assert.ok(dock.elites[0].mob?.alive);
          assert.ok(dock.list.some((m:any)=>m.camp?.def.x===100));
          assert.equal(dock.list.some((m:any)=>m.camp?.def.night),h===2);
          c.graceT=4;
          for(let f=0;f<320;f++){
            const t=Math.min(1,Math.max(0,f-210)/96);
            step(87+t*19,160.5+t*4.1);
            assert.equal(active().length,0,'no patrol ambush at hour '+h+' frame '+f);
          }
          assert.ok(!dock.rescuing && dock.elites[0].mob.aggro,'only Big Pallet takes the road');
        }
      } finally {
        dock.clear();g.mobs=ai;env.hour=hour;env.forcedHour=force;s.d.flags=oldFlags;
        if(job) s.d.quests.q_bigpallet=job;else delete s.d.quests.q_bigpallet;
        p.teleport(home.x,home.y,home.z,yaw);g.physics.step(dt);
      }
    });
    await t.test('a neutral roll stays manual unless there is room to dodge the imminent forks', () => {
      const {player:p,combat:c,input:i,cameraRig:r,ground}=g;
      const def=new Mobs(g).elites.find(e=>e.def.id==='big_pallet')!.def;
      ai.clear();
      const truck=ai.spawn('pallet',{...def,elite:def,aggro:true,noLoot:true});
      truck.atk=truck.attacks.find((a:any)=>a.id==='ram');
      truck.locked=true;truck.lockYaw=-Math.PI/2;truck.state='windup';
      const floor=ground.ground;
      const baseline=(z=165)=>{
        c.resetForTest();i.discardActions();i.endFrame();i.moveX=i.moveY=0;
        p.teleport(97,g.terrain.h(97,z)+.05,z,Math.PI/2);
        p.controllable=p.grounded=true;p.rolling=p.dead=false;p.downT=-1;p.rollCd=p.stunT=0;
        r.snap(-Math.PI/2,.2);r.setStick(0,0);
      };
      try {
        baseline();
        assert.ok(truck.forkArrival>.4);
        assert.equal(c.forkExit(new Vector3(0,0,1)),null,'no turn at the first warning');
        truck.state='active';truck.startPos.copy(truck.pos);truck.pos.x=101;
        const right=new Vector3(0,0,1);
        assert.ok(truck.forkArrival<=.4 && truck.forkArrival!==null);
        assert.ok(c.forkExit(right)?.z>.99);
        baseline(164.5);
        assert.ok(c.forkExit(right)?.z<-.99,'take the nearer edge');
        baseline();
        ground.ground=function(x:number,y:number,z:number){return z>166?null:floor.call(this,x,y,z);};
        assert.ok(c.forkExit(right)?.z<-.99,'a missing floor on the right selects the left');
        ground.ground=()=>null;
        assert.equal(c.forkExit(right),null,'no automatic side into a drop');
        ground.ground=floor;
        baseline(160);
        assert.equal(c.forkExit(right),null,'outside the lane');
        baseline();
        i.moveY=-1;i.press('dodge');c.update(dt,dt);
        assert.ok(p.rolling && p.rollDir.x<-.99,'a held back direction wins over the side exit');
      } finally {
        ground.ground=floor;ai.clear();p.rolling=false;p.invuln=p.rollCd=0;
        c.resetForTest();i.moveY=0;i.release('dodge');i.endFrame();
      }
    });
    await t.test('an explicit ranged turn meets the moving target once, retaining movement and yielding to look', () => {
      const r=g.cameraRig, origin=new Vector3(97,1,165), to=new Vector3(100,1.25,165);
      const opts={lookX:0,lookY:0,zoom:0,speed:6,moveHeading:Math.PI/2,latch:true};
      const reset=()=>{r.snap(-Math.PI/2,.15);r.setStick(0,1);};
      r.setStance('shooter');
      try {
        for (const hz of [30,60,120]){
          reset();origin.z=165;to.x=100;
          r.recenter(origin,0,to,false,()=>to);
          for(let n=1;n<=hz;n++){
            origin.z=Math.min(169,165+26*n/hz);to.x=Math.max(99,100-7*n/hz);
            r.update(1/hz,origin,opts);
          }
          assert.ok(Math.abs(r.yaw-Math.atan2(-2,4))<.01,'both Rook and the forklift have moved');
          assert.ok(Math.abs(r.moveYaw+Math.PI/2)<.001);
          assert.equal(r.recovery,null);
          const end=r.yaw;to.z=171;r.update(dt,origin,opts);
          assert.equal(r.yaw,end,'no tracking after the turn');to.z=165;
        }
        reset();r.recenter(origin,0,to,false,()=>to);r.update(dt,origin,{...opts,lookX:.4});
        assert.equal(r.recovery,null);
        assert.ok(Math.abs(r.yaw+Math.PI/2-.4)<.001,'manual look wins on the first frame');
        reset();r.recenter(origin,0,to,false,()=>null);r.update(dt,origin,opts);
        assert.equal(r.recovery,null,'losing the counter releases the target');
      } finally {r.setStance('melee');r.setStick(0,0);r.snap(0);}
    });
    await t.test('a requested turn levels the eye camera through one rolling counter', () => {
      const { player:p, view:v, cameraRig:r, combat:c } = g;
      const stance=c.stance, view=r.view, pose={...p.pose}, eyes=p.rig.eyes, rest=p.rig.eyeRest;
      const saved={rolling:p.rolling,landT:p.landT,controllable:p.controllable,dead:p.dead};
      const truck={alive:true,targetable:true,mech:{kind:'ram'},atk:{type:'charge'},
        center:(at:Vector3)=>at.copy(p.pos).add(new Vector3(1.5,1.25,-5))};
      try {
        c.resetForTest();c.stance='shooter';r.setStance('shooter');
        p.rig.eyeRest=new Vector3(0,1.52,0);
        p.rig.eyes=(at:Vector3)=>at.copy(p.pos).add(p.rig.eyeRest);
        Object.assign(p,{rolling:true,landT:1,dead:false,controllable:true});
        const roll=()=>{p.pose.locomotion='roll';p.pose.rollT=.5;return v.feed(dt);};
        const checkRoll=()=>{const f=roll();assert.ok(f.tilt>.09 && f.dip>.4,'ordinary roll still has weight');};
        checkRoll();
        v.recenter();checkRoll();
        c.counterSource=truck;c.counterT=1;
        c.shooter.ads=true;v.recenter();checkRoll();
        c.shooter.ads=false;v.recenter();
        assert.ok(r.recovery?.acquire);
        for(let i=0;i<6;i++){
          const f=roll();
          assert.equal(f.tilt,0,'the roll must not nod past the target during the turn');
          assert.equal(f.dip,0);
        }
        p.rolling=false;p.pose.locomotion='ground';v.feed(dt);
        p.rolling=true;checkRoll();
        const settings=g.state.d.settings, previous=settings.reduceMotion;
        const velocity=p.vel.clone(), phase=p.rollT;
        try {
          settings.reduceMotion=true;
          p.vel.set(0,0,13.2);p.rollT=.5;
          v.recenter();
          assert.equal(r.recovery.duration,0);
          r.update(dt,p.pos.clone().setY(p.pos.y+1),{lookX:0,lookY:0,zoom:0,speed:13,moveHeading:null,fp:roll()});
          assert.equal(r.recovery,null,'reduced motion does not chase after the instant turn');
          const after=Math.atan2(-1.5,8.4);
          assert.ok(Math.abs(r.yaw-after)<.05,'the view accounts for the rest of the roll');
        } finally {settings.reduceMotion=previous;p.vel.copy(velocity);p.rollT=phase;}
      } finally {
        Object.assign(p,saved);Object.assign(p.pose,pose);p.rig.eyes=eyes;p.rig.eyeRest=rest;
        c.resetForTest();c.stance=stance;r.setStance(stance);r.setView(view,true);r.snap(0);
      }
    });
    await t.test('the shoulder markers leave room for a full roll either way on Big Pallet’s approach', () => {
      const {player:p,combat:c,input:i,cameraRig:r,physics:w}=g;
      ai.clear();
      try {
        for(const x of [95.8,96.4,97,97.6,98.2]) for(const side of [-1,1]) {
          c.resetForTest(); i.discardActions(); i.endFrame();
          p.teleport(x,g.terrain.h(x,165)+.05,165,Math.PI/2);
          p.controllable=true; p.rolling=p.dead=false; p.stunT=p.invuln=p.rollCd=0; p.downT=-1;
          r.snap(-Math.PI/2,.2); w.step(dt);
          // Settle on the road, then tap the stick and roll together.
          for(let f=-3;f<18;f++) {
            i.moveX=f===0?side:0; i.moveY=0; r.setStick(i.moveX,0);
            if(f===0) i.press('dodge');
            p.update(dt); c.update(dt,dt); w.step(dt);
            i.endFrame(); if(f===0) i.release('dodge');
          }
          assert.ok(side*(p.pos.z-165)>6.4,'short roll from x='+x+' side '+side);
          assert.ok(Math.abs(p.pos.x-x)<.1,'deflected by scenery from x='+x+' side '+side);
        }
      } finally { c.resetForTest(); i.moveX=0; i.discardActions(); i.endFrame(); }
    });
    await t.test('both of Big Pallet’s lanes reward a late sidestep and a real sword counter at road speed', async () => {
      const {readMech}=await load('/src/ui/mechRead.ts');
      const {player:p,combat:c,state:s,input:i,camera:cam,cameraRig:r}=g;
      const gate=new Mobs(g).elites.find(e=>e.def.id==='big_pallet')!.def;
      ai.camps=[];ai.elites=[];ai.playerHostile=true;
      s.god=false;s.d.level=5;s.d.active=0;s.giveWeapon('shop_blade');s.equip('shop_blade',0);
      s.d.settings.view='third';c.setHolster(false);
      try {
        for(const id of ['charge','ram'])for(const response of ['still','late','prompt','deliberate','tap','left']){
          const sidestep=response!=='still';
          ai.clear();c.resetForTest();c.target=c.chosen=null;c.graceT=g.slowT=g.stopT=0;
          i.discardActions();i.moveX=i.moveY=0;i.endFrame();
          p.teleport(97,g.terrain.h(97,165)+.05,165,Math.PI/2);
          p.controllable=p.grounded=true;p.dead=p.rolling=false;p.invuln=p.rollCd=p.stunT=0;p.downT=-1;
          s.d.hp=s.maxHp;s.d.energy=s.maxEnergy;
          const hp=s.d.hp;
          const m=ai.spawn('pallet',{...gate,elite:gate,aggro:true,noLoot:true});
          m.yaw=-Math.PI/2;m.state='chase';
          const lane=m.attacks.find((a:any)=>a.id===id);
          r.snap(-Math.PI/2,.2);r.setAspect(852/393);
          cam.position.copy(p.pos);cam.position.x-=5;cam.position.y+=3;
          cam.lookAt(m.pos);cam.updateMatrixWorld();
          assert.ok(m.forceAttack(lane));
          assert.equal(readMech(g,m).word,'Ram');
          assert.equal(readMech(g,m).answer,'Wait for the forks');
          let rolled=false,answered=false,ready=0;
          for(let t=0;t<102 && !m.broken;t++) {
            const twist=sidestep && !rolled && m.state==='active' &&
              m.pos.x-p.pos.x < m.radius+1.2+(response==='late' ? .195 : .36)*lane.length/lane.active;
            if(twist) {
              assert.equal(readMech(g,m).answer,'Roll sideways now');
              i.moveX=response==='tap'?0:response==='left'?-1:1;i.press('dodge');rolled=true;
            }
            const reply=c.canAnswer(m);
            if(reply){
              const cue=readMech(g,m);
              assert.equal(cue.word,'Skidding');
              const strike=c.actionBar().find((a:any)=>a.id==='attack');
              assert.equal(strike.label,'Counter');
              assert.equal(strike.charge,cue.frac,'one clock at the target and the button');
              assert.ok(cue.frac>0 && cue.frac<=1);
              if (!ready && (response==='tap' || response==='left')){
                const side=response==='tap'?1:-1;
                assert.ok((p.pos.z-165)*side>3,'tap takes the open side and left always rolls left');
              }
              if (!ready && response==='late') assert.ok(m.pos.distanceTo(p.pos)<5.4,'forks stop within the return stroke');
              ready+=dt;
              if(response!=='deliberate' || ready>=.77){i.press('attack');answered=true;}
            }
            const step=g.slowT>0 ? dt*g.slowK : dt;
            g.time+=dt;g.simTime+=step;g.slowT-=dt;
            p.update(step);c.update(step,dt);ai.update(step);g.physics.step(step);
            i.endFrame();i.moveX=0;
            if(twist)i.release('dodge');
            if(reply)i.release('attack');
          }
          if(sidestep){
            assert.ok(rolled && answered,id+' '+response+' earns a reply');
            assert.equal(hp,s.d.hp);
            assert.ok(m.broken,id+' '+response+' breaks the plate');
          }else{
            assert.ok(s.d.hp<hp,id+' hits a stationary player');
            assert.ok(!answered && !m.broken);
          }
        }
      } finally { ai.clear();c.resetForTest();i.moveX=0;i.endFrame(); }
    });
    await t.test('a defeated gate cuts power to its remaining larva without a free kill or another bite', () => {
      ai.clear(); ai.camps=[]; ai.elites=[]; ai.spawnQueue=[];
      const gate=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!.def;
      const owner=ai.spawn(gate.kind,{...gate,elite:gate,aggro:true,noLoot:true});
      const next=ai.spawn('mite',{x:77,z:74,level:1});
      const spare=ai.spawn('mite',{x:76,z:74,level:1});
      spare.summoner=next;
      const larva=ai.spawn('mite',{x:65,z:73,level:1,aggro:true,noLoot:true});
      larva.summoner=owner;
      g.player.teleport(65,g.terrain.h(65,72),72,0);
      owner.state=larva.state='chase';
      assert.equal(owner.mech.shielded,false);
      assert.ok(larva.forceAttack(larva.attacks.find((a:any)=>a.type==='melee')));
      assert.ok(larva.tele && ai.attackers.has(larva));
      const kills:string[]=[];
      const off=g.state.events.on('kill',(k:any)=>kills.push(k.id));
      try {
        owner.takeHit({dmg:1e6,source:'melee',dirX:0,dirZ:1,knock:0});
        assert.equal(owner.alive,false);
        assert.equal(larva.state,'dead');
        assert.ok(!larva.targetable && !larva.alive && !larva.aggro && !larva.tele);
        assert.equal(ai.attackers.has(larva),false);
        for(let n=0;n<20;n++)ai.update(dt);
        assert.deepEqual(kills,['gatecrasher']);
        assert.ok(!ai.list.includes(larva) && next.alive && spare.alive);
      } finally {off();ai.clear();}
    });
    await t.test('Finish stays bound to the displayed gate through a paired attack on the last visible frame', () => {
      const {combat:c,input:i,interact,player:p,state:s}=g, f=ai.finishers;
      ai.clear(); ai.camps=[]; ai.elites=[]; ai.attackers.clear();
      c.resetForTest(); c.target=c.chosen=null; c.setHolster(false);
      i.discardActions(); i.moveX=i.moveY=0; i.endFrame();
      s.d.active=0;s.d.level=3;s.giveWeapon('shop_blade');s.equip('shop_blade',0);
      s.d.hp=s.maxHp; s.d.energy=s.maxEnergy;
      p.controllable=true; p.dead=p.rolling=false; p.stunT=0; p.downT=-1;
      p.teleport(69.24,g.terrain.h(69.24,78.24),78.24,Math.PI);
      g.physics.step(dt);interact.blocked=false;
      const def=new Mobs(g).elites.find(e=>e.def.id==='gatecrasher')!.def;
      const gate=ai.spawn(def.kind,{...def,elite:def,aggro:true,noLoot:true});
      const other=ai.spawn('pallet',{level:3,x:67,z:78,variant:'elite',aggro:true,noLoot:true});
      const larva=ai.spawn('mite',{level:1,x:64,z:76,aggro:true,noLoot:true});
      larva.summoner=gate;
      for(const m of [gate,other]) {
        m.state='chase';m.hp=m.maxHp*.18; m.forceBreak();
      }
      gate.stT=gate.brokenDur-.04;
      const landed:number[]=[];
      const off=s.events.on('finisher',(e:any)=>landed.push(e.id));
      try {
        c.target=larva;
        f.update(dt);interact.update();
        assert.ok(p.pos.distanceTo(gate.pos)>5.5 && f.eligible(other),'a nearer eligible target competes at the edge of reach');
        assert.equal(f.offer?.id,gate.id,'selected larva resolves to its owner, ahead of a nearer broken elite');
        assert.equal(interact.current?.id,'finisher','use the distance to the shell, not the centre');
        assert.ok(f.remaining>=1.59 && f.remaining===f.window,'a late threshold crossing is readable');
        gate.stT=gate.brokenDur-.01;
        f.update(dt);interact.update();
        assert.ok(f.remaining<dt && f.window>=1.59,'one extension per break');
        c.target=other;
        i.press('attack');i.press('interact');
        c.update(dt,dt);ai.update(dt);interact.update();i.endFrame();
        i.release('attack');i.release('interact');
        assert.equal(f.target?.id,gate.id);
        assert.ok(gate.invuln && !p.controllable);
        let checkedPose=false;
        for(let n=0;n<54;n++){
          p.update(dt);c.update(dt,dt);ai.update(dt);g.physics.step(dt);interact.update();i.endFrame();
          if(!checkedPose && landed.length){
            checkedPose=true;
            assert.equal(p.pose.action,SWORD.breaker.anim);
            assert.equal(p.pose.actionT,SWORD.breaker.hitAt,'pose, sound and first flash share a frame');
          }
        }
        assert.ok(checkedPose);
        assert.deepEqual(landed,[gate.id]);
        assert.equal(f.outcome?.kind,'finished');
        assert.equal(f.outcome?.mob.id,gate.id);
        assert.ok(!gate.alive && !larva.alive && other.alive);
        assert.ok(!f.active && p.controllable);
        assert.equal(other.hp,other.maxHp*.18);
      } finally {off(); ai.clear(); c.resetForTest();i.discardActions(); i.endFrame();}
    });
    await t.test('walking out of a displayed Finish expires it once, and a free Punish reports its actual hit', () => {
      const {combat:c,input:i,interact,player:p}=g,f=ai.finishers;
      p.teleport(65,g.terrain.h(65,78),78,Math.PI);
      const m=ai.spawn('pallet',{level:3,x:65,z:74,variant:'elite',aggro:true,noLoot:true});
      m.state='chase';m.forceBreak();m.stT=m.brokenDur-.1;m.hp=m.maxHp*.15;
      try {
        f.update(dt);interact.update();
        assert.equal(interact.current?.id,'finisher');
        p.teleport(65,g.terrain.h(65,85),85,Math.PI);
        f.update(dt);interact.update();
        assert.equal(f.offer,null);assert.equal(f.outcome?.kind,'expired');
        const dur=m.brokenDur;
        p.teleport(65,g.terrain.h(65,78),78,Math.PI);
        f.update(dt);interact.update();
        assert.equal(m.brokenDur,dur);
        m.hp=m.maxHp;m.freeFinish=1.2;
        f.update(dt);interact.update();
        assert.equal(interact.current.label(),'Punish');
        assert.equal(f.remaining,1.2);
        i.press('interact');c.update(dt,dt);i.endFrame();i.release('interact');
        for(let n=0;n<54;n++)f.update(dt);
        assert.ok(m.alive && m.hp<m.maxHp);
        assert.equal(f.outcome?.kind,'punished');
        for(let n=0;n<30;n++)f.update(dt);
        assert.equal(f.outcome?.kind,'punished','cinematic time does not spend the message');
        for(let n=0;n<15;n++)f.update(dt);
        assert.equal(f.outcome,null);
      } finally {ai.clear(); c.resetForTest();i.discardActions();i.endFrame();}
    });
    await t.test('resting on a lift or beside a low roof leaves the way ahead visible after steering stops', () => {
      const {input:i,camera:cam,player:p,cameraRig:rig}=g;
      const saved=cam.clone(),focus=p.pos.clone(),view=focus.clone(),start=p.pos.clone(),yaw=p.yaw;
      const interior=g.interior;
      const check=(x:number,y:number,z:number,a:number,pitch:number,aspect:number) => {
        const r=g.cameraRig=new rig.constructor(cam,g.physics);
        r.occ=g.chunks.camOcc;r.setAspect(aspect);r.snap(a,pitch);
        if (g.interior) p.placeUnchecked(x,y,z,a+Math.PI);
        else p.teleport(x,y,z,a+Math.PI);
        g.physics.step(dt);
        for(let n=0;n<110;n++){
          r.setStick(0,0);
          g.movers.update(dt); p.update(dt);g.physics.step(dt);i.endFrame();
          focus.copy(p.pos);focus.y++;
          r.update(dt,focus,{lookX:0,lookY:0,zoom:0,moveHeading:p.moveHeading,speed:p.speed2d});
          assert.ok(Math.abs(r.yaw-a)<.025,'resting yaw at '+[x,z,aspect,n]);
          assert.ok(cam.position.distanceTo(focus)>3.2 && cam.getWorldDirection(view).y>-.55,'no overhead cut');
        }
      };
      try {
        p.controllable=true;i.moveX=i.moveY=0;
        check(-11.805,.05,-13.971,Math.PI,.24,393/852);
        check(60,g.terrain.h(60,-11)+.05,-11,0,.24,393/852);
        g.interior='vault';g.vault.reset();g.vault.stage='ascent';
        const lift=g.vault.ascent.lift, speed=lift.speed;
        try {
          lift.t=6.85;lift.speed=0;g.movers.update(dt);
          for(const aspect of [1280/800,852/393,393/852])
            for(const pitch of [.29,.45])check(207.2,-65.77,-36.2,0,pitch,aspect);
        } finally {lift.speed=speed;}
      } finally {
        g.interior=interior;g.cameraRig=rig;cam.copy(saved);
        p.teleport(start.x,start.y,start.z,yaw);g.physics.step(dt);
      }
    });
  } finally {
    Math.random = random;
    Reflect.deleteProperty(globalThis,'innerWidth'); Reflect.deleteProperty(globalThis,'innerHeight');
    await close();
  }
});
