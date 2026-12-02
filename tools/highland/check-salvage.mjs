// Real drop flight, ground rendering, and inventory collection in a clean game session.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function collect(G, g) {
  G.noCamps(); G.clearMobs(); G.place(57, 6, 0); G.god(true);
  const point = g.player.pos.clone();
  point.x += 12;
  point.y = G.ground(point.x, point.z);
  const st = g.state, start = st.d.scrip;
  for (const id of ['scrap', 'wire', 'lens']) st.removeItem(id, st.count(id));
  st.addItem('scrap', 98, true);
  g.loot.scrip(point, 25, .01);
  g.loot.item(point, 'scrap', 4, .01);
  g.loot.item(point, 'wire', 3, .01);
  g.loot.item(point, 'lens', 1, .01);
  await G.secs(2);
  const onGround = g.scene.children.filter(m => m.name.startsWith('salvage-') && m.count > 0);
  const models = onGround.map(m => ({ name: m.name, vertices: m.geometry.attributes.position.count }));
  G.place(point.x, point.z, 0);
  await G.secs(1.4);
  const first = { scrap: st.count('scrap'), wire: st.count('wire'), lens: st.count('lens'), scrip: st.d.scrip - start };
  st.removeItem('scrap', 4);
  await G.secs(4.8);
  window.salvageResult = { models, first, finalScrap: st.count('scrap'), remaining: g.loot.orbs.length };
}
const session = process.env.MEDIA_SESSION || 'highland-salvage-check';
const page = await connect(browserUrl(session));
try {
  const url = new URL(process.argv[2] || 'http://localhost:5197');
  url.search = 'dev&golden&q=medium&nosw';
  const read = name => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
  await page.initScript(read('init.js'));
  await page.viewport(402, 874, 1);
  await page.open(url.href);
  await page.eval(read('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:105,name:"salvage",setup:' + collect + '}];GOLDEN.start("salvage")');
  for (let i = 0; i < 200 && await page.eval('GOLDEN.status') === 'running'; i++)
    await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  const result = await page.eval('salvageResult');
  console.log(JSON.stringify(result, null, 2));
  assert.equal(new Set(result.models.map(m => m.vertices)).size, 4);
  assert.deepEqual(result.first, { scrap: 99, wire: 3, lens: 1, scrip: 25 });
  assert.equal(result.finalScrap, 98);
  assert.equal(result.remaining, 0);
} finally {
  page.close();
  spawnSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
