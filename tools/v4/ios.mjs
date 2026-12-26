// Local-only V4 diagnostics. Never infer a destination from the booted set.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join, relative } from 'node:path';
import { observe, nativeEvidence, readings } from './ios-probe.mjs';
import { runLaps, lapEvidence, measure } from './ios-laps.mjs';
import { buildEvidence, durationEvidence, lowerButtonEvidence, recoveryEvidence, requestLoss, shareEvidence } from './ios-evidence.mjs';

const run = promisify(execFile);
const deviceName = 'cratefall-17-pro';
const deviceId = '6726756B-4FCF-4990-9950-D6D035B673D8';
const path = '/showcase-zone-clean-room/';
const scratch = () => mkdtempSync('/tmp/cf4hardware-');
const digest = bytes => createHash('sha1').update(bytes).digest('hex').slice(0, 12);
const log = value => console.log(JSON.stringify(value, null, 2));
const requireThat = (ok, what) => { if (!ok) throw new Error(what); };
const installCommands = ['install', 'install-recover', 'install-laps'];
const isolatedCommands = [...installCommands, 'drive', 'recover', 'rehearse', 'soak', 'check-laps', 'laps'];

export function target(name = 'baseline') {
  requireThat(['baseline', 'candidate'].includes(name), 'Use baseline or candidate');
  const base = 'http://localhost:' + (name === 'baseline' ? 5863 : 5865) + path;
  const port = name === 'baseline' ? 6404 : 6405;
  const origin = 'http://localhost:' + port;
  return { name, base, port, origin, url: base + '?q=medium', previewURL: origin + path + '?q=medium' };
}
export const { previewURL } = target();

// An isolated build uses one strict loopback origin per installation. The
// local directory is read once before boot. No upstream server is needed.
export function isolatedTarget(command, port) {
  requireThat(/^65\d\d$/.test(port), 'Choose an unused test port in 6500–6599');
  const origin = 'http://localhost:' + port;
  const base = origin + path;
  const url = base + '?q=medium';
  return { command, name: 'isolated', base, port: Number(port), origin, url, previewURL: url };
}

export function selectDevice({ devices }) {
  const matches = Object.entries(devices).flatMap(([runtime, list]) =>
    list.filter(d => d.name === deviceName).map(d => ({ ...d, runtime })));
  requireThat(matches.length === 1, 'Expected exactly one ' + deviceName);
  const d = matches[0];
  requireThat(d.isAvailable && d.udid === deviceId &&
    d.deviceTypeIdentifier === 'com.apple.CoreSimulator.SimDeviceType.iPhone-17-Pro' &&
    /^com\.apple\.CoreSimulator\.SimRuntime\.iOS-/.test(d.runtime) &&
    ['Shutdown', 'Booted'].includes(d.state), 'Dedicated iPhone identity, availability or state mismatch');
  return { name: d.name, udid: d.udid, runtime: d.runtime, state: d.state };
}

const simctl = (...args) => run('xcrun', ['simctl', ...args], { timeout: 120_000 });
async function inventory() {
  return selectDevice(JSON.parse((await simctl('list', 'devices', '--json')).stdout));
}

async function upstream(relative, base, optional = false) {
  const url = new URL(relative, base);
  requireThat(url.href.startsWith(base), 'Unexpected asset location');
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (optional && response.status === 404) {
    await response.body.cancel();
    return null;
  }
  requireThat(response.status === 200, relative + ' HTTP ' + response.status);
  return { type: response.headers.get('content-type'), bytes: Buffer.from(await response.arrayBuffer()) };
}

function inventoryOf(worker) {
  const version = worker.match(/const VERSION = "([a-f0-9]{12})";/)?.[1];
  const files = JSON.parse(worker.match(/const FILES = (\[.*\]);/)?.[1] || '[]');
  requireThat(version && files.length, 'Invalid worker inventory');
  return { version, files };
}

// Match tools/release/pwa.ts. The worker lists only precached files, but the
// optional audio paths and bytes also participate in newer deploy identities.
function packNames(worker, root) {
  const { version, files } = inventoryOf(worker);
  if (digest(JSON.stringify(files)) === version) return [];
  return ['score', 'voice'].flatMap(dir => readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
    .filter(file => file.isFile()).map(file => relative(root, join(file.parentPath, file.name)))).sort();
}

export function packageInfo(html, worker, manifest, base = target().base, packs = []) {
  const { version, files } = inventoryOf(worker);
  const identity = createHash('sha1').update(JSON.stringify(files));
  for (const [name, bytes] of packs) identity.update(name).update(bytes);
  requireThat(identity.digest('hex').slice(0, 12) === version, 'Invalid worker inventory');
  const hashes = new Map(files);
  requireThat(hashes.size === files.length && hashes.get('index.html') === digest(html), 'Mixed or duplicate files');
  const entry = html.match(/src="\.\/(assets\/index-[\w-]+\.js)"/)?.[1];
  requireThat(hashes.has(entry) && html.includes('viewport-fit=cover') &&
    html.includes('name="apple-mobile-web-app-capable" content="yes"'), 'Missing production entry or iOS metadata');
  requireThat(['fullscreen', 'standalone'].includes(manifest.display) && manifest.orientation === 'any' &&
    manifest.scope === './' && manifest.start_url === './' &&
    manifest.icons.some(i => i.sizes === '512x512' && hashes.has(i.src)), 'Install or rotation contract changed');
  for (const [name, bytes] of packs) hashes.set(name, digest(bytes));
  return { version, entry, display: manifest.display, start: new URL(manifest.start_url, base).href,
    orientation: manifest.orientation, count: files.length, packs: packs.length, hashes };
}

async function production(source) {
  const [index, sw, manifest] = await Promise.all(['?q=medium', 'sw.js', 'manifest.webmanifest']
    .map(file => upstream(file, source.base)));
  const html = index.bytes.toString();
  const worker = sw.bytes.toString();
  const names = packNames(worker, fileURLToPath(new URL('../../public', import.meta.url)));
  // The checkout may have gained recordings since the preview was built.
  // Ignore absent candidates only if all served bytes still reproduce VERSION.
  const packs = (await Promise.all(names.map(async name => {
    const pack = await upstream(name, source.base, true);
    return pack && [name, pack.bytes];
  }))).filter(Boolean);
  const { hashes, ...build } = packageInfo(html, worker, JSON.parse(manifest.bytes), source.base, packs);
  requireThat(hashes.get('manifest.webmanifest') === digest(manifest.bytes), 'Mixed manifest');
  return { html, sw, hashes, build, source };
}

export function audit(dir, source) {
  const read = file => readFileSync(join(dir, file));
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const worker = read('sw.js').toString();
  const packs = packNames(worker, dir).map(name => [name, read(name)]);
  const html = read('index.html').toString();
  const { hashes, ...build } = packageInfo(html, worker, manifest, source?.base, packs);
  const assets = new Map();
  let bytes = 0;
  for (const [file, hash] of hashes) {
    requireThat(!file.includes('..') && !file.startsWith('/'), 'Unexpected worker path');
    const data = read(file);
    requireThat(digest(data) === hash, 'Precache mismatch in ' + file);
    if (source) assets.set(file, data);
    bytes += data.length;
  }
  for (const icon of manifest.icons) {
    const data = read(icon.src);
    requireThat(data.toString('ascii', 1, 4) === 'PNG' &&
      data.readUInt32BE(16) + 'x' + data.readUInt32BE(20) === icon.sizes, 'Invalid icon ' + icon.src);
  }
  if (!source) return log({ source: dir, ...build, start: manifest.start_url, bytes, icons: manifest.icons.length });
  for (const file of readdirSync(join(dir, 'tex'), { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !/\.(ktx2|webp)$/.test(file.name)) continue;
    const key = relative(dir, join(file.parentPath, file.name));
    if (!assets.has(key)) assets.set(key, read(key));
  }
  return { html, hashes, build, source, assets, packs,
    sw: { type: 'application/javascript', bytes: Buffer.from(worker) } };
}

const types = { '.css': 'text/css', '.js': 'application/javascript', '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png',
  '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.json': 'application/json' };

// Intentionally independent of the production bundle, manifest, worker,
// canvas and frame sampler. Use the same window error fields as the game.
function shareControl(build) {
  const page = crypto.randomUUID();
  let seq = 0;
  function send(event, e) {
    const row = { build, page, event, seq: ++seq, mode: 'safari', timeMs: performance.now(),
      wallMs: Date.now(), errors: e ? [e.message] : [], detail: e && {
        file: e.filename, line: e.lineno, column: e.colno, stack: e.error?.stack ?? null,
        hasError: e.error != null, trusted: e.isTrusted } };
    navigator.sendBeacon('/ios-report', new Blob([JSON.stringify(row)], { type: 'application/json' }));
  }
  window.addEventListener('error', e => send('error', e));
  send('control');
  setInterval(() => send('sample'), 2000);
}

// Use the release inventory algorithm for the instrumented page too. This
// keeps byte verification active and gives diagnostics their own cache key.
export function diagnosticWorker(worker, observed, packs) {
  const { files, version } = inventoryOf(worker);
  const index = files.find(([path]) => path === 'index.html');
  requireThat(index, 'Expected HTML in worker inventory');
  index[1] = digest(observed);
  const json = JSON.stringify(files);
  const identity = createHash('sha1').update(json);
  for (const [path, bytes] of packs) identity.update(path).update(bytes);
  const workerVersion = identity.digest('hex').slice(0, 12);
  const text = worker.replace('const VERSION = "' + version + '";', 'const VERSION = "' + workerVersion + '";')
    .replace(/const FILES = \[.*\];/, () => 'const FILES = ' + json + ';');
  return { workerVersion, bytes: Buffer.from(text) };
}

export function previewHandler(prod, record) {
  const { html, hashes, build, source = target() } = prod;
  let { sw } = prod;
  const { base, origin } = source;
  const probe = prod.assets && sw ? digest(observe.toString() + sw.bytes.toString()) : undefined;
  const recovery = ['install-recover', 'recover'].includes(source.command);
  const lapFixture = ['install-laps', 'check-laps', 'laps'].includes(source.command);
  const lapPages = new Map();
  let firstInstalled, verified;
  const observed = source.command === 'smoke' ? html : source.command === 'share-control'
    ? '<!doctype html><title>Share control</title><body>CF4 safari portrait control<script>(' +
      shareControl.toString() + ')("control")</script></body>'
    : html.replace('</body>', '<script>(' + observe.toString() + ')("' + build.version + '",' +
      JSON.stringify(probe) + ')</script>' +
      (recovery ? '<script>(' + requestLoss.toString() + ')()</script>' : '') +
      (lapFixture ? '<script>(' + runLaps.toString() + ')().catch(e=>{document.body.insertAdjacentHTML("beforeend",' +
        '"<span style=position:fixed;top:90px;z-index:10001>CF4 laps failed</span>");throw e})</script>' : '') + '</body>');
  if (prod.packs && source.command !== 'smoke') {
    const diagnostic = diagnosticWorker(sw.bytes.toString(), observed, prod.packs);
    build.workerVersion = diagnostic.workerVersion;
    sw = { type: sw.type, bytes: diagnostic.bytes };
  }
  // No filesystem fallback, open proxy, request headers or cookies forwarded.
  return async function handle(req, res) {
    requireThat(req.headers.host === new URL(origin).host, 'Unexpected host');
    if (source.command === 'recover' && firstInstalled && verified && !prod.grantedPage && req.method === 'POST' &&
        req.headers.origin === origin && req.url === '/ios-loss/' + firstInstalled) {
      prod.grantedPage = firstInstalled;
      return res.writeHead(204).end();
    }
    if (req.method === 'POST' && (req.url === '/ios-report' || (prod.laps && req.url === '/ios-lap')) &&
        req.headers.origin === origin) {
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        requireThat(body.length < 65536, 'Report too large');
      }
      const row = JSON.parse(body);
      if (req.url === '/ios-lap') {
        const mode = lapPages.get(row.page);
        requireThat(mode, 'Unknown lap document');
        if (!row.start) {
          const memory = await measure((cmd, args) => run(cmd, args, { timeout: 15000 }), deviceId, mode);
          const point = { ...row, mode, ...memory };
          prod.points.push(point);
          appendFileSync(join(prod.out, 'laps.jsonl'), JSON.stringify(point) + '\n');
        }
        return res.writeHead(200, { 'Content-Type': 'application/json' })
          .end(JSON.stringify({ laps: prod.laps, settle: prod.laps === 1 ? 2000 : 10000 }));
      }
      requireThat(row.build === build.version, 'Stale diagnostic page');
      requireThat(row.probe === probe, 'Stale observer or worker. Use a fresh port');
      if (prod.laps && row.playing && row.workerVersion === build.workerVersion &&
          ['installed', 'safari'].includes(row.mode)) lapPages.set(row.page, row.mode);
      if (row.installed) firstInstalled ??= row.page;
      if (row.installed && row.page === firstInstalled) verified = row.worker && row.workerVersion === build.workerVersion;
      record(row);
      res.writeHead(204).end();
      return;
    }
    const url = new URL(req.url, origin);
    if (req.method !== 'GET' || url.origin !== origin || !url.pathname.startsWith(path)) return res.writeHead(404).end();
    const key = url.pathname.slice(path.length) || 'index.html';
    if (key === 'index.html') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(observed);
    if (key !== 'sw.js' && !hashes.has(key) && !key.startsWith('tex/')) return res.writeHead(404).end();
    if (prod.assets && key !== 'sw.js' && !prod.assets.has(key)) return res.writeHead(404).end();
    const { type, bytes } = key === 'sw.js' ? sw : prod.assets
      ? { bytes: prod.assets.get(key), type: types[extname(key)] ?? 'application/octet-stream' } : await upstream(key, base);
    if (hashes.has(key)) requireThat(digest(bytes) === hashes.get(key), 'Changed production asset ' + key);
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length }).end(bytes);
  };
}

async function serve(out, prod, rows, rejected = new Set()) {
  const { port, previewURL } = prod.source;
  const { preview } = await import('vite');
  const empty = join(out, 'empty');
  mkdirSync(empty);
  const handle = previewHandler(prod, row => {
    rows.push(row);
    appendFileSync(join(out, 'events.jsonl'), JSON.stringify(row) + '\n');
  });
  const server = await preview({
    root: empty, configFile: false, publicDir: false, build: { outDir: empty },
    preview: { host: 'localhost', port, strictPort: true, open: false, cors: false },
    plugins: [{ name: 'cf4-local', configurePreviewServer(server) {
      server.middlewares.use((req, res) => {
        handle(req, res).catch(error => {
          if (req.url === '/ios-report' || req.url === '/ios-lap') rejected.add(error.message);
          console.error(error.message);
          res.writeHead(502).end();
        });
      });
    } }],
  });
  log({ previewURL, out, build: prod.build });
  return server;
}

async function xcode(out, compileOnly, source = target()) {
  const project = join(out, 'CF4.xcodeproj');
  mkdirSync(project);
  const swift = readFileSync(new URL('ios.swift', import.meta.url), 'utf8');
  writeFileSync(join(out, 'ios.swift'), source.name === 'isolated' ?
    swift.replace('"CF4 Candidate"', '"CF4 ' + source.port + '"') : swift);
  copyFileSync(new URL('ios.pbxproj', import.meta.url), join(project, 'project.pbxproj'));
  const args = [compileOnly ? 'build-for-testing' : 'test', '-project', project, '-scheme', 'CF4',
    '-destination', compileOnly ? 'generic/platform=iOS Simulator' : 'platform=iOS Simulator,id=' + deviceId,
    '-parallel-testing-enabled', 'NO', '-maximum-concurrent-test-simulator-destinations', '1',
    '-derivedDataPath', join(out, 'DerivedData'), '-resultBundlePath', join(out, 'Drive.xcresult')];
  const flags = source.name === 'baseline' ? [] : ['CF4_CANDIDATE'];
  const action = installCommands.includes(source.command) ? 'install' :
    source.command === 'check-laps' ? 'laps' : source.command;
  if (action) flags.push('CF4_' + action.toUpperCase().replaceAll('-', '_'));
  if (flags.length) args.push('SWIFT_ACTIVE_COMPILATION_CONDITIONS=' + flags.join(' '));
  const soak = source.command === 'soak' && !compileOnly;
  if (soak) args.push('-test-timeouts-enabled', 'YES', '-default-test-execution-time-allowance', '4800',
    '-maximum-test-execution-time-allowance', '4800');
  const logPath = join(out, 'xcode.log');
  try {
    const result = await run('xcodebuild', args, { timeout: soak ? 5_100_000 : 480_000, maxBuffer: 16 << 20 });
    writeFileSync(logPath, result.stdout + result.stderr);
    log({ action: args[0], logPath });
  } catch (e) {
    writeFileSync(logPath, (e.stdout || '') + (e.stderr || ''));
    throw new Error('XCUITest failed, inspect ' + logPath);
  }
}

// openurl can briefly foreground the previous tab while navigating. Keep the
// raw beacons for diagnosis, but start validation at the new document. Any
// further document change must still fail, including after backgrounding.
export function driveRows(rows) {
  const start = rows.findIndex(r => r.mode === 'safari' && r.seq === 1);
  return start < 0 ? [] : rows.slice(start);
}

async function drive(out, prod) {
  const rows = [];
  if (['check-laps', 'laps'].includes(prod.source.command))
    Object.assign(prod, { out, points: [], laps: prod.source.command === 'laps' ? 3 : 1 });
  const rejected = new Set();
  const server = await serve(out, prod, rows, rejected);
  let completed = false;
  try {
    await simctl('openurl', deviceId, prod.source.previewURL);
    await xcode(out, false, prod.source);
    completed = true;
  } finally {
    await server.close();
    const current = driveRows(rows);
    const command = prod.source.command;
    const logText = completed ? readFileSync(join(out, 'xcode.log'), 'utf8') : '';
    const share = command === 'share-control' || installCommands.includes(command) ?
      shareEvidence(current, Number(logText.match(/CF4 Share tap ([\d.]+)/)?.[1]) * 1000, command === 'share-control') : undefined;
    const memory = prod.laps ? lapEvidence(current, prod.points, prod.laps) : undefined;
    const gaps = memory ? [...memory.gaps] : share ? [...share.gaps] : command === 'recover'
      ? recoveryEvidence(current, prod.grantedPage) : nativeEvidence(current, prod.build.version);
    if (command && command !== 'share-control') gaps.push(...buildEvidence(current, prod.build));
    if (command) gaps.push(...rejected);
    if (command === 'drive') gaps.push(...lowerButtonEvidence(current));
    if (command === 'soak' || command === 'rehearse') gaps.push(...durationEvidence(current, command === 'rehearse'));
    const faults = current.filter(r => r.event === 'error')
      .map(({ page, mode, seq, timeMs, wallMs, playing, errors, detail }) =>
        ({ page, mode, seq, timeMs, wallMs, playing, error: errors.at(-1), detail }));
    const report = { out, completed, gaps, samples: current.length, prelude: rows.length - current.length,
      command, origin: prod.source.origin, build: prod.build, share, grantedPage: prod.grantedPage,
      faults, memory, readings: readings(current) };
    writeFileSync(join(out, 'summary.json'), JSON.stringify(report, null, 2));
    log(report);
    if (completed) requireThat(!gaps.length, 'Native evidence incomplete');
  }
}

async function main([command, dir, ...rest]) {
  if (command === 'audit' && dir && !rest.length) return audit(dir);
  if (command === 'compile-soak' && !dir) return xcode(scratch(), true, isolatedTarget('soak', '6500'));
  if (command === 'share-control' || (isolatedCommands.includes(command) && rest.length)) {
    const control = command === 'share-control';
    requireThat(rest.length === (control ? 0 : 1), 'Use share-control PORT or ' + isolatedCommands.join('|') + ' DIRECTORY PORT');
    const source = isolatedTarget(command, control ? dir : rest[0]);
    const prod = control ? { source, build: { version: 'control' }, hashes: new Map(), assets: new Map() } : audit(dir, source);
    const device = await inventory();
    const out = scratch();
    log({ device, source, build: prod.build });
    console.log(out);
    if (device.state === 'Shutdown') await simctl('boot', deviceId);
    await simctl('bootstatus', deviceId);
    return drive(out, prod);
  }
  requireThat(!rest.length && ['check', 'compile', 'safari', 'drive', 'serve'].includes(command),
    'Use audit DIRECTORY | compile | {check,safari,drive,serve} [baseline|candidate]');
  const source = target(dir);
  if (command === 'compile') return xcode(scratch(), true, source);
  if (command === 'serve') {
    const prod = await production(source);
    const rows = [];
    const server = await serve(scratch(), prod, rows);
    for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, async () => {
      await server.close();
      log(readings(rows));
    });
    return;
  }
  const [device, prod] = await Promise.allSettled([inventory(), production(source)]);
  const describe = item => item.status === 'fulfilled' ? item.value.build ?? item.value :
    { error: item.reason.stderr?.trim().split('\n').at(-1) || item.reason.message,
      causes: item.reason.cause?.errors?.map(e => e.message) ?? item.reason.cause?.message };
  log({ device: describe(device), url: source.url, production: describe(prod) });
  requireThat(device.status === 'fulfilled' && prod.status === 'fulfilled', 'Preflight blocked, no device action');
  if (command === 'check') return;
  const out = scratch();
  console.log(out);
  if (device.value.state === 'Shutdown') await simctl('boot', deviceId);
  await simctl('bootstatus', deviceId);
  if (command === 'drive') return drive(out, prod.value);
  await simctl('openurl', deviceId, source.url);
  await new Promise(resolve => setTimeout(resolve, 15000));
  await simctl('io', deviceId, 'screenshot', join(out, source.name + '.png'));
}

if (import.meta.main) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
