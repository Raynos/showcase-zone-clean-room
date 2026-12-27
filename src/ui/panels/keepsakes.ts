import type { Keepsake } from '../../data/economy';

/** A small front elevation of each actual fitting. The two halves of a
 * headdress share a drawing, with the light falling from the upper left. */
function pair(shape: string) {
  return shape + `<g transform="translate(128 0) scale(-1 1)">${shape}</g>`;
}
const gold = 'url(#wear-gold)', steel = 'url(#wear-steel)';
const shell = `
  <path d="M34 60V48C34 13 94 13 94 48V60Q64 70 34 60Z" fill="currentColor"/>
  <path d="M34 60V48C34 13 94 13 94 48V60Q64 70 34 60Z" fill="url(#wear-dome)" stroke="none"/>
  <path d="M34 48Q64 56 94 48V59Q64 68 34 59Z" fill="#212936"/>
  <path d="M34 56Q64 63 94 56V60Q64 68 34 60Z" fill="${gold}" stroke-width=".9"/>
  <path d="M41 54L41 54M51 56L51 56M64 57L64 57M77 56L77 56M87 54L87 54" stroke="#ffde96" stroke-width="3"/>
  <path d="M38 39Q42 27 55 25" fill="none" stroke="#fff2c6" stroke-width="2" opacity=".62"/>`;
const lamps = pair(`
  <path d="M51 26Q47 12 32 10" stroke="#1b242d" fill="none" stroke-width="5"/>
  <path d="M51 26Q47 12 32 10" stroke="#a3b3af" fill="none" stroke-width="1.3"/>
  <path fill="${gold}" d="M42 23L51 19L56 27L46 31Z"/>
  <circle cx="31" cy="10" r="8" fill="url(#wear-lamp)" stroke="#c17d2e"/>
  <circle cx="29" cy="8" r="2.3" fill="#fff" stroke="none"/>`);
const horn = `
  <path d="M37 58H23L12 48L4 14L16 19L24 40H37Z" fill="${gold}"/>
  <path d="M6 17L15 21L22 40L27 44H36" fill="none" stroke="#fff4b6"/>
  <path d="M25 57L30 41H34L30 58ZM17 50L22 38L25 41L21 54Z" fill="#3d4452"/>
  <path d="M8 28L17 25L19 30L9 33Z" fill="${gold}"/>
  <circle cx="36" cy="49" r="11" fill="#263143"/>
  <circle cx="36" cy="49" r="7.7" fill="${steel}"/>
  <path d="M32 49H40" stroke="#1c2938"/>`;
const wing = `
  <path d="M39 55L16 61L5 54L34 46Z" fill="currentColor"/>
  <path d="M38 52L13 44L3 31L39 41Z" fill="${steel}"/>
  <path d="M33 48L11 22L8 7L39 36Z" fill="currentColor"/>
  <path d="M12 14L36 40M9 35L33 44M12 55L33 52" fill="none" stroke="#fae6af" stroke-width="2"/>
  <circle cx="36" cy="49" r="10.2" fill="${gold}"/>
  <circle cx="36" cy="49" r="6" fill="#83fcf6"/>
  <path d="M34 47L36 46" stroke="#fff"/>`;
const visor = `
  ${pair('<circle cx="31" cy="48" r="10" fill="url(#wear-gold)"/><circle cx="31" cy="48" r="5.5" fill="#243342"/>')}
  <path d="M34 21L39 16H89L94 21V45L89 50H39L34 45Z" fill="#36424d"/>
  <rect x="38" y="21" width="52" height="25" rx="4" fill="${gold}"/>
  <rect x="42" y="25" width="44" height="17" rx="2" fill="#214755"/>
  <path d="M43 27H59L49 40H43ZM63 27H70L60 40H53Z" fill="#78cece" stroke="none"/>
  <path d="M43 27H85" stroke="#aefff3"/>`;
const tooth = `
  <path d="M55 51L58 25L55 15H73L70 25L73 51Z" fill="${gold}"/>
  <path d="M58 17H71" stroke="#fff6c6"/>
  <path d="M64 30L71 37L64 44L57 37Z" fill="#1f3840"/>
  <path d="M64 34L67 37L64 40L61 37Z" fill="#86f5ee" stroke="none"/>`;
const cap = `
  <path d="M33 48L24 23Q64 1 104 23L95 48Z" fill="currentColor"/>
  <path d="M33 48L24 23Q64 1 104 23L95 48Z" stroke="none" fill="url(#wear-dome)"/>
  <path d="M24 23Q64 1 104 23L102 29Q64 8 26 29Z" fill="${gold}"/>
  <path d="M27 23Q65 4 101 23" fill="none" stroke="#ffebb7" stroke-width="1"/>
  <path d="M33 43Q64 50 95 43L93 54Q64 65 35 54Z" fill="#253042"/>
  <path d="M36 51Q64 59 92 51Q64 86 36 51Z" fill="url(#wear-peak)"/>
  <path d="M40 54Q64 59 88 54" stroke="#a1b1b9" fill="none" stroke-width="1.5"/>
  <path d="M64 27L77 40L64 53L51 40Z" fill="${gold}"/>
  <path d="M64 33L71 40L64 47L57 40Z" fill="#86ffed"/>`;

/** The location belongs to the gate, independent of the order of the jobs. */
export const keepsakePlates: Record<string, {place:string; history:string; art:string}> = {
  gatecrasher: {
    place:'Crate Fields · South gate', history:'Gatecrasher held the south gate for a year.',
    art:shell+lamps+pair(`<path d="M61 24Q54 33 57 50" fill="none" stroke="#ffd47b" stroke-width="2.5"/>`),
  },
  big_pallet: {
    place:'Pallet Docks · East gate', history:'Big Pallet lowered them just before a charge.',
    art:shell+pair(horn),
  },
  plumb_prime: {
    place:'Plumb Heights · North gate', history:'Prime watched the pass with a single beam of light.',
    art:shell+pair(wing),
  },
  slag_boss: {
    place:'Slagworks · North gate', history:'Five furnace lights still glow at the nape.',
    art:shell+visor,
  },
  old_reliable: {
    place:'Rivet Row · West gate', history:'Old Reliable never missed a shift.',
    art:shell+pair(`<g transform="translate(-6 5) rotate(-18 64 49) translate(-15 1)">${tooth}</g>`)+tooth,
  },
  foreman: {
    place:'Arc Field · South yard', history:'The foreman counted every tag on the board.',
    art:cap,
  },
};

// Shared paint for the six inlaid miniatures and the equipped-item inset.
export const keepsakePaints = `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
  <linearGradient id="wear-gold" x2=".9" y2=".5">
    <stop stop-color="#f9c25a"/><stop offset=".32" stop-color="#fff3bd"/><stop offset=".54" stop-color="#c08135"/>
    <stop offset=".78" stop-color="#f9d476"/><stop offset="1" stop-color="#ae692f"/>
  </linearGradient>
  <linearGradient id="wear-steel" x2=".9" y2=".3">
    <stop stop-color="#678799"/><stop offset=".45" stop-color="#ebfaff"/><stop offset="1" stop-color="#70868f"/>
  </linearGradient>
  <linearGradient id="wear-peak" x2="0" y2="1"><stop stop-color="#43516a"/><stop offset="1" stop-color="#0e1522"/></linearGradient>
  <radialGradient id="wear-dome" cx=".34" cy=".22" r=".82">
    <stop stop-color="#fff4c3" stop-opacity=".72"/><stop offset=".35" stop-color="#fee4cb" stop-opacity=".04"/>
    <stop offset=".82" stop-color="#280c18" stop-opacity=".52"/><stop offset="1" stop-color="#ffe5bd" stop-opacity=".58"/>
  </radialGradient>
  <radialGradient id="wear-lamp" cx=".32" cy=".3" r=".73"><stop stop-color="#fff"/><stop offset=".5" stop-color="#ffef84"/><stop offset="1" stop-color="#ffae29"/></radialGradient>
</defs></svg>`;

export const keepsakeColor = (k: Keepsake) => '#' + k.tint.toString(16).padStart(6,'0');
export function keepsakeArt(k: Keepsake) {
  return `<svg class="wear-piece" aria-hidden="true" viewBox="0 0 128 76" fill="none" color="${keepsakeColor(k)}"
    stroke="#1c1b20" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${keepsakePlates[k.id].art}</svg>`;
}
