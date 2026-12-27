import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Script } from 'node:vm';
import { auditInterruptions, auditSafariArchive } from './audit-journey.mjs';
import { isolatedTarget } from './ios.mjs';
import { archiveJourney, botSource, checkResume, instrument } from './ios-journey.mjs';

const build = { runId: 'safari-123', entry: 'http://localhost:6500/assets/game.js', url: 'http://localhost:6500/?q=medium' };
const title = { ...build, event: 'title', page: 1, resumed: false };
const sheet = { level: 5, xp: 30, scrip: 80, playTime: 700, flags: { shift_chapter: 4 },
  quests: { q_bridge: { state: 'done' } } };
const prior = { ...build, startMode: 'fresh', boost: 1, startPlayTime: 0, startLevel: 1,
  route: { chapter: 4 }, reloads: 0, story: true, outcome: { result: 'running' } };
const tick = (rep = prior, character = sheet) => ({
  runId: build.runId, page: 1, event: 'tick', status: { ok: true, done: false }, safe: true,
  slots: [JSON.stringify(character), null, JSON.stringify({ rep })],
});
function archive(t) {
  const out = mkdtempSync(join(tmpdir(), 'journey-test-'));
  t.after(() => rmSync(out, { recursive: true }));
  mkdirSync(join(out, 'states'));
  return { out, accept: archiveJourney(out, { ...build, controller: 'scripted', plannedInterruptions: [1, 4, 8] }), read: name => JSON.parse(readFileSync(join(out, name), 'utf8')) };
}

test('a normal already-paid character must match both saved and live chapter before an interruption', t => {
  const { accept, read } = archive(t);
  accept(title);
  assert.equal(accept(tick(prior, { ...sheet, flags: { shift_chapter: 3 } })).reload, false);
  assert.equal(accept({ ...tick(), safe: false }).reload, false);
  assert.equal(accept({ ...tick(), hidden: true }).reload, false);
  assert.equal(accept(tick()).reload, true);
  const next = { ...sheet, playTime: 702, xp: 37 };
  assert.throws(() => accept({ ...title, page: 2, resumed: true }), /incoming save/);
  accept({ ...title, page: 2, resumed: true, incoming: JSON.stringify(next), live: next });
  const receipt = read('states/interruption-04.json');
  assert.deepEqual(receipt.issues, []);
  assert.equal(receipt.first.xp, 30);
  assert.equal(receipt.loaded.xp, 37);
  assert.throws(() => accept(tick()), /Unexpected sample/);
  assert.equal(accept({ ...tick({ ...prior, reloads: 1 }), page: 2 }).reload, false);
  assert.equal(JSON.parse(read('states/latest.json').slots[2]).rep.reloads, 1);
  assert.equal(JSON.parse(read('states/chapter-04.json').slots[2]).rep.reloads, 0);
});

test('distinguish a stale pagehide write from a reset at the next title', () => {
  const earlier = { ...sheet, playTime: 600, flags: {}, quests: {} };
  assert.deepEqual(checkResume(sheet, earlier, earlier).issues, [
    'pagehide lost chapter', 'pagehide lost playTime', 'pagehide lost q_bridge'
  ]);
  const promoted = { ...sheet, level: 6, xp: 3 };
  assert.deepEqual(checkResume(sheet, promoted, promoted).issues, []);
  assert.deepEqual(checkResume(sheet, sheet, { ...sheet, scrip: 0 }).issues, ['title changed scrip']);
});

test('a stale, boosted, inherited or unrelated session cannot write an archive', t => {
  const { accept } = archive(t);
  assert.throws(() => accept(tick()), /Unexpected sample/);
  for (const bad of [{ runId: 'wrong' }, { resumed: true }, { entry: 'different' }])
    assert.throws(() => accept({ ...title, ...bad }));
  accept(title);
  for (const bad of [{ story: false }, { boost: 10 }, { runId: 'old' }, { startMode: 'resume' }, { startLevel: 17 }])
    assert.throws(() => accept(tick({ ...prior, ...bad })), /Report mismatch/);
  assert.throws(() => accept({ ...tick(), slots: [null, 'legacy', null] }), /normal V3/);
});

test('the report comes from the final stored bytes and a stopped run stays stopped', t => {
  const { accept, read } = archive(t);
  accept(title);
  const rep = { ...prior, outcome: { result: 'stopped', why: 'test end' } };
  const status = { ok: true, done: true, outcome: 'stopped' };
  assert.throws(() => accept({ ...tick(), status }), /Result mismatch/);
  assert.throws(() => accept({ ...tick(), status, slots: [null, null, null] }), /Missing final/);
  assert.deepEqual(accept({ ...tick(rep), status }), { finish: 'stopped' });
  assert.deepEqual(read('report.json'), rep);
  assert.deepEqual(read('states/latest.json').slots, tick(rep).slots);
});

test('the production script stays unchanged and the instrumented page is tied to its exact URL', async () => {
  const source = isolatedTarget('smoke', '6500');
  const original = 'const VERSION = "aaaaaaaaaaaa";\nconst FILES = [["index.html","old"],["game.js","js"]];\nverify();';
  const prod = { html: '<body><script type="module" src="./game.js"></script></body>',
    sw: { type: 'application/javascript', bytes: Buffer.from(original) }, build: { entry: 'game.js' },
    hashes: new Map(), packs: [], source };
  const js = botSource();
  const { config, handler, worker } = instrument(prod, 'journey-1', js);
  assert.throws(() => instrument(prod, 'bad"string', js));
  assert.throws(() => instrument(prod, 'journey-1', '</script>'));
  let html;
  await handler({ method: 'GET', headers: { host: 'localhost:6500' }, url: '/showcase-zone-clean-room/' },
    { writeHead() { return this; }, end(data) { html = data; } });
  assert.ok(html.startsWith(prod.html.slice(0, -7)));
  assert.notEqual(worker, 'aaaaaaaaaaaa');
  assert.equal(prod.sw.bytes.toString(), original);
  assert.equal(new URL(config.url).searchParams.has('dev'), false);
  const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  const context = { location: { href: source.url } };
  new Script(script).runInNewContext(context);
  assert.equal(context.__pb, undefined);
  assert.ok(script.includes(js));
});

function circuit(t) {
  const { out, accept, read } = archive(t);
  let page = 1;
  const send = data => accept({ faults: [], ...data, page });
  send(title);
  for (const chapter of [1, 4, 8]) {
    const player = { ...sheet, playTime: 500 * chapter, flags: { shift_chapter: chapter },
      inv: { kit: 7, lens: 2 }, weapons: ['shop_blade', 'rivet_rifle'] };
    const rep = { ...prior, reloads: page - 1, route: { chapter } };
    assert.equal(send(tick(rep, player)).reload, true);
    const live = { ...player, playTime: player.playTime + 0.7 };
    page++;
    send({ ...title, resumed: true, incoming: JSON.stringify(live), live });
  }
  const report = { ...prior, reloads: 3, restores: 0, route: { chapter: 13 }, outcome: { result: 'complete' } };
  send({ ...tick(report, { ...sheet, flags: { shift_chapter: 13 } }),
    status: { ok: true, done: true, outcome: 'complete' } });
  const events = readFileSync(join(out, 'progress.ndjson'), 'utf8').trim().split('\n').map(s => JSON.parse(s));
  const receipts = new Map([1, 4, 8].map(n => [n, read('states/interruption-0' + n + '.json')]));
  return { out, events, receipts, report, audit: () => auditInterruptions(read('build.json'), report, events, n => receipts.get(n)) };
}

test('read back the three timed interruptions and accept a slightly later pagehide save', t => {
  const { out } = circuit(t);
  const audit = auditSafariArchive(out);
  assert.deepEqual(audit.issues, []);
  assert.equal(audit.samples, 4);
  assert.equal(audit.pages, 4);
  assert.deepEqual(audit.reloads.map(x => x.chapter), [1, 4, 8]);
});

test('a good chapter and wallet cannot hide a changed pack or weapon list at a title', t => {
  const { audit, receipts } = circuit(t);
  receipts.get(4).live.inv.kit--;
  receipts.get(8).live.weapons.pop();
  assert.deepEqual(audit().issues, ['Chapter 4 changed at title: inv', 'Chapter 8 changed at title: weapons']);
});

test('reject missing, reordered or unrelated receipts and a concealed page error', t => {
  const { audit, receipts, events } = circuit(t);
  receipts.get(4).runId = 'different';
  receipts.delete(8);
  assert.ok(audit().issues.includes('Missing or mismatched chapter 4 receipt'));
  events[1].chapter = 8;
  assert.ok(audit().issues.includes('Unexpected interruption after chapter 8'));
  events[1].faults = ['WebGL context lost'];
  assert.match(audit().issues.join(' '), /Page error/);
});

test('reject an unexpected document, a restore from an archive or an unfinished last page', t => {
  const { audit, events, report } = circuit(t);
  events[2].unplanned = true;
  report.restores = 1;
  events.at(-1).status.done = false;
  const errors = audit().issues.join(' ');
  assert.match(errors, /Unexpected title/);
  assert.match(errors, /archive restore/);
  assert.match(errors, /Missing final sample/);
});
