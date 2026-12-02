// Measure normal cratefall guards and camp AI in a phone viewport. The landed crate
// is restored through the save path so the freighter's arrival time is repeatable.
// Run with <game URL> <band 1 or 2>. Set CROWD_PHOTO to save one offscreen warning.
// On 49dccb9, both pulls reached three concurrent windups/strikes. In the Docks,
// three warnings remained up together for 46 of 1,200 frames. The revised cap
// held both pulls to two in three camera directions on a 402 x 874 touch HUD.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

async function crowd(G, g) {
  const band = window.crowdBand, level = band === 1 ? 2 : 5;
  G.level(level); G.god(true);
  g.state.setFlag('left_town'); g.state.setFlag('gate_g12');
  const events = g.living.events;
  const c = g.mobs.camps.find(c => c.def.x === (band === 1 ? 26 : 92) && c.def.z === (band === 1 ? 14 : 112));
  const angle = band === 1 ? Math.PI / 2 : -Math.PI * 5 / 24;
  const radius = c.def.r + 12.6;
  const x = c.def.x + Math.cos(angle) * radius, z = c.def.z + Math.sin(angle) * radius;
  if (!events.okSpot(x, z, 0)) throw Error('The fixture no longer qualifies as a strict drop site');
  G.place(x, z, 0);
  if (!await G.until(() => c.slots.every(slot => slot.mob), 1200)) throw Error('Camp did not populate');
  localStorage.setItem('cratefall.living.v1', JSON.stringify({
    x, z, band, level, variant: 'normal', left: 120, killed: 0, guardN: 3, trap: false, at: Date.now()
  }));
  events.restore();
  if (!await G.until(() => events.ev?.guards.length === 3, 300)) throw Error('Guards did not spawn');
  const guards = new Set(events.ev.guards);
  const result = window.crowdResult = {
    band, camp: [c.def.x, c.def.z], drop: [+x.toFixed(1), +z.toFixed(1)], guards: guards.size, campSize: c.slots.length,
    frames: 0, mixedFrames: 0, peakWindups: 0, peakCommitted: 0, tripleFrames: 0, windups: { camp: 0, guard: 0, other: 0 },
    offscreenFrames: 0, offscreenThreats: 0, shownArrows: 0, missing: 0, longestMissing: 0, drawnOutside: 0, stackedFrames: 0, peakArrows: 0
  };
  const midX = (c.def.x + x) / 2, midZ = (c.def.z + z) / 2;
  const cameraYaw = Math.atan2(x - c.def.x, z - c.def.z);
  G.place(midX, midZ, cameraYaw);
  G.cam(cameraYaw, .13);
  let previous = new Set(), missingRun = 0;
  for (let i = 0; i < 1200; i++) {
    if (i === 400 || i === 800) G.cam(cameraYaw + i / 400 * 2.2, .13);
    await G.frames(1);
    const live = g.mobs.list.filter(m => m.alive && m.aggro && m.pos.distanceTo(g.player.pos) < 34);
    if (live.some(m => m.camp) && live.some(m => guards.has(m))) result.mixedFrames++;
    const wind = live.filter(m => m.state === 'windup' && m.atk);
    const active = live.filter(m => m.state === 'active');
    result.frames++;
    result.peakWindups = Math.max(result.peakWindups, wind.length);
    result.peakCommitted = Math.max(result.peakCommitted, wind.length + active.length);
    if (wind.length >= 3) result.tripleFrames++;
    for (const m of wind) {
      if (previous.has(m.id)) continue;
      result.windups[guards.has(m) ? 'guard' : m.camp ? 'camp' : 'other']++;
    }
    previous = new Set(wind.map(m => m.id));
    // Compare the displayed HUD arrows to machines physically outside the viewport.
    const outside = wind.filter(m => {
      if (Math.hypot(m.pos.x - g.player.pos.x, m.pos.z - g.player.pos.z) > 32) return false;
      const v = m.center(g.camera.position.clone()).applyMatrix4(g.camera.matrixWorldInverse);
      if (v.z > -.3) return true;
      v.applyMatrix4(g.camera.projectionMatrix);
      return Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02;
    });
    const arrows = [...document.querySelectorAll('.threat-arrow')]
      .filter(el => getComputedStyle(el).display !== 'none').map(el => el.getBoundingClientRect());
    if (outside.length) result.offscreenFrames++;
    result.offscreenThreats += outside.length;
    result.shownArrows += arrows.length;
    result.peakArrows = Math.max(result.peakArrows, arrows.length);
    const unmarked = Math.max(0, outside.length - arrows.length);
    result.missing += unmarked;
    missingRun = unmarked ? missingRun + 1 : 0;
    result.longestMissing = Math.max(result.longestMissing, missingRun);
    if (window.crowdPhoto && outside.length && arrows.length && i > 200) {
      window.crowdPhoto = false;
      window.takeCrowdPhoto = true;
      window.__golden.freeze();
    }
    if (arrows.some(r => r.right < 8 || r.left > innerWidth - 8 || r.bottom < 8 || r.top > innerHeight - 8)) result.drawnOutside++;
    const close = (a, b) => Math.hypot(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2) < 18;
    if (arrows.some((r, i) => arrows.slice(i + 1).some(s => close(r, s)))) result.stackedFrames++;
  }
}

const url = new URL(process.argv[2] || 'http://localhost:5197');
const band = Number(process.argv[3] || 1);
assert([1, 2].includes(band), 'Choose Crate Fields (1) or Pallet Docks (2)');
const session = process.env.MEDIA_SESSION || 'highland-crowd-' + band;
const p = await connect(browserUrl(session));
try {
  url.search = 'dev&golden&nosw&q=medium';
  const file = name => readFileSync(new URL('../golden/' + name, import.meta.url), 'utf8');
  await p.initScript(file('init.js'));
  await p.viewport(402, 874, 1);
  await p.open(url.href);
  await p.eval(file('lib.js'));
  await p.eval('window.crowdPhoto=' + !!process.env.CROWD_PHOTO + ';window.crowdBand=' + band);
  await p.eval('GOLDEN.scenes=[{n:103,name:"crowd",setup:' + crowd + '}];GOLDEN.start("crowd")');
  for (let i = 0; i < 240 && await p.eval('GOLDEN.status') === 'running'; i++) {
    if (await p.eval('!!window.takeCrowdPhoto')) {
      writeFileSync(process.env.CROWD_PHOTO, await p.shot(402, 874, 1, 88));
      await p.eval('window.takeCrowdPhoto=false;window.__golden.thaw()');
    }
    await new Promise(r => setTimeout(r, 1000));
  }
  assert.equal(await p.eval('GOLDEN.status'), 'done', await p.eval('GOLDEN.error'));
  const result = await p.eval('window.crowdResult');
  console.log(JSON.stringify(result, null, 2));
  assert(result.mixedFrames > 240 && result.windups.guard > 1 && result.windups.camp > 1);
  assert(result.offscreenFrames > 30 && result.drawnOutside === 0);
  assert(result.longestMissing <= 1, 'A physically offscreen attacker lacked a warning across consecutive frames');
  assert(result.peakCommitted <= 2, 'The combined outdoor attack budget has more than two attacks');
} finally {
  p.close();
  execFileSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
