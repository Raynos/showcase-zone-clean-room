// Serialized into the local preview before the production entry. No save edits,
// synthetic events, frame clock overrides or persistent settings in this observer.
export function observe(build, probe) {
  const page = crypto.randomUUID();
  const installed = navigator.standalone === true;
  const display = ['standalone', 'fullscreen', 'browser'].find(m => matchMedia('(display-mode: ' + m + ')').matches);
  const mode = installed ? 'installed' : navigator.standalone === false ? 'safari' : 'browser';
  const contacts = new Map();
  const canvas = document.querySelector('#c');
  let resizes = 0, visualResizes = 0;
  window.addEventListener('resize', () => resizes++);
  window.visualViewport?.addEventListener('resize', () => visualResizes++);
  const entry = document.querySelector('script[type=module][src]')?.getAttribute('src')?.replace(/^\.\//, '');
  const navigation = performance.getEntriesByType?.('navigation')[0]?.type;
  const sw = navigator.serviceWorker;
  let workerVersion;
  function checkWorker() { sw?.controller?.postMessage('version'); }
  sw?.addEventListener('message', e => {
    if (e.source === sw.controller && typeof e.data?.version === 'string') workerVersion = e.data.version;
  });
  sw?.addEventListener('controllerchange', () => { workerVersion = undefined; checkWorker(); });
  checkWorker();
  const badge = document.createElement('span');
  badge.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 2px);left:50%;transform:translateX(-50%);pointer-events:none;z-index:9999;color:white;background:#111;font:10px monospace;white-space:nowrap';
  document.body.append(badge);

  let frames = 0, worstMs = 0, over100 = 0, elapsedMs = 0, last, quality, seq = 0;
  let playing = false, firstTap, audioStarted, previous, resume = 0;
  const pairs = {}, errors = [], drops = [], longest = [];
  // Bounded memory for a long soak. Buckets are 0.1 ms through 2 s. Keep
  // uncapped outliers separately, including any longer than a second.
  const buckets = new Uint32Array(20001);
  function percentile(p) {
    if (!frames) return null;
    let remaining = Math.ceil(frames * p);
    for (let i = 0; i < buckets.length; i++) if ((remaining -= buckets[i]) <= 0) return i / 10;
  }
  const form = () => innerHeight > innerWidth ? 'portrait' : 'landscape';
  const label = () => mode + ' ' + form();
  function targets() {
    const { t = 0, b = 0, l = 0, r = 0 } = window.game?.hud?.safe ?? {};
    return Array.from(document.querySelectorAll('.abtn,.ibtn.on,.hbtn,.mini,.tracker,[data-t="go"]')).flatMap(el => {
      const box = el.getBoundingClientRect();
      if (box.width <= 0 || box.height <= 0 || getComputedStyle(el).visibility === 'hidden' ||
          getComputedStyle(el).pointerEvents === 'none') return [];
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return [{
        id: el.dataset.act || el.dataset.t || el.classList[0],
        rect: [box.x, box.y, box.width, box.height].map(Math.round),
        hit: el.contains(hit), small: Math.min(box.width, box.height) < 43.99,
        unsafe: box.left < l - 1 || box.top < t - 1 || box.right > innerWidth - r + 1 || box.bottom > innerHeight - b + 1,
      }];
    });
  }
  function read() {
    const g = window.game;
    const info = g?.renderer?.gl?.info?.render;
    const flags = g?.state?.d?.flags;
    return {
      page, build, probe, entry, navigation, workerVersion, wallMs: Date.now(),
      mode, installed, display, seq, playing, hidden: document.hidden, resume,
      url: location.pathname + location.search, timeMs: performance.now(),
      form: form(), layout: g?.hud?.layout?.form, mirrored: g?.input?.mirror,
      angle: screen.orientation?.angle ?? window.orientation, dpr: devicePixelRatio,
      browser: navigator.userAgent, cpuThrottle: null, heapBytes: performance.memory?.usedJSHeapSize ?? null,
      pageFootprintBytes: null, worker: !!navigator.serviceWorker?.controller,
      p50: percentile(0.50), p95: percentile(0.95), p99: percentile(0.99),
      css: [innerWidth, innerHeight], safe: g?.hud?.safe, buffer: [canvas.width, canvas.height],
      screen: [screen.width, screen.height], canvasCSS: [canvas.clientWidth, canvas.clientHeight],
      viewport: { resizes, visualResizes, visual: window.visualViewport?.height, body: document.body.clientHeight,
        root: document.documentElement?.clientHeight, canvas: canvas.getBoundingClientRect?.().toJSON(),
        bottomHit: installed && form() === 'portrait' ?
          document.elementFromPoint?.(10, Math.max(screen.height, screen.width) - 3)?.id ?? null : null },
      quality, drops, frames, elapsedMs, over100, worstMs, longest,
      draws: info ? info.calls + (g.mirror?.calls ?? 0) : null,
      triangles: info ? info.triangles + (g.mirror?.tris ?? 0) : null, audioReady: g?.audio?.ready,
      firstTap, audioStarted, pairs, pending: [...contacts.keys()], errors,
      stickActive: g?.input?.stick?.active,
      // WebKit also issues negative touch IDs. The HUD reserves only -1.
      heldActions: Object.entries(g?.hud?.acts ?? {}).filter(([, a]) => a.ptr !== -1).map(([id]) => id),
      targets: targets(), zone: g?.zoneName, contextLost: g?.glLost,
      world: g?.state?.world, saveVersion: g?.state?.d?.v, playTime: g?.state?.d?.playTime,
      level: g?.state?.d?.level, savedAt: g?.state?.d?.savedAt,
      story: { shift_chapter: flags?.shift_chapter ?? null, shift_crack: flags?.shift_crack ?? null,
        shift_party: flags?.shift_party ?? null },
    };
  }
  function send(event, detail) {
    seq++;
    const body = JSON.stringify({ event, detail, ...read() });
    navigator.sendBeacon('/ios-report', new Blob([body], { type: 'application/json' }));
  }
  function fault(message, detail) {
    if (errors.length < 12) errors.push(String(message).slice(0, 240));
    send('error', detail);
  }
  window.addEventListener('error', e => {
    if (e.message) fault(e.message, { file: e.filename, line: e.lineno, column: e.colno,
      stack: e.error?.stack?.slice(0, 1200) ?? null, hasError: e.error != null, trusted: e.isTrusted });
  });
  window.addEventListener('unhandledrejection', e => fault(e.reason, { rejection: true }));
  canvas.addEventListener('webglcontextlost', e => fault('webglcontextlost', {
    status: e.statusMessage, trusted: e.isTrusted, ready: !!performance.getEntriesByName('cratefall-ready').length,
    boot: !!document.querySelector('#boot'), title: !!document.querySelector('.pn-title'),
  }));
  canvas.addEventListener('webglcontextrestored', () => send('restored'));
  window.addEventListener('pagehide', () => send('pagehide'));
  document.addEventListener('visibilitychange', () => {
    last = undefined;
    contacts.clear();
    if (!document.hidden) resume++;
    send(document.hidden ? 'hidden' : 'visible');
  });
  for (const name of ['pointerdown', 'pointerup', 'pointercancel']) {
    window.addEventListener(name, e => {
      if (!e.isTrusted || e.pointerType !== 'touch') return;
      if (name !== 'pointerdown') {
        const contact = contacts.get(e.pointerId);
        contacts.delete(e.pointerId);
        if (contact) {
          contact.end = name;
          if (contact.target === 'skill1' || contact.target === 'dodge') send('action-end', contact);
          if (!contacts.size && pairs[form()]?.includes(contact)) send('released');
        }
        return;
      }
      firstTap ??= performance.now();
      const target = e.target.closest('[data-act]')?.dataset.act || e.target.id || e.target.tagName;
      if (!playing || document.hidden || !e.target.closest('#c,#ui')) return;
      contacts.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, target, form: form(), at: performance.now() });
      const active = [...contacts.values()].filter(p => p.form === form());
      if (active.length === 2) {
        pairs[form()] = active;
        send('two-touch');
      }
    }, true);
  }
  function frame(now) {
    const g = window.game;
    if (g?.audio?.ready && firstTap != null) audioStarted ??= performance.now() - firstTap;
    playing = !!g?.started && !document.querySelector('.pn-title,#boot') && !!g.hud?.layout;
    const ready = playing && frames && (g.hud.layout.form === form() || g.hud.layout.form === 'desktop');
    const state = ready ? 'play' : !document.querySelector('#boot') && document.querySelector('[data-t="go"]') ? 'title' : 'loading';
    const key = label() + ' ' + state;
    if (key !== previous) {
      previous = key;
      contacts.clear();
      send(state);
    }
    const status = 'CF4 ' + key + (pairs[form()] ? ' pair' : '') + ' r' + resume;
    if (badge.textContent !== status) badge.textContent = status;
    if (playing && !document.hidden) {
      if (last != null) {
        const ms = now - last;
        frames++;
        buckets[Math.min(20000, Math.round(ms * 10))]++;
        elapsedMs += ms;
        worstMs = Math.max(worstMs, ms);
        if (ms > 100) {
          over100++;
          longest.push({ at: now, ms, form: form() });
          longest.sort((a, b) => b.ms - a.ms);
          longest.length = Math.min(longest.length, 8);
        }
      }
      last = now;
      const r = g.renderer;
      const current = { tier: r.quality?.name, scale: r.resScale, pixelRatio: r.pixelRatio,
        density: Math.min(canvas.width / innerWidth, canvas.height / innerHeight), size: innerWidth + 'x' + innerHeight };
      if (quality && (current.scale < quality.scale || current.pixelRatio < quality.pixelRatio ||
          current.tier !== quality.tier || (current.size === quality.size && current.density < quality.density - 0.01))) {
        if (drops.length < 16) drops.push({ at: now, from: quality, to: current });
      }
      quality = current;
    } else last = undefined;
    requestAnimationFrame(frame);
  }
  window.cf4Snapshot = read;
  setInterval(() => {
    if (document.hidden) return;
    if (sw?.controller && !workerVersion) checkWorker();
    send('sample');
  }, 2000);
  requestAnimationFrame(frame);
}

// Require a continuous document in each mode. An XCUI gesture request, CSS resize,
// installed icon, or a synthetic pair alone must never satisfy this check.
export function nativeEvidence(rows, build) {
  const gaps = [];
  for (const mode of ['safari', 'installed']) {
    const run = rows.filter(r => r.mode === mode && r.build === build && r.installed === (mode === 'installed'))
      .sort((a, b) => a.seq - b.seq);
    const fail = message => gaps.push(mode + ' ' + message);
    if (!run.length) { fail('no matching document'); continue; }
    if (new Set(run.map(r => r.page)).size !== 1) fail('document changed');
    if (run.some(r => r.errors.length || r.contextLost)) fail('page error or lost context');
    const path = '/showcase-zone-clean-room/';
    if (!run.every(r => r.url === path + '?q=medium' || (mode === 'installed' && r.url === path))) fail('unexpected URL');
    const live = run.filter(r => r.playing && !r.hidden && r.layout === r.form && r.frames > 0 &&
      Number.isFinite(r.angle) && (Math.abs(r.angle) % 180 === (r.form === 'portrait' ? 0 : 90)));
    const paired = form => live.find(r => {
      const p = r.pairs[form] || [];
      return r.event === 'two-touch' && r.form === form && p.length >= 2 &&
        new Set(p.map(t => t.id)).size === p.length && p.every(t => t.form === form && r.pending.includes(t.id));
    });
    const upright = paired('portrait'), sideways = paired('landscape');
    if (!upright) fail('missing portrait pair');
    if (!sideways || (upright && sideways.seq <= upright.seq)) fail('missing landscape pair after turn');
    const neutral = r => !r.pending.length && !r.stickActive && !r.heldActions.length;
    for (const pair of [upright, sideways]) {
      if (!pair) continue;
      const turn = live.find(r => r.seq > pair.seq && r.form !== pair.form);
      const released = live.find(r => r.event === 'sample' && r.seq > pair.seq && r.seq < (turn?.seq ?? Infinity) &&
        r.form === pair.form &&
        r.frames > pair.frames && neutral(r) && pair.pairs[pair.form].every(contact =>
          r.pairs[pair.form]?.some(p => p.id === contact.id && p.at === contact.at && p.end === 'pointerup')));
      if (!released) fail(pair.form + ' touches did not return to neutral');
    }
    const back = live.find(r => r.form === 'portrait' && r.seq > sideways?.seq);
    if (!back) fail('no return to portrait');
    const away = run.find(r => r.event === 'hidden' && r.seq > back?.seq);
    const returned = live.find(r => r.seq > away?.seq && r.resume > away.resume && r.frames > away.frames && neutral(r));
    if (!returned) fail('no clean resume with advancing frames');
  }
  return gaps;
}

// Surface regressions separately from the short control test. Even a clean
// control run doesn't establish the duration, route or memory requirements.
export function readings(rows) {
  const result = [];
  for (const page of new Set(rows.map(r => r.page))) {
    const run = rows.filter(r => r.page === page).sort((a, b) => a.seq - b.seq);
    const live = run.filter(r => r.playing && !r.hidden);
    const last = live.at(-1);
    if (!last) continue;
    const targetIssues = new Set();
    for (const row of live) {
      if (row.event !== 'sample' || row.pending.length) continue;
      for (const t of row.targets) {
        const label = row.layout + ' ' + t.id;
        if (!t.hit) targetIssues.add(label + ' centre blocked');
        if (t.small) targetIssues.add(label + ' under 44px');
        if (t.unsafe) targetIssues.add(label + ' outside safe area');
      }
    }
    const { mode, build, url, browser, frames, elapsedMs, p50, p95, p99, over100, worstMs,
      quality, drops, audioReady, audioStarted, pageFootprintBytes, heapBytes } = last;
    result.push({ page, mode, build, url, browser, frames, elapsedMs, p50, p95, p99, over100, worstMs,
      quality, drops, audioReady, audioStarted, pageFootprintBytes, heapBytes, targetIssues: [...targetIssues],
      thirtyMinutesObserved: elapsedMs >= 1_800_000, layouts: [...new Set(live.map(r => r.layout))] });
  }
  return result;
}
