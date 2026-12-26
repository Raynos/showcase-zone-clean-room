/**
 * The 13 weapon models. The shapes are authored in Blender (art/weapons/common.py): four packs,
 * each one skinned model whose weapons sit on their own bones; an instance keeps one of them.
 *
 * LOCAL AXIS CONVENTION (matches the hand grip socket of the humanoid rig: +Y thumb side, +Z knuckles)
 *  - swords : grip at origin, blade along +Y, cutting edge toward +Z, flats facing +-X
 *  - spears : rear-hand grip at origin, shaft along +Y (butt at y ~ -0.9, point at y ~ +1.3), lead hand ~0.4 up the shaft
 *  - bows   : grip at origin, stave along +-Y, arrow flies along +Z, string on the -Z side. Held in the LEFT hand.
 *  - crossbows / rifles : pistol grip at origin, barrel along +Z, top of the gun +Y, support hand ~0.3 forward
 * `tip`  = blade tip / spear point / arrow nock (moves with setDraw) / muzzle; its +Z (guns, bows) or +Y (blades) is the business direction.
 * `base` = blade base / spear head base / arrow rest / chamber.
 */
import * as THREE from 'three';
import { BOW_SHAPE, DRAW_LEN, NOCK_X, NOCK_Y } from './archery';
export { DRAW_LEN } from './archery';
import { instantiate } from '../../gfx/models';
import type { WeaponId, WeaponKind, WeaponModel } from './types';

const CYAN = 0x3fe3ff, HOT = 0xffa53a;

const KIND: Record<WeaponId, WeaponKind> = {
  shop_blade: 'sword', bandsaw: 'sword', arc_cutter: 'sword',
  rebar_pike: 'spear', jack_lance: 'spear', stormrod: 'spear',
  trainer_bow: 'bow', tension_bow: 'bow', arcstring: 'bow',
  bolt_driver: 'crossbow', twin_driver: 'crossbow',
  rivet_rifle: 'rifle', rail_rifle: 'rifle',
};

const PACK: Record<Exclude<WeaponKind, 'none'>, string> = { sword: 'swords', spear: 'spears', bow: 'bows', crossbow: 'guns', rifle: 'guns' };

type V3 = [number, number, number];
/** Where each weapon's business end and base sit, and for bows where the string meets the limbs (art/weapons/common.py). */
const SHAPE: Record<WeaponId, { tip: V3; base: V3; bow?: { y: number; z: number }; muzzle?: V3; sight?: V3; foregrip?: V3 }> = {
  shop_blade: { tip: [0, 0.95, 0.034], base: [0, 0.12, 0.005] },
  bandsaw: { tip: [0, 1.0, -0.08], base: [0, 0.13, 0.02] },
  arc_cutter: { tip: [0, 1.03, 0.032], base: [0, 0.14, 0.03] },
  rebar_pike: { tip: [0, 1.35, 0], base: [0, 1.0, 0] },
  jack_lance: { tip: [0, 1.48, 0], base: [0, 1.1, 0] },
  stormrod: { tip: [0, 1.46, 0], base: [0, 1.04, 0] },
  trainer_bow: { tip: [0, 0, -0.14], base: [0, 0.03, 0.03], bow: BOW_SHAPE.trainer_bow, muzzle: [0, 0, 0.05], sight: [0.03, 0.1, 0.02] },
  tension_bow: { tip: [0, 0, -0.14], base: [0, 0.03, 0.03], bow: BOW_SHAPE.tension_bow, muzzle: [0, 0, 0.06], sight: [0.045, 0.14, 0.05] },
  arcstring: { tip: [0, 0, -0.14], base: [0, 0.03, 0.03], bow: BOW_SHAPE.arcstring, muzzle: [0, 0, 0.06], sight: [0, 0.105, 0.045] },
  bolt_driver: { tip: [0, 0.162, 0.48], base: [0, 0.162, 0.1], muzzle: [0, 0.162, 0.48], sight: [0, 0.192, 0.1], foregrip: [0, 0.06, 0.3] },
  twin_driver: { tip: [0, 0.19, 0.5], base: [0, 0.19, 0.1], muzzle: [0, 0.19, 0.5], sight: [0, 0.264, 0.08], foregrip: [0, 0.05, 0.31] },
  rivet_rifle: { tip: [0, 0.09, 0.9], base: [0, 0.09, 0.24], muzzle: [0, 0.09, 0.9], sight: [0, 0.142, -0.07], foregrip: [0, -0.02, 0.4] },
  rail_rifle: { tip: [0, 0.088, 0.97], base: [0, 0.088, 0.22], muzzle: [0, 0.088, 0.97], sight: [0, 0.185, -0.04], foregrip: [0, -0.01, 0.38] },
};

/** Pose both the player's separate weapon and an adventurer's embedded copy. */
function rigBow(model: WeaponModel, bones: Record<string, THREE.Bone>, own: string, rest: {y:number; z:number}) {
  const nock = bones[own + '__nock'], arrow = bones[own + '__arrow'];
  const upper = bones[own + '__upper'], lower = bones[own + '__lower'];
  if (!nock || !arrow) return;
  const pivot = upper?.position.y ?? 0;
  const span = Math.hypot(rest.y - pivot, rest.z);
  const neutral = Math.atan2(rest.z, rest.y - pivot);
  let last = -1, seated = false;
  const point = new THREE.Vector3();
  const up = new THREE.Vector3(0,1,0);
  model.setArrow = (ready, reload = 1, hand) => {
    seated = ready;
    const fetching = reload >= .4 && reload < .92;
    arrow.scale.setScalar(ready || fetching ? 1 : 1e-4);
    if (fetching) {
      // From the shoulder to the rest, keep the feathered end in the
      // fingers. First person places its weapon after the body is posed.
      const loose = 1 - THREE.MathUtils.smoothstep(reload,.67,.92);
      if (hand) {
        hand.getWorldPosition(point);
        model.object.worldToLocal(point);
        arrow.position.copy(point).sub(nock.position).multiplyScalar(loose);
      } else {
        arrow.position.set(-.28*loose,.15*loose,-.18*loose);
      }
      arrow.quaternion.setFromAxisAngle(up,-.67*loose);
      arrow.rotateX(.73*loose);
    } else {
      arrow.position.set(0,0,0);
      arrow.quaternion.identity();
    }
  };
  model.setDraw = (draw: number) => {
    const d = THREE.MathUtils.clamp(draw, 0, 1);
    if (Math.abs(d - last) < 1e-4) return;
    last = d;
    const z = rest.z - d * DRAW_LEN;
    if (upper && lower) {
      // The arrow sits above centre, so the two spans have different
      // lengths. Intersect each limb arc with its own string arc.
      for (let sign = -1; sign <= 1; sign += 2) {
        const dy = sign * NOCK_Y - pivot;
        const length = rest.y - sign * NOCK_Y;
        const distance = Math.hypot(dy, z);
        const along = (span * span + distance * distance - length * length) / (2 * distance);
        const across = Math.sqrt(Math.max(0, span * span - along * along));
        const yTip = (dy * along - z * across) / distance;
        const zTip = (z * along + dy * across) / distance;
        const limb = sign === 1 ? upper : lower;
        limb.rotation.x = sign * (Math.atan2(zTip, yTip) - neutral);
      }
    }
    nock.position.set(NOCK_X, NOCK_Y, z);
    arrow.scale.setScalar(seated || d > .04 ? 1 : 1e-4);
    model.tip.position.copy(nock.position);
  };
  model.setDraw(0);
}

/** The bone tag a weapon has inside the adventurers' model (art/people/adv.py `bone_tag`): shop_blade -> WshopBlade. */
export function weaponTag(id: WeaponId): string {
  const p = id.split('_');
  return 'W' + p[0] + p.slice(1).map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('');
}

/**
 * A weapon that is part of its bearer's own model (the adventurers: one draw for body, kit and weapon).
 * The same nodes as a weapon of its own, with nothing to draw: the rig carries the model's weapon bone
 * to wherever `object` is held. `bones` are the bearer's, for a bow's string and arrow.
 */
export function makeWeaponNodes(id: WeaponId, bones: Record<string, THREE.Bone>): WeaponModel {
  const kind = KIND[id] as Exclude<WeaponKind, 'none'>, shape = SHAPE[id];
  const object = new THREE.Group();
  object.name = `weapon:${id}`;
  const tip = new THREE.Object3D(), base = new THREE.Object3D();
  tip.position.set(...shape.tip); base.position.set(...shape.base);
  object.add(tip, base);
  const model: WeaponModel = { id, kind, object, tip, base };
  for (const name of ['muzzle', 'sight', 'foregrip'] as const) {
    const at = shape[name];
    if (!at) continue;
    const node = new THREE.Object3D();
    node.name = name; node.position.set(...at);
    object.add(node); model[name] = node;
  }
  if (shape.bow) rigBow(model, bones, 'opt_' + weaponTag(id), shape.bow);
  return model;
}

export function makeWeaponModel(id: WeaponId): WeaponModel & { stats: { meshes: number; tris: number } } {
  const kind = KIND[id] as Exclude<WeaponKind, 'none'>, shape = SHAPE[id];
  const own = 'opt_' + id;
  // one skinned mesh: this weapon's bones stay, the rest of the pack is dropped from the index
  const inst = instantiate(PACK[kind], { glow: CYAN, glow2: HOT }, (bone) => bone.startsWith('opt_') && bone !== own && !bone.startsWith(own + '__'), 1.0);
  const object = new THREE.Group();
  object.name = `weapon:${id}`;
  object.add(inst.root);
  const tip = new THREE.Object3D(), base = new THREE.Object3D();
  tip.position.set(...shape.tip); base.position.set(...shape.base);
  object.add(tip, base);
  const model: WeaponModel & { stats: { meshes: number; tris: number } } = { id, kind, object, tip, base, stats: { meshes: 1, tris: inst.tris } };
  model.setForgeTier = tier => {
    // The first dressing removes the largest machining marks. Later passes polish finer.
    inst.material.forgeFinish.value = Math.sqrt(Math.max(0, Math.min(6, tier)) / 6);
  };
  for (const name of ['muzzle', 'sight', 'foregrip'] as const) {
    const at = shape[name];
    if (!at) continue;
    const node = new THREE.Object3D();
    node.name = name; node.position.set(...at);
    object.add(node); model[name] = node;
  }
  if (shape.bow) rigBow(model, inst.bones, own, shape.bow);
  return model;
}
