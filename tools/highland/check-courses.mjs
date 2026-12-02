// Enter each of the seven west activities through its actual plate, start line or console.
// Run with a game URL and exit, death, travel, switch or owner. Check the visible phone HUD.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function check(G, g) {
  const ids = ['grapple', 'movers', 'physics', 'climb', 'riding', 'range', 'hover'];
  const names = { grapple: 'Grapple Course', movers: 'Movers Run', physics: 'Lock-up Puzzle', climb: 'Summit Climb', riding: 'Riding Course', range: 'Target Rush', hover: 'Trick Session' };
  const timer = () => document.querySelector('.ctimer.on .cl')?.textContent || '';
  const p = g.player, far = () => p.teleport(-34, g.terrain.h(-34, 3) + .1, 3, 0);
  const interact = id => {
    const item = G.interactable(id);
    p.teleport(item.pos.x, item.pos.y, item.pos.z, 0);
    G.use(id);
  };
  async function start(id) {
    p.setMode(null);
    if (id === 'grapple') p.teleport(-64, 1.58, -164.5, 0);
    if (id === 'movers') p.teleport(-56.5, 3.62, 87.2, 0);
    if (id === 'physics') p.teleport(-152, .82, -94.2, 0);
    if (id === 'climb') interact('climb#ladderA');
    if (id === 'range') interact('range_rush');
    if (id === 'hover') interact('hover_session');
    if (id === 'riding') {
      interact('horse_mount');
      const line = g.pois.find(poi => poi.id === 'riding');
      for (const side of [-1, 1, -1]) {
        p.teleport(line.x + 2 * side, g.terrain.h(line.x, line.z) + .10, line.z, 0);
        await G.frames(3);
        if (timer() === names[id]) break;
      }
    }
    if (!await G.until(() => timer() === names[id], 90)) throw Error('Failed to enter '+id+' (mode '+p.mode?.name+', timer '+timer()+')');
  }
  const result = window.courseResults = {};
  const scenario = window.courseScenario;
  for (const id of ids) {
    far(); await G.frames(24);
    await start(id);
    const running = g.activeCourse?.id || '';
    if (scenario === 'exit') {
      if (id === 'hover') await G.tap('mount', 2);
      else if (id === 'physics') {
        // The grotto is outside the course, but inside the physics simulation's 75 m update radius.
        p.teleport(-154, g.terrain.h(-154, -170.5) + .1, -170.5, 0);
      } else {
        if (id === 'climb') p.setMode(null);
        far();
      }
      await G.frames(3);
    } else if (scenario === 'death') {
      p.invuln = 0; g.state.god = false; g.combat.hurtPlayer(1e6, p.pos.clone(), 0);
      if (!p.dead) throw Error('Player survived death setup');
      await G.frames(2);
    } else if (scenario === 'travel') {
      const travel = g.travel({ x: -34, y: g.terrain.h(-34, 3), z: 3, yaw: 0, interior: null });
      await G.frames(1);
      result[id] = { running, after: timer(), next: g.activeCourse?.id || '' };
      await travel;
    } else if (scenario === 'switch') {
      await start(id === 'range' ? 'hover' : 'range');
    } else if (scenario === 'owner') {
      g.hud.setTimer('Field objective', '8s');
      g.activeCourse?.cancel(true);
    }
    result[id] ??= { running, after: timer(), next: g.activeCourse?.id || '' };
    if (p.dead) await G.until(() => !p.dead, 1200);
    g.activeCourse?.cancel(true); p.setMode(null); far(); await G.frames(25);
  }
}

const session = process.env.MEDIA_SESSION || 'west-timers';
const url = new URL(process.argv[2] || 'http://localhost:5197');
const scenario = process.argv[3] || 'exit';
assert(['exit', 'death', 'travel', 'switch', 'owner'].includes(scenario));
const page = await connect(browserUrl(session));
try {
  const lib = name => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
  url.search = 'golden&dev&nosw&q=medium';
  await page.initScript(lib('init.js'));
  await page.viewport(402, 874, 1);
  await page.open(url.href);
  await page.eval(lib('lib.js'));
  await page.eval('window.courseScenario=' + JSON.stringify(scenario));
  await page.eval('GOLDEN.scenes=[{n:44,name:"courses",setup:' + check + '}];GOLDEN.start("courses")');
  for (let i = 0; i < 240 && await page.eval('GOLDEN.status') === 'running'; i++) {
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  const results = await page.eval('window.courseResults');
  console.log(scenario, JSON.stringify(results, null, 2));
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  assert.equal(Object.keys(results).length, 7);
  for (const [id, data] of Object.entries(results)) {
    assert.equal(data.running, id);
    assert.equal(data.next, scenario === 'switch' ? (id === 'range' ? 'hover' : 'range') : '');
    if (scenario === 'owner') assert.equal(data.after, 'Field objective');
    else if (scenario === 'switch') assert.equal(data.after, id === 'range' ? 'Trick Session' : 'Target Rush');
    else assert.equal(data.after, '');
  }
} finally {
  page.close();
  execFileSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
