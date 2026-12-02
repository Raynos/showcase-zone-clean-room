// Walk the freight stairs using the shipping stick, jump and interact inputs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function climb(G) {
  const g = game, p = g.player, inp = g.input, cam = g.cameraRig;
  const { L1: base, vista_stack: vista } = g.dressing.info.anchors;
  const c = Math.cos(vista.yaw), s = Math.sin(vista.yaw);
  const world = (x, z) => [base.x + x * c + z * s, base.z - x * s + z * c];
  const result = window.stackRun = { landings: [], cog: false, opened: false };
  G.clearMobs(); G.noCamps(); G.place(...world(-4.65, 5.04), 0, base.y); G.god();
  await G.frames(20);
  async function walk(x, z, height) {
    const [gx, gz] = world(x, z);
    for (let tick = 0; tick < 240; tick += 2) {
      const dx = gx - p.pos.x, dz = gz - p.pos.z, distance = Math.hypot(dx, dz);
      if (distance < 0.25 && p.grounded && Math.abs(p.pos.y - base.y - height) < 0.22) {
        inp.stick.active = false; inp.release('jump');
        result.landings.push(Number((p.pos.y - base.y).toFixed(2)));
        return;
      }
      const f = cam.forward(p.pos.clone()), mag = Math.min(.86, distance * 2.0);
      inp.stick.active = true;
      inp.stick.x = (-f.z * dx + f.x * dz) * mag / Math.max(.001, distance);
      inp.stick.y = -(f.x * dx + f.z * dz) * mag / Math.max(.001, distance);
      if (p.grounded && p.pos.y < base.y + height - 0.35) inp.press('jump');
      await G.frames(2);
      if (p.vel.y < 0.3 || p.grounded) inp.release('jump');
    }
    throw Error('Failed to land at '+[x,z,height]+' from '+JSON.stringify(p.pos)+' after '+JSON.stringify(result.landings));
  }
  for (let n = 0; n < 7; n++) await walk(-3.2 + 1.1 * n, 5.04, (n + 1) * 6 / 7);
  result.cog = g.state.found('cog_b1_0');
  await walk(4.70, 4.50, 6);
  for (let n = 0; n < 6; n++) await walk(4.83, 3.49 - 1.1 * n, (n + 1) * 5 / 6 + 6);
  await walk(3.34, -2.01, 11);
  await walk(2.86, -1.40, 11);
  inp.stick.active = false;
  await G.frames(16);
  result.prompt = g.interact.current?.id;
  await G.tap('interact', 2);
  await G.frames(24);
  result.opened = g.state.found('chest_b1_0');
}

const session = process.env.MEDIA_SESSION || 'highland-freight-stairs';
const page = await connect(browserUrl(session));
try {
  await page.viewport(402,874,1);
  await page.initScript(readFileSync(new URL('../golden/init.js',import.meta.url),'utf8'));
  await page.open((process.argv[2] || 'http://localhost:5284')+'/?dev&golden&q=medium&nosw');
  await page.eval(readFileSync(new URL('../golden/lib.js',import.meta.url),'utf8'));
  await page.eval('GOLDEN.scenes=[{n:94,name:"stock",setup:'+climb+'}];GOLDEN.start("stock")');
  for (let n = 0; n < 450 && await page.eval('GOLDEN.status') === 'running'; n++) await new Promise(r=>setTimeout(r,280));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const result = await page.eval('stackRun');
  console.log(result);
  assert.equal(result.landings.length,16);
  assert.equal(result.cog,true);
  assert.equal(result.opened,true);
} finally {
  page.close();
  execFileSync('agent-browser',['--session',session,'close']);
}
