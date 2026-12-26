import type { Game } from '../../game';
import { MAIN_QUESTS, QUEST_BY_ID } from '../../data/quests';
import { OUTPOSTS } from '../../data/outposts';
import { navigation, pin, type Destination } from '../../systems/navigation';
import { icon } from '../icons';

/** A consignment has two ends. Only its dispatch desk is in the playable yard.
 * Its route follows the first outstanding job, even if that job is a prerequisite. */
const LINES = [
  { town: 'Greyhaven', load: 'Sawn timber', mode: 'Freighter', chapter: 4, band: 2, path: 'M195 154 L219 177 L213 204 Q212 229 170 244 Q115 259 73 215', x: 73, y: 215 },
  { town: 'White Pass', load: 'Jack housings', mode: 'Mountain rail', chapter: 7, band: 4, path: 'M195 154 Q212 132 197 115 Q184 100 159 104 Q117 113 92 71', x: 92, y: 71 },
  { town: 'Eastwatch', load: 'Copper wire', mode: 'Coast rail', chapter: 10, band: 6, path: 'M195 154 Q223 113 265 130 Q295 146 322 110 L354 69', x: 354, y: 69 },
];
export function shipment(g: Game, i: number) {
  const line = LINES[i];
  const post = OUTPOSTS[line.band - 1], done = !!g.state.flag('shift_party') || g.state.flag('shift_chapter') >= 13;
  const id = MAIN_QUESTS.slice(0, line.chapter).find(id => g.quests.status(id) !== 'done');
  const job = id && !done ? QUEST_BY_ID[id] : null;
  const status = job && g.quests.status(job.id);
  const who = job ? (status === 'ready' ? job.turnIn ?? job.giver : job.giver) : post.giver;
  const desk = g.town?.npcs?.find((s: { id: string }) => s.id === who);
  const person = g.npcName(who);
  const go: Destination = desk ? { x: desk.x, z: desk.z, label: person } : { x: post.x, z: post.z, label: post.name };
  const info = !job ? (done ? 'Line open · ' : 'Cargo released · ') + post.name :
    status === 'low' ? `Reach level ${job.level} · ${person}` :
    status === 'active' ? job.objectives.find((o, k) => g.quests.progress(job)[k] < o.n)?.text ?? job.mid :
    (status === 'ready' ? 'Report to ' : 'See ') + person;
  return { ...line, job, go, status, info };
}

export function traceShipment(g: Game, i: number) {
  const s = shipment(g, i);
  if (s.job && (s.status === 'active' || s.status === 'ready')) {
    pin(g, null); g.quests.track(s.job.id); navigation(g).refresh?.();
  } else pin(g, s.go);
}

// A copperplate survey. All marks, shorelines and relief are drawn here so that
// the active rail, town names and held freight can change without another image.
const coast = 'M-3 -3 H445 V135 L426 148 L402 145 L390 159 L374 150 L371 161 L353 163 L340 175 L326 161 L310 166 L306 179 L293 183 L282 174 L268 184 L274 194 L269 201 L246 197 L237 208 L226 203 L224 175 L211 171 L197 187 L189 183 L188 198 L163 206 L159 220 L149 217 L144 208 L153 197 L137 189 L124 199 L110 193 L105 206 L87 203 L73 215 L62 222 L52 219 L30 242 L20 245 L-3 238Z';
const island = 'M284 277 L291 258 L309 253 L316 230 L336 220 L357 222 L362 208 L371 207 L383 225 L398 222 L409 246 L421 259 L415 272 L389 279 L356 270 L343 278 L311 273Z';
const survey = () => {
  const marks: string[] = [];
  const peaks = [[-2,56,5], [117,46,10], [235,74,6], [305,39,7], [13,143,3], [365,140,4], [318,254,4]];
  for (const [x,y,n] of peaks) for (let i = 0; i < n; i++) {
    const k = 0.65 + (i * 7 % 5) / 8;
    marks.push(`<use href="#fr-peak" transform="translate(${x+i*14} ${y+Math.sin(i*1.4)*12}) scale(${k})"/>`);
  }
  for (const [x,y,n] of [[54,126,32],[135,145,14],[293,91,23],[247,159,6],[177,71,9],[377,92,12],[36,183,17]]) {
    for (let i=0;i<n;i++) marks.push(`<use href="#fr-pine" transform="translate(${x + 6.6 * (i%6) + 4*Math.cos(i)} ${y + 7*Math.floor(i/6) + 4*Math.sin(i)})"/>`);
  }
  return marks.join('');
};
// Profiles in the margins of the line chart. The dispatch circles and
// rails remain the only destinations. None of the coast is a walkable map.
const ports = `
  <g stroke="#403123" stroke-width="1.2" fill="#f1d09a" stroke-linejoin="round" stroke-linecap="round">
    <g id="fr-house">
      <path d="M-11 -7L-6 -13H7L11 -7V0H-11Z"/>
      <path d="M-13 -7L-6 -14H7L1 -7Z" fill="#a44f38"/>
      <path d="M1 0V-7L7 -14L13 -7H11V0Z" fill="#99613a"/>
      <path d="M-8 -3H-5M-3 -3H0M6 -3H8" stroke-width="2.2"/>
    </g>
    <g id="fr-keep">
      <path d="M-7 0L-6 -25L1 -34L7 -24L8 0Z"/>
      <path d="M3 0V-23H7L8 0Z" fill="#995634"/>
      <path d="M-9 -24L0 -39L10 -24Z" fill="#3a6663"/>
      <path d="M-5 -12H6M-3 -6V-1M0 -39V-44L8 -41H0" stroke-width="1.6"/>
      <circle cx="0" cy="-19" r="3.5" fill="#fff1bd"/>
    </g>
  </g>`;
const towns = `
  <g stroke="#493722" stroke-width="1.2" fill="#e2c698" stroke-linejoin="round" stroke-linecap="round">
    <!-- White Pass station and the steep cog line -->
    <path d="M22 97L47 81L67 90L90 85L126 91L93 99L74 96L59 105Z" fill="#5f4d3245" stroke="none"/>
    <path d="M17 99L66 91L86 76M19 102L68 94L87 79" fill="none"/>
    <use href="#fr-house" transform="translate(45 92) scale(.8)"/>
    <use href="#fr-keep" transform="translate(58 88) scale(.8)"/>
    <use href="#fr-house" transform="translate(71 89)"/>
    <path d="M26 93L34 77L40 84M30 91L34 85L36 92" fill="#799469"/>
    <path d="M38 93L50 90M20 96L28 94" stroke="#fff1cf"/>
    <!-- Eastwatch and its paired wire masts -->
    <path d="M358 93L378 73L397 82H422L398 92L411 96H379Z" fill="#5f4d3244" stroke="none"/>
    <path d="M358 86L365 60L370 86M382 78L386 54L392 78M360 66H369M381 60H392M359 68Q372 76 383 62M391 62Q408 74 436 58" fill="none"/>
    <use href="#fr-house" transform="translate(383 85) scale(.87)"/>
    <use href="#fr-house" transform="translate(403 86) scale(.9)"/>
    <use href="#fr-keep" transform="translate(394 90) scale(.82)"/>
    <!-- The clock and loading arch at Brasswick -->
    <path d="M120 162L142 152H163L186 164L161 176L125 169Z" fill="#5f4d3245" stroke="none"/>
    <use href="#fr-house" transform="translate(134 165) scale(.84)"/>
    <use href="#fr-house" transform="translate(168 171) scale(.8)"/>
    <use href="#fr-keep" transform="translate(149 166) scale(.96)"/>
    <use href="#fr-house" transform="translate(157 171) scale(.78)"/>
    <path d="M164 163L172 150L179 164Z" fill="#6a815f"/>
    <!-- Greyhaven breakwater and lighthouse -->
    <path d="M18 229L44 208L65 215L77 231L56 230Z" fill="#51433077" stroke="none"/>
    <path d="M13 231L42 220L56 225L65 236L55 236L45 227L26 234Z" fill="#a08058"/>
    <use href="#fr-house" transform="translate(43 217) scale(.82)"/>
    <path d="M21 226L25 198H33L36 225Z" fill="#f4e2b8"/>
    <path d="M25 204H33L34 210H23ZM22 218H35L36 224H21Z" fill="#a64c34"/>
    <path d="M22 200H36V196H22ZM24 190L29 182L35 190Z" fill="#36534c"/>
    <path d="M25 196V190H34V196Z" fill="#fff3a4"/>
    <path d="M17 191H10M21 186L15 182M37 185L42 181" stroke="#fff3a4"/>
    <!-- A loaded freighter on the Copper Sea -->
    <g transform="translate(239 264)">
      <path d="M-36 -2L-26 7H16L33 -3L18 -5Z" fill="#3e302b" stroke="#f0d69d"/>
      <path d="M-31 0H25" stroke="#d58c50"/>
      <path d="M-19 -5V-29M-23 -25L-16 -28L-7 -12M16 -5V-25L25 -17L19 -10M-19 -25Q-4 -18 16 -24" fill="none" stroke="#edd192"/>
      <path d="M-25 -4V-10H-11V-17H4V-10H22V-5Z" fill="#f5cd88"/>
      <path d="M-6 -17V-26H0V-17Z" fill="#ac5235"/>
      <path d="M-4 -26Q-11 -29 -6 -34Q-5 -40 -12 -40Q-9 -44 0 -40Q8 -33 -4 -26Z" fill="#e9dab586" stroke="none"/>
      <path d="M-7 -13H2M-23 -7H-15M10 -8H19" stroke-width="2.5"/>
      <path d="M-41 4H-34M-27 12H13M3 15H26M21 6H42M35 3H47" stroke="#b7d4c2"/>
    </g>
  </g>`;
export function freightAtlas(g: Game, selected: number) {
  const s = shipment(g, selected);
  return `<section class="freight" aria-label="World freight map">
    <div class="fr-print">
    <svg viewBox="0 0 440 300" role="img" aria-label="Railways lead north and east from Brasswick. Ships sail west to Greyhaven.">
    <defs>
      ${ports}
      <pattern id="fr-sea" width="27" height="10" patternUnits="userSpaceOnUse"><path d="M0 7q4 -3 8 0t8 0t8 0" stroke="#cee1c1" stroke-width=".55" opacity=".35" fill="none"/></pattern>
      <pattern id="fr-grid" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M0 44V0H44" stroke="#50482e" stroke-width=".7" fill="none" opacity=".52"/></pattern>
      <pattern id="fr-paper" width="92" height="62" patternUnits="userSpaceOnUse"><rect width="92" height="62" fill="#d1bb8e"/><path d="M0 0Q11 19 44 14T92 4 M0 9Q17 28 44 23T92 12 M0 46Q15 32 44 42T92 43" fill="none" stroke="#795a34" opacity=".14" stroke-width=".8"/></pattern>
      <g id="fr-peak"><path d="M-15 4L-9 -4L-7 -4L0 -18L5 -11L6 -6L14 5L2 1Z" fill="#d5bf95" stroke="#6c583e" stroke-width="1"/><path d="M0 -18L1 -9L0 -5L6 -2L7 1L14 5L6 -6L5 -11Z" fill="#786043"/><path d="M-7 -4L-2 -11L0 -8L0 -16Z" fill="#f4e4c1"/></g>
      <g id="fr-pine" stroke="#536246" stroke-width=".75"><path d="M0 -7L-3 0H3Z" fill="#73805b"/><path d="M0 0v2"/></g>
      <path id="fr-land" d="${coast} ${island}"/>
      <radialGradient id="fr-wash"><stop stop-color="#ffefb0" stop-opacity=".07"/><stop offset="1" stop-color="#331c08" stop-opacity=".21"/></radialGradient>
    </defs>
    <rect width="440" height="300" fill="#356069"/><rect width="440" height="300" fill="url(#fr-sea)"/>
    <g stroke-linejoin="round"><use href="#fr-land" fill="none" stroke="#ccd8b8" opacity=".36" stroke-width="11"/><use href="#fr-land" fill="url(#fr-paper)" stroke="#5d5138" stroke-width="2"/>
    <path d="M168 48Q165 72 177 76T177 113L186 128L182 157L198 181L195 190M302 47L292 62L314 75L305 99L310 118L292 135L285 170L293 184" fill="none" stroke="#597d76" stroke-width="2"/>
    ${survey()}<rect width="440" height="300" fill="url(#fr-grid)"/><rect width="440" height="300" fill="url(#fr-wash)"/>
    ${towns}
    <text x="107" y="286" font-size="16" font-style="italic" letter-spacing="2" text-anchor="middle" fill="#dfdfc0" font-family="Georgia">The Copper Sea</text>
    ${LINES.map((line,i) => `<g class="fr-line ${selected===i?'active':''}">
    <path d="${line.path}" stroke="${selected===i?'#8a361f':'#594e39'}" stroke-width="${selected===i?5:3}" stroke-dasharray="${i?'none':'7 4'}" fill="none"/>
    <path d="${line.path}" stroke="${selected===i?'#ffbe65':'#bda781'}" stroke-width="1.5" stroke-dasharray="${i?'4 3':'7 4'}" fill="none"/>
    <g transform="translate(${line.x} ${line.y})" data-a="line" data-v="${i}"><rect x="-62" y="-51" width="124" height="88" fill="transparent"/><circle r="10" fill="#eee0b8" stroke="#31291e" stroke-width="2"/><circle r="5" fill="${selected===i?'#b44c27':'#584c37'}"/><text y="-16" text-anchor="middle">${line.town}</text></g></g>`).join('')}
    <g transform="translate(195 154)"><circle r="13" fill="#203c3b" stroke="#f9d594" stroke-width="2"/><path d="M-5 6V-3L0-10L5-3V6ZM-8 6H8" stroke="#ebcd92" stroke-width="1.5" fill="none"/><circle cy="-2" r="2.4" fill="#fff3ce"/><text y="-18" text-anchor="middle">Brasswick</text></g>
    <g transform="translate(411 31)" stroke="#594424" fill="#f7de9e"><circle r="15" fill="none"/><circle r="12" fill="none"/><path d="M0 -21L3 -3L17 0L3 3L0 20L-3 3L-17 0L-3 -3Z"/><path d="M0 -21L0 0L-3 -3Z" fill="#44351b"/></g></g>
    <rect x="4" y="4" width="432" height="292" fill="none" stroke="#fde3a1" stroke-width=".8"/>
    </svg></div>
    <div class="fr-register"><div class="fr-title"><strong>Freight ledger</strong><small>Outside towns · freight only</small></div>
    <div class="fr-lines">${LINES.map((l,i)=>`<button data-a="line" data-v="${i}" aria-pressed="${i===selected}"><b>${l.town}</b><small>${l.load}</small></button>`).join('')}</div>
    <div class="fr-details"><small>${s.mode} · ${s.job?'On hold at '+OUTPOSTS[s.band-1].short:'In service'}</small>
      <b>${s.job?.name ?? s.load}</b><span>${s.info}</span></div>
    <div class="pn-acts"><div class="pn-btn" data-a="zone">${icon('map',16)}Zone map</div><div class="pn-btn pri" data-a="trace">${icon('target',16)}Show route</div></div>
    </div></section>`;
}
