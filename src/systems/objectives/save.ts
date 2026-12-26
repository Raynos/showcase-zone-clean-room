import type { Game } from '../../game';
import type { SaveData } from '../state';

/** A single Last Light signal. Opening pays the crate separately and can precede the last pickup. */
export interface DropAttempt {
  serial: string; world: string | null;
  x: number; z: number;
  phase: 'inbound' | 'landed' | 'opened';
  left: number; mask: number;
}

/**
 * The field outposts' own corner of the save, under `field` (absent on saves from before them; it
 * is made with its defaults the first time anything asks, so an old save loads untouched).
 */
export interface FieldSave {
  /** signal posts the player has reached (fast-travel destinations); the town post is always on */
  posts: string[];
  /** Per objective key (`quest:index`): visited points, stake order, breaker lamps and heat, or last escort quarter. */
  pts: Record<string, number[]>;
  drop?: DropAttempt;
  /** Seconds spent in pursuit, by objective. Travel pauses a hunt but can't refill its clock. */
  hunts: Record<string, number>;
  /** best times for timed runs, by quest id */
  best: Record<string, number>;
  /** sabotage: how many charges went off unheard, by quest id */
  quiet: Record<string, number>;
  /** the job boards: progress and what has been paid, by `band:job`; `all` is 1 once every job on all six is paid */
  jobs: { prog: Record<string, number>; paid: Record<string, number>; all: number };
}

function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

// The save parser passes extensions through. Validate a loaded ledger once, keeping
// point arrays by reference while an objective is using them.
const checked = new WeakSet<object>();
export function fieldSave(g: Game): FieldSave {
  const d = g.state.d as SaveData & { field?: Partial<FieldSave> };
  if (!record(d.field)) d.field = {};
  const f = d.field;
  if (checked.has(f)) return f as FieldSave;
  if (!Array.isArray(f.posts)) f.posts = [];
  if (!record(f.pts)) f.pts = {};
  for (const [key, points] of Object.entries(f.pts)) {
    if (!Array.isArray(points) || !points.every(Number.isSafeInteger)) delete f.pts[key];
  }
  if (!record(f.best)) f.best = {};
  if (!record(f.quiet)) f.quiet = {};
  if (!record(f.hunts)) f.hunts = {};
  if (!record(f.jobs)) {
    // a save from when the boards turned over each day: what its last day had done and paid stands, once
    const old = (f as { daily?: { prog?: Record<string, number>; paid?: Record<string, number> } }).daily;
    // the all-boards bonus carries the title the old freight track paid: a save that has it is not paid again
    f.jobs = { prog: { ...old?.prog }, paid: { ...old?.paid }, all: d.titles?.includes('Backhauler') ? 1 : 0 };
  }
  if (!record(f.jobs.prog)) f.jobs.prog = {};
  if (!record(f.jobs.paid)) f.jobs.paid = {};
  delete (f as { daily?: unknown }).daily;
  checked.add(f);
  return f as FieldSave;
}
