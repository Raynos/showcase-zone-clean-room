// Buy every armour and boot fitting through Pim's workshop, then reload the save.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

function worn(g, prefix) {
  const names = [];
  g.player.rig.root.traverse(bone => {
    if (bone.isBone && bone.name.startsWith(prefix) && bone.scale.x > .5) names.push(bone.name);
  });
  return names.sort();
}

async function purchase(G, g) {
  G.noCamps(); G.clearMobs(); G.level(15);
  const s = g.state;
  s.addScrip(10000);
  s.addItem('scrap', 90, true);
  s.addItem('servo', 30, true);
  const pim = g.npcs.find('tinker');
  G.place(pim.x + 1.25, pim.z);
  G.face(pim.x, pim.z);
  function tap(selector) {
    const button = document.querySelector(selector);
    if (!button) throw Error('Missing workshop button ' + selector);
    for (const type of ['pointerdown', 'pointerup'])
      button.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));
  }
  g.panels.talk('tinker');
  await G.frames(15);
  tap('[data-a="tinker"]');
  await G.frames(15);
  const rows = [];
  const purse = s.d.scrip;
  for (const [id, prefix, max] of [['armor', 'opt_plate', 5], ['boots', 'opt_servo', 3]]) {
    for (let tier = 0; tier <= max; tier++) {
      if (tier) {
        tap('[data-a="buy"][data-v="' + id + '"]');
        await G.frames(5);
      }
      const fitting = document.querySelector('details[data-fitting="' + id + '"]');
      if (tier === 0) fitting.querySelector('summary').click();
      if (!fitting.open || fitting.querySelectorAll('figure').length !== 2) throw Error('Missing open fitting comparison ' + id);
      rows.push({ id, level: s.up(id), count: worn(g, prefix).length, hp: s.maxHp, scrip: s.d.scrip,
        compared: fitting.querySelector('figure:last-child figcaption').textContent });
    }
  }
  g.panels.close(true);

  const root = g.player.rig.root;
  const dampers = ['L', 'R'].map(side => ({
    rod: root.getObjectByName('servoRod_' + side),
    sleeve: root.getObjectByName('servoSleeve_' + side)
  }));
  const tip = g.player.pos.clone(), seat = tip.clone();
  let maxError = 0, samples = 0;
  for (let i = 0; i < 190; i++) {
    g.input.stick.active = i < 150;
    g.input.stick.y = i < 150 ? -1 : 0;
    if (i === 25) await G.tap('jump', 2);
    if (i === 76) await G.tap('dodge', 2);
    if (i === 151) await G.tap('attack', 2);
    await G.frames(1);
    for (const {rod, sleeve} of dampers) {
      rod.localToWorld(tip.set(0, .105, 0));
      sleeve.localToWorld(seat.set(0, -.082, 0));
      maxError = Math.max(maxError, tip.distanceTo(seat));
      samples++;
    }
  }
  s.save();
  sessionStorage.setItem('keep-fittings', '1');
  window.workshopResult = { rows, spent:purse-s.d.scrip, scrap:s.count('scrap'), servo:s.count('servo'), maxError, samples };
}

const session = process.env.MEDIA_SESSION || 'highland-workshop-armor';
const page = await connect(browserUrl(session));
const url = new URL(process.argv[2] || 'http://localhost:5284');
url.search = 'dev&golden&nosw&q=medium';
const read = name => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
async function run(setup) {
  await page.open(url.href);
  await page.eval(read('lib.js'));
  await page.eval('window.worn=' + worn + '; GOLDEN.scenes=[{n:84,name:"workshop",setup:' + setup + '}];GOLDEN.start("workshop")');
  for (let i = 0; i < 300 && await page.eval('GOLDEN.status') === 'running'; i++)
    await new Promise(resolve => setTimeout(resolve, 300));
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
}
try {
  await page.viewport(402, 874, 1);
  await page.initScript(read('init.js').replace('localStorage.clear();', "if (!sessionStorage.getItem('keep-fittings')) localStorage.clear();"));
  await run(purchase);
  const result = await page.eval('workshopResult');
  for (const [id, counts] of [['armor', [0,1,2,3,5,7]], ['boots',[0,2,6,10]]]) {
    const rows = result.rows.filter(row => row.id === id);
    assert.deepEqual(rows.map(row => row.level), counts.map((_, i) => i));
    assert.deepEqual(rows.map(row => row.count), counts);
    assert.deepEqual(rows.map(row => row.compared), counts.map((_, i) => i === counts.length - 1 ? 'Equipped' : 'Tier ' + (i + 1)));
  }
  assert.deepEqual([result.spent, result.scrap, result.servo], [6920, 15, 12]);
  assert(result.samples === 380 && result.maxError < .002);
  await run(async (G,g) => {
    await G.frames(4);
    window.restored = [g.state.up('armor'), g.state.up('boots'), worn(g,'opt_plate').length, worn(g,'opt_servo').length, g.state.maxHp];
  });
  assert.deepEqual(await page.eval('restored'), [5,3,7,10,result.rows.at(-1).hp]);
  console.log(JSON.stringify(result));
} finally {
  page.close();
  execFileSync('agent-browser', ['--session', session, 'close']);
}
