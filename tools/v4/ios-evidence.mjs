// Node-side checks for isolated simulator sessions. Keep Share observations
// separate from gameplay. Never suppress a gameplay fault or reload.
export function shareEvidence(rows, tapMs, control) {
  const gaps = [];
  const faults = rows.filter(r => r.event === 'error');
  if (!Number.isFinite(tapMs) || !rows.some(r => r.wallMs < tapMs && r.event === (control ? 'control' : 'title')) ||
      !rows.some(r => r.wallMs > tapMs + 1000)) gaps.push('missing Share window');
  if (new Set(rows.map(r => r.page)).size !== 1) gaps.push('Share document changed');
  if (rows.some(r => r.mode !== 'safari' || r.playing || r.contextLost)) gaps.push('unexpected Share state');
  const matches = faults.filter(r => {
    const d = r.detail;
    return r.errors.length === 1 && r.errors[0] === 'Script error.' && d?.trusted === true &&
      d.file === '' && d.line === 0 && d.column === 0 && d.hasError === false && d.stack === null &&
      !r.hidden && r.wallMs >= tapMs && r.wallMs <= tapMs + 1200;
  });
  if (faults.length > 1 || faults.length !== matches.length ||
      rows.some(r => r.errors.length > matches.length || r.errors.some(e => e !== 'Script error.'))) {
    gaps.push('unexpected fault during Share');
  }
  return { gaps, tapMs, opaqueDelayMs: matches.length ? Math.round(matches[0].wallMs - tapMs) : null };
}

export function buildEvidence(rows, build) {
  const gaps = [];
  if (!rows.length) return ['missing document'];
  const worker = build.workerVersion ?? build.version;
  if (rows.some(r => r.build !== build.version || r.entry !== build.entry)) gaps.push('unexpected page build');
  if (rows.some(r => r.workerVersion && r.workerVersion !== worker)) gaps.push('worker version changed');
  for (const page of new Set(rows.map(r => r.page))) {
    const group = rows.filter(r => r.page === page);
    if (!group.some(r => r.worker && r.workerVersion === worker))
      gaps.push(group[0].mode + ' no matching controller reply');
    if (!group.some(r => r.seq === 1)) gaps.push(group[0].mode + ' missing document start');
  }
  return gaps;
}

// Injected only in a dedicated recovery fixture. A cached copy cannot arm
// itself: it needs a one-use grant from the current recovery server.
export function requestLoss() {
  if (!navigator.standalone || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
  const timer = setInterval(async () => {
    const r = window.cf4Snapshot();
    if (!r.playing || r.hidden || r.elapsedMs < 10000 || r.playTime < 6 || !r.workerVersion ||
        document.querySelector('.shift-film')) return;
    clearInterval(timer);
    const gl = window.game.renderer.gl.getContext();
    const ext = gl.getExtension('WEBGL_lose_context');
    if (!ext) throw Error('WEBGL_lose_context unavailable');
    const grant = await fetch('/ios-loss/' + r.page, { method: 'POST' });
    if (grant.status !== 204) return;
    gl.canvas.addEventListener('webglcontextlost', () => {
      setTimeout(() => ext.restoreContext(), 1000);
    }, { once: true });
    ext.loseContext();
  }, 500);
}

export function recoveryEvidence(rows, grantedPage) {
  const gaps = [];
  const installed = rows.filter(r => r.mode === 'installed' && r.installed);
  const pages = [...new Set(installed.map(r => r.page))];
  if (!grantedPage || pages.length !== 2 || pages[0] !== grantedPage) return ['expected one controlled installed reload'];
  const before = installed.filter(r => r.page === grantedPage);
  const after = installed.filter(r => r.page === pages[1]);
  const loss = before.find(r => r.event === 'error');
  if (!loss?.playing || !loss.worker || !loss.workerVersion || loss.navigation !== 'navigate' ||
      loss.errors.length !== 1 || loss.errors[0] !== 'webglcontextlost' ||
      !loss.detail?.trusted || !before.some(r => r.event === 'restored' && r.seq > loss.seq))
    gaps.push('missing loss or restoration');
  if (rows.filter(r => r.event === 'error').length !== 1 ||
      rows.some(r => r.page !== grantedPage ? r.errors.length || r.contextLost :
        r.errors.length > 1 || r.errors.some(e => e !== 'webglcontextlost')))
    gaps.push('additional page fault');
  const title = after.find(r => r.event === 'title');
  if (!title || title.navigation !== 'reload' || !title.worker || title.workerVersion !== loss?.workerVersion || !title.world ||
      !Number.isInteger(title.saveVersion) || !Number.isInteger(title.level) ||
      title.world !== loss?.world || title.saveVersion !== loss?.saveVersion ||
      title.level !== loss?.level || !(title.playTime >= loss?.playTime && loss.playTime >= 6) ||
      !(title.savedAt >= loss?.wallMs && title.savedAt <= title.wallMs))
    gaps.push('unverified save or build continuity across reload');
  const live = after.filter(r => r.seq > title?.seq && r.event === 'sample' && r.playing && r.draws && !r.hidden)
    .sort((a, b) => a.seq - b.seq);
  if (live.length < 2 || !(live.at(-1).frames > live[0].frames && live.at(-1).playTime > live[0].playTime))
    gaps.push('no advancing rendered frames after Continue');
  return gaps;
}

// Capture phase sees the HUD's pointer owner just before release. The next
// idle sample must show the action cleared and rendering still advancing.
export function lowerButtonEvidence(rows) {
  const gaps = [];
  const run = rows.filter(r => r.mode === 'installed' && r.playing && !r.hidden)
    .sort((a, b) => a.seq - b.seq);
  const turn = run.find(r => r.form === 'landscape');
  for (const phase of ['initial', 'resumed']) {
    const portrait = run.filter(r => r.form === 'portrait' &&
      (phase === 'initial' ? r.seq < turn?.seq : r.seq > turn?.seq && r.resume > turn.resume));
    for (const id of ['dodge', 'skill1']) {
      const tap = portrait.find(r => r.event === 'action-end' && r.detail?.target === id);
      const target = tap?.targets.find(t => t.id === id);
      if (!tap || tap.detail.end !== 'pointerup' || !tap.heldActions.includes(id) ||
          !target?.hit || target.small || target.unsafe ||
          !portrait.some(r => r.event === 'sample' && r.seq > tap.seq && r.frames > tap.frames &&
            !r.pending.length && !r.heldActions.length && !r.stickActive)) {
        gaps.push('installed ' + phase + ' ' + id + ' not pressed and released safely');
      }
    }
  }
  return gaps;
}

// Count actual trusted contacts, not repeated observations of the last pair.
// A rehearsal exercises the same loop without claiming 30-minute coverage.
export function durationEvidence(rows, rehearsal = false) {
  const blocks = rehearsal ? 2 : 6, taps = rehearsal ? 2 : 10;
  const gaps = [];
  for (const mode of ['safari', 'installed']) {
    const run = rows.filter(r => r.mode === mode).sort((a, b) => a.seq - b.seq);
    const fail = reason => gaps.push(mode + ' ' + reason);
    const live = run.filter(r => r.playing && !r.hidden);
    const pairs = live.filter(r => r.event === 'two-touch');
    if (pairs.length !== blocks * taps) { fail('wrong number of two-finger taps'); continue; }
    const last = live.at(-1);
    if (!rehearsal && !(last.elapsedMs - pairs[0].elapsedMs >= 1800000)) fail('short foreground duration');
    if (!last.audioReady || !last.draws || !last.quality) fail('missing final renderer or audio');
    if (run.some((r, i) => r.seq !== i + 1)) fail('missing or duplicate report');
    const samples = live.filter(r => r.event === 'sample');
    if (!samples.length || samples.some((r, i) => i && (r.frames <= samples[i - 1].frames ||
      r.elapsedMs - samples[i - 1].elapsedMs > 6000))) fail('stalled or missing samples');
    for (const [i, tap] of pairs.entries()) {
      const form = Math.floor(i / taps) % 2 ? 'landscape' : 'portrait';
      const contacts = tap.pairs[form];
      const end = pairs[i + 1]?.seq ?? Infinity;
      if (tap.form !== form || tap.layout !== form || contacts?.length !== 2 ||
          !Number.isFinite(tap.angle) || Math.abs(tap.angle) % 180 !== (form === 'portrait' ? 0 : 90) ||
          new Set(contacts.map(c => c.id)).size !== 2 ||
          !contacts.every(c => c.target === 'attack' && tap.pending.includes(c.id)) ||
          !samples.some(r => r.seq > tap.seq && r.seq < end && r.form === form &&
            r.frames > tap.frames && !r.pending.length && !r.stickActive && !r.heldActions.length &&
            contacts.every(c => r.pairs[form]?.some(p => p.id === c.id && p.at === c.at && p.end === 'pointerup')))) {
        fail('missing or unreleased action at tap ' + (i + 1));
        break;
      }
    }
    if (!rehearsal) {
      if (last.over100) fail('foreground frame gap over 100 ms');
      if (last.drops.length) fail('quality dropped during drive');
    }
  }
  return gaps;
}
