// Exercise the arena's real slam and punish window. Sample the wear face from
// the exported skin so a change to the shoe or its bind pose trips the check.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

async function check(G, g) {
  G.level(20); G.weapon('shop_blade'); G.heal(); g.hooks.enterArena();
  const arena = g.arena;
  if (!await G.until(() => g.interior === 'arena' && !g.travelling && arena.titan, 700)) throw Error('Arena arrival');
  arena.retry = true; g.player.teleport(80, -180, -100, Math.PI);
  if (!await G.until(() => arena.stage === 'fight' && arena.fist, 900)) throw Error('Arena assembly');
  const boss = arena.titan, rig = boss.rig, mesh = rig.skinned;
  const skeleton = mesh.skeleton, geo = mesh.geometry, p = boss.pos.clone();
  function points(name) {
    const i = skeleton.bones.findIndex(b => b.name === name), vertices = [];
    if (i < 0) throw Error('Missing ' + name);
    for (let j = 0; j < geo.attributes.position.count; j++) {
      if (geo.attributes.skinIndex.getX(j) !== i) continue;
      vertices.push(p.fromBufferAttribute(geo.attributes.position,j)
        .applyMatrix4(mesh.bindMatrix).applyMatrix4(skeleton.boneInverses[i]).clone());
    }
    return vertices;
  }
  const shoe = rig.root.getObjectByName('shoeR'), glass = rig.root.getObjectByName('plantGlass');
  const shoePoints = points('shoeR'), soleY = Math.min(...shoePoints.map(v => v.y));
  const pads = shoePoints.filter(v => v.y < soleY + .002);
  const heights = () => pads.map(v => shoe.localToWorld(p.copy(v)).y - boss.floor);
  const piston = rig.root.getObjectByName('pistonR'), slide = rig.root.getObjectByName('slideR');
  const sleeve = points('slideR').map(v => v.y), pin = points('pistonR').map(v => v.y);
  const barrelEnd = Math.min(...points('foreR').map(v => v.y));
  const sleeveTop = Math.max(...sleeve), sleeveEnd = Math.min(...sleeve), pinTop = Math.max(...pin);
  const result = window.hammerResult = { rise: 0, impact: [], held: 0, error: 0, offset: 0, overlap: Infinity, lit: 0, recovery: 0, hits: 0, incoming: 0 };
  const attack = boss.def.attacks.find(a => a.id === 'fist');
  const hit = arena.fist.takeHit.bind(arena.fist);
  arena.fist.takeHit = h => { const before = boss.hp, r = hit(h); if (r && boss.hp < before && h.source === 'melee') result.hits++; return r; };
  let damage = false;
  const hurt = g.combat.hurtPlayer.bind(g.combat);
  g.combat.hurtPlayer = (...args) => {
    const hp = g.state.d.hp, r = hurt(...args);
    if (args[3] === boss && boss.atk?.id === 'fist') { damage = true; result.incoming = hp - g.state.d.hp; }
    return r;
  };
  const hero = g.player;
  hero.teleport(boss.pos.x - 1.5, boss.floor, boss.pos.z + 5.6, Math.PI);
  hero.invuln = 0;
  await G.frames(10);
  if (!boss.forceAttack(attack)) throw Error('Fist unavailable');
  const sample = () => {
    const h = heights();
    result.overlap = Math.min(result.overlap, slide.position.y + sleeveTop - barrelEnd,
      piston.position.y + pinTop - slide.position.y - sleeveEnd);
    if (boss.state === 'windup') result.rise = Math.max(result.rise, Math.min(...h));
    if (damage && !result.impact.length) result.impact = [Math.min(...h), Math.max(...h)];
    if (arena.fist.targetable) {
      result.held++; result.error = Math.max(result.error, ...h.map(Math.abs));
      rig.sockets.handR.getWorldPosition(p);
      result.offset = Math.max(result.offset, Math.hypot(p.x-arena.fist.pos.x, p.z-arena.fist.pos.z));
      if (glass.scale.x > .99) result.lit++;
    }
  };
  if (!await G.until(() => { sample(); return arena.fistLeft > 0; }, 220)) throw Error('Fist did not plant');
  await G.until(() => { sample(); return arena.fistLeft < 1.85; }, 250);
  const f = arena.fist, away = f.pos.clone().sub(boss.pos);
  away.y = 0; away.normalize();
  hero.teleport(f.pos.x+away.x*2.9,boss.floor,f.pos.z+away.z*2.9,Math.atan2(-away.x,-away.z));
  g.combat.target = f;
  for (let i = 0; i < 5 && !result.hits && arena.fistLeft > 0; i++) {
    await G.tap('attack', 4); await G.frames(10); sample();
  }
  await G.until(() => { sample(); return arena.fistLeft <= 0; }, 260);
  await G.frames(32); result.recovery = Math.min(...heights()); result.off = glass.scale.x < .001;
  // A second slam during the arena cooldown deals damage but offers no
  // punish window. Its shoe must stay dark even while the ram is extended.
  hero.teleport(boss.pos.x, boss.floor, boss.pos.z+10, Math.PI);
  if (!boss.forceAttack(attack)) throw Error('Second fist unavailable');
  let active = false;
  result.falseSignal = false;
  const recovered = await G.until(() => {
    if (boss.state === 'active') active = true;
    if (arena.fist.targetable || glass.scale.x > .99) result.falseSignal = true;
    return active && boss.state === 'recover';
  }, 250);
  if (!recovered) throw Error('Second slam did not finish');

}

const page = await connect(browserUrl(process.env.MEDIA_SESSION || 'titan-hammer'));
try {
  const golden = f => readFileSync(new URL('../golden/'+f, import.meta.url),'utf8');
  await page.initScript(golden('init.js')); await page.viewport(874,402,1);
  await page.open((process.argv[2] || 'http://localhost:5173')+'/?dev&golden&nosw&q=medium');
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:120,name:"hammer",setup:'+check+'}];GOLDEN.start("hammer")');
  for (let i=0;i<240 && await page.eval('GOLDEN.status')==='running';i++) await new Promise(r=>setTimeout(r,500));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const r = await page.eval('hammerResult'); console.log(JSON.stringify(r));
  assert(r.incoming > 0 && r.rise > 9 && r.impact.length === 2);
  assert(r.impact.every(h => Math.abs(h)<.04) && r.held > 10 && r.error < .05);
  assert(r.offset < .05 && r.overlap > .08 && r.recovery > .4);
  assert(r.lit >= r.held-2 && r.off && !r.falseSignal && r.hits > 0);
} finally { page.close(); }
