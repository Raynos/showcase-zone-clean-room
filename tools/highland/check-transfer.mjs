// Exercise all six lift landings through the normal proximity prompt and input.
// Seed the entry requirements and the two boss-death callbacks to isolate the lift cycle.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function itinerary(G, g) {
  const result = (window.itinerary = {});
  const wait = async (test, label, frames = 750) => {
    if (!(await G.until(test, frames))) throw Error(label + ' timed out');
  };
  const find = (id) => g.interact.list.find((item) => item.id === id);
  const use = async (id, x, y, z, yaw = 0) => {
    G.place(x, z, yaw, y);
    await wait(() => g.interact.current?.id === id, 'Prompt ' + id, 90);
    await G.tap('interact', 2);
  };
  const travel = async (id, interior, x, y, z) => {
    await use(id, x, y, z);
    await wait(() => g.interior === interior && !g.travelling, 'Travel ' + id);
    result[id] = g.interior || 'surface';
  };
  const vault = g.east.lifts.find(({ lift }) => lift.root.name.endsWith('Training Vault')).lift;
  const titan = g.east.lifts.find(({ lift }) => lift.root.name.endsWith('Titan Works')).lift;
  function depth(lift) {
    const a = lift.root.localToWorld(g.player.pos.clone().set(0, 1.63, 1));
    const b = lift.root.localToWorld(g.player.pos.clone().set(0, 1.63, -2.5));
    return g.physics.raycast(a, b.sub(a).normalize(), 9)?.dist ?? 99;
  }
  G.noCamps();
  G.clearMobs();
  G.god(true);
  G.level(20);
  await use('vault_portal', 213, 1.05, 8);
  await G.frames(30);
  if (g.travelling || g.interior || !vault.barrier) throw Error('Locked vault admitted the hero');
  result.deniedDepth = depth(vault);
  g.state.addItem('vault_key', 1);
  await wait(() => vault.open === 1, 'Unlock vault');
  result.readyDepth = depth(vault);
  await travel('vault_portal', 'vault', 213, 1.05, 8);
  await travel('vault_leave', null, 200, -69.7, 73.35);
  await travel('vault_portal', 'vault', 213, 1.05, 8);
  if (find('vault_exit').enabled() || !g.vault.exitLift.barrier) throw Error('Exam exit usable before victory');
  G.place(200, -59, Math.PI, -54);
  g.vault.startBoss();
  await wait(() => g.vault.stage === 'boss', 'Warden enters', 1000);
  g.vault.warden.onDeath();
  await wait(() => g.vault.exitLift.open === 1, 'Exam landing opens');
  await travel('vault_exit', null, 200, -53.5, -82.8);

  if (find('boss_portal').enabled() || !titan.barrier) throw Error('Titan landing open before gauntlet');
  g.state.setFlag('gauntlet_clear');
  await wait(() => titan.open === 1, 'Unlock Titan');
  const approach = find('boss_portal').pos;
  await travel('boss_portal', 'arena', approach.x, 1.2, approach.z);
  const back = find('arena_leave').pos;
  await travel('arena_leave', null, back.x, back.y - 0.7, back.z - 1.0);
  await travel('boss_portal', 'arena', approach.x, 1.2, approach.z);
  if (find('arena_exit').enabled() || g.arena.exitLift.frame.length) throw Error('Victory lift landed before victory');
  g.arena.onTitanDeath();
  await wait(() => g.arena.exitRise === 1, 'Victory lift arrives', 1400);
  const destination = g.arena.exitLift;
  result.landedDepth = depth(destination);
  const x = destination.root.localToWorld(g.player.pos.clone().set(0, 0, 1.0));
  await travel('arena_exit', null, x.x, x.y, x.z);
  result.departed = destination.frame.length === 0;
}

const session = process.env.MEDIA_SESSION || 'transfer-acceptance';
const page = await connect(browserUrl(session));
const golden = (file) => readFileSync(new URL('../golden/' + file, import.meta.url), 'utf8');
try {
  await page.viewport(402, 874, 1);
  await page.initScript(golden('init.js'));
  await page.open((process.argv[2] || 'http://localhost:5284') + '/?dev&golden&q=medium&nosw');
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:120,name:"landings",setup:' + itinerary + '}];GOLDEN.start("landings")');
  for (let i = 0; i < 180 && (await page.eval('GOLDEN.status')) === 'running'; i++)
    await new Promise((r) => setTimeout(r, 1000));
  const result = await page.eval('window.itinerary');
  console.log(result);
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  assert(result.deniedDepth < 1.4 && result.readyDepth > 3.5 && result.landedDepth > 3.5);
  assert(result.departed);
} finally {
  page.close();
  execFileSync('agent-browser', ['--session', session, 'close']);
}
