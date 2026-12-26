// Isolated lap fixture only. The native driver supplies the title tap.
// Use the same square and west-gate positions as performance-page.mjs.
export async function runLaps() {
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const ready = () => {
    const r = window.cf4Snapshot();
    return r.playing && !r.hidden && r.workerVersion && r.elapsedMs > 12000 &&
      !document.querySelector('.shift-film');
  };
  while (!ready()) await delay(500);
  const page = window.cf4Snapshot().page;
  async function report(step) {
    const response = await fetch('/ios-lap', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page, ...step }),
    });
    if (!response.ok) throw Error('Lap diagnostic unavailable');
    return response.json();
  }
  const { laps, settle } = await report({ start: true });
  const g = window.game;
  await g.lateAssets();
  const place = (x, z, yaw) => {
    g.combat.target = null;
    g.player.setMode(null);
    g.player.teleport(x, g.terrain.h(x, z) + 0.15, z, yaw + Math.PI);
    g.cameraRig.snap(yaw, 0.16);
  };
  async function travel(method, interior) {
    g.arena[method]();
    const start = performance.now();
    while (g.travelling && performance.now() - start < 30000) await delay(100);
    if (g.travelling || g.interior !== interior) throw Error('Failed arena ' + method);
  }
  for (let lap = 1; lap <= laps; lap++) {
    for (const name of ['town', 'west', 'titan', 'return']) {
      if (name === 'titan') await travel('enter', 'arena');
      else {
        if (name === 'return') await travel('leave', null);
        if (name === 'west') place(-96, 10, 1.57);
        else place(-30, 6, 1.43);
      }
      const start = window.cf4Snapshot();
      await delay(settle);
      const r = window.cf4Snapshot();
      if (!ready() || r.resume !== start.resume || r.frames <= start.frames || !r.draws ||
          g.player.dead || g.travelling || r.form !== 'portrait') throw Error('Invalid lap at ' + name);
      const { x, y, z } = g.player.pos;
      await report({ lap, name, x, y, z, interior: g.interior, titan: !!g.arena.titan, stage: g.arena.stage,
        frames: r.frames, settledMs: r.elapsedMs - start.elapsedMs, quality: r.quality });
    }
  }
  const marker = document.createElement('span');
  marker.textContent = 'CF4 laps complete';
  marker.style.cssText = 'position:fixed;left:10px;top:90px;z-index:10001;pointer-events:none';
  document.body.append(marker);
}

// Restrict candidates to WebContent children of the pinned simulator's
// launchd_sim. A busy process is a proxy, never a page-specific memory API.
async function simulatorProcesses(run, device, mode) {
  const list = (await run('xcrun', ['simctl', 'spawn', device, 'launchctl', 'list'])).stdout;
  const app = mode === 'installed' ? 'webapp' : 'mobilesafari';
  const line = list.split('\n').find(s => s.includes('UIKitApplication:com.apple.' + app + '['));
  const pid = line?.match(/^(\d+)\s/)?.[1];
  if (!pid) throw Error('Missing dedicated simulator app');
  const parent = (await run('ps', ['-p', pid, '-o', 'ppid='])).stdout.trim();
  if (!/^\d+$/.test(parent) || (await run('ps', ['-p', parent, '-o', 'comm='])).stdout.trim() !== 'launchd_sim')
    throw Error('Simulator parent mismatch');
  return () => webProcesses(run, parent);
}

async function webProcesses(run, parent) {
  const candidates = (await run('pgrep', ['-P', parent, '-f', '/com[.]apple[.]WebKit[.]WebContent( |$)'])).stdout.trim().split('\n');
  const times = (await run('ps', ['-p', candidates.join(','), '-o', 'pid=,ppid=,time='])).stdout;
  return times.trim().split('\n').map(line => {
    const [pid, ppid, time] = line.trim().split(/\s+/);
    if (ppid !== parent || !candidates.includes(pid)) throw Error('Simulator process changed');
    return { pid, cpu: time.split(':').reduce((a, n) => a * 60 + Number(n), 0) };
  });
}

export function activeProcess(before, after) {
  const busy = after.filter(p => p.cpu - before.find(b => b.pid === p.pid)?.cpu >= 0.15);
  if (busy.length !== 1 || before.length !== after.length ||
      before.some(b => !after.some(p => p.pid === b.pid))) throw Error('Ambiguous active WebContent process');
  return busy[0].pid;
}

export function parseFootprint(text) {
  const bytes = Number(text.match(/phys_footprint:\s+(\d+) B/)?.[1]);
  const peak = Number(text.match(/phys_footprint_peak:\s+(\d+) B/)?.[1]);
  if (!(bytes > 0 && peak >= bytes)) throw Error('Missing physical footprint');
  return { processBytes: bytes, processPeakBytes: peak };
}

export async function measure(run, device, mode) {
  const processes = await simulatorProcesses(run, device, mode);
  for (let attempt = 0; attempt < 3; attempt++) {
    const before = await processes();
    await new Promise(resolve => setTimeout(resolve, 1100));
    const after = await processes();
    let pid;
    try { pid = activeProcess(before, after); }
    catch (error) { if (attempt < 2) continue; throw error; }
    const { stdout } = await run('footprint', ['-p', pid, '-f', 'bytes']);
    if (!(await processes()).some(p => p.pid === pid)) throw Error('WebContent process disappeared');
    return { pid, ...parseFootprint(stdout), pageFootprintBytes: null, wallMs: Date.now() };
  }
}

export function lapEvidence(rows, records, laps) {
  const gaps = [], trends = [];
  for (const mode of ['safari', 'installed']) {
    const points = records.filter(r => r.mode === mode);
    const reports = rows.filter(r => r.mode === mode);
    const pages = new Set(reports.map(r => r.page));
    if (pages.size !== 1 || reports.some(r => r.errors.length || r.contextLost) ||
        points.some(r => !pages.has(r.page))) gaps.push(mode + ' lost page continuity');
    if (points.length !== 4 * laps || new Set(points.map(r => r.pid)).size !== 1 ||
        points.some((p, i) => {
          const name = ['town','west','titan','return'][i % 4];
          if (p.name !== name || p.lap !== Math.floor(i / 4) + 1 || !(p.processBytes > 0) ||
              !(p.settledMs >= (laps === 1 ? 1800 : 9800)) || !Number.isFinite(p.x) || !Number.isFinite(p.z) ||
              (i > 0 && p.frames <= points[i - 1].frames)) return true;
          if (name === 'titan') return p.interior !== 'arena' || !p.titan || p.stage !== 'wait';
          const [x, z] = name === 'west' ? [-96, 10] : [-30, 6];
          return p.interior !== null || p.titan || Math.hypot(p.x - x, p.z - z) > 1;
        })) gaps.push(mode + ' incomplete or unequal lap checkpoints');
    const returns = points.filter(p => p.name === 'return').map(p => p.processBytes);
    trends.push({ mode, returnProcessBytes: returns, pageFootprintBytes: null,
      monotonicallyGrowing: returns.length === 3 ? returns[2] > returns[1] && returns[1] > returns[0] : null });
  }
  return { gaps, trends };
}
