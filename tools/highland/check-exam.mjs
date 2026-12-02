// Verify the Warden's lamp lenses and answer two steps using normal rifle and sword inputs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function check(G, g) {
  G.level(14); G.god(true); G.weapon('rivet_rifle');
  g.hooks.enterVault();
  await G.until(() => g.interior === 'vault' && !g.travelling, 600);
  await G.secs(.5);
  g.player.teleport(200, -54, -58, Math.PI);
  g.vault.startBoss();
  await G.until(() => g.vault.stage === 'boss', 900);
  const boss = g.vault.warden;
  // Advance the encounter to the exam without stagger-locking the examiner.
  for (let i = 0; i < 24 && boss.phase < 3; i++) {
    boss.takeHit({ dmg: boss.maxHp * .13, poise: 0, crit: false, dirX: 0, dirZ: -1, knock: 0, heavy: false, source: 'skill', color: 0xffffff });
    await G.frames(8);
  }
  const exam = g.vault.exam;
  if (!await G.until(() => !!exam.next, 800)) throw Error('Final exam inactive at boss phase ' + boss.phase);
  // Approach each socket from the chamber aisle at ordinary eye height.
  const aisle = p => p.top.clone().set(exam.cx - p.pos.x, 0, exam.cz - p.pos.z).normalize();
  const result = window.examResult = { clear: 0, glass: 0, stoneBlocked: false, ranged: false, melee: false };
  for (const p of exam.pillars) {
    const eye = p.top.clone().addScaledVector(aisle(p), 8);
    eye.y = p.pos.y + 1.62;
    const dir = p.top.clone().sub(eye), length = dir.length();
    dir.normalize();
    if (!g.physics.raycast(eye, dir, length - .18)) result.clear++;
    if (p.shotSphere?.center.distanceTo(p.lamp.getWorldPosition(p.top.clone())) < .01) result.glass++;
  }

  const first = exam.next, inward = aisle(first);
  const stand = first.pos.clone().addScaledVector(inward, 8);
  const yaw = Math.atan2(inward.x, inward.z);
  g.player.teleport(stand.x, first.pos.y + .05, stand.z, yaw + Math.PI);
  g.cameraRig.setView('first', true);
  G.cam(yaw, 0);
  await G.frames(10);
  async function fireAt(point) {
    // First-person aim uses the current eye location, including the camera's head offset.
    for (let i = 0; i < 3; i++) {
      const d = point.clone().sub(g.camera.position);
      G.cam(Math.atan2(-d.x, -d.z), -Math.atan2(d.y, Math.hypot(d.x, d.z)));
      await G.frames(4);
    }
    const ammo = g.combat.shooter.mag;
    await G.tap('attack', 3);
    await G.frames(5);
    return g.combat.shooter.mag === ammo - 1;
  }
  const masonry = first.top.clone();
  masonry.y -= 2;
  result.stoneBlocked = await fireAt(masonry) && exam.got === 0;
  await G.until(() => g.combat.shooter.fireCd <= 0, 160);
  const beforeGlass = exam.got;
  result.ranged = await fireAt(first.top) && exam.got === beforeGlass + 1;
  if (!result.ranged) return;
  G.weapon('shop_blade');
  const next = exam.next, side = aisle(next), feet = next.pos.clone().addScaledVector(side, 2.05);
  const facing = Math.atan2(next.pos.x - feet.x, next.pos.z - feet.z);
  g.player.teleport(feet.x, next.pos.y + .04, feet.z, facing);
  g.cameraRig.setView('third', true);
  G.cam(facing + Math.PI, .16);
  await G.frames(8);
  await G.tap('attack', 4);
  await G.until(() => exam.got === 2, 80);
  result.melee = exam.got === 2;
}
const session = process.env.MEDIA_SESSION || 'highland-exam-check';
const page = await connect(browserUrl(session));
try {
  const url = new URL(process.argv[2] || 'http://localhost:5197');
  url.search = 'dev&golden&q=medium';
  const golden = name => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
  await page.initScript(golden('init.js'));
  await page.viewport(860, 480, 1);
  await page.open(url.href);
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:107,name:"exam",setup:' + check + '}];GOLDEN.start("exam")');
  for (let i = 0; i < 180 && await page.eval('GOLDEN.status') === 'running'; i++) {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  const result = await page.eval('window.examResult');
  console.log(JSON.stringify(result, null, 2));
  assert.equal(result.clear, 8, 'All eight lamps should be visible from the aisle');
  assert.equal(result.glass, 8, 'Each lamp should register a shot at its visible glass');
  assert(result.stoneBlocked, 'Shooting bare masonry should leave the question unchanged');
  assert(result.ranged, 'A rifle round into the first lens should advance the question');
  assert(result.melee, 'A sword strike on the second pillar should advance it again');
} finally {
  page.close();
  execFileSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
