// Reproduce same-kill rewards for two matching ten-Pallet-Jack jobs at Berth Nine.
// Stage both ledgers at 9/10. The last kill, walk, board interaction and save are live.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

function snapshot() {
  const g = game,
    d = g.state.d,
    daily = g.field.daily.jobs(2).find((j) => j.def.on === 'kind');
  return {
    xp: d.xp,
    scrip: d.scrip,
    kills: d.kills.pallet || 0,
    bounties: d.grind.bountiesDone,
    paid: daily.paid,
    dailyXp: daily.xp,
    dailyScrip: daily.scrip,
    progress: daily.prog,
    pin: g.quests.tracked,
    tracker: g.hud.tracker.querySelector('.q:not(.gr-bq):not(.out) .qt')?.textContent,
    log: g.hud.chatApi.recent(60),
    panel: document.querySelector('.pn-mcard')?.innerText,
  };
}
async function hunt(G, g) {
  const d = g.state.d,
    daily = g.field.daily,
    grind = g.grind;
  G.clearMobs();
  G.noCamps();
  G.level(5);
  d.quests.q_welcome = { state: 'done', prog: [5] };
  g.state.setFlag('gate_g12');
  if (!g.quests.accept('q_range')) throw Error('Could not pin the range quest');
  const band = grind.bandFor();
  let bounty;
  for (let i = 0; i < 800; i++) {
    bounty = grind.makeBounty(band, []);
    if (bounty.kind === 'hunt' && bounty.n === 10) break;
  }
  if (band.id !== 2 || bounty.kind !== 'hunt' || bounty.n !== 10) throw Error('Hunt fixture unavailable');
  d.grind.bounties = [bounty];
  d.grind.bountyBand = 2;
  bounty.prog = 9;
  const job = daily.jobs(2).find((j) => j.def.on === 'kind');
  d.field.daily.prog[job.key] = 9;
  const board = G.interactable('board_b2'),
    x = board.pos.x - 15,
    z = board.pos.z;
  G.place(x, z, Math.PI / 2);
  const enemy = G.spawn('pallet', x + 2.1, z, { level: 5, hpMul: 0.01, aggro: true, noLoot: true });
  await G.settleMobs();
  G.face(enemy.pos.x, enemy.pos.z);
  g.cameraRig.snap(g.player.yaw + Math.PI, 0.18);
  await G.until(() => g.hud.ctx === 'fight', 120);
  const r = (window.boardCheck = {
    bounty,
    before: window.boardSnap(),
    xpEvents: [],
    killContext: g.hud.ctx,
  });
  g.state.events.on('xp', (e) => r.xpEvents.push(e));
  for (let i = 0; i < 5 && enemy.alive; i++) {
    await G.tap('attack');
    await G.frames(20);
  }
  if (enemy.alive) throw Error('Attack did not defeat pallet');
  await G.frames(3);
  r.kill = window.boardSnap();
  const start = g.player.pos.clone(),
    v = start.clone(),
    stick = g.input.stick;
  const observations = (r.return = { frames: 0, explore: 0, missingPin: 0, distance: 0 });
  while (g.interact.current?.id !== board.id && observations.frames < 600) {
    const p = g.player.pos,
      dx = board.pos.x - p.x,
      dz = board.pos.z - p.z;
    const k = Math.max(0.001, Math.hypot(dx, dz));
    g.cameraRig.forward(v);
    Object.assign(stick, { active: true, x: (-v.z * dx + v.x * dz) / k, y: -(v.x * dx + v.z * dz) / k });
    await G.frames(4);
    observations.frames += 4;
    if (g.hud.ctx === 'explore') {
      observations.explore++;
      const node = g.hud.tracker.querySelector('.q:not(.out):not(.gr-bq) .qt');
      if (
        g.quests.tracked !== 'q_range' ||
        !node?.textContent.includes('Mind Your Aim') ||
        getComputedStyle(g.hud.tracker).opacity < 0.5 ||
        !node.getBoundingClientRect().width
      )
        observations.missingPin++;
    }
  }
  Object.assign(stick, { active: false, x: 0, y: 0 });
  const p = g.player.pos;
  observations.distance = Math.hypot(p.x - start.x, p.z - start.z);
  if (g.interact.current?.id !== board.id) throw Error('Did not reach board: ' + [p.x, p.z]);
  r.prompt = g.interact.current.label();
  await G.tap('interact');
  await G.frames(4);
  r.board = window.boardSnap();
}
const session = process.env.MEDIA_SESSION || 'highland-board-check';
const page = await connect(browserUrl(session));
const url = new URL(process.argv[2] || 'http://localhost:5197');
async function boot(golden) {
  url.search = (golden ? 'golden&' : '') + 'dev&nosw&q=low';
  await page.open(url.href);
  for (let i = 0; i < 200 && !(await page.eval('!!window.game?.started && !!game.field?.daily')); i++)
    await new Promise((resolve) => setTimeout(resolve, 150));
  await page.eval('window.boardSnap=' + snapshot);
}
async function touch(selector) {
  const at = await page.eval(
    '(()=>{ const r=document.querySelector(' +
      JSON.stringify(selector) +
      ')?.getBoundingClientRect(); return r?.width ? {x:r.x+r.width/2,y:r.y+r.height/2}:null })()',
  );
  assert(at, 'No visible ' + selector);
  await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await new Promise((resolve) => setTimeout(resolve, 150));
}
try {
  const lib = (n) => readFileSync(new URL('../golden/' + n, import.meta.url), 'utf8');
  await page.viewport(402, 874, 1);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  // Select a fixed local calendar day on which Berth Nine actually posts the ten-jack job.
  await page.initScript(
    'window.Date=class extends Date { constructor(...a){super(...(a.length?a:[2026,11,2,12]))} }',
  );
  await page.initScript(lib('init.js'));
  await boot(true);
  await page.eval(lib('lib.js'));
  await page.eval('GOLDEN.scenes=[{name:"board",n:108,setup:' + hunt + '}];GOLDEN.start("board")');
  for (let i = 0; i < 200 && (await page.eval('GOLDEN.status')) === 'running'; i++)
    await new Promise((r) => setTimeout(r, 350));
  assert.equal(await page.eval('GOLDEN.status'), 'done', await page.eval('GOLDEN.error'));
  const r = await page.eval('boardCheck');
  console.log('hunt and return', JSON.stringify(r));
  await touch('[data-claim="2:kind"]');
  const claimed = await page.eval('boardSnap()');
  console.log('claimed', JSON.stringify(claimed));
  await touch('.pn-mrow [data-m="1"]');
  await touch('button[aria-label="Chat"]');
  await touch('.lz-ch-tabs .lz-tab:last-child');
  const receipts = await page.eval('Array.from(document.querySelectorAll(".lz-chat.on .lz-msg .tx"), e => e.innerText)');
  assert.equal(receipts.filter(text => text.startsWith('Bounty paid:')).length, 1);
  assert.equal(receipts.filter(text => text.includes("Ready at Berth Nine's board")).length, 1);
  assert.equal(receipts.filter(text => text.startsWith('Board job paid:')).length, 1);
  console.log('rendered System chat', receipts);
  await boot(false);
  const loaded = await page.eval('boardSnap()');
  await page.eval('game.field.daily.open(2);true');
  const replay = await page.eval(
    '({panel:document.querySelector(".pn-mcard")?.innerText,buttons:document.querySelectorAll("[data-claim]").length,duplicate:game.field.daily.claim("2:kind"),state:boardSnap()})',
  );
  console.log('reload', JSON.stringify({ loaded, replay }));
  assert.equal(r.killContext, 'fight');
  assert.equal(r.kill.kills - r.before.kills, 1);
  assert.equal(r.kill.bounties - r.before.bounties, 1);
  assert.equal(r.kill.scrip - r.before.scrip, r.bounty.scrip);
  assert(r.xpEvents.some((e) => e.src === 'bounty' && e.amount === r.bounty.xp));
  assert.equal(r.kill.paid, false);
  assert.equal(r.kill.progress, 10);
  assert.match(r.kill.log.join('\n'), /Bounty paid: Scrap 10 Pallet Jacks/);
  assert.match(r.kill.log.join('\n'), /Ready at Berth Nine's board/i);
  assert.match(r.prompt, /reward ready/);
  assert.match(r.board.panel, /Collect/i);
  assert(r.return.distance > 9 && r.return.explore > 0 && r.return.missingPin === 0);
  assert.equal(claimed.xp - r.board.xp, claimed.dailyXp);
  assert.equal(claimed.scrip - r.board.scrip, claimed.dailyScrip);
  assert.match(claimed.log.join('\n'), /Board job paid: Scrap 10 pallet jacks/);
  assert.match(claimed.panel, /Paid/i);
  assert.equal(replay.buttons, 0);
  assert.equal(replay.duplicate, false);
  assert.match(replay.panel, /Paid/i);
  for (const s of [loaded, replay.state])
    for (const k of ['xp', 'scrip', 'kills', 'bounties', 'pin', 'paid']) assert.equal(s[k], claimed[k], k);
  assert.equal(loaded.pin, 'q_range');
  assert.match(loaded.tracker, /Mind Your Aim/);
} finally {
  page.close();
  execFileSync('agent-browser', ['close'], {
    env: { ...process.env, AGENT_BROWSER_SESSION: session },
    stdio: 'ignore',
  });
}
