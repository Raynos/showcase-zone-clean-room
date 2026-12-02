// The named Arc Field encounter. Read the forged head and rubber soles from
// the exported skin at damage dispatch, then exercise its actual deadline.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

async function exercise(G,g) {
  G.level(18); G.weapon('arc_cutter'); G.heal();
  for (const id of ['g12','g23','g34','g45','g56']) g.state.setFlag('gate_'+id);
  G.place(75,-150,0);
  if (!await G.until(() => g.mobs.list.some(m=>m.kind==='foreman' && m.alive && m.state!=='spawn'),300)) throw Error('Unit 7 did not arrive');
  const boss = g.mobs.list.find(m=>m.kind==='foreman' && m.alive), rig = boss.rig, mesh = rig.skinned;
  const clock = boss.mech.trick('deadline'), pointer = rig.root.getObjectByName('deadlineHand'), flag = rig.root.getObjectByName('overtimeFlag');
  const hand = rig.root.getObjectByName('wrench'), boots = ['bootL','bootR'].map(name=>rig.root.getObjectByName(name));
  const p = boss.pos.clone(), hero = g.player;
  const result = window.foremanCheck = { hits: [], carry: Infinity, boots: [], clock: [] };

  function vertices(bone) {
    const skeleton = mesh.skeleton, index = skeleton.bones.indexOf(bone), geo = mesh.geometry;
    const positions = geo.attributes.position, skin = geo.attributes.skinIndex, seen = new Map();
    for (let i=0;i<skin.count;i++) {
      if (skin.getX(i)!==index) continue;
      p.fromBufferAttribute(positions,i).applyMatrix4(mesh.bindMatrix).applyMatrix4(skeleton.boneInverses[index]);
      const key = [p.x,p.y,p.z].map(x=>Math.round(x*1000)).join(',');
      if (!seen.has(key)) seen.set(key,p.clone());
    }
    return [...seen.values()];
  }
  const head = vertices(hand).filter(v=>v.z>1.38);
  const treads = boots.map(b=>vertices(b).filter(v=>v.y<-.237));
  const gap = (bone,points) => {
    let distance = Infinity;
    for (const v of points) {
      bone.localToWorld(p.copy(v));
      distance = Math.min(distance,p.y-g.terrain.h(p.x,p.z));
    }
    return distance;
  };
  function reach() {
    let distance = Infinity;
    for (const v of head) {
      hand.localToWorld(p.copy(v));
      const dy = Math.max(0,p.y-hero.pos.y-1.76,hero.pos.y+.38-p.y);
      distance = Math.min(distance,Math.hypot(p.x-hero.pos.x,dy,p.z-hero.pos.z));
    }
    return distance;
  }
  function approach(distance) {
    const angle = 1.27;
    G.place(boss.pos.x+Math.sin(angle)*distance,boss.pos.z+Math.cos(angle)*distance,angle+Math.PI);
    g.combat.target = boss;
  }
  const hurt = g.combat.hurtPlayer.bind(g.combat);
  let incoming;
  g.combat.hurtPlayer = (...args) => {
    const hp = g.state.d.hp, r = hurt(...args);
    if (args[3]===boss && hp>g.state.d.hp) incoming = { id:boss.atk?.id, damage: hp-g.state.d.hp };
    return r;
  };
  for (const id of ['wrench','overhead']) {
    G.heal(); hero.invuln = 0; approach(3.04); await G.frames(6); incoming = null;
    if (!boss.forceAttack(boss.attacks.find(a=>a.id===id))) throw Error('Attack unavailable '+id);
    if (!await G.until(()=>incoming?.id===id,220)) throw Error('Missing damage from '+id);
    result.hits.push({ ...incoming, clearance:gap(hand,head), reach:reach() });
    result.boots.push(boots.map((b,i)=>gap(b,treads[i])));
    if (!await G.until(()=>boss.pose.action==='recover' && boss.pose.t>.65,200)) throw Error('Missing recovery from '+id);
    result.carry = Math.min(result.carry,gap(hand,head));
  }
  G.heal(); hero.invuln = 300; approach(12); await G.frames(7);
  if (!boss.forceAttack(boss.attacks.find(a=>a.id==='toss'))) throw Error('Toss unavailable');
  if (!await G.until(()=>boss.pose.action==='attack3' && boss.pose.t>.31,200)) throw Error('Toss did not release');
  result.tossRings = rig.root.getObjectByName('blast').scale.x;
  function readClock() {
    return { fraction:clock.clock, overtime:clock.overtime, angle:pointer.rotation.z, flag:flag.rotation.x };
  }
  await G.until(()=>clock.clock>.45 && !clock.overtime,2800);
  result.clock.push(readClock());
  await G.until(()=>clock.overtime,2800);
  result.clock.push(readClock());
  boss.breakImmune = 0; boss.forceBreak(); await G.frames(4);
  result.clock.push(readClock());
}

const page = await connect(browserUrl(process.env.MEDIA_SESSION || 'foreman-check'));
try {
  const golden = f=>readFileSync(new URL('../golden/'+f,import.meta.url),'utf8');
  await page.initScript(golden('init.js')); await page.viewport(874,402,1);
  await page.open((process.argv[2] || 'http://localhost:5173')+'/?dev&golden&nosw&q=medium');
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:121,name:"foreman",setup:'+exercise+'}];GOLDEN.start("foreman")');
  for (let i=0;i<350 && await page.eval('GOLDEN.status')==='running';i++) await new Promise(r=>setTimeout(r,500));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const r = await page.eval('foremanCheck'); console.log(JSON.stringify(r));
  const [swipe,overhead] = r.hits;
  assert.equal(swipe.id,'wrench'); assert(swipe.damage>0 && swipe.reach<.52);
  assert.equal(overhead.id,'overhead'); assert(overhead.damage>0 && Math.abs(overhead.clearance)<.045);
  assert(r.boots.flat().every(h=>h>-.015 && h<.035));
  assert(r.carry>.10 && r.tossRings<.03);
  const [running,overtime,reset] = r.clock, end = 132*Math.PI/180;
  assert(running.fraction>.4 && !running.overtime && Math.abs(running.angle-(1-2*running.fraction)*end)<.02);
  assert(overtime.overtime && Math.abs(overtime.angle+end)<.02 && Math.abs(overtime.flag-Math.PI)<.01);
  assert(!reset.overtime && reset.fraction<.05 && Math.abs(reset.angle-end)<.02 && reset.flag===0);
} finally { page.close(); }
