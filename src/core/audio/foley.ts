import type { SfxName } from './sfx';

/** Linear trims for decoded samples, in filename order. See docs/v4/FOLEY.md. */
export const FOLEY = {
  imp_blade_plate: [1.5313, 1.58512],
  impH_blade_heavy: [1.00014, 0.98869],
  crate_break: [0.79967],
  step_wood: [2.23872, 1.90546],
  step_gravel: [2.98538, 2.66073],
  step_metal: [2.5704, 1.88365, 2.11349],
  sentry_zap: [2.33427],
} satisfies Partial<Record<SfxName, number[]>>;

export interface FoleyCut { buffer: AudioBuffer; gain: number }

/** Publish whole sets so a partially loaded cue never changes its deck mid-shuffle. */
export async function loadFoley(ctx: BaseAudioContext, ready: (name: SfxName, cuts: FoleyCut[]) => void) {
  const base = import.meta.env?.BASE_URL ?? './';
  await Promise.all(Object.entries(FOLEY).map(async ([name, gains]) => {
    try {
      const cuts = await Promise.all(gains.map(async (gain, i) => {
        const res = await fetch(`${base}foley/${name}-${i}.mp3`);
        if (!res.ok) throw new Error('Missing foley cut');
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        return { buffer, gain };
      }));
      ready(name as SfxName, cuts);
    } catch { /* A missing or undecodable cut leaves just this cue on its recipe. */ }
  }));
}
