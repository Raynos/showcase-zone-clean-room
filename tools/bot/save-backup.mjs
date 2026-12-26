// The browser runner owns one isolated session. Preserve the imported v2
// source and v3 character separately, with the same suffix as the game.
export function runTarget(base, override) {
  const target = new URL(base), params = target.searchParams;
  const raw = override ?? (params.has('boost') ? params.get('boost') || '10' : '1');
  const n = Number(raw), boost = Math.min(50, Math.round(n * 10) / 10);
  // Reject a typo before a fresh run can accidentally wipe the normal slot.
  if (!Number.isFinite(n) || n < 1 || (n > 1 && boost === 1)) throw new Error('Expected a boost of 1 or 1.1 to 50');
  if (boost > 1) params.set('boost', String(boost));
  else params.delete('boost');
  return { url: target.toString(), boost };
}

export function runKeys(boost) {
  const suffix = boost > 1 ? '.boost' : '';
  return ['cratefall.save.v3' + suffix, 'cratefall.save.v2' + suffix, 'cratefall.bot.report'];
}

function readReport(snapshot, runId) {
  try {
    const data = JSON.parse(snapshot[2]);
    return data?.rep?.runId === runId ? data : null;
  } catch { return null; }
}

export function keepBackup(previous, snapshot, runId) {
  if (!Array.isArray(snapshot) || !readReport(snapshot, runId) || !(snapshot[0] || snapshot[1])) return previous;
  // A crash may drop one sheet before the next copy is made. Keep its
  // last bytes. A real New Game writes the explicit v3 marker "fresh".
  return [snapshot[0] ?? previous?.[0] ?? null, snapshot[1] ?? previous?.[1] ?? null, snapshot[2]];
}

/** Snapshot names come from the saved sheet. A live level-up can precede its checkpoint. */
export function snapshotLabels(snapshot) {
  const raw = snapshot?.[0] ?? snapshot?.[1];
  if (!raw || raw === 'fresh') return [];
  let sheet;
  try { sheet = JSON.parse(raw); } catch { return []; }
  const { level, flags = {} } = sheet || {};
  if (!Number.isInteger(level) || level < 1 || level > 20) return [];
  const labels = ['level-' + String(level).padStart(2, '0')];
  const n = flags.shift_chapter;
  if (Number.isInteger(n) && n > 0 && n <= 13) labels.push('chapter-' + String(n).padStart(2, '0'));
  if (flags.vault_open) labels.push('vault-open');
  if (flags.gauntlet_clear) labels.push('courts-clear');
  if (flags.shift_road) labels.push('titan-road');
  if (flags.titan_dead) labels.push('titan-free');
  if (flags.zone_card) labels.push('card');
  return labels;
}

export function recoverSlots(keys, backup, current, runId) {
  const prior = readReport(backup, runId);
  if (!Array.isArray(current) || !prior) return null;
  const live = readReport(current, runId);
  // A different report belongs to another run in this session. Preserve it.
  if (current[2] !== null && !live) return null;
  const sheets = [];
  for (let i = 0; i < 2; i++) if (current[i] === null && backup[i] !== null) sheets.push([keys[i], backup[i]]);
  if (live && !sheets.length) return null;
  const report = live ?? prior;
  report.rep.restores = (report.rep.restores || 0) + 1;
  return { sheets, reportKey: keys[2], report: JSON.stringify(report) };
}
