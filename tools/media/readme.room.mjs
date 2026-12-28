#!/usr/bin/env node
// The section READMEs of docs/media: runs the kit's readme.mjs (every section
// in shots.js and clips.js), then writes the two pages it cannot, which carry
// more than a shot list:
//   - golden/README.md: each golden frame's now row (three views) beside its
//     start frame (docs/golden/now) and its target (docs/highland/targets),
//     titled from tools/golden/scenes.js;
//   - combat/elites/README.md: the elite tell sheets from tools/vfx/mech.sh.
//
//   node tools/media/readme.room.mjs [--out docs/media] [--height 180]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const OUT = resolve(arg('out', join(ROOT, 'docs/media')));
const HEIGHT = Number(arg('height', 180));
execFileSync(process.execPath, [join(HERE, 'readme.mjs'), '--out', OUT, '--height', String(HEIGHT)], { stdio: 'inherit' });

const src = (f) => readFileSync(join(HERE, f), 'utf8');
const run = (code, name) => new Function('window', code + `\n;return ${name};`)({});
const ITEMS = [...run(src('shots.js'), 'MEDIA_SHOTS'), ...run(src('shots.js') + '\n' + src('clips.js'), 'MEDIA_CLIPS').map((c) => ({ ...c, clip: true }))];
const VIEWNAME = { p: 'portrait 402x874', l: 'landscape 874x402', d: 'desktop 1440x900' };
const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const TAKES = ['p', 'l', 'd'];
const viewsOf = (s) => s.views || (s.clip ? ['p'] : TAKES);
const rank = (v) => (TAKES.includes(v) ? TAKES.indexOf(v) : TAKES.length);
const ordered = (views) => [...views].sort((a, b) => rank(a) - rank(b));
/** one linked <img>, at the row height */
const img = (f, alt) => `<a href="${f}"><img src="${f}" height="${HEIGHT}" alt="${attr(alt)}"></a>`;
/** one linked <img> per take, all one height, on one line: GitHub shows them as one row */
const row = (title, name, views) => ordered(views).map((v) => img((views.length > 1 ? `${name}-${v}` : name) + '.jpg', title + ', ' + VIEWNAME[v])).join(' ');
/** a link to a portrait take, or to the one-view file when that is what exists */
const take = (from, link) => (!existsSync(resolve(from, link)) && existsSync(resolve(from, link.replace(/-p\.jpg$/, '.jpg'))) ? link.replace(/-p\.jpg$/, '.jpg') : link);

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
  ['gatecrasher', 'Gatecrasher (band 1 gate, L3)', 'The lid rises and four packed larvae emerge from the cradle. While two or more live, the gatekeeper takes one fifth of normal damage. A sweep clears the brood and drops the shield.', '[hud/elite-shield](../../hud/elite-shield-p.jpg), [clip](../../clips/elite-gatecrasher.mp4)'],
  ['big-pallet', 'Big Pallet (band 2 gate, L6)', 'A ram that hardly staggers (x0.25). Tell: the whole robot flushes red over a red lane with arrows. Answer: roll out of the lane and counter as it skids past: it breaks on the spot.'],
  ['plumb-prime', 'Plumb Line Prime (band 3 gate, L9)', 'A tracking laser with a 1.3 s lock. Tell: a line that fattens from the emitter, brackets closing on the hero. Answer: break line of sight, or cut the line with a heavy, a full-draw shot or a shot to the lens (stun 2.4 s).'],
  ['slag-plate', 'Shift Boss Slag (band 4 gate, L12)', 'Plated: x0.2 damage and no stagger. Answer: a breaker or a full-draw arrow, bolt or rifle round cracks the plate for 9 s.', '[combat/broken](../broken-p.jpg), [clip](../../clips/sword-string-finisher.mp4)'],
  ['old-reliable', 'Old Reliable (band 5 gate, L15)', 'A bulwark: x0.25 from the front, x1.25 from behind, slow to turn. Answer: get behind it.'],
  ['foreman-deadline', 'Foreman Unit 7 (band 6 gate, L18)', 'The chest clock and overhead ring show the deadline. A whistle hit sets the clock back. Breaking the foreman before the deadline resets it. When time runs out, the overtime flag rises.', '[hud/boss-clock](../../hud/boss-clock-p.jpg)'],
  ['sir-nibbles', 'Sir Nibbles (night elite, band 2)', 'Shell plus a lance charge. Answer: dodge, and it overruns into the scenery, UNHORSED.'],
  ['hot-mess', 'Hot Mess (night elite, band 4)', 'Plate and a heat glow that builds to a vent. Answer: back off while it vents, then hit the open vent.'],
  ['riveting-rita', 'Riveting Rita (night elite, band 6)', 'Her front is riveted and a ring is driven round her. Answer: get inside the ring, where her front opens. The two near rows show her well up to the hit. Weak: a tree in her yard still stands between the camera and her in both 15 metre rows and in the fail column (the spot is set in tools/vfx/mech.js).'],
  ['lucky-lid', 'Lucky Lid (rare mite)', 'Drops as if scrapped, legs in the air, with a glint under it. Answer: hit it while it lies there. In the night rows it is already back on its feet by the second column.'],
  ['pallet-royale', 'Pallet Royale (rare pallet jack)', 'A fork lunge that pins and throws. Answer: a perfect roll through the forks opens a finisher whatever its health.', '[combat/robot-rare](../robot-rare-p.jpg)'],
  ['slow-burn', 'Slow Burn (rare welder)', 'A fuse climbs the tank on its back until it goes off. Answer: hit the tank or its back to snuff it, or get out of the ring.'],
  ['static-cling', 'Static Cling (rare sentry)', 'A line latches on to the hero and thickens as it charges. Answer: a heavy blow, a full-draw shot or a coil in the way snaps it before it discharges.'],
  ['champion-grudge', 'Champions: the grudge', 'Every hit a champion lands adds a red pip over it; at three it flushes red and settles up with a slam. Answer: break it first, and each pip pays you energy and Overdrive.'],
  ['overseer-volt', 'Overseer Volt (gauntlet, second court)', 'Lines of current from two Riveters feed its shield, and it takes under a third of the damage. Answer: roll through a line to cut it for nine seconds, or scrap the Riveters.'],
  ['proctor-slagjaw', 'Proctor Slagjaw (Training Vault)', 'Raises a guard and parries whatever hits it; a second hit earns a riposte. Answer: wait, and strike when the guard drops.'],
  ['warden-exam', 'Vault Warden, phase 3: Exam: Final', 'Three of eight pillar lamps light in order, each with its note; strike them in that order within 14 s to break it. Between questions, five red bars cross the hall. Near and far rows. (The Warden now stops at each phase, so its health has to be stepped down in small hits to reach this one.)', '[zone/vault-warden-hall](../../zone/vault-warden-hall-p.jpg), [clip](../../clips/warden-exam.mp4)'],
  ['titan-fist', 'Crate Titan, phase 1: the planted fist', 'A slam leaves the fist planted for 2.6 s inside a closing ring of light. Strike it in that time and it comes free, and the left jack takes its share of the load. Near and far rows. Weak: the fist is freed once in a fight, so the far row plays its last three columns with it already free.', '[combat/titan-intro](../titan-intro-p.jpg), [zone/titan-arena](../../zone/titan-arena-p.jpg), [clip](../../clips/titan-fist.mp4)'],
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
