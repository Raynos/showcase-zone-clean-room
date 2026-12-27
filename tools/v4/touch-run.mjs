// Operator only. The game server and the local input channel never share a listener.
import { createServer as http } from 'node:http';
import { createServer as ipc } from 'node:net';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  readdirSync, renameSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { audit, previewHandler, selectDevice } from './ios.mjs';

const root = '/tmp/v4siminput';
const path = '/showcase-zone-clean-room/';
const here = name => new URL(name, import.meta.url);
const check = (ok, message) => { if (!ok) throw Error(message); };
function number(s, min, max) {
  check(typeof s === 'string' && /^(0|[1-9]\d{0,4})$/.test(s) && +s >= min && +s <= max,
    'Expected integer ' + min + '–' + max);
  return +s;
}

function gesture([op, a, b, ...args]) {
  const x = number(a, 14, 388), y = number(b, 6, 706);
  if ((op === 'tap' && !args.length) || (op === 'press' && args.length === 1))
    return [x, y, x, y, 0, op === 'tap' ? 65 : number(args[0], 40, 6000), 0];
  check((op === 'swipe' && args.length === 3) || (op === 'drag' && args.length >= 3 && args.length <= 5),
    'Use tap, press, swipe or drag. See help.');
  const [c, d, move, end = '0', start = '35'] = args;
  check(c !== a || d !== b, 'Use press for a stationary touch');
  return [x, y, number(c, 14, 388), number(d, 6, 706), number(move, 40, 3000),
    number(end, 0, 6000), number(start, 0, 2000)];
}

export function command(argv, pairs) {
  check(Array.isArray(argv) && argv.every(s => typeof s === 'string'), 'Invalid request');
  if (argv.length === 1 && ['shot', 'detail'].includes(argv[0]))
    return { paths: [], count: 1, gap: 0, scale: argv[0] === 'detail' ? 2 : 1 };
  const repeat = argv[0] === 'repeat';
  const count = repeat ? number(argv[1], 2, 8) : 1;
  const gap = repeat ? number(argv[2], 50, 2000) : 0;
  const args = repeat ? argv.slice(3) : argv;
  const split = args.indexOf('+');
  let paths;
  if (args[0] === 'pair') {
    check(pairs && split > 1, 'Pair unavailable or missing +');
    paths = [gesture(args.slice(1, split)), gesture(args.slice(split + 1))];
  } else paths = [gesture(args)];
  const longest = Math.max(...paths.map(p => p[4] + p[5] + p[6]));
  check(count * longest + (count - 1) * gap <= 12000, '12 second maximum');
  return { paths, count, gap, scale: 1 };
}

export function gameHandler(prod, ready) {
  check(prod.source.command === 'smoke' && prod.assets instanceof Map, 'Need an unmodified local snapshot');
  const handle = previewHandler(prod);
  const { origin } = prod.source;
  let page = false;
  return (req, res) => {
    if (req.method !== 'GET' || req.headers.host !== new URL(origin).host ||
      ['same-site', 'cross-site'].includes(req.headers['sec-fetch-site']) ||
      (req.headers.origin && req.headers.origin !== origin) || !req.url.startsWith(path) ||
      /[?#]/.test(req.url)) return res.writeHead(403).end();
    res.on('finish', () => {
      if (res.statusCode !== 200 || !/iPhone.*Safari/.test(req.headers['user-agent'])) return;
      if (req.url === path) page = true;
      if (page && req.url === path + prod.build.entry && req.headers.referer === origin + path) ready();
    });
    handle(req, res).catch(() => res.writeHead(500).end());
  };
}

function device() {
  const d = selectDevice(JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', '--json'], { timeout: 15000 })));
  check(d.runtime.endsWith('.iOS-27-2') && d.state === 'Booted', 'Need the provisioned booted iOS 27.2 phone');
  const screens = execFileSync('xcrun', ['simctl', 'io', d.udid, 'enumerate'], { timeout: 15000, encoding: 'utf8' });
  const primary = screens.split('Screen ID:').find(part => part.includes('Device Name: primary'));
  check(primary?.includes('Pixel Size: {1206, 2622}') && primary.includes('UI Orientation: Portrait'),
    'Need portrait at the original screen size');
  return d.udid;
}

export function prepare(out, port, pairs) {
  // The optional pair adapter is local to this Xcode installation. Never
  // compile arbitrary files found at a predictable temporary path.
  if (pairs) {
    const adapter = readFileSync(root + '/pair.h');
    check(createHash('sha256').update(adapter).digest('hex') ===
      '4c121f2a5d3bdb7849c31be3b80b6277ea470348ea22137f0f9aac226ca6db22', 'Unrecognized pair adapter');
    writeFileSync(out + '/pair.h', adapter, { flag: 'wx' });
  }
  mkdirSync(out + '/CF4.xcodeproj');
  copyFileSync(here('ios.pbxproj'), out + '/CF4.xcodeproj/project.pbxproj');
  copyFileSync(here('touch-driver.swift'), out + '/ios.swift');
  const dd = out + '/derived';
  const log = openSync(out + '/build.log', 'wx');
  try {
    execFileSync('xcodebuild', ['build-for-testing', '-project', out + '/CF4.xcodeproj', '-scheme', 'CF4',
      '-derivedDataPath', dd, '-destination', 'generic/platform=iOS Simulator', 'ARCHS=arm64',
      ...(pairs ? ['SWIFT_OBJC_BRIDGING_HEADER=' + out + '/pair.h', 'SWIFT_ACTIVE_COMPILATION_CONDITIONS=TOUCH_PAIR'] : [])],
      { timeout: 180000, stdio: ['ignore', log, log] });
  } finally { closeSync(log); }
  const products = dd + '/Build/Products/';
  const test = products + readdirSync(products).find(n => n.endsWith('.xctestrun'));
  const config = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', test]));
  const target = config.TestConfigurations[0].TestTargets[0];
  check(target.TestHostBundleIdentifier === 'local.cratefall.CF4.xctrunner', 'Unexpected test host');
  // These are process arguments to our runner, never persistent defaults or Safari arguments.
  Object.assign(target, {
    SystemAttachmentLifetime: 'keepNever', UserAttachmentLifetime: 'keepNever',
    PreferredScreenCaptureFormat: 'screenshots', DiagnosticCollectionPolicy: 0,
    CommandLineArguments: ['-DisableDiagnosticScreenRecordings', 'YES', '-DisableDiagnosticScreenshots', 'YES'],
    EnvironmentVariables: { DisableDiagnosticScreenRecordings: 'YES', DisableDiagnosticScreenshots: 'YES',
      TOUCH_DIR: out, TOUCH_PORT: String(port) },
    UITargetAppEnvironmentVariables: {}, OnlyTestIdentifiers: ['Touch/testPlayer'],
  });
  execFileSync('plutil', ['-convert', 'xml1', '-o', test, '-'], { input: JSON.stringify(config) });
  return test;
}

const listen = (server, address) => new Promise((ok, fail) => server.once('error', fail).listen(address, ok));
async function main([dir, portText, secondsText = '290', ...rest]) {
  check(dir && !rest.length, 'Use SITE FRESH_PORT [SECONDS]');
  const port = number(portText, 6552, 6599), seconds = number(secondsText, 60, 7200);
  const origin = 'http://127.0.0.1:' + port;
  const prod = audit(resolve(dir), { command: 'smoke', origin, base: origin + path });
  check(prod.html.includes('CRATEFALL') && !prod.html.includes('cf4Snapshot'), 'Expected plain production');
  process.umask(0o077);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const scratch = lstatSync(root);
  check(scratch.isDirectory() && scratch.uid === process.getuid() && !(scratch.mode & 0o077),
    'Expected private scratch owned by this user');
  const pairs = existsSync(root + '/pair.h');
  const used = root + '/used-' + port;
  check(!existsSync(used), 'Choose a fresh port');
  const out = mkdtempSync(root + '/run-');
  console.log(out, prod.build.version, pairs ? 'pair enabled' : 'single touch');
  const test = prepare(out, port, pairs);
  const udid = device();
  const pad = mkdtempSync(root + '/pad-'), socket = pad + '/player.sock';
  let loaded = false, stopping = false, exited = false, active = false, sawScreen = false, child, done;
  let end = Infinity;
  const stop = () => { stopping = true; };
  const live = () => !stopping && !exited && !existsSync(out + '/stop') && Date.now() < end;
  const web = http(gameHandler(prod, () => { loaded = true; }));
  const wait = async (fn, ms, reason) => {
    const until = Date.now() + ms;
    while (!fn()) {
      check(live() && Date.now() < until, reason);
      await sleep(40);
    }
  };
  const player = ipc({ allowHalfOpen: true }, s => {
    let input = '';
    s.setTimeout(45000, () => s.destroy());
    s.on('error', () => {});
    s.on('data', data => { input += data; if (input.length > 512) s.destroy(); });
    s.on('end', async () => {
      if (active || !live() || s.destroyed) return s.end('Busy or closed');
      let job;
      try { job = command(JSON.parse(input), pairs); } catch (e) { return s.end(e.message); }
      if (!sawScreen && job.paths.length) return s.end('Start with shot');
      active = true;
      try {
        writeFileSync(out + '/new', JSON.stringify(job), { flag: 'wx' });
        renameSync(out + '/new', out + '/request');
        await wait(() => existsSync(out + '/reply'), 40000, 'No confirmed reply');
        const reply = readFileSync(out + '/reply');
        rmSync(out + '/reply');
        if (reply[0] === 137) sawScreen = true;
        else if (sawScreen || !reply.toString().startsWith('Waiting')) stop();
        s.end(reply);
      } catch { stop(); s.end('Session closed. Input may already have run.'); }
      finally { active = false; }
    });
  });
  const lock = root + '/active';
  mkdirSync(lock);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop);
  const heartbeat = setInterval(() => writeFileSync(out + '/alive', ''), 1000);
  try {
    writeFileSync(out + '/alive', '');
    const log = openSync(out + '/xcode.log', 'wx');
    child = spawn('xcodebuild', ['test-without-building', '-xctestrun', test,
      '-destination', 'platform=iOS Simulator,id=' + udid, '-parallel-testing-enabled', 'NO',
      '-maximum-concurrent-test-simulator-destinations', '1', '-collect-test-diagnostics', 'never',
      '-only-testing:CF4/Touch/testPlayer', '-derivedDataPath', out + '/derived',
      '-resultBundlePath', out + '/Touch.xcresult'], { stdio: ['ignore', log, log] });
    closeSync(log);
    done = new Promise(ok => child.on('close', code => { exited = true; ok(code); }));
    child.on('error', stop);
    await wait(() => existsSync(out + '/ready'), 150000, 'Runner unavailable. Inspect xcode.log');
    await listen(web, { host: '127.0.0.1', port, exclusive: true });
    check(device() === udid && live(), 'Phone unavailable');
    writeFileSync(used, out, { flag: 'wx' });
    end = Date.now() + seconds * 1000;
    console.log('Opening', prod.source.base, new Date().toISOString());
    execFileSync('xcrun', ['simctl', 'openurl', udid, prod.source.base], { timeout: 15000 });
    await wait(() => loaded, 45000, 'No fresh Safari document and entry request');
    await listen(player, socket);
    writeFileSync(pad + '/touch.mjs', readFileSync(here('touch-client.mjs'), 'utf8').replace('__PRIVATE_SOCKET__', socket));
    console.log('Player ready', pad + '/touch.mjs', 'until', new Date(end).toISOString());
    while (live()) await sleep(150);
    check(!exited, 'Runner ended unexpectedly');
  } finally {
    stop();
    clearInterval(heartbeat);
    writeFileSync(out + '/stop', '');
    player.close();
    web.close();
    web.closeAllConnections();
    if (child) {
      const timer = setTimeout(() => child.kill('SIGTERM'), 20000);
      const code = await done;
      clearTimeout(timer);
      console.log('Runner exit', code, new Date().toISOString());
      if (code !== 0) process.exitCode = 1;
    }
    rmdirSync(lock);
  }
}

if (import.meta.main)
  main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
