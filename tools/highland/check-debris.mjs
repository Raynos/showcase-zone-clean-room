// On the playable renderer, exercise mixed fragments against their shared pool
// and verify the lowest transformed vertex meets the yard while they settle.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function sample(G, g) {
  G.noCamps(); G.clearMobs(); G.place(50, 15, 0); G.god(true);
  const fx = g.fx, point = g.player.pos.clone();
  point.set(-5, G.ground(-5, -8) + .04, -8);
  const kinds = ['plate', 'strut', 'chunk', 'plank'];
  const meshes = kinds.map(s => fx.group.getObjectByName('Debris ' + s));
  const matrix = g.camera.matrix.clone(), corner = point.clone();
  await G.secs(3);
  for (const kind of kinds) fx.chunks(point, 8, [0xcd975c], .17, .20, kind === 'plank' ? 27 : 1, kind);
  const rests = {}, faces = {};
  let penetration = 0, float = 0;
  for (let i = 0; i < 170; i++) {
    await G.frames(1);
    const slots = {};
    for (const mesh of meshes) {
      const kind = mesh.name.slice(7);
      slots[kind] = 0;
      faces[kind] = mesh.geometry.attributes.position.count;
    }
    for (let d = 0; d < fx.debrisN; d++) {
      const frag = fx.debris[d], slot = slots[frag.shape]++;
      if (!frag.rest) continue;
      const mesh = meshes[kinds.indexOf(frag.shape)];
      mesh.getMatrixAt(slot, matrix);
      const p = mesh.geometry.attributes.position;
      let bottom = Infinity;
      for (let j = 0; j < p.count; j++)
        bottom = Math.min(bottom, corner.fromBufferAttribute(p,j).applyMatrix4(matrix).y);
      const gap = bottom - frag.floor;
      float = Math.max(float, gap); penetration = Math.max(penetration, -gap);
      rests[frag.shape] = (rests[frag.shape] || 0) + 1;
    }
  }
  await G.secs(3);
  const empty = meshes.every(m => !m.visible && !m.count);
  for (let i = 0; i < 300; i++) fx.chunks(point, 1, [0x86715f], 2, .11, 1, kinds[i % kinds.length]);
  await G.frames(1);
  const counts = meshes.map(m => m.count);
  window.debrisResult = { faces, rests, capacity: fx.debrisN, counts, empty, penetration, float };
}

const url = new URL(process.argv[2] || 'http://localhost:5197');
const tier = process.argv[3] || 'medium', session = 'foundry-debris-' + tier;
const page = await connect(browserUrl(session));
try {
  url.search = 'dev&golden&nosw&q=' + tier;
  const source = name => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
  await page.initScript(source('init.js'));
  await page.viewport(402, 874, 1);
  await page.open(url.href);
  await page.eval(source('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:6,name:"fragments",setup:' + sample + '}];GOLDEN.start("fragments")');
  for (let i = 0; i < 240 && await page.eval('GOLDEN.status') === 'running'; i++)
    await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  const r = await page.eval('debrisResult');
  console.log(tier, r);
  assert.equal(new Set(Object.values(r.faces)).size, 4);
  assert.equal(Object.keys(r.rests).length, 4);
  assert(r.penetration < .001 && r.float < .001);
  assert(r.empty && r.capacity === 220 && r.counts.every(n => n > 0));
  assert.equal(r.counts.reduce((a,b) => a+b), 220);
} finally {
  page.close();
  spawnSync('agent-browser', ['--session', session, 'close'], { stdio: 'ignore' });
}
