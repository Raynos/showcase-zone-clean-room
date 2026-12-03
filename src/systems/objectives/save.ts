import type { Game } from '../../game';
import type { SaveData } from '../state';

/**
 * The field outposts' own corner of the save, under `field` (absent on saves from before them; it
 * is made with its defaults the first time anything asks, so an old save loads untouched).
 */
export interface FieldSave {
  /** signal posts the player has reached (fast-travel destinations); the town post is always on */
  posts: string[];
  /** per objective key (`quest:index`): which of its points are done (scan nests, burrows, signs) */
  pts: Record<string, number[]>;
  /** best times for timed runs, by quest id */
  best: Record<string, number>;
  /** sabotage: how many charges went off unheard, by quest id */
  quiet: Record<string, number>;
  /** the job boards: progress and what has been paid, by `band:job`; `all` is 1 once every job on all six is paid */
  jobs: { prog: Record<string, number>; paid: Record<string, number>; all: number };
}

export function fieldSave(g: Game): FieldSave {
  const d = g.state.d as SaveData & { field?: Partial<FieldSave> };
  const f = (d.field ??= {});
  f.posts ??= []; f.pts ??= {}; f.best ??= {}; f.quiet ??= {};
  if (!f.jobs) {
    // a save from when the boards turned over each day: what its last day had done and paid stands, once
    const old = (f as { daily?: { prog?: Record<string, number>; paid?: Record<string, number> } }).daily;
    // the all-boards bonus carries the title the old freight track paid: a save that has it is not paid again
    f.jobs = { prog: { ...old?.prog }, paid: { ...old?.paid }, all: d.titles?.includes('Backhauler') ? 1 : 0 };
  }
  delete (f as { daily?: unknown }).daily;
  return f as FieldSave;
}
