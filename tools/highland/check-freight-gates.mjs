// Measure collider clearance at three heights on every ridge crossing while the hoist runs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function crossing(G, g) {
  G.clearMobs();
  G.noCamps();
  const gates = g.east.gates;
  const heights = [0.9, 2.1, 4];
  const ray = (gt, height) => {
    const direction = g.player.pos.clone().set(Math.sin(gt.yaw), 0, Math.cos(gt.yaw));
    const from = g.player.pos
      .clone()
      .set(gt.x, gt.y + height, gt.z)
      .addScaledVector(direction, -1.1);
    return !!g.physics.raycast(from, direction, 2.2);
  };
  const rows = (window.crossingResults = []);
  const read = () => gates.map((gt) => heights.map((h) => ray(gt, h)));
  const before = read();
  for (const gt of gates) if (!gt.def.lock || gt.def.lock === 'foreman') g.state.setFlag('gate_' + gt.def.id);
  G.level(10);
  const missed = !(await G.until(() => gates.every((gt) => gt.want), 100));
  if (missed) throw Error('An unlocked road gate did not begin to lift');
  const frames = [];
  while (gates.some((gt) => gt.open < 1)) {
    await G.frames(2);
    frames.push({ t: gates[0].open, blocked: read() });
  }
  await G.frames(3);
  const after = read();
  for (const [k, gt] of gates.entries()) {
    rows.push({
      id: gt.def.id,
      before: before[k],
      after: after[k],
      clears: heights.map((_, h) => frames.find((f) => !f.blocked[k][h])?.t ?? null),
    });
  }
}

const session = process.env.MEDIA_SESSION || 'freight-gate-clearance';
const page = await connect(browserUrl(session));
const url = new URL(process.argv[2] || 'http://localhost:5197');
url.search = 'dev&golden&nosw&q=medium';
try {
  const lib = (name) => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
  await page.initScript(lib('init.js'));
  await page.viewport(402, 874, 1);
  await page.open(url.href);
  await page.eval(lib('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:97,name:"crossings",setup:' + crossing + '}]; GOLDEN.start("crossings")');
  for (let i = 0; i < 360; i++) {
    const state = await page.eval('GOLDEN.status');
    if (state === 'error') throw Error(await page.eval('GOLDEN.error'));
    if (state === 'done') break;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.equal(await page.eval('GOLDEN.status'), 'done');
  const rows = await page.eval('crossingResults');
  assert.equal(rows.length, 7);
  for (const row of rows) {
    assert.deepEqual(row.before, [true, true, true], row.id + ' closed');
    assert.deepEqual(row.after, [false, false, false], row.id + ' parked');
    const [low, mid, high] = row.clears;
    assert(low > 0 && mid > low && high > mid && high < 1, row.id + ' rising clearance ' + row.clears);
  }
  console.log(JSON.stringify(rows));
} finally {
  page.close();
  execFileSync('agent-browser', ['--session', session, 'close'], { stdio: 'ignore' });
}
