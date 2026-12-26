/** Relative levels use a shape as well as a tint. A robot three levels
 * ahead is a band ahead. Keep the number legible in every silhouette. */
export function threat(level: number, playerLevel: number) {
  const lead = level - playerLevel;
  return lead >= 3 ? 'danger' : lead > 0 ? 'strong' : lead <= -3 ? 'low' : 'even';
}

const reads = { danger:'Dangerous', strong:'Higher level', low:'Lower level', even:'Similar level' };
export function levelStamp(level: number, playerLevel: number) {
  const rank = threat(level,playerLevel);
  return `<span class="rank ${rank}" aria-label="Level ${level}, ${reads[rank]}">${level}</span>`;
}
