import type { HumanLook } from '../../entities/humanoid/types';
import type { State } from '../state';

/** Everyone in Brasswick who is not a quest giver or a shopkeeper. */
export interface FolkDef {
  name: string; title: string;
  /** one-liners, cycled each time the player talks to them */
  lines: string[];
  /** walks this town.walkPaths loop instead of standing at the spot (dir -1 = the other way round) */
  walk?: { path: number; dir: 1 | -1; speed: number; start: number };
  /** goes home after dark */
  dayOnly?: boolean;
  /** look for the folk the humanoid module has no preset for */
  look?: HumanLook;
}

const S = { pale: 0xf0c4a2, fair: 0xe6ae86, tan: 0xcf9466, brown: 0xa56e48, deep: 0x7a4a30, dark: 0x5a3523 };
const H = { black: 0x25201e, brown: 0x4a3122, auburn: 0x7a3b1e, blond: 0xd9b25e, grey: 0xa9a7a2, white: 0xe6e2da, red: 0xb5482a, teal: 0x506870 };

export const FOLK: Record<string, FolkDef> = {
  folk1: { name: 'Marta Coppergate', title: 'Innkeeper', dayOnly: true, lines: [
    'Sweep the step, the dust comes back. Fight the robots, the robots come back. I like the step better.',
    'A repair kit patches you up mid-fight. Voss sells them, Pim makes each one heal more. Carry more than you think you need.',
  ] },
  folk2: { name: 'Old Bram', title: 'Retired rigger', lines: [
    'I rigged the long zipline myself. Starts at the top of the grapple towers, north of the wall, and lands you right on the roofs.',
    'There is a bench on top of the Rock, out in the north-west corner. Sit on it once before you die. Preferably long before.',
  ] },
  folk3: { name: 'Nell Tamsin', title: 'Courier', dayOnly: true, lines: [
    'If a robot glints gold, it is a rare one. Hits harder, pays better.',
    'Brass cogs. Lost all over the yard, tucked behind things. I keep finding them in the oddest corners of the courses.',
  ] },
  folk4: { name: 'Gus Halloway', title: 'Machinist', dayOnly: true, lines: [
    'When the ground lights up under you, that is not decoration. Move first, wonder later.',
    'The big ones stomp and a ring rolls out. You do not outrun a ring. You jump it.',
  ] },
  folk5: { name: 'Dobbin Pike', title: 'Porter', lines: [
    'Mind your toes. This crate is heavier than it looks and I am clumsier than I look.',
    'Out in the physics yard there are plates that open a gate. Takes weight. Yours, or a crate\'s. I would know.',
  ] },
  folk6: { name: 'Sergeant Hale', title: 'East Gate guard', lines: [
    'Past this gate it is the Crate Fields. Mites, mostly. They bite ankles, so keep your ankles moving.',
    'Each band out there has a boss on its gate. Put the boss down and the gate stays open for good.',
    'Dodge at the very last moment and the whole world slows down for you. Do not ask me how. Just do it.',
  ] },
  folk7: { name: 'Corporal Finch', title: 'West Gate guard', lines: [
    'West is the quiet side. Courses, the lake, the Rock. Nothing out there wants you dead. Probably.',
    'Every course keeps your best time on a board. Mine are all still up there. Nobody has beaten them. Nobody has tried.',
  ] },
  folk8: { name: 'Granny Solder', title: 'Pensioner', lines: [
    'The night shift is different, dear. Same robots, worse tempers, and three nasty ones that only clock in after dark.',
    'Half this town grew up to the sound of that clock. I still wake up at six.',
  ] },
  folk9: { name: 'Juniper Wick', title: 'Herbalist', walk: { path: 3, dir: 1, speed: 1.5, start: 0.4 }, lines: [
    'There is a crack in the Rock just wide enough to squeeze through. Somebody left something inside. It was not me.',
    'The amber grass is prettiest right at sunset. Stand on the wall-walk and look west. Take the stairs by the gates.',
  ] },
  folk10: { name: 'Tobias Crank', title: 'Clockwinder', dayOnly: true, lines: [
    'I wind the clock every morning. You can tell the time by me.',
    'The service gate on the main road stays shut until you are level ten. After that it is a straight run to the Slagworks.',
  ] },
  folk11: { name: 'Peony Marsh', title: 'Fruit seller', dayOnly: true, lines: [
    'Apples! Not for you, for the horse. Wren lends out Biscuit at the stable if you ask nicely.',
    'Ride through every ring on the riding course and the lap counts clean. Miss one and the clock punishes you.',
  ] },
  folk12: { name: 'Rivet Sal', title: 'Spare-parts dealer', dayOnly: true, lines: [
    'Servos, lenses, wire. Everything a robot drops, Pim can turn into an upgrade. Do not sell it all to Voss.',
    'One tier at the forge sharpens every weapon you own, not just the one in your hand. Best scrip you will ever spend.',
  ] },
  folk13: { name: 'Hob', title: 'Stablehand', lines: [
    'Biscuit jumps anything you point her at. Fences, hay bales, me once.',
    'Once Wren trusts you with the whistle, you can call Biscuit from either side of the wall. She comes at a gallop.',
  ], look: { kind: 'townsfolk', skin: S.tan, hair: H.brown, hairStyle: 'curly', top: 0x7a5a3a, bottom: 0x3a414b, accent: 0xffe066, boots: 0x3a2a1e, hat: 'cap', extra: ['backpack', 'stubble'], height: .95, build: 1.05 } },
  folk14: { name: 'Ada Quill', title: 'Yard clerk', dayOnly: true, lines: [
    'There’s work on the contract board. Read the small print. It’s the only bit they let me write.',
    'I file the incident reports. "Forklift, unprovoked." "Forklift, provoked." It is mostly forklifts.',
  ], look: { kind: 'townsfolk', skin: S.brown, hair: H.black, hairStyle: 'bun', top: 0x3f6a8c, bottom: 0x383e47, accent: 0xb0a38b, boots: 0x2a2624, hat: 'none', extra: ['glasses', 'scarf'], height: 0.96, build: 0.88 } },
  folk15: { name: 'Mr. Lathe', title: 'Fountain keeper', dayOnly: true, lines: [
    'The orrery over the fountain shows the whole yard. Town in the middle, trouble to the east.',
    'I can hear the beacons in a storm. That deep note under the thunder.',
  ], look: { kind: 'townsfolk', skin: S.pale, hair: H.white, hairStyle: 'bald', top: 0x506870, bottom: 0x3a3330, accent: 0x94724b, boots: 0x33302e, hat: 'cap', extra: ['apron', 'beard'], height: 1.0, build: 1.05 } },
  folk16: { name: 'Piper Dunn', title: 'Apprentice', dayOnly: true, walk: { path: 6, dir: 1, speed: 1.7, start: 0.95 }, lines: [
    'The hoverboard park is south of the wall. Grind a rail, flip off a kicker, land it clean. The score board remembers.',
    'I am saving up for a bow. Hold the string until it glints, then let go. That is the good shot.',
  ], look: { kind: 'townsfolk', skin: S.fair, hair: H.red, hairStyle: 'mohawk', top: 0x9a7852, bottom: 0x2f3640, accent: 0x5a777d, boots: 0x2a2624, hat: 'goggles', extra: ['backpack'], height: 0.9, build: 0.85 } },
  // Start the surveyor on the west stretch of the shopping street so she
  // passes beside a departing runner before turning across the pavement.
  folk17: { name: 'Edda Vane', title: 'Surveyor', walk: { path: 6, dir: -1, speed: 1.55, start: 0.14 }, lines: [
    'I mapped the far bands once. The Arc Field has three sealed courts in its corner. The courts and Foreman both stand between you and the Titan road.',
    'At the far east end of the main road, in the Slagworks, there is a portal ring. Ines has the keycard. Whatever is under there, it grades you.',
  ], look: { kind: 'townsfolk', skin: S.deep, hair: H.grey, hairStyle: 'long', top: 0x6e7884, bottom: 0x6e4a2a, accent: 0x9c7845, boots: 0x4a3626, hat: 'strawhat', extra: ['backpack', 'glasses'], height: 1.02, build: 0.95 } },
  folk18: { name: 'Cobb Ferrow', title: 'Baker', dayOnly: true, lines: [
    'Fresh loaves at dawn, stale by the time the forklifts wake. Buy early.',
    'The movers run is all lifts and belts. Do not fight the belt. Let it carry you and jump late.',
  ], look: { kind: 'townsfolk', skin: S.fair, hair: H.blond, hairStyle: 'short', top: 0xb0a38b, bottom: 0x8a6a4a, accent: 0x8e583d, boots: 0x4a3626, hat: 'bandana', extra: ['apron'], height: 1.04, build: 1.2 } },
  folk19: { name: 'Wim Sprocket', title: 'Lamplighter', lines: [
    'A hundred and sixteen lanterns, and I light every one. The cyan ones light themselves. Show-offs.',
    'From the top of the Blast Wall you can see the whole east at night. Every little eye glowing back at you.',
  ], look: { kind: 'townsfolk', skin: S.dark, hair: H.black, hairStyle: 'short', top: 0x4b535e, bottom: 0x23272e, accent: 0x94724b, boots: 0x231f1e, hat: 'hood', extra: ['scarf', 'toolbelt'], height: 1.06, build: 0.9 } },
  folk20: { name: 'Lotte Brandt', title: 'Scrap runner', dayOnly: true, lines: [
    'Crossbow bolts come in flavours now. Shock, blast, pierce. Swap them mid-fight, it is half the fun.',
    'Target dummies on the range do not hit back. Go and learn your combo there before you learn it on a Welder.',
  ], look: { kind: 'townsfolk', skin: S.tan, hair: H.teal, hairStyle: 'bun', top: 0x834a3e, bottom: 0x4a525e, accent: 0x9c7845, boots: 0x33302e, hat: 'goggles', extra: ['toolbelt', 'backpack'], height: 0.95, build: 0.92 } },
};

/** Extra walkers that have no spot in the town layout. */
export const EXTRA_WALKERS = ['folk17', 'folk18', 'folk19', 'folk20'];

// The square hears about the last shift one job at a time. No one can give
// away a later discovery. These lines only replace a local's small talk.
const news = [
  [],
  ['A mite ran right between my boots. Crooked little stamp on its back.', 'Did you see it turn at the gate? Making sure we followed.'],
  ['Four hundred and eleven. Tally counted twice. That means four times.', 'They left the seals on? A thief with no interest in the goods.'],
  ['I felt it through the soles of my shoes. Look over the armoury.', 'There was a line of white dust on the sill this morning. Inside.'],
  ['Hob brought the wedge home. Sleeps with it under the bed.', 'The span went down and my kettle hopped clear off the stove.'],
  ['Ines keeps borrowing my good glass. Always points it north.', 'Saw the line in the rock through that lens. I liked it better small.'],
  ['When the lightning hit I saw them lean. Every last one.', 'That gap up there used to fit a knife. Now it would take my arm.'],
  ['Slag’s pipe still runs hot. I can feel it through the cobbles.', 'First quiet supper in days. Nobody had to catch a plate.'],
  ['A year. All that time down there, waiting for the next crew.', 'Brask signed the all-clear. I had that paper pinned above my bed.'],
  ['I held my breath when Reliable stopped. The cups never moved.', 'That pale wood up there is ours. Cut it here in the square.'],
  ['I heard a voice on the yard line and said hello. Old habit.', 'We had to dust off the receiver. Then we had to find the cord.'],
  ['Hob got his place on the crew. He put the wedge in his good pocket.', 'See the chalk on their sleeves? They passed under load.'],
  ['One tag left on the board. His own. Who checks the one doing the checking?', 'The hall crew took their supper wrapped in paper. No time for plates.'],
  ['Four hundred and twelve. You can stop counting now.', 'I slept right through the freight horn. First time in a year.'],
];
const festivities: Record<string, string> = {
  folk1: 'If they dance through the floor I’ll serve breakfast in the cellar.',
  folk3: 'For once nobody’s waiting on a letter. Take the next turn with us.',
  folk4: 'Left boot squeaks. Right knee clicks. Put them together and I keep time.',
  folk5: 'That little mite carried a whole crate by itself. I’m out of a job!',
  folk9: 'Marigold petals. Nobody tell the fountain keeper.',
  folk10: 'A whole square full of people keeping perfect time. I might retire.',
  folk11: 'Biscuit got the first apple. You get the first dance.',
  folk12: 'Gus says I turn like a flywheel. From him that’s a compliment.',
  folk14: 'Incident report. Fourteen dancers, three lost hats, no injuries yet.',
  folk15: 'I’ll be fishing petals out of the pump all week. Worth it.',
  folk16: 'Two steps in, two steps out. Watch Lotte. I keep getting it backwards.',
  folk18: 'Last tray’s still warm. I put a loaf aside for the night crew.',
  folk19: 'Every lamp in town is lit. Even that stubborn one by the inn.',
  folk20: 'Nobody told me the last test was dancing.',
};
export function streetTalk(id: string, line: number, state: State, party: boolean, falling: boolean, landed: boolean) {
  if (party && festivities[id]) return festivities[id];
  if (id === 'folk13' && state.flag('shift_hob')) {
    if (party) return 'There you are! Two steps left. Mind the wedge. That’s my good pocket.';
    if (state.flag('shift_crew')) return line % 2
      ? 'They put my name on the crew list. I made Wren read it back to me.'
      : 'They gave me a stamp. I still use my thumb. Harder to lose.';
    if (!(line % 2) && state.flag('shift_wedge')) return 'Kept that wedge. Funny how small it looks now I’m standing on solid ground.';
    return 'Same line you threw me. First thing up it was me. Everything since has had a label.';
  }
  if (falling) return 'There! Follow that streak past the wall. Watch where it lands.';
  if (landed) return line % 2 ? 'Hear that thump? Freight’s down. There goes the quiet.' : 'Saw it come down on the far side of the wall. That pilot owes me a window.';
  const report = news[state.flag('shift_chapter')];
  if (report?.length && (line % 3 !== 2 || id === 'folk14')) return report[(line + Number(id.slice(4))) % report.length];
}
