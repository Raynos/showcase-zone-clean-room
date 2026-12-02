// Starts an isolated golden session against a local game build.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function encounters(G, g) {
  G.noCamps();
  const x = 64, z = 6;
  async function reset(level) {
    G.clearMobs();
    G.god(false);
    G.level(level);
    G.heal();
    G.place(x, z, Math.PI / 2);
    g.player.invuln = 0;
    g.player.sinceCombat = 0;
    await G.frames(10);
    G.cam(0, .10, 1);
  }
  const results = {};
  for (const mode of ['stationary', 'lateDodge', 'constantJog']) {
    await reset(1);
    const mite = G.spawn('mite', x, z - 5, { level: 1, aggro: true });
    mite.gcd = 99;
    await G.settleMobs();
    mite.gcd = 99;
    if (mode === 'constantJog') {
      g.input.keys.add('KeyD');
      await G.frames(17);
    }
    const hp = g.state.d.hp;
    const pounce = mite.attacks.find(a => a.id === 'pounce');
    if (!mite.forceAttack(pounce)) throw Error('Pounce did not start');
    await G.until(() => mite.state === 'windup' && mite.locked, 100);
    const locked = mite.aimPt.clone();
    const lead = Math.hypot(locked.x - g.player.pos.x, locked.z - g.player.pos.z);
    await G.until(() => mite.state === 'active', 70);
    if (mode === 'lateDodge') {
      g.input.keys.add('KeyD');
      await G.frames(2);
      await G.tap('dodge', 2);
      g.input.keys.delete('KeyD');
    }
    await G.until(() => mite.state === 'recover', 100);
    g.input.keys.delete('KeyD');
    const impact = Math.hypot(g.player.pos.x - mite.pos.x, g.player.pos.z - mite.pos.z);
    results[mode] = { damage: hp - g.state.d.hp, drift: locked.distanceTo(mite.aimPt), lead, impact };
  }

  await reset(1);
  G.god(true);
  const camp = g.mobs.camps.find(c => c.def.band === 1);
  for (const [dx, dz] of [[2, -2], [0, -1.6], [-2, 1], [2, 3]]) {
    G.spawn('mite', x + dx, z + dz, { camp, level: 1, aggro: true });
  }
  let peak = 0, starts = 0, previous = new Set();
  for (let i = 0; i < 600; i++) {
    await G.frames(1);
    const active = new Set(g.mobs.list.filter(m => m.state === 'windup' || m.state === 'active').map(m => m.id));
    peak = Math.max(peak, active.size);
    for (const id of active) if (!previous.has(id)) starts++;
    previous = active;
  }
  results.pack = { peak, starts };

  await reset(2);
  const st = g.state;
  st.addScrip(120);
  st.addItem('scrap', 4);
  async function bladeTrial() {
    G.clearMobs();
    const target = G.spawn('mite', x, z + 2.1, { level: 2, aggro: false });
    await G.settleMobs();
    const hp = target.hp, damage = [];
    while (target.alive && damage.length < 10) {
      window.__golden.seed(9286 + damage.length);
      const before = target.hp;
      g.combat.strikeTarget(target, 1, { source: 'melee', quiet: true, knock: 0 });
      damage.push(before - target.hp);
    }
    return { hp, power: st.attackPower, damage };
  }
  results.beforeForge = await bladeTrial();
  G.clearMobs();
  g.panels.tinker();
  await G.frames(2);
  const buy = document.querySelector('[data-a="buy"][data-v="forge"]');
  const finish = () => {
    let value;
    g.player.weaponModel.object.traverse(o => { if (o.isSkinnedMesh) value = o.material.forgeFinish.value; });
    return value;
  };
  results.forgeOffer = { quote: buy.closest('.upg').textContent, from: finish() };
  for (const type of ['pointerdown', 'pointerup']) buy.dispatchEvent(new PointerEvent(type, {
    bubbles: true, pointerId: 1, pointerType: 'touch', clientX: 20, clientY: 20,
  }));
  g.panels.close();
  if (st.up('forge') !== 1) throw Error('Workshop did not complete Forge I');
  results.forgeOffer.to = finish();
  results.afterForge = await bladeTrial();
  // Start an uninterrupted joust, add a static wall in its committed lane,
  // then let physics, the attack state machine and Sir Nibbles resolve it.
  await reset(5);
  G.place(x, z + 9, Math.PI);
  const elite = g.mobs.elites.find(e => e.def.id === 'sir_nibbles').def;
  const knight = G.spawn(elite.kind, x, z, { level: elite.level, variant: elite.variant, elite, aggro: true });
  await G.settleMobs();
  const joust = knight.attacks.find(a => a.id === 'joust');
  if (!knight.forceAttack(joust)) throw Error('Joust did not start');
  await G.until(() => knight.state === 'active', 150);
  knight.interrupt(.5);
  const protectedInFlight = knight.state === 'active';
  const dx = Math.sin(knight.lockYaw), dz = Math.cos(knight.lockYaw);
  const wall = g.physics.addBox(knight.pos.x + dx*5, knight.pos.y + 1, knight.pos.z + dz*5, 2, 2, .4, knight.lockYaw);
  try {
    if (!await G.until(() => knight.fired === 2, 120)) throw Error('The joust did not strike the wall');
    await G.frames(8);
    const state = knight.state, multiplier = knight.stunTaken;
    await G.frames(120);
    const held = knight.state === 'stun';
    await G.until(() => knight.state !== 'stun', 100);
    results.joust = { protectedInFlight, state, multiplier, held, exited: knight.state !== 'stun' };
  } finally {
    g.physics.remove(wall);
  }
  window.encounterResults = results;
}

const session = process.env.MEDIA_SESSION || 'highland-encounters';
const browser = await connect(browserUrl(session));
try {
  const url = new URL(process.argv[2] || 'http://localhost:5197');
  url.search = 'dev&golden&q=medium';
  const golden = file => readFileSync(new URL('../golden/' + file, import.meta.url), 'utf8');
  await browser.initScript(golden('init.js'));
  await browser.viewport(720, 480, 1);
  await browser.open(url.href);
  await browser.eval(golden('lib.js'));
  await browser.eval('GOLDEN.scenes = [{ n: 98, name: "encounters", setup: ' + encounters + ' }]; GOLDEN.start("encounters")');
  for (let n = 0; n < 180 && await browser.eval('GOLDEN.status') === 'running'; n++) {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.equal(await browser.eval('GOLDEN.status'), 'done', await browser.eval('GOLDEN.error'));
  const r = await browser.eval('window.encounterResults');
  console.log(JSON.stringify(r, null, 2));
  assert(r.stationary.damage > 0 && r.constantJog.damage > 0);
  assert.equal(r.lateDodge.damage, 0);
  for (const mode of ['stationary', 'lateDodge', 'constantJog']) assert(r[mode].drift < 1e-5);
  assert.equal(r.pack.peak, 1);
  assert(r.pack.starts >= 2);
  assert.equal(r.beforeForge.hp, r.afterForge.hp);
  assert(r.beforeForge.damage.length > r.afterForge.damage.length);
  assert.equal(r.forgeOffer.from, 0);
  assert(r.forgeOffer.to > 0);
  assert(r.forgeOffer.quote.includes('12.7 → 14.6 attack'));
  assert(r.joust.protectedInFlight);
  assert.equal(r.joust.state, 'stun');
  assert.equal(r.joust.multiplier, 1.4);
  assert(r.joust.held && r.joust.exited);
} finally {
  browser.close();
  execFileSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
