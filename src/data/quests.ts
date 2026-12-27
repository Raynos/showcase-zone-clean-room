/**
 * Quests. Objectives are checked against game events:
 *  kill:<kind|eliteId|any>[:night|:rare]   reach:<place>   course:<id>   use:<interactId>
 *  collect:<itemId> (counted from the pack; consumed on turn-in when take=true)   flag:<key>   talk:<npcId>
 *
 * Offers open as soon as a new district has work. Rewards pay for the district's
 * encounters, even if a player takes the job early. Big Pallet pays a full level
 * so a new player always has work with Ines after saving Hob. Completed jobs are
 * never paid a second time. See tools/v4/economy.md for the unboosted replays.
 */
import { killXp, questXp } from './balance';
import { ELITES } from './enemies';
import { FIELD_NAMES, FIELD_QUESTS } from './quests-field';
export interface Objective { on: string; n: number; text: string; take?: boolean }
export interface QuestDef {
  id: string; name: string; giver: string; turnIn?: string; level: number;
  requires?: string[];
  /** The district this patrol covers. Local board records count toward the hunt. */
  patrolBand?: number;
  intro: string[]; mid: string; outro: string[];
  objectives: Objective[];
  xp: number; scrip: number; items?: Array<[string, number]>; weapon?: string;
  /** side effects when accepted / completed */
  onAccept?: string; onDone?: string;
  tier: 1 | 2 | 3;
}
const Q = (q: QuestDef) => q;

/** Story order, shared by the log, director, guide, save migration and hand-in effects. */
export const MAIN_QUESTS: readonly string[] = [
  'q_welcome', 'q_411', 'q_gatecrasher', 'q_bigpallet', 'q_prime', 'q_storm', 'q_slag',
  'q_vault', 'q_reliable', 'q_arc', 'q_gauntlet', 'q_foreman', 'q_titan',
];
export const chapterOf = (id: string) => MAIN_QUESTS.indexOf(id) + 1;
export const RELIEF: Record<string, string> = {
  q_gatecrasher: 'gatecrasher', q_bigpallet: 'big_pallet', q_prime: 'plumb_prime', q_slag: 'slag_boss',
  q_reliable: 'old_reliable', q_foreman: 'foreman',
};
/** quest1 = Yardmaster Odell (L1-6), quest2 = Chief Engineer Ines (L6-12), quest3 = Warden-Captain Brask (L11-20) */
export const QUESTS: QuestDef[] = [
  // ---------------- tier 1: Yardmaster Odell ----------------
  Q({ id: 'q_welcome', tier: 1, name: 'First Day', giver: 'quest1', turnIn: 'quest_b1', level: 1, xp: questXp(1, 0.85), scrip: 20, items: [['kit', 2]],
    intro: ['Last load of the morning. Four hundred and twelve cases. Wait a minute.', 'There! Crooked stamp on its lid. That mite has our last crate. Follow it out the east gate.', 'If another one jumps you, dodge when the ring stops. Tell Tally where the thief went.'],
    mid: 'Follow crate 412 through the east gate. Fight a guard mite, then report to Tally at Tallyline Post.',
    outro: ['Four hundred and twelve crates. Four hundred and eleven.', 'You saw the little one? First thief I ever knew who ran past the payroll.'],
    objectives: [{ on: 'flag:shift_trail', n: 1, text: 'Follow crate 412 east' }, { on: 'kill:mite', n: 1, text: 'Stop a guard mite' }] }),
  Q({ id: 'q_411', tier: 1, name: 'Four Hundred and Eleven', giver: 'quest_b1', level: 1, requires: ['q_welcome'], xp: questXp(1, 0.18), scrip: 35,
    intro: ['Three loads missing this week, all timber. Zero empty cases. Where are the splinters?', 'Look under the old gallery south of here. Check the seals.'],
    mid: 'South of Tallyline Post, off the path to the south gate. Check the stack under the gallery.',
    outro: ['Seals intact? Stacked square to the roof?', 'I will put them down as in storage. Go see Odell in Brasswick about the south gate.'],
    objectives: [{ on: 'flag:shift_stack', n: 1, text: 'Check the gallery seals' }] }),
  // Range + salvage + first hunt pays through the first level gate even
  // when every mite after First Day is worth reduced XP.
  Q({ id: 'q_range', tier: 1, name: 'Mind Your Aim', giver: 'quest1', level: 1, requires: ['q_welcome'], xp: questXp(2, 2 / 3), scrip: 30, weapon: 'trainer_bow',
    intro: ['Blade work is fine until the thing you are fighting can fly.', 'Take the north gate to the Weapon Range and put some hurt on the practice dummies. Then come see me about a bow.'],
    mid: 'The Weapon Range is out the north gate, on the left. Batter the dummies.',
    outro: ['The range master says you only hit the hay bale twice. Promising.', 'Here: a Trainer Bow. Hold to draw, release to loose. Swap weapons whenever you like.'],
    objectives: [{ on: 'reach:range', n: 1, text: 'Find the Weapon Range' }, { on: 'kill:dummy', n: 3, text: 'Dummies knocked flat' }] }),
  Q({ id: 'q_salvage', tier: 1, name: 'Waste Not', giver: 'quest1', level: 2, requires: ['q_welcome'], xp: questXp(2, 0.15), scrip: 45, items: [['scrap', 4]],
    intro: ['Every robot you break is a robot the tinker can rebuild into something useful.', 'Bring me six pieces of Scrap Plating. I’ll keep two and give you the best four for Pim’s forge. Short a few? Mites drop it.'],
    mid: 'Bring all six plates. You get four back for the forge.', outro: ['Good steel. Take these four plates to Pim. That’s enough metal for your first forge tier.'],
    objectives: [{ on: 'collect:scrap', n: 6, text: 'Bring Scrap Plating (four returned)', take: true }] }),
  Q({ id: 'q_gatecrasher', tier: 1, name: 'The Gatecrasher', giver: 'quest1', level: 3, requires: ['q_411'], xp: questXp(3, 0.5), scrip: 90, items: [['kit', 2]],
    intro: ['Mind the south gate of the Crate Fields. That big one has been sitting in the way for a year.', 'Clear its brood. Watch the pounce. When the shell opens, strike.'],
    mid: 'Gatecrasher guards the south gate to the Pallet Docks. Clear its brood, then strike.',
    outro: ['The south gate opened. Then the whole square shook.', 'Look over the roofs. That white line on the north face was not there this morning.'],
    objectives: [{ on: 'kill:gatecrasher', n: 1, text: 'Gatecrasher · south gate' }] }),
  Q({ id: 'q_docks', patrolBand: 2, tier: 1, name: 'Dock Work', giver: 'quest1', level: 3, requires: ['q_gatecrasher'], xp: questXp(4, 0.4), scrip: 120,
    intro: ['Pallet Jacks. Forklifts with opinions. When one lowers its forks and the ground lights up, do not be standing on the lit bit.', 'Eight in all. I’ll count the ones you’ve already scrapped, including the ones on Marlo’s board.'],
    mid: 'Eight Pallet Jacks in all. Marlo’s count goes toward mine. Find them south of the Crate Fields and sidestep the charge.', outro: ['Eight fewer forklifts. The stable hand says the horses are sleeping better already.'],
    objectives: [{ on: 'kill:pallet', n: 8, text: 'Pallet Jacks scrapped' }] }),
  Q({ id: 'q_bigpallet', tier: 1, name: 'Big Pallet', giver: 'quest1', level: 5, requires: ['q_gatecrasher'], xp: questXp(5, 1), scrip: 220, items: [['bolt_blast', 12]],
    intro: ['A span just came down in the docks. Hob was on it.', 'Haul him off. Drive a wedge under the span before you take on Big Pallet at the east gate.'],
    mid: 'South of Berth Nine. Throw Hob a line, wedge the span, then sidestep Big Pallet at the east gate.',
    outro: ['Hob slept with that spare wedge. Said the machine had been holding the bridge.', 'Ask Ines. She built them.'],
    objectives: [{ on: 'flag:shift_hob', n: 1, text: 'Throw Hob the line' }, { on: 'flag:shift_wedge', n: 1, text: 'Drive the yellow wedge' }, { on: 'kill:big_pallet', n: 1, text: 'Stop Big Pallet' }] }),
  Q({ id: 'q_tour', tier: 1, name: 'The Grand Tour', giver: 'quest1', level: 1, xp: questXp(1, 0.15), scrip: 80,
    intro: ['You should know the quiet half of the yard too. We built every test course a body could want out west.', 'Go and find them. All of them. You will thank me when you need to climb, ride or jump your way out of trouble.'],
    mid: 'Follow the trails off the west roads. Climb the boardwalk on the Rock and take a seat at the top.', outro: ['The full tour! Most new hires get lost at the Physics Yard.'],
    objectives: [{ on: 'reach:physics', n: 1, text: 'Visit the Physics Yard' }, { on: 'reach:climb', n: 1, text: 'Visit the Climb Yard' }, { on: 'reach:movers', n: 1, text: 'Visit the Movers Run' }, { on: 'reach:hover', n: 1, text: 'Visit the Hoverboard Park' }, { on: 'reach:grapple', n: 1, text: 'Visit the Grapple Course' }, { on: 'reach:vista_rock', n: 1, text: 'Sit at the Rock lookout' }] }),
  Q({ id: 'q_horse', tier: 1, name: 'Borrowed Hooves', giver: 'stable', level: 1, xp: questXp(1, 0.08), scrip: 40,
    intro: ['You look like you have never sat a horse. Biscuit here is patient.', 'Take her round the lake track. Ride through the rings and bring her back in one piece.'],
    mid: 'Mount Biscuit at the paddock gate, then follow the track round the lake.', outro: ['She likes you. Whistle for her anywhere under open sky, either side of the wall, and she will come.'],
    objectives: [{ on: 'course:riding', n: 1, text: 'Finish a lap of the riding course' }], onDone: 'horse_whistle' }),
  // ---------------- tier 2: Chief Engineer Ines ----------------
  Q({ id: 'q_heights', patrolBand: 3, tier: 2, name: 'Survey Patrol', giver: 'quest2', level: 6, requires: ['q_bigpallet'], xp: questXp(7, 0.25), scrip: 240,
    intro: ['Odell sent you? Then you can swing a blade. Can you hit something that hovers?', 'Plumb Drones keep their distance and drop on you when you look away. Ten of them. A bow or a crossbow will save your legs.'],
    mid: 'Ten Plumb Drones in Plumb Heights, east of the docks.', outro: ['Good. The survey line is clear.'],
    objectives: [{ on: 'kill:drone', n: 10, text: 'Plumb Drones downed' }] }),
  Q({ id: 'q_lenses', patrolBand: 3, tier: 2, name: 'Glass Eyes', giver: 'quest2', level: 6, requires: ['q_bigpallet'], xp: questXp(7, 0.15), scrip: 300,
    intro: ['I need spare optics for the beacon crews. Five Focus Lenses, unscratched if you can manage it.'],
    mid: 'Five Focus Lenses from Plumb Drones.', outro: ['These will do nicely. Keep the change.'],
    objectives: [{ on: 'collect:lens', n: 5, text: 'Salvage Focus Lenses', take: true }] }),
  Q({ id: 'q_prime', tier: 2, name: 'Look Up', giver: 'quest2', level: 7, requires: ['q_bigpallet'], xp: questXp(8, 0.45), scrip: 380,
    intro: ['A surveyor measures a wall. She does not stare at it for a year.', 'Ground Prime at the north gate of Plumb Heights. Turn the sight back to its last bearing.'],
    mid: 'At the north pass to the Slagworks, ground Plumb Line Prime. Swing the sight on the survey stand back to the north face.',
    outro: ['That scratch on the lens? A pencil mark. Yesterday the crack stopped there.', 'Today it runs right through the crosshair.'],
    objectives: [{ on: 'kill:plumb_prime', n: 1, text: 'Ground Plumb Line Prime' }, { on: 'flag:shift_lens', n: 1, text: 'Turn the survey sight' }] }),
  Q({ id: 'q_slag', tier: 2, name: 'Hot Work', giver: 'quest2', level: 10, requires: ['q_storm'], xp: questXp(10, 0.13), scrip: 460,
    intro: ['Take out Slag and a steam jack goes cold. Take out that jack and we lose another span.', 'Open the red bypass first. Then crack his plate before it cools.'],
    mid: 'Find the red bypass on the Slagworks trail to Rivet Row. Open it and take Slag off the line.',
    outro: ['Pressure steady. No tremor.', 'First one we did right. Now I want the orders that put them there.'],
    objectives: [{ on: 'flag:shift_bypass', n: 1, text: 'Open the jack bypass' }, { on: 'kill:slag_boss', n: 1, text: 'Relieve Slag' }] }),
  Q({ id: 'q_vault', tier: 2, name: 'The Training Vault', giver: 'quest2', turnIn: 'quest3', level: 10, requires: ['q_slag'], xp: questXp(10, 0.3), scrip: 900, items: [['core', 1]],
    intro: ['The Vault keeps a copy of every order. The Warden will let a certified worker read it.', 'Here is a key. Pass the exam, read the log at the lift outside, then take it to Brask.'],
    mid: 'Use the lift east of the Slagworks road. Pass the Warden, then read the log beside the surface lift.',
    outro: ['My signature. Hold until relieved. Then we got everyone out. I signed the all-clear.', 'They have kept that roof up for a year. We sent you to break them.', 'Take my badge. Your papers say RELIEF. You can take their place.'],
    objectives: [{ on: 'kill:warden', n: 1, text: 'Pass the Warden’s exam' }, { on: 'flag:shift_vault_log', n: 1, text: 'Read the surface log' }], onAccept: 'vault_key' }),
  Q({ id: 'q_nightshift', tier: 2, name: 'Night Shift', giver: 'quest2', level: 8, requires: ['q_heights'], xp: questXp(8, 0.08), scrip: 420,
    intro: ['After dark the yard runs a second shift. Tougher units, running hot. I want to know how tough.', 'Break eight night-shift robots. Any kind. If it is still day, sit on Old Bram\'s bench by the plaza well, or the bench at any field outpost, and wait for dusk.'],
    mid: 'Eight night-shift robots, any kind. They only clock on after dark.', outro: ['Thirty-five percent tougher. I had guessed thirty. Thank you for the data.'],
    objectives: [{ on: 'kill:any:night', n: 8, text: 'Night-shift robots broken' }] }),
  Q({ id: 'q_storm', tier: 2, name: 'Storm Hour', giver: 'quest2', level: 8, requires: ['q_prime'], xp: questXp(9, 0.3), scrip: 700, items: [['bolt_shock', 20]],
    intro: ['The storm grid is failing. When I throw this switch you have until the north face fills with water.', 'Four fuses. Four beacons. Light them all.'],
    mid: 'Light the four storm beacons. North road, south road, lake shore and Slagworks ridge.',
    outro: ['Every one of them stopped fighting. Every one leaned against the rock.', 'I built those machines. I never taught them to do that.'],
    objectives: [{ on: 'use:beacon', n: 4, text: 'Storm beacons lit' }], onAccept: 'storm_start', onDone: 'storm_end' }),
  // the quarry dungeon up the Plumb Heights' west cliff (world/workings.ts), from the Benchmark Camp surveyor
  Q({ id: 'q_workings', tier: 2, name: 'The High Workings', giver: 'quest_b3', level: 8, xp: questXp(8, 0.12), scrip: 450, items: [['core', 1]],
    intro: ['Look up at the west cliff, behind the camp. There is a quarry cut high in the rock, the High Workings. Its hoist still runs. Nobody up there has drawn a wage in a year.', 'Climb to the mouth: a board at the foot marks the way, a scramble and then a ladder. Ride the cage up, work the hoist, mind the benches, and stop whatever is running that crane.'],
    mid: 'The High Workings: climb the west cliff to the mouth (the board at its foot marks the way), ride the cage up, and bring down whatever runs the crane.',
    outro: ['A counterweight. Of course it was. Everything up there was balanced against something.', 'The crane is still. I will put that on the survey.'],
    objectives: [{ on: 'flag:hw_in', n: 1, text: 'Climb to the cliff mouth' }, { on: 'flag:hw_clear', n: 1, text: 'Bring down the Counterweight' }] }),
  // the dock dungeon under the Pallet Docks (world/locks.ts), from the dock boss at Berth Nine
  Q({ id: 'q_locks', tier: 2, name: 'The Drowned Locks', giver: 'quest_b2', level: 5, xp: questXp(6, 0.12), scrip: 300, items: [['cell', 1]],
    intro: ['Under these docks there is a lock, a bilge and a graving dock nobody has pumped out since the breakout. The drains back up into Berth Nine every tide, and something down there has been eating the pumps.', 'Culvert Nine, east of the berth, in the foot of the ridge. Wind the penstock up from the top of the wall, mind the flood, and go down. Get the lock working and see what lives in the dock.'],
    mid: 'The Drowned Locks: open Culvert Nine east of Berth Nine (the wheel is on top of the wall), go down, and find what has been eating the pumps.',
    outro: ['A mite. A crate mite the size of a forklift, living in my dock. I am not putting that in the log.', 'The drains ran clear on the last tide. That is worth something.'],
    objectives: [{ on: 'flag:dl_in', n: 1, text: 'Open Culvert Nine' }, { on: 'flag:dl_clear', n: 1, text: 'Put down Old Barnacle' }] }),
  // ---------------- tier 3: Warden-Captain Brask ----------------
  Q({ id: 'q_row', patrolBand: 5, tier: 3, name: 'Rivet Row', giver: 'quest3', level: 11, requires: ['q_vault'], xp: questXp(13, 0.3), scrip: 700,
    intro: ['The workshop will rebuild them tonight. Rivet Row is a firing line: Riveters walk their shots onto you. Keep moving.', 'Fourteen Riveters.'],
    mid: 'Fourteen Riveters in Rivet Row, north of the Slagworks.', outro: ['Still in one piece. Hm.'],
    objectives: [{ on: 'kill:riveter', n: 14, text: 'Riveters silenced' }] }),
  Q({ id: 'q_reliable', tier: 3, name: 'Old Reliable', giver: 'quest3', level: 13, requires: ['q_vault'], xp: questXp(14, 0.2), scrip: 900,
    intro: ['Old Reliable has never missed a shift. It thinks there are still people down there.', 'Set the props at Rivet Row’s west gate. Go round its shield. I’ll tell it myself.'],
    mid: 'Wind the prop up by the west gate of Rivet Row. Get behind Old Reliable and release it.',
    outro: ['All out. Every last one. Stand down, old friend.', 'No tremor. That is how we do the rest.'],
    objectives: [{ on: 'flag:shift_props', n: 1, text: 'Raise the west props' }, { on: 'kill:old_reliable', n: 1, text: 'Relieve Old Reliable' }] }),
  Q({ id: 'q_arc', tier: 3, name: 'Grounded', giver: 'quest3', level: 15, requires: ['q_reliable'], xp: questXp(16, 0.13), scrip: 1100,
    intro: ['I cut the yard line. No new orders could get through. I thought the crew would be safer.', 'Splice it at the Arc Field junction. Throw the switch down the line.'],
    mid: 'In the Arc Field, splice the junction cable, then close the relay. Jump the sentries’ rings.',
    outro: ['This is Brask. The crew made it out. Relief is on the way.', 'The needle moved. They heard me.'],
    objectives: [{ on: 'flag:shift_splice', n: 1, text: 'Splice the yard line' }, { on: 'flag:shift_relay', n: 1, text: 'Close the relay' }] }),
  Q({ id: 'q_gauntlet', tier: 3, name: 'The Gauntlet', giver: 'quest3', level: 16, requires: ['q_arc'], xp: questXp(16, 0.15), scrip: 1500, items: [['core', 2]],
    intro: ['One certified worker can relieve one machine. That hall needs a crew.', 'Take them through the three courts in north Arc Field. Five waves under load. Then stamp the roll.'],
    mid: 'Clear five waves in the northern courts, then stamp the crew roll by the entrance.',
    outro: ['Hob showed up with the wedge. Would not let anyone else carry it.', 'Crew certified. Foreman still refuses us the road.'],
    objectives: [{ on: 'flag:gauntlet_clear', n: 1, text: 'Clear the gauntlet' }, { on: 'flag:shift_crew', n: 1, text: 'Certify the crew' }] }),
  Q({ id: 'q_foreman', tier: 3, name: 'Middle Management', giver: 'quest3', level: 17, requires: ['q_gauntlet'], xp: questXp(17, 0.15), scrip: 1600,
    intro: ['Foreman’s board says one worker is still underground.', 'Beat the whistle. Get me the last tag.'],
    mid: 'Find Foreman Unit 7 in the south of Arc Field. Read the board and bring me the tag.',
    outro: ['That is mine. Ran out with it in my pocket.', 'There. Last tag on the hook. The Titan road is open.'],
    objectives: [{ on: 'kill:foreman', n: 1, text: 'Stop Foreman Unit 7' }, { on: 'flag:shift_tag', n: 1, text: 'Take the last tag' }] }),
  Q({ id: 'q_titan', tier: 3, name: 'Cratefall', giver: 'quest3', level: 18, requires: ['q_gauntlet', 'q_foreman'], xp: questXp(18, 0.13), scrip: 5000,
    intro: ['Both hands on the roof. A year without moving.', 'Take the lift in southwest Arc Field. Set the jacks. Free one arm at a time.', 'Get my crew clear before you vent the core.'],
    mid: 'At the Titan Works lift. Transfer the weight to our jacks, clear the crew and vent the core.',
    outro: ['The north face held. So did we.', 'Look who just walked in. Crooked stamp. Crate four hundred and twelve.', 'Shift’s over, Rook.'],
    objectives: [{ on: 'kill:titan', n: 1, text: 'Relieve the Crate Titan' }] }),
  ...FIELD_QUESTS,
];
export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

export interface ContractDef { id: string; name: string; target: string; tiers: number[]; scrip: number[]; xp: number[]; title: string; trophy: string; desc: string }
/** Kill-contract board: repeatable tiers per enemy kind; one-shot for elites and the boss. */
export const CONTRACTS: ContractDef[] = [
  { id: 'c_mite', name: 'Pest Control', target: 'mite', tiers: [10, 40, 120], scrip: [40, 140, 400], xp: [80, 400, 1500], title: 'Box Cutter', trophy: 'Flattened Mite', desc: 'Crate Mites, Crate Fields' },
  { id: 'c_pallet', name: 'Health & Safety', target: 'pallet', tiers: [10, 35, 100], scrip: [90, 300, 800], xp: [300, 1200, 3600], title: 'Jack Hammer', trophy: 'Bent Forks', desc: 'Pallet Jacks, Pallet Docks' },
  { id: 'c_drone', name: 'No-Fly Zone', target: 'drone', tiers: [10, 35, 100], scrip: [160, 500, 1300], xp: [700, 2600, 7000], title: 'Fly Swatter', trophy: 'Dead Rotor', desc: 'Plumb Drones, Plumb Heights' },
  { id: 'c_welder', name: 'Cold Shutdown', target: 'welder', tiers: [10, 35, 100], scrip: [260, 800, 2000], xp: [1500, 5000, 13000], title: 'Fire Marshal', trophy: 'Cracked Mask', desc: 'Welder Units, The Slagworks' },
  { id: 'c_riveter', name: 'Noise Complaint', target: 'riveter', tiers: [10, 35, 100], scrip: [400, 1200, 3000], xp: [3000, 9000, 22000], title: 'Loose Screw', trophy: 'Jammed Rivet Gun', desc: 'Riveters, Rivet Row' },
  { id: 'c_sentry', name: 'Lights Out', target: 'sentry', tiers: [10, 35, 100], scrip: [600, 1800, 4500], xp: [5000, 15000, 36000], title: 'Circuit Breaker', trophy: 'Burnt Coil', desc: 'Arc Sentries, Arc Field' },
  { id: 'c_rare', name: 'Limited Editions', target: 'any:rare', tiers: [3, 12, 30], scrip: [200, 900, 2500], xp: [600, 4000, 15000], title: 'Collector', trophy: 'Gold Serial Plate', desc: 'Rare variants of any kind' },
  { id: 'c_night', name: 'Overtime', target: 'any:night', tiers: [10, 40, 120], scrip: [200, 800, 2400], xp: [800, 5000, 18000], title: 'Night Owl', trophy: 'Blackout Lantern', desc: 'Night-shift robots' },
  { id: 'c_gatecrasher', name: 'WANTED: Gatecrasher', target: 'gatecrasher', tiers: [1], scrip: [150], xp: [300], title: 'Bane of Boxes', trophy: 'Gatecrasher Lid', desc: 'Elite, Crate Fields south gate' },
  { id: 'c_big_pallet', name: 'WANTED: Big Pallet', target: 'big_pallet', tiers: [1], scrip: [350], xp: [900], title: 'Forklift Certified', trophy: 'Big Pallet\'s Horn', desc: 'Elite, Pallet Docks east gate' },
  { id: 'c_plumb_prime', name: 'WANTED: Plumb Line Prime', target: 'plumb_prime', tiers: [1], scrip: [600], xp: [2000], title: 'Level Headed', trophy: 'Prime Plumb Bob', desc: 'Elite, Plumb Heights north gate' },
  { id: 'c_slag_boss', name: 'WANTED: Shift Boss Slag', target: 'slag_boss', tiers: [1], scrip: [900], xp: [4000], title: 'Union Buster', trophy: 'Slag\'s Torch', desc: 'Elite, Slagworks north gate' },
  { id: 'c_warden', name: 'WANTED: Vault Warden', target: 'warden', tiers: [1], scrip: [1200], xp: [5000], title: 'Certified', trophy: 'Warden\'s Shield Boss', desc: 'Dungeon boss, Training Vault' },
  { id: 'c_old_reliable', name: 'WANTED: Old Reliable', target: 'old_reliable', tiers: [1], scrip: [1400], xp: [7000], title: 'Riveting Company', trophy: 'Reliable\'s Timecard', desc: 'Elite, Rivet Row west gate' },
  { id: 'c_foreman', name: 'WANTED: Foreman Unit 7', target: 'foreman', tiers: [1], scrip: [2200], xp: [12000], title: 'Middle Management', trophy: 'Foreman\'s Hard Hat', desc: 'Elite, Arc Field' },
  { id: 'c_sir_nibbles', name: 'WANTED: Sir Nibbles', target: 'sir_nibbles', tiers: [1], scrip: [500], xp: [1200], title: 'Knight of the Nibble', trophy: 'Tiny Helmet', desc: 'Night elite, Crate Fields' },
  { id: 'c_hot_mess', name: 'WANTED: Hot Mess', target: 'hot_mess', tiers: [1], scrip: [1300], xp: [6000], title: 'Certified Hot Mess', trophy: 'Molten Badge', desc: 'Night elite, The Slagworks' },
  { id: 'c_riveting_rita', name: 'WANTED: Riveting Rita', target: 'riveting_rita', tiers: [1], scrip: [2000], xp: [10000], title: 'Rita\'s Favourite', trophy: 'Rita\'s Bandana', desc: 'Night elite, Rivet Row' },
  { id: 'c_titan', name: 'WANTED: The Crate Titan', target: 'titan', tiers: [1], scrip: [6000], xp: [20000], title: 'Titanfeller', trophy: 'Titan Faceplate', desc: 'Final boss, the Titan\'s arena' },
];
/**
 * Contract XP follows the pacing curve rather than the numbers above: a hunt pays 30% on top of the
 * kills it counted (a rare counts as the 3.6 commons it is worth), a WANTED poster a twentieth of a
 * level at its target's level (a tenth gave 2,460 XP for an over-level Shift Boss Slag at level 9).
 * Contracts are mostly about scrip, trophies and titles.
 */
{
  const HUNT_LEVEL: Record<string, number> = { mite: 2, pallet: 5, drone: 8, welder: 11, riveter: 14, sentry: 17, 'any:rare': 10, 'any:night': 10 };
  const WANTED_LEVEL: Record<string, number> = { ...Object.fromEntries(ELITES.map((e) => [e.id, e.level])), warden: 12, titan: 19 };
  for (const c of CONTRACTS) {
    const hunt = HUNT_LEVEL[c.target];
    if (hunt) c.xp = c.tiers.map((n) => Math.round((n * killXp(hunt) * (c.target === 'any:rare' ? 3.6 : 1) * 0.3) / 10) * 10);
    else if (WANTED_LEVEL[c.target]) c.xp = [questXp(WANTED_LEVEL[c.target], 0.05)];
  }
}
export const NPC_NAMES: Record<string, { name: string; title: string }> = {
  quest1: { name: 'Yardmaster Odell', title: 'Quests · Levels 1-6' },
  quest2: { name: 'Chief Engineer Ines', title: 'Quests · Levels 6-12' },
  quest3: { name: 'Warden-Captain Brask', title: 'Quests · Levels 11-20' },
  tinker: { name: 'Pim the Tinker', title: 'Upgrades' },
  weapons: { name: 'Armourer Voss', title: 'Weapons' },
  stable: { name: 'Stable Hand Wren', title: 'Stable' },
  ...FIELD_NAMES,
};
