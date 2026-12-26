import type { HumanLook } from './types';

/** The player: test-yard technician-adventurer. */
export const HERO_LOOK: HumanLook = {
  kind: 'hero',
  skin: 0xdba17a, hair: 0x503427, hairStyle: 'short', eyes: 0x3f6661,
  top: 0x354d61, bottom: 0x423a34, accent: 0xb24a2e, boots: 0x544235,
  hat: 'none',
  extra: ['scarf', 'toolbelt'],
  height: 1, build: 1,
};

const SKIN = { pale: 0xf0c4a2, fair: 0xe6ae86, tan: 0xcf9466, brown: 0xa56e48, deep: 0x7a4a30, dark: 0x5a3523 };
const HAIR = { black: 0x25201e, brown: 0x4a3122, auburn: 0x7a3b1e, blond: 0xd9b25e, grey: 0xa9a7a2, white: 0xe6e2da, red: 0xb5482a, teal: 0x46696a };

/**
 * Brasswick townsfolk. Named NPCs first, then generic folk. A look is pure data: colours, hair, hat,
 * outfit, kit, frame and (optionally) face proportions; fit.ts turns it into a worn model.
 */
export const TOWN_LOOKS: Record<string, HumanLook> = {
  quest1: {
    kind: 'townsfolk', lead: 'odell', skinStudy: 'deepLines', shape: 'long', age: 'elder',
    skin: 0xc19877, hair: 0x73614f, hairStyle: 'short', eyes: 0x8a5525,
    top: 0x546663, top2: 0x34484b, cloth2: 0xc9b38a, bottom: 0x403e39, accent: 0xb58243, boots: 0x48382c,
    hat: 'felt', outfit: 'vest', sleeves: 'long', extra: ['toolbelt', 'mantle'],
    head: .81, height: 1.04, build: 1.03,
    face: { smile: .065, eye: 1, lidDrop: .038, jawW: .98, jawL: 1.15, nose: 1.16, noseL: 1.06, browTilt: .07, browRest: -.12, browThick: .91, mouthW: 1.1 },
  },
  quest2: {
    kind: 'townsfolk', lead: 'ines', skinStudy: 'fineLines', shape: 'heart', age: 'adult',
    skin: 0xd9a277, hair: HAIR.auburn, hairStyle: 'bun', eyes: 0x456052,
    top: 0xd6c19b, top2: 0x714830, cloth2: 0x315c62, bottom: 0x473832, accent: 0xa26032, boots: 0x4a3626,
    hat: 'none', outfit: 'vest', sleeves: 'long', extra: ['glasses', 'toolbelt'], height: .98, build: .91,
    face: { jawW: .86, jawL: 1.07, cheek: 1.065, nose: .89, noseL: 1.14, eyeTilt: .09, lidDrop: .075, browTilt: .13, browY: .002, mouthW: .91, smile: -.04 },
  },
  quest3: {
    kind: 'townsfolk', lead: 'brask', skinStudy: 'deepLines', shape: 'square', age: 'elder',
    skin: SKIN.tan, hair: HAIR.grey, hairStyle: 'short', eyes: 0x465458,
    top: 0x414f64, bottom: 0x2b3038, accent: 0x8c3027, boots: 0x231f1e, hat: 'bandana', sleeves: 'long',
    extra: ['cape', 'moustache', 'pauldron', 'bracers'], height: 1.09, build: 1.16,
    face: { smile: -.41, browTilt: .18, browThick: 1.25, lidDrop: .125, jawW: 1.19, jawL: 1.09, chin: 1.12, cheek: .91, nose: 1.08, noseL: 1.18, mouthW: 1.19 },
  },
  tinker: {
    kind: 'townsfolk', lead: 'pim', skinStudy: 'clear', shape: 'round', age: 'young',
    skin: 0xe8b193, hair: 0x285250, hairStyle: 'mohawk', eyes: 0x876135,
    top: 0xcf8748, top2: 0x804839, bottom: 0x344457, accent: 0xb6864f, boots: 0x33302e,
    hat: 'weldmask', outfit: 'overalls', extra: ['toolbelt','kneepads'], head: .82, height: .92, build: .9,
    face: { smile: .48, jawW: 1.04, jawL: .84, cheek: 1.12, nose: .85, noseL: .95, browTilt: -.08, browY: .003, lidDrop: .012, mouthW: 1.04 },
  },
  weapons: {
    kind: 'townsfolk', lead: 'voss', skinStudy: 'weathered', shape: 'square', age: 'adult',
    skin: 0x91593c, hair: 0x2c201c, hairStyle: 'bald', eyes: 0x865832,
    top: 0x9e4f32, bottom: 0x3a3330, accent: 0xa87546, boots: 0x231f1e,
    hat: 'none', extra: ['beard', 'apron', 'bracers'], height: 1.1, build: 1.25,
    face: { jawW: 1.12, jawL: .98, cheek: 1.045, nose: 1.19, noseL: .86, lidDrop: .075, smile: .26, browTilt: .05, mouthW: 1.18 },
  },
  stable: {
    kind: 'townsfolk', lead: 'wren', skinStudy: 'clear', shape: 'heart', age: 'young',
    skin: 0xc78b62, hair: 0x9e6735, hairStyle: 'braid', eyes: 0x617147,
    top: 0x879654, cloth2: 0x755137, bottom: 0x544134, accent: 0xbd5035, boots: 0x4a3626,
    outfit: 'vest', hat: 'strawhat', extra: ['scarf'], height: 1, build: .95,
    face: { cheek: 1.04, jawW: .87, jawL: .96, nose: .89, noseL: 1.06, eyeTilt: -.06, lidDrop: .053, smile: .57, mouthW: 1.13 },
  },
  folk1: { kind: 'townsfolk', skinStudy: 'fineLines', shape: 'round', age: 'adult', skin: SKIN.fair, hair: HAIR.auburn, hairStyle: 'bun', top: 0xe3d2b8, top2: 0x43505a, bottom: 0x4e3e34, accent: 0x9f775c, boots: 0x44352c, hat: 'none', outfit: 'vest', sleeves: 'long', extra: ['apron'], height: 1.0, build: 1.05 },
  folk2: { kind: 'townsfolk', skinStudy: 'deepLines', shape: 'round', age: 'elder', skin: SKIN.brown, hair: 0x82796d, hairStyle: 'short', top: 0x696c61, bottom: 0x52483e, accent: 0x766550, boots: 0x4a3626, hat: 'cap', sleeves: 'long', extra: ['beard', 'toolbelt'], height: 0.95, build: 0.92 },
  folk3: { kind: 'townsfolk', shape: 'long', age: 'young', skin: SKIN.pale, hair: HAIR.red, hairStyle: 'long', top: 0x5b6470, bottom: 0x383e47, accent: 0x738889, boots: 0x2a2624, hat: 'none', sleeves: 'long', extra: ['scarf', 'glasses'], height: 0.99, build: 0.88 },
  folk4: { kind: 'townsfolk', skinStudy: 'deepLines', shape: 'square', age: 'elder', skin: SKIN.deep, hair: HAIR.white, hairStyle: 'short', top: 0x8e583d, bottom: 0x4a525e, accent: 0xb0a38b, boots: 0x33302e, hat: 'cap', extra: ['beard'], height: 1.03, build: 1.15 },
  folk5: { kind: 'townsfolk', shape: 'long', age: 'young', skin: SKIN.tan, hair: HAIR.brown, hairStyle: 'mohawk', top: 0x46696a, bottom: 0x23272e, accent: 0xb29360, boots: 0x231f1e, hat: 'none', outfit: 'vest', extra: ['goatee', 'backpack'], height: 1.0, build: 1.0 },
  folk6: { kind: 'townsfolk', shape: 'round', age: 'adult', skin: SKIN.fair, hair: HAIR.blond, hairStyle: 'short', top: 0xeed9b8, bottom: 0xa8451f, accent: 0x5b6470, boots: 0x4a3626, hat: 'bandana', extra: ['apron'], height: 0.92, build: 1.08 },
  folk7: { kind: 'townsfolk', skinStudy: 'weathered', shape: 'oval', age: 'adult', skin: SKIN.dark, hair: HAIR.black, hairStyle: 'short', top: 0xab8953, bottom: 0x383e47, accent: 0xa87546, boots: 0x2a2624, hat: 'hardhat', outfit: 'overalls', extra: ['stubble', 'backpack', 'toolbelt'], height: 1.06, build: 1.0 },
  folk8: { kind: 'townsfolk', skinStudy: 'fineLines', shape: 'heart', age: 'elder', skin: SKIN.pale, hair: HAIR.grey, hairStyle: 'curly', top: 0x75677a, bottom: 0x4a525e, accent: 0xb0a38b, boots: 0x33302e, hat: 'none', extra: ['glasses', 'scarf'], height: 0.9, build: 0.95 },
  folk9: { kind: 'townsfolk', shape: 'oval', age: 'adult', skin: SKIN.brown, hair: HAIR.auburn, hairStyle: 'long', top: 0x3f7a55, bottom: 0x2f3640, accent: 0x8e996b, boots: 0x4a3626, hat: 'hood', sleeves: 'long', extra: ['cape'], height: 1.01, build: 0.9 },
  folk10: { kind: 'townsfolk', shape: 'square', age: 'adult', skin: SKIN.tan, hair: HAIR.black, hairStyle: 'short', top: 0x6e7884, bottom: 0x3a3330, accent: 0x955647, boots: 0x231f1e, hat: 'cap', outfit: 'overalls', extra: ['toolbelt', 'beard'], height: 1.0, build: 1.2 },
  folk11: { kind: 'townsfolk', shape: 'heart', age: 'young', skin: SKIN.fair, hair: HAIR.red, hairStyle: 'swept', top: 0x3f8c6a, bottom: 0x6e4a2a, accent: 0xb29360, boots: 0x3a322e, hat: 'goggles', extra: ['apron', 'toolbelt'], height: 0.96, build: 0.98 },
  folk12: { kind: 'townsfolk', shape: 'long', age: 'adult', skin: SKIN.deep, hair: HAIR.blond, hairStyle: 'curly', top: 0x955647, bottom: 0x23272e, accent: 0x738889, boots: 0x2a2624, hat: 'none', extra: ['goatee', 'scarf', 'backpack'], height: 1.02, build: 1.02 },
};
