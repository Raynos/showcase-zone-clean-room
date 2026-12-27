// Run the normal story controller inside a disposable, instrumented Safari
// document. No WebDriver session, seed, save import or remote control channel.
// Only the entry document and its worker inventory differ from the disk build.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:http';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { audit, diagnosticWorker, isolatedTarget, previewHandler, selectDevice } from './ios.mjs';
import { runKeys, snapshotLabels } from '../bot/save-backup.mjs';

const simctl = (...args) => promisify(execFile)('xcrun', ['simctl', ...args], { timeout: 120000 });
const requireThat = (test, message) => { if (!test) throw new Error(message); };
const keys = runKeys(1);

export function botSource() {
  const root = fileURLToPath(new URL('../bot', import.meta.url));
  return readdirSync(root).filter(name => /^\d\d-.*\.js$/.test(name)).sort()
    .map(name => readFileSync(join(root, name), 'utf8')).join('\n;\n');
}

// Serialized into a fresh, exact-URL local preview. Capture existing slots
// synchronously while the parser is still ahead of the production module.
function journey(config, keys) {
  if (location.href !== config.url) return;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const slots = () => keys.map(key => localStorage.getItem(key));
  const faults = [];
  const page = Date.now();
  const record = error => { if (faults.length < 12) faults.push(String(error).slice(0, 280)); };
  addEventListener('error', e => record(e.message));
  addEventListener('unhandledrejection', e => record(e.reason));
  document.addEventListener('webglcontextlost', () => record('WebGL context lost'), true);
  const post = async row => {
    const body = JSON.stringify({ runId: config.runId, page, faults, ...row });
    const res = await fetch('/story-report', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body, cache: 'no-store' });
    if (!res.ok) throw new Error('Archive refused sample ' + res.status);
    return res.json();
  };

  async function play() {
    const original = slots();
    const prior = JSON.parse(original[2] || 'null')?.rep;
    if (original.some(s => s !== null) && !(original[0] && !original[1] &&
        prior?.runId === config.runId && prior?.outcome?.result === 'running')) {
      throw new Error('An unused port is required for a new character');
    }
    while (!window.game?.mobs || !window.game.player || !document.querySelector('.tt-btn[data-t="go"]')) {
      await wait(250);
    }
    const g = window.game;
    if (g.state.xpBoost !== 1 || (!prior && (g.state.d.level !== 1 || g.state.d.playTime !== 0))) {
      throw new Error('Expected an unboosted new character');
    }
    const entry = document.querySelector('script[type=module][src]')?.src;
    if (entry !== config.entry) throw new Error('Mismatched module');
    // A local archive must acknowledge the document before the bot can start.
    await post({ event: 'title', entry, url: location.href, resumed: !!prior,
      // Keep the bytes from before boot separate from the sheet the player
      // actually received. A migration or a reset could silently change one.
      ...(prior ? { incoming: original[0], live: g.state.d } : {}),
      viewport: [innerWidth, innerHeight, devicePixelRatio], userAgent: navigator.userAgent });
    const bot = window.__pb;
    await bot.start({ runId: config.runId, from: 'fresh', story: true, boost: 1, style: 'competent' });
    let finalWait = false;
    while (true) {
      if (bot.done && !finalWait) { finalWait = true; await wait(7000); }
      const status = JSON.parse(bot.status());
      if (status.done) bot.report();
      const response = await post({ event: 'tick', status, slots: slots(), hidden: document.hidden,
        safe: !document.hidden && !g.travelling && !g.player.dead && !g.cameraRig.cine && !g.panels.isOpen });
      if (status.done) return;
      if (response.reload) { location.reload(); return; }
      await wait(10000);
    }
  }
  play().catch(e => post({ event: 'error', error: String(e) }).catch(console.error));
}

export function instrument(prod, runId, js) {
  const entry = new URL(prod.build.entry, prod.source.base).href;
  const url = prod.source.url + '&journey=' + runId;
  const config = { runId, entry, url };
  requireThat(/^[a-z\d-]+$/.test(runId) && !/<\/script/i.test(js), 'Unsafe script or run ID');
  const inserted = '<script>if(location.href===' + JSON.stringify(url) + '){\n' + js +
    '\n;(' + journey.toString() + ')(' + JSON.stringify(config) + ',' + JSON.stringify(keys) + ');\n}</script>';
  const html = prod.html.replace('</body>', () => inserted + '</body>');
  requireThat(html !== prod.html, 'Missing insertion point');
  const sw = diagnosticWorker(prod.sw.bytes.toString(), html, prod.packs);
  const handler = previewHandler({ ...prod, html, sw: { ...prod.sw, bytes: sw.bytes } }, () => {});
  return { config, handler, worker: sw.workerVersion };
}

function write(path, object) {
  writeFileSync(path + '.partial', JSON.stringify(object) + '\n');
  renameSync(path + '.partial', path);
}

function receipts(sheet) {
  return {
    chapter: sheet.flags?.shift_chapter ?? 0, level: sheet.level, playTime: sheet.playTime,
    paid: Object.keys(sheet.quests ?? {}).filter(id => sheet.quests[id]?.state === 'done').sort(),
    scrip: sheet.scrip, xp: sheet.xp
  };
}

// A pagehide save may be slightly newer than the one we sampled. Check for
// earned work going backwards, then compare the title with its own input.
export function checkResume(before, incoming, live) {
  return checkReceipt(receipts(before), incoming, live);
}

export function checkReceipt(first, incoming, live) {
  const stored = receipts(incoming), loaded = receipts(live);
  const issues = [];
  for (const [a, b, step] of [[first, stored, 'pagehide'], [stored, loaded, 'title']]) {
    for (const key of ['chapter', 'level', 'playTime']) {
      if (!Number.isFinite(b[key]) || b[key] < a[key]) issues.push(step + ' lost ' + key);
    }
    for (const id of a.paid) if (!b.paid.includes(id)) issues.push(step + ' lost ' + id);
    if (b.level === a.level && b.xp < a.xp) issues.push(step + ' lost XP');
  }
  for (const key of ['scrip', 'xp', 'level', 'chapter']) {
    if (!Number.isFinite(stored[key]) || loaded[key] !== stored[key]) issues.push('title changed ' + key);
  }
  return { first, stored, loaded, issues };
}

// Keep the first snapshot per earned milestone, and the final slot bytes.
// Deliberate interruptions happen only after the game has saved that chapter.
export function archiveJourney(out, build, reloadAt = [1, 4, 8]) {
  let current = null, pending = null;
  const sent = new Set();
  const { runId, url, entry } = build;
  return row => {
    requireThat(row.runId === runId && Number.isSafeInteger(row.page), 'Wrong archive');
    const { slots, incoming, live, ...meta } = row;
    const timestamp = new Date().toISOString();
    const log = data => appendFileSync(join(out, 'progress.ndjson'), JSON.stringify({ timestamp, ...data }) + '\n');
    if (row.event === 'error') { log(meta); return { finish: 'error' }; }
    if (row.event === 'title') {
      requireThat(row.entry === entry && row.url === url && row.resumed === (current !== null), 'Unexpected document');
      requireThat(row.page !== current, 'Duplicate title');
      if (row.resumed) {
        requireThat(incoming && live, 'Missing incoming save');
        if (pending) {
          const receipt = checkResume(pending, JSON.parse(incoming), live);
          const name = 'interruption-' + String(receipt.first.chapter).padStart(2, '0');
          write(join(out, 'states', name + '.json'), { runId, timestamp, incoming, live, ...receipt });
          meta.interruption = { chapter: receipt.first.chapter, issues: receipt.issues };
          pending = null;
        } else meta.unplanned = true;
      }
      current = row.page;
      if (!row.resumed) write(join(out, 'build.json'), { ...build, viewport: row.viewport, userAgent: row.userAgent });
      log(meta);
      return {};
    }
    requireThat(current === row.page && row.event === 'tick' && row.status?.ok, 'Unexpected sample');
    requireThat(Array.isArray(slots) && slots.length === 3 && !slots[1], 'Expected normal V3 slot only');
    const rep = JSON.parse(slots[2] || 'null')?.rep;
    if (rep) requireThat(rep.runId === runId && rep.startMode === 'fresh' && rep.story && rep.boost === 1 &&
      rep.url === url && rep.startLevel === 1 && rep.startPlayTime === 0, 'Report mismatch');
    if (!rep || !slots[0] || slots[0] === 'fresh') {
      requireThat(!row.status.done, 'Missing final character or report');
      log(meta);
      return {};
    }
    const saved = JSON.parse(slots[0]);
    const data = { runId, timestamp, keys, slots };
    const states = join(out, 'states');
    write(join(states, 'latest.json'), data);
    for (const id of snapshotLabels(slots)) {
      const path = join(states, id + '.json');
      if (!existsSync(path)) write(path, data);
    }
    const chapter = saved.flags?.shift_chapter || 0;
    const interruption = reloadAt.find(n => chapter === n && !sent.has(n));
    const reload = !!(interruption && row.safe && !row.hidden && !row.status.done && rep.route?.chapter === chapter);
    if (reload) { sent.add(interruption); pending = saved; }
    log({ ...meta, chapter, reload, reloads: rep.reloads });
    if (row.status.done) {
      requireThat(rep.outcome?.result === row.status.outcome && rep.outcome.result !== 'running', 'Result mismatch');
      write(join(out, 'report.json'), rep);
      return { finish: rep.outcome.result };
    }
    return { reload };
  };
}

async function main([dir, port, label, ...rest]) {
  requireThat(dir && /^[a-z0-9-]{3,55}$/.test(label ?? '') && !rest.length,
    'Use ios-journey.mjs BUILD NEW_PORT NEW_ARCHIVE_NAME');
  const source = isolatedTarget('smoke', port);
  const device = selectDevice(JSON.parse((await simctl('list', 'devices', '--json')).stdout));
  requireThat(device.state === 'Booted', 'Boot the dedicated simulator first');
  const prod = audit(dir, source);
  const js = botSource();
  const { config, handler, worker } = instrument(prod, label + '-' + Date.now(), js);
  const out = join('shots', 'playthrough', label);
  mkdirSync(join('shots', 'playthrough'), { recursive: true });
  mkdirSync(out, { mode: 0o700 });
  mkdirSync(join(out, 'states'));
  writeFileSync(join(out, 'bot-source.js'), js);
  const accept = archiveJourney(out, { ...config, build: prod.build.version, worker, device,
    quality: 'medium', controller: 'scripted', plannedInterruptions: [1, 4, 8] });
  let last = Date.now();
  const server = createServer(async (req, res) => {
    try {
      if (req.method === 'GET') return await handler(req, res);
      if (req.method !== 'POST' || req.url !== '/story-report' ||
          req.headers.host !== new URL(source.origin).host || req.headers.origin !== source.origin ||
          req.headers['content-type'] !== 'application/json') {
        res.writeHead(403).end();
        return;
      }
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        requireThat(body.length < 2000000, 'Oversize sample');
      }
      const result = accept(JSON.parse(body));
      last = Date.now();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(result));
      if (result.finish) stop(result.finish);
    } catch (error) {
      console.error(error.message);
      res.writeHead(400).end();
    }
  });
  const start = Date.now();
  const timer = setInterval(() => {
    if (Date.now() - last > 240000 || Date.now() - start > 8 * 3600000) stop('timeout');
  }, 15000);
  function stop(result) {
    clearInterval(timer);
    console.log({ result, out });
    process.exitCode = result === 'complete' ? 0 : 1;
    server.close();
  }
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(source.port, 'localhost', resolve);
    });
    console.log({ out, url: config.url, worker, production: prod.build.version });
    await simctl('openurl', device.udid, config.url);
  } catch (error) {
    stop('launch failed');
    throw error;
  }
}

if (import.meta.main) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
