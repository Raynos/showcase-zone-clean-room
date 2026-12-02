// Exercise the public gangway, open cargo hatch and return to the turning yard.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function boarding(G, g) {
  G.level(5); g.state.setFlag('gate_g12'); g.player.invuln = 300;
  g.state.d.settings.autoFollow = false;
  const yaw = -.24, cos = Math.cos(yaw), sin = Math.sin(yaw);
  const world = (x, z) => [79.6 + cos * x + sin * z, 174.8 - sin * x + cos * z];
  const player = g.player, pos = player.pos;
  const origin = pos.clone(), down = pos.clone().set(0, -1, 0);
  function surface(lx, lz) {
    const [x, z] = world(lx, lz);
    const hit = g.physics.raycast(origin.set(x, 12, z), down, 24, 0xffff0001);
    if (!hit) throw Error('Missing walking surface');
    return { y: hit.point.y, normal: hit.normal.y, grade: g.terrain.h(x, z) };
  }
  const result = window.dockCheck = { landings: [], ramp: [] };
  const toe = world(-8.52, 7.65), top = world(-2.23, 1.88);
  G.place(...toe, Math.atan2(top[0] - toe[0], top[1] - toe[1]));
  await G.frames(15);
  for (let i = 0; i <= 10; i++) result.ramp.push(surface(-7.7 + 5.47 * i / 10, 6.9 - 5.02 * i / 10));
  async function walk(name, lx, lz) {
    const [x, z] = world(lx, lz), stick = g.input.stick;
    for (let i = 0; i < 190; i++) {
      const dx = x - pos.x, dz = z - pos.z, distance = Math.hypot(dx, dz);
      if (distance < .14) break;
      const fx = -Math.sin(g.cameraRig.yaw), fz = -Math.cos(g.cameraRig.yaw);
      stick.active = true;
      stick.x = (-dx * fz + dz * fx) / distance * .64;
      stick.y = -(dx * fx + dz * fz) / distance * .64;
      await G.frames(3);
    }
    stick.active = false; stick.x = 0; stick.y = 0;
    await G.frames(6);
    const floor = surface(lx, lz);
    result.landings.push({      
name, error: Math.hypot(x - pos.x, z - pos.z), feet: pos.y, grounded: player.grounded,
      clearance: pos.y - floor.y, aboveGrade: pos.y - floor.grade    
});
  }
  await walk('halfway', -4.95, 4.38);
  await walk('deck', -2.13, 1.78);
  await walk('companionway', -2.02, 2.45);
  await walk('hold', .91, 2.45);
  await walk('port deck', -2.02, 2.45);
  await walk('port walkway', -2, -3.68);
  await walk('bow', -.73, -6.45);
  await walk('port return', -2, -3.68);
  await walk('gangway head', -2.23, 1.88);
  await walk('yard', -8.25, 7.43);
}

const page = await connect(browserUrl(process.env.MEDIA_SESSION || 'dock-lighter-check'));
try {
  const golden = f => readFileSync(new URL('../golden/' + f, import.meta.url), 'utf8');
  await page.initScript(golden('init.js')); await page.viewport(874, 402, 1);
  await page.open((process.argv[2] || 'http://localhost:5173') + '/?dev&golden&nosw&q=medium');
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:123,name:"lighter",setup:' + boarding + '}];GOLDEN.start("lighter")');
  for (let i = 0; i < 320 && await page.eval('GOLDEN.status') === 'running'; i++) await new Promise(r => setTimeout(r, 500));
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  const r = await page.eval('dockCheck'); console.log(JSON.stringify(r));
  assert(r.landings.every(p => p.grounded && p.error < .34 && Math.abs(p.clearance) < .13));
  assert(r.landings[1].feet - r.landings[3].feet > .70 && r.landings[6].aboveGrade > 2);
  assert(r.landings.at(-1).aboveGrade < .13);
  assert(r.ramp.slice(1, -1).every((p, i) => p.y >= r.ramp[i].y - .02 && p.y - r.ramp[i].y < .43 && p.normal > .89));
} finally { page.close(); }
