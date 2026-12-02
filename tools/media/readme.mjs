#!/usr/bin/env node
// Writes the section READMEs of docs/media (zone, golden, hud, combat and its elites, features,
// clips) from the shot and clip lists and the golden scenes, so the captions live next to the code
// that stages each picture.
//
//   node tools/media/readme.mjs [--out docs/media] [--height 180]
//
// A still's takes (portrait, landscape, desktop, in that order) go on one line as linked <img> tags
// of one height, so they show as one row; each links to its full-size file. --height sets that
// height in CSS pixels; at 180 the three takes are about 770 px wide, inside a README's column.
//
// A section still in one view (a <name>.jpg from before the three-view shoot: the HUD, combat and
// features, see floors.json "asShot") shows the files it has: its tagged takes if any, else the
// one-view file, labelled by its size. Links to a portrait take fall back to the one-view file.
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = resolve(arg('out', join(ROOT, 'docs/media')));
const HEIGHT = Number(arg('height', 180));
const load = (file, name) => new Function('window', readFileSync(join(HERE, file), 'utf8') + '; return ' + name + ';')({});
const ITEMS = [...load('shots.js', 'MEDIA_SHOTS'), ...load('clips.js', 'MEDIA_CLIPS').map((c) => ({ ...c, clip: true }))];
const VIEWNAME = { p: 'portrait 402x874', l: 'landscape 874x402', d: 'desktop 1440x900' };
const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
/** a still is shot in every view unless it names fewer (with `single`); a clip in its own views, portrait by default */
const TAKES = ['p', 'l', 'd'];
const viewsOf = (s) => s.views || (s.clip ? ['p'] : TAKES);
const rank = (v) => (TAKES.includes(v) ? TAKES.indexOf(v) : TAKES.length);
const ordered = (views) => [...views].sort((a, b) => rank(a) - rank(b));
/** one linked <img>, at the row height */
const img = (f, alt) => `<a href="${f}"><img src="${f}" height="${HEIGHT}" alt="${attr(alt)}"></a>`;
/** one linked <img> per take, all one height, on one line: GitHub shows them as one row */
const row = (title, name, views) => ordered(views).map((v) => img((views.length > 1 ? `${name}-${v}` : name) + '.jpg', title + ', ' + VIEWNAME[v])).join(' ');
/** width x height of a JPEG from its frame header, or '' */
function jpegSize(file) {
  const b = readFileSync(file);
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7) || m === 0xff) { i += m === 0xff ? 1 : 2; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return b.readUInt16BE(i + 7) + 'x' + b.readUInt16BE(i + 5);
    i += 2 + b.readUInt16BE(i + 2);
  }
  return '';
}
const SIZEVIEW = { '402x874': 'p', '804x1748': 'p', '874x402': 'l', '1748x804': 'l', '1440x900': 'd' };
/** the takes a still has on disk: [file, view] for each tagged take, else its one-view file, else the planned takes */
function takesOf(dir, name, views) {
  const tagged = TAKES.filter((v) => existsSync(join(dir, `${name}-${v}.jpg`)));
  if (tagged.length) return tagged.map((v) => [`${name}-${v}.jpg`, v]);
  if (existsSync(join(dir, name + '.jpg'))) return [[name + '.jpg', SIZEVIEW[jpegSize(join(dir, name + '.jpg'))] || 'p']];
  return ordered(views).map((v) => [(views.length > 1 ? `${name}-${v}` : name) + '.jpg', v]);
}
/** a link to a portrait take, or to the one-view file when that is what exists */
const take = (from, link) => (!existsSync(resolve(from, link)) && existsSync(resolve(from, link.replace(/-p\.jpg$/, '.jpg'))) ? link.replace(/-p\.jpg$/, '.jpg') : link);

const SECTIONS = {
  zone: ['The zone, segment by segment',
    'Every part of the 500 x 500 m map: Brasswick, the six combat bands east of the Blast Wall, the six field outposts, the peaceful west with its courses, the Training Vault, the gauntlet and the Crate Titan\'s arena, plus the map panel. Day unless the title says otherwise; a few at night or in a storm. Coordinates are game metres (x east, z south; the town is near (-30, 0), x > 0 is the combat half). Every frame is the phone tier (`?q=medium`), shot three times: portrait (402x874), landscape (874x402) and desktop (1440x900), each with that layout\'s HUD as a player sees it.'],
  hud: ['The HUD',
    'The HUD in its contexts and every panel. These frames were shot before the library moved to three views and are kept as shot: the contexts whose layout differs in portrait (402x874), landscape (874x402) and desktop (1440x900), the panels mostly in one view. A re-shoot takes every frame in all three views, except the two touch-only controls (the quick wheel, left-handed), in portrait and landscape. The design and its rules are in `docs/HUD.md` (built from the study in `docs/HUD-STUDY.md`); the staging is borrowed from the HUD matrix (`tools/hud-matrix/states.js`, `tools/hud-matrix/panels.js`), so these frames match what `tools/hud-matrix.sh` checks.'],
  combat: ['Combat',
    'Weapons, skills, Overdrive, stagger and Broken, finishers, statuses, telegraphs, the robots and the bosses. The design contract with every number is `docs/COMBAT.md`. Each elite\'s signature mechanic and its tell, state by state, is in the tell sheets under `elites/`. Frames are staged with the hero made invulnerable and the camera held, so they show the move, not a real fight\'s chaos; the clips show it moving. These frames were shot before the library moved to three views and are kept as shot, in portrait (402x874); a re-shoot takes each in portrait, landscape and desktop.'],
  features: ['Features',
    'One showcase per system: field quests, bounties and contracts, the Tally Book, After hours, simulated adventurers, chat, zone events, emotes, mounts, first person, fast travel, the day cycle and weather, and the loading screen. Where a feature is better seen moving, the clip is in `../clips/`. These frames were shot before the library moved to three views and are kept as shot, in portrait (402x874); a re-shoot takes each in portrait, landscape and desktop.'],
  clips: ['Clips',
    'Short gameplay videos, each 10 s or less, H.264 MP4 at 30 fps with no sound. Each is frame-stepped: the game runs on a fixed 60 Hz clock and is frozen for a screenshot every two simulation frames, so motion is smooth whatever the machine was doing. The poster frame links to the video. Portrait clips are 540 wide; landscape ones 540 high. Note that HUD fades and other CSS animations run on the wall clock and may look slightly faster than the game.'],
};

// golden: the 25 fixed frames: now (re-shot here, in three views), then start (docs/golden/now, the
// baseline) and target, the portrait frames it is measured against
{
  const G = new Function(readFileSync(join(ROOT, 'tools/golden/scenes.js'), 'utf8') + '; return GOLDEN_SCENES;')();
  const L = ['# Golden frames', '',
    'Twenty-five fixed shots that every art phase is measured against (`docs/AAA-PLAN.md` section 3, "Method: golden frames and remaster targets"; the rules drawn from the targets are `docs/LOOK.md`). Each is scripted in `tools/golden/scenes.js`: a fixed camera, hour, weather and game state on the phone tier, on a seeded RNG and a fixed 60 Hz clock, so a re-shoot months later frames the same moment. The scenes were framed for an upright phone (402x874).', '',
    'Two rows per frame:', '',
    '- **Now**: re-shot for this library from the Highland Foundry production build named in `../README.md`, in portrait (402x874), landscape (874x402) and desktop (1440x900), each with that layout\'s HUD (`now/<frame>-p.jpg`, `-l.jpg`, `-d.jpg`). The HUD is on, as it is in the start frame and the concept.',
    '- **Start and target**: the November baseline (`../../golden/now/`, kept as committed then) and the Highland Foundry concept for the same camera (`../../highland/targets/`). Both are portrait only.', '',
    'The [original November targets](../../golden/target/) and [November contact sheets](../../golden/sheets/) are archived alongside the baseline. Re-shoot the now row with `node tools/media/shoot.mjs golden/` (each item borrows its scene from `tools/golden/scenes.js`, with the scene\'s own seed). `tools/golden.sh` still shoots the 804x1748 portrait frames that `docs/golden/` compares.', ''];
  const shots = Object.fromEntries(ITEMS.filter((s) => s.id.startsWith('golden/')).map((s) => [s.id, s]));
  for (const s of G) {
    const f = (s.id ?? String(s.n).padStart(2, '0')) + '-' + s.name;
    const [t, why] = s.what.split(': ');
    const shot = shots['golden/now/' + f];
    L.push(`## ${f.slice(0, f.indexOf('-'))}. ${t}`, '', `Tests: ${why || t}.`, '');
    if (shot) L.push('Now, in portrait, landscape and desktop:', '', row(t, 'now/' + f, viewsOf(shot)), '');
    L.push('Start and target:', '', img(`../../golden/now/${f}.jpg`, t + ', start') + ' ' + img(`../../highland/targets/golden--now--${f}.webp`, t + ', target'), '');
    if (shot && shot.where) L.push(`- **Where:** ${shot.where}`, '');
  }
  mkdirSync(join(OUT, 'golden'), { recursive: true });
  writeFileSync(join(OUT, 'golden', 'README.md'), L.join('\n'));
}

// combat/elites: the tell sheets from tools/vfx/mech.sh
const MECH = [
  ['gatecrasher', 'Gatecrasher (band 1 gate, L3)', 'Shelled (x0.2 damage) while two or more of its larvae live. Tell: it unpacks, rings rise, larvae come down columns of light. Answer: a sweep that clears the larvae.', '[hud/elite-shield](../../hud/elite-shield-p.jpg), [clip](../../clips/elite-gatecrasher.mp4)'],
  ['big-pallet', 'Big Pallet (band 2 gate, L6)', 'A ram that hardly staggers (x0.25). Tell: the ram wind-up and the brackets on the hero. Answer: roll in and counter within 2.2 s of the ram: it breaks on the spot.'],
  ['plumb-prime', 'Plumb Line Prime (band 3 gate, L9)', 'A tracking laser with a 1.3 s lock. Tell: a line that fattens from the emitter, brackets closing on the hero. Answer: break line of sight, or cut the line with a heavy, a full-draw shot or a shot to the lens (stun 2.4 s).'],
  ['slag-plate', 'Shift Boss Slag (band 4 gate, L12)', 'Plated: x0.2 damage and no stagger. Answer: a breaker or a full-draw arrow, bolt or rifle round cracks the plate for 9 s.', '[combat/broken](../broken-p.jpg), [clip](../../clips/sword-string-finisher.mp4)'],
  ['old-reliable', 'Old Reliable (band 5 gate, L15)', 'A bulwark: x0.25 from the front, x1.25 from behind, slow to turn. Answer: get behind it.'],
  ['foreman-deadline', 'Foreman Unit 7 (band 6 gate, L18)', 'An amber deadline ring fills over it. Answer: break it before the ring closes, or it goes into overtime.', '[hud/boss-clock](../../hud/boss-clock-p.jpg)'],
  ['sir-nibbles', 'Sir Nibbles (night elite, band 2)', 'Shell plus a lance charge. Answer: dodge, and it overruns into the scenery, UNHORSED.'],
  ['hot-mess', 'Hot Mess (night elite, band 4)', 'Plate and a heat glow that builds to a vent. Answer: back off while it vents, then hit the open vent.'],
  ['riveting-rita', 'Riveting Rita (night elite, band 6)', 'Her front is riveted and a ring is driven round her. Answer: get inside the ring, where her front opens.'],
  ['lucky-lid', 'Lucky Lid (rare mite)', 'Plays dead with a gold glint. Answer: hit it while it lies there.'],
  ['pallet-royale', 'Pallet Royale (rare pallet jack)', 'A fork lunge that pins and throws. Answer: a perfect roll through the forks opens a finisher whatever its health.', '[combat/robot-rare](../robot-rare-p.jpg)'],
  ['warden-exam', 'Vault Warden, phase 3: Exam: Final', 'Three of eight pillar lamps light in order, each with its note; strike them in that order within 14 s to break it. Between questions, five red bars cross the hall. Near and far rows.', '[zone/vault-warden-hall](../../zone/vault-warden-hall-p.jpg), [clip](../../clips/warden-exam.mp4)'],
  ['titan-fist', 'Crate Titan, phase 1: the planted fist', 'A slam leaves the fist planted for 2.6 s, glowing amber; it takes x1.3 damage and x3 stagger, so a full punish topples the Titan. Near and far rows.', '[combat/titan-intro](../titan-intro-p.jpg), [zone/titan-arena](../../zone/titan-arena-p.jpg), [clip](../../clips/titan-fist.mp4)'],
];
{
  const L = ['# Elite and boss mechanics', '',
    'Every elite-class robot has one signature mechanic: a tell that reads with the sound off, an answer that works in melee, in the shooter stance and in first person, and a fail that hurts but never kills from full health (`docs/COMBAT.md`, "Elites and bosses"; code in `src/systems/mechanics.ts` and `src/systems/mechanics/`).', '',
    'Each sheet follows one mechanic through its warning, response and recovery. Outdoor rows compare fighting distance and 15 metres in daylight and at night. The interiors use near and far cameras. The sheets record the game canvas so the animation and terrain cues can be read independently of the HUD.', '',
    'Capture the same states with `MECH_URL=<build-url> tools/vfx/mech.sh <out-dir> --land all` from the checkout that built the game.', ''];
  for (const [f, t, why, seen] of MECH) {
    L.push(`## ${t}`, '');
    if (existsSync(join(OUT, 'combat/elites', f + '.jpg'))) L.push(img(f + '.jpg', t + ', tell sheet'), '');
    L.push(why, '');
    if (seen) L.push(`Related views include ${seen.replace(/\(([^()]+\.jpg)\)/g, (m, l) => '(' + take(join(OUT, 'combat/elites'), l) + ')')}.`, '');
  }
  mkdirSync(join(OUT, 'combat/elites'), { recursive: true });
  writeFileSync(join(OUT, 'combat/elites', 'README.md'), L.join('\n'));
}

const kb = (f) => (existsSync(f) ? Math.round(statSync(f).size / 1024) : 0);
for (const [sec, [title, intro]] of Object.entries(SECTIONS)) {
  const items = ITEMS.filter((s) => s.id.startsWith(sec + '/'));
  const lines = [`# ${title}`, '', intro, '', `Re-shoot: \`node tools/media/shoot.mjs ${sec}/\` (see \`../README.md\`). Captions live in \`tools/media/${sec === 'clips' ? 'clips' : 'shots'}.js\`; regenerate this file with \`node tools/media/readme.mjs\`.`, ''];
  lines.push('## Contents', '');
  for (const s of items) lines.push(`- [${s.title}](#${s.title.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ /g, '-')})`);
  lines.push('');
  if (sec === 'combat') lines.push('Tell sheets for each elite and boss mechanic: [elites/README.md](elites/README.md).', '');
  for (const s of items) {
    const name = s.id.slice(sec.length + 1), views = viewsOf(s);
    lines.push(`## ${s.title}`, '');
    if (s.clip) {
      const f = name + (views.length > 1 ? '-' + views[0] : '');
      lines.push(`[![${s.title}](${f}.jpg)](${f}.mp4)`, '', `Video: [${f}.mp4](${f}.mp4), ${s.secs} s, ${VIEWNAME[views[0]]}, ${kb(join(OUT, sec, f + '.mp4'))} KB.`, '');
    } else {
      const has = takesOf(join(OUT, sec), name, views);
      lines.push(has.map(([f, v]) => img(f, s.title + ', ' + VIEWNAME[v])).join(' '), '');
      const one = has.length === 1 && !/-[pld]\.jpg$/.test(has[0][0]);
      lines.push(`(${has.map(([, v]) => VIEWNAME[v]).join('; ')}${one ? '. One view, as shot before the library moved to three views' : s.single ? '. Single view: ' + s.single : ''})`, '');
    }
    if (s.what) lines.push(`- **What:** ${s.what}`);
    lines.push(`- **Where:** ${s.where}`);
    lines.push(`- **Why:** ${s.why}`);
    if (s.use) lines.push(`- **Staged by:** \`${s.use}\`${s.setup ? ' plus its own setup' : ''} in \`tools/media/shots.js\`.`);
    lines.push('');
  }
  mkdirSync(join(OUT, sec), { recursive: true });
  writeFileSync(join(OUT, sec, 'README.md'), lines.join('\n'));
  console.log(join(OUT, sec, 'README.md'), items.length, 'items');
}
