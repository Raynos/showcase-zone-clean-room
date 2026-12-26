export const kitEffect = (tier: number) =>
  `Heals ${45 + 8 * tier}% of max HP · ${(12 * (1 - .1 * tier)).toFixed(1)} s cooldown`;

export interface UpgradeDef { id: string; name: string; icon: string; max: number; desc: (tier: number) => string; cost: (tier: number) => { scrip: number; parts?: Array<[string, number]> }; level: (tier: number) => number }
/** Sold by the tinker. tier passed to cost/level is the tier being bought (1-based). */
export const UPGRADES: UpgradeDef[] = [
  { id: 'forge', name: 'Forge Tier', icon: 'hammer', max: 6, desc: (t) => `Every weapon you own hits ${15 * t}% harder.`,
    cost: (t) => ({ scrip: [0, 105, 360, 850, 1650, 3200, 5600][t], parts: [['scrap', 4 * t], ...(t >= 3 ? [['cell', t - 1] as [string, number]] : []), ...(t >= 5 ? [['core', t - 4] as [string, number]] : [])] }), level: (t) => [0, 2, 5, 8, 11, 14, 17][t] },
  { id: 'armor', name: 'Plate Lining', icon: 'shield', max: 5, desc: (t) => `+${10 * t}% maximum health.`,
    cost: (t) => ({ scrip: [0, 85, 295, 740, 1650, 3350][t], parts: [['scrap', 5 * t]] }), level: (t) => [0, 2, 5, 9, 12, 15][t] },
  // The first cell competes with a pike. The first two tiers use local parts.
  // Power cells become regular salvage in the Slagworks.
  { id: 'cell', name: 'Energy Cell', icon: 'bolt', max: 4, desc: (t) => `+${15 * t} maximum energy for skills.`,
    cost: (t) => ({ scrip: [0, 190, 380, 900, 2000][t], parts: [['wire', 4 * t], ...(t >= 2 ? [[t === 2 ? 'servo' : 'cell', t] as [string, number]] : [])] }), level: (t) => [0, 3, 7, 11, 15][t] },
  { id: 'lens', name: 'Crit Lens', icon: 'target', max: 4, desc: (t) => `+${4 * t} percentage points of crit chance.`,
    cost: (t) => ({ scrip: [0, 150, 450, 1000, 2200][t], parts: [['lens', 2 * t]] }), level: (t) => [0, 4, 8, 12, 16][t] },
  // A first fitting from stock lets a courier spend course or exploration earnings without
  // hunting for drops. The three motors for the original first pair go into the next two.
  { id: 'boots', name: 'Servo Boots', icon: 'dash', max: 3, desc: (t) => `+${4 * t}% run and sprint speed.`,
    cost: (t) => ({ scrip: [0, 125, 650, 2050][t], parts: t === 1 ? [] : [['servo', t === 2 ? 7 : 11]] }), level: (t) => [0, 2, 8, 13][t] },
  { id: 'kitcap', name: 'Kit Bandolier', icon: 'potion', max: 4, desc: kitEffect,
    cost: (t) => ({ scrip: [0, 60, 440, 1300, 3800][t], parts: t === 1 ? [] : [['wire', 3 * t]] }), level: (t) => [0, 2, 6, 12, 19][t] },
];
