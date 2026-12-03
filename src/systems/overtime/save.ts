import type { OtAct } from '../../data/overtime';
import type { Game } from '../../game';

/** One overtime run's record. `clears + fails` is how many runs have ended: it picks the next rule (heroic.ts). */
export interface RunRec { best: number; medal: number; clears: number; fails: number; firsts: number }
/**
 * After hours' corner of the save, under `overtime` (absent on older saves; made with its defaults the
 * first time anything asks, so an old save loads untouched). Nothing in it is dated.
 */
export interface OtSave {
  v: 1;
  /** 1 once the player has been told what there is to do after the Titan */
  handed: number;
  runs: Record<OtAct, RunRec>;
  /** the Long Shift: best waves in one shift, shifts worked, the best medal paid, and 1 once the far milestone has paid */
  shift: { best: number; runs: number; firsts: number; far: number };
  /** the best medal already paid for on each course */
  medals: Record<string, number>;
}
const run = (): RunRec => ({ best: 0, medal: 0, clears: 0, fails: 0, firsts: 0 });
/** fields older saves carry from when after hours had dated orders and weekly bonuses; dropped on load */
const OLD_RUN = ['week', 'weekDone'] as const, OLD_SHIFT = ['week', 'weekBest', 'weekPaid'] as const;
export function otSave(g: Game): OtSave {
  const d = g.state.d as unknown as { overtime?: Partial<OtSave> & { orders?: unknown } };
  const o = (d.overtime ??= {});
  o.v = 1; o.handed ??= 0;
  o.runs ??= { vault: run(), titan: run() }; o.runs.vault ??= run(); o.runs.titan ??= run();
  // the far milestone pays the title the old orders paid at their lifetime total: a save that has it is not paid again
  o.shift ??= { best: 0, runs: 0, firsts: 0, far: 0 };
  o.shift.far ??= g.state.d.titles?.includes('Freight Baron') ? 1 : 0;
  o.medals ??= {};
  delete o.orders;
  for (const r of Object.values(o.runs)) for (const k of OLD_RUN) delete (r as unknown as Record<string, unknown>)[k];
  for (const k of OLD_SHIFT) delete (o.shift as unknown as Record<string, unknown>)[k];
  return o as OtSave;
}

export function fmtPar(s: number): string { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; }
