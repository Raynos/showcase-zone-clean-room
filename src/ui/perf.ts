import type { Game } from '../game';

/**
 * Performance overlay. Always installed: by default a compact frame-rate readout (frames per second
 * and frame time) in the HUD layout's 'fps' slot (on the top edge, clear of every layout and of the
 * panels), hidden by the Settings switch. With ?perf in the URL
 * it is the full one-line strip under the notch, as before. Either way a tap opens the detail,
 * a 30 second recording and a copyable report. The text is rewritten twice a second, never per frame.
 */
export function installPerf(game: Game, full = true) {
  const css = document.createElement('style');
  css.textContent = `
  #perf { position: fixed; left: 50%; top: calc(2px + env(safe-area-inset-top, 0px)); transform: translateX(-50%); z-index: 70; font: 600 10px/1.25 ui-monospace, Menlo, monospace; color: #dff6ff; pointer-events: auto; text-align: left; -webkit-user-select: none; user-select: none; }
  #perf.mini { position: relative; left: auto; top: auto; z-index: auto; transform: none; width: max-content; font: 800 12px/1 "Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif; font-variant-numeric: tabular-nums; letter-spacing: .04em; }
  #perf.mini .pbar { display: flex; align-items: center; gap: 5px; height: 20px; padding: 0 8px; border-radius: 10px; color: #a9b0ba; background: rgba(10, 13, 17, .72); border: 1px solid rgba(255, 255, 255, .16); box-shadow: 0 1px 3px rgba(0, 0, 0, .6); }
  #perf.mini .pbar b { color: #7dffb0; font-weight: 800; } #perf.mini .pbar b.warn { color: #ffc46a; } #perf.mini .pbar b.bad { color: #ff6a4a; }
  #perf.mini .pbar i { font-style: normal; color: #d9d3c8; }
  #perf.mini::before { content: ''; position: absolute; inset: -12px -6px; }
  #perf.mini .pp { position: absolute; left: 0; top: 100%; font: 600 10px/1.25 ui-monospace, Menlo, monospace; letter-spacing: 0; }
  [data-h=r] > #perf.mini .pbar { margin-left: auto; }
  /* stacked: frames over frame time, for the narrow gap in the portrait top edge */
  .k-stack > #perf.mini:not(.open) .pbar { display: grid; justify-items: end; align-content: center; gap: 3px; height: 34px; padding: 0 8px; border-radius: 9px; font-size: 11px; line-height: 1; }
  .k-stack > #perf.mini:not(.open) .pbar i { font-size: 10px; }
  #perf.off { display: none; }
  #perf .pbar { background: #000b; border: 1px solid #7ff0ff44; border-radius: 7px; padding: 3px 7px; white-space: nowrap; }
  #perf .pbar b { color: #7ff0ff; font-weight: 700; } #perf .pbar b.warn { color: #ffb04a; } #perf .pbar b.bad { color: #ff5a3c; }
  #perf .pp { display: none; margin-top: 4px; z-index: 2; background: #0b0f14f2; border: 1px solid #ffffff22; border-radius: 9px; padding: 8px 9px; width: min(86vw, 330px); max-height: 72vh; overflow: auto; touch-action: pan-y; }
  #perf.open .pp { display: block; }
  #perf pre { margin: 0 0 7px; font: inherit; white-space: pre-wrap; color: #cfe3ee; -webkit-user-select: text; user-select: text; }
  #perf .row { display: flex; gap: 6px; }
  #perf button { flex: 1; background: #1c232c; color: #e8eef4; border: 1px solid #ffffff22; border-radius: 7px; padding: 8px 6px; font: inherit; }
  #perf button.on { background: #f28a2e; color: #15171a; }`;
  document.head.appendChild(css);
  const root = document.createElement('div'); root.id = 'perf';
  if (!full) { root.className = 'mini'; root.setAttribute('role', 'button'); root.setAttribute('aria-label', 'Frame rate; tap for detail'); }
  const bar = document.createElement('div'); bar.className = 'pbar';
  const pp = document.createElement('div'); pp.className = 'pp';
  const pre = document.createElement('pre');
  const row = document.createElement('div'); row.className = 'row';
  const recBtn = document.createElement('button'); recBtn.textContent = 'Record 30 s';
  const copyBtn = document.createElement('button'); copyBtn.textContent = 'Copy report';
  row.append(recBtn, copyBtn); pp.append(pre, row); root.append(bar, pp);
  if (full) document.body.appendChild(root); else game.hud.mount('fps', root);
  bar.onclick = () => { root.classList.toggle('open'); paint(); };
  // taps on the readout must not reach the look and stick handlers under it
  for (const t of ['pointerdown', 'touchstart'] as const) root.addEventListener(t, (e) => e.stopPropagation(), { passive: true });

  const N = 360, ring = new Float32Array(N);
  let head = 0, filled = 0, last = performance.now(), long25 = 0, long50 = 0, freezes = 0, frames = 0;
  const started = last;
  interface Rec {
    t0: number; ms: number[]; calls: number; tris: number; from: string;
    startScale: number; minScale: number; minRatio: number; lastScale: number; scaleDrops: number;
    startBuffer: string; minBuffer: string; minPixels: number; lastPixels: number; bufferDrops: number;
    peakHeap: number; hidden: number;
  }
  let rec: Rec | null = null;
  let report = '';

  const gl = game.renderer.gl, info = gl.info;
  const where = () => { const p = game.player?.pos; return p ? `${p.x.toFixed(0)},${p.z.toFixed(0)}` : '?'; };
  const pct = (sorted: number[] | Float32Array, q: number) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] : 0;
  const k = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : String(n));
  const used = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
  const heap = (bytes = used()) => bytes ? Math.round(bytes / 1048576) + ' MiB' : 'n/a';
  // The floor reflection renders just before Renderer resets the counters.
  const calls = () => info.render.calls + game.mirror.calls;
  const triangles = () => info.render.triangles + game.mirror.tris;
  const buffer = () => `${gl.domElement.width}x${gl.domElement.height}`;
  const pixels = () => gl.domElement.width * gl.domElement.height;
  const device = () => `${innerWidth}x${innerHeight} css @${(devicePixelRatio || 1).toFixed(2)} · buffer ${gl.domElement.width}x${gl.domElement.height}`;
  const cls = (ms: number) => (ms > 25 ? 'bad' : ms > 18.5 ? 'warn' : '');

  // RAF time is independent of the simulation's 50 ms step cap. Keep even
  // multi-second gaps. A background/resume is annotated, never discarded.
  document.addEventListener('visibilitychange', () => { if (rec && document.hidden) rec.hidden++; });
  const sample = (r: Rec) => {
    const scale = game.renderer.resScale, area = pixels();
    if (scale < r.lastScale) r.scaleDrops++;
    if (area < r.lastPixels) r.bufferDrops++;
    r.lastScale = scale; r.lastPixels = area;
    if (area < r.minPixels) { r.minPixels = area; r.minBuffer = buffer(); }
    r.minScale = Math.min(r.minScale, scale);
    r.minRatio = Math.min(r.minRatio, game.renderer.pixelRatio);
    r.calls = Math.max(r.calls, calls()); r.tris = Math.max(r.tris, triangles());
    r.peakHeap = Math.max(r.peakHeap, used());
  };
  const frame = (now: number) => {
    const ms = now - last;
    if (ms > 0) {
      ring[head] = ms; head = (head + 1) % N; filled = Math.min(N, filled + 1); frames++;
      if (ms > 25) long25++; if (ms > 50) long50++; if (ms > 100) freezes++;
      if (rec && now > rec.t0) {
        rec.ms.push(now - Math.max(last, rec.t0));
        sample(rec);
        if (now - rec.t0 >= 30000) finish(now);
      }
    }
    last = now;
    requestAnimationFrame(frame);
  };
  const finish = (now: number) => {
    if (!rec) return;
    sample(rec);
    const s = rec.ms.sort((a, b) => a - b), elapsed = now - rec.t0;
    const q = game.renderer.quality;
    report = [
      `CRATEFALL perf report`,
      `${new Date().toISOString()} · ${(elapsed / 1000).toFixed(2)} s · ${s.length} frames`,
      `avg ${(elapsed > 0 ? 1000 * s.length / elapsed : 0).toFixed(1)} fps · frame ms p50 ${pct(s, 0.5).toFixed(1)} p95 ${pct(s, 0.95).toFixed(1)} p99 ${pct(s, 0.99).toFixed(1)} max ${(s[s.length - 1] ?? 0).toFixed(1)}`,
      `long frames >25 ms ${s.filter((v) => v > 25).length} · >50 ms ${s.filter((v) => v > 50).length}`,
      `freezes >100 ms ${s.filter((v) => v > 100).length} · ≥1 s ${s.filter((v) => v >= 1000).length} · hidden ${rec.hidden} times`,
      `quality ${q.name} · res scale start ${rec.startScale.toFixed(2)} min ${rec.minScale.toFixed(2)} now ${rec.lastScale.toFixed(2)} · drops ${rec.scaleDrops}`,
      `pixel ratio min ${rec.minRatio.toFixed(2)} · buffer start ${rec.startBuffer} min ${rec.minBuffer} · pixel count drops ${rec.bufferDrops}`,
      `JS heap peak sampled ${heap(rec.peakHeap)}`,
      `peak draw calls ${rec.calls} · peak triangles ${rec.tris}`,
      `programs ${info.programs?.length ?? 0} · geometries ${info.memory.geometries} · textures ${info.memory.textures} · heap ${heap()}`,
      `${device()}`,
      `from ${rec.from} to ${where()} · ${game.interior || 'outdoors'}`,
      navigator.userAgent,
    ].join('\n');
    rec = null; recBtn.classList.remove('on'); recBtn.textContent = 'Record 30 s';
    root.classList.add('open'); paint();
  };
  recBtn.onclick = () => {
    if (rec) { finish(performance.now()); return; }
    const scale = game.renderer.resScale;
    rec = {
      t0: performance.now(), ms: [], calls: 0, tris: 0, from: where(),
      startScale: scale, minScale: scale, lastScale: scale, minRatio: game.renderer.pixelRatio, scaleDrops: 0,
      startBuffer: buffer(), minBuffer: buffer(), minPixels: pixels(), lastPixels: pixels(), bufferDrops: 0,
      peakHeap: used(), hidden: document.hidden ? 1 : 0,
    };
    report = ''; recBtn.classList.add('on'); recBtn.textContent = 'Recording… tap to stop';
    root.classList.remove('open');
  };
  copyBtn.onclick = () => {
    const text = report || pre.textContent || '';
    const done = () => { copyBtn.textContent = 'Copied'; setTimeout(() => (copyBtn.textContent = 'Copy report'), 1400); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => { copyBtn.textContent = 'Select the text above'; });
    else copyBtn.textContent = 'Select the text above';
  };

  const paint = () => {
    const s = Array.from(ring.subarray(0, filled)).sort((a, b) => a - b);
    // The HUD uses the same real intervals as the report. game.fps derives
    // from simulation time and would show at least 20 FPS during a stall.
    let span = 0, n = 0;
    while (n < filled && span < 500) { span += ring[(head - 1 - n + N) % N]; n++; }
    const fps = span ? Math.round(1000 * n / span) : 0;
    const p50 = pct(s, 0.5), p95 = pct(s, 0.95), q = game.renderer.quality;
    const left = rec ? ` · REC ${Math.max(0, 30 - Math.round((performance.now() - rec.t0) / 1000))}s` : '';
    if (!full) {
      // compact: hidden by the Settings switch; sits in the free strip under the player frame
      const on = game.state.d.settings.fps !== false || root.classList.contains('open') || !!rec;
      root.classList.toggle('off', !on);
      if (!on) return;
      if (root.classList.contains('open')) {
        // the open detail is wider than the readout: shift it so it stays on screen
        pp.style.marginLeft = '0px';
        const r = root.getBoundingClientRect(), p = pp.getBoundingClientRect(), k = r.width / Math.max(1, root.offsetWidth);
        const want = Math.max(8, Math.min(r.left, innerWidth - 8 - p.width));
        pp.style.marginLeft = ((want - r.left) / k).toFixed(0) + 'px';
      }
      if (!root.classList.contains('open')) { bar.innerHTML = `<span><b class="${cls(p50)}">${fps}</b> FPS</span><i>${p50.toFixed(1)} ms</i>${rec ? `<b class="bad">${left.slice(3)}</b>` : ''}`; return; }
    }
    bar.innerHTML = `<b class="${cls(p50)}">${fps}</b> fps · <b class="${cls(p95)}">${p50.toFixed(1)}/${p95.toFixed(1)}</b> ms · <b>${game.renderer.resScale.toFixed(2)}×</b> · ${calls()} dc · ${k(triangles())}${left}`;
    if (!root.classList.contains('open')) return;
    pre.textContent = report || [
      `frame ms p50 ${p50.toFixed(1)} · p95 ${p95.toFixed(1)} · max ${(s[s.length - 1] ?? 0).toFixed(0)} (last ${filled} frames)`,
      `long frames >25 ms ${long25} · >50 ms ${long50} · >100 ms ${freezes} of ${frames} in ${((performance.now() - started) / 1000).toFixed(0)} s`,
      `quality ${q.name} · res scale ${game.renderer.resScale.toFixed(2)} · pixel ratio ${game.renderer.pixelRatio.toFixed(2)}`,
      `draw calls ${calls()} · triangles ${k(triangles())}`,
      `programs ${info.programs?.length ?? 0} · geometries ${info.memory.geometries} · textures ${info.memory.textures} · heap ${heap()}`,
      `${device()}`,
      `at ${where()} · ${game.interior || 'outdoors'}`,
    ].join('\n');
  };
  requestAnimationFrame(frame);
  setInterval(paint, 500);
}
