/**
 * Humanoid rig: one skinned model (art/people) posed every frame from the procedural animation
 * in anim.ts. Faces +Z, feet at the origin.
 *
 *   root > body(scale = height) > hips > spine > chest > head > eyes, lids, brows, mouth
 *                                                 chest > upper arm > forearm > hand > fingers, thumb   (IK in chest space)
 *                               > thigh > shin > foot                                                    (IK in root space)
 *
 * The bones carry no rest rotation, so they take the pose exactly as pivot groups did. On top of
 * the body pose this file adds what anim.ts does not write: blinks, eye direction, brows, the
 * mouth, and how far the fingers close.
 *
 * Weapons: `setWeapon(model)` then drive `pose.drawn`. Drawn weapons sit in the right hand
 * (bows in the LEFT hand, the right draws the string); sheathed ones hang on a per-kind back mount.
 * If the rig root is parented to a HorseRig saddle the rider's posting syncs to the horse's gait.
 */
import * as THREE from 'three';
import { GU, WorldMaterial } from '../../gfx/material';
import { SLOTS, hasModel, instantiate } from '../../gfx/models';
import { AnimState, evaluate, L, R, SK } from './anim';
import { applyFit, fitLook } from './fit';
import { FpArms, fpHold, fpMove, fpPresent, fpShoulders, fpSteady } from './fpview';
import { GunNodes, readNodes, shootPose } from './shootpose';
import { basisYZ, solve2 as solve } from './ik';
import { makeWeaponNodes } from './weapons';
import { Ribbon } from './ribbon';
import { spectacleLenses } from './spectacles';
import { GroundedFeet } from './footing';
import type { RecitalPose } from './recital';
import { BEARING, fingerCurl } from './performance';
import type { FpDraw, HumanLook, HumanPose, HumanoidRig, WeaponKind, WeaponModel } from './types';

let neckclothPaint: THREE.Texture | undefined;
function neckclothPattern() {
  if (!neckclothPaint) {
    neckclothPaint = new THREE.TextureLoader().load('tex/rook-neckcloth.webp');
    neckclothPaint.colorSpace = THREE.SRGBColorSpace;
    neckclothPaint.channel = 1;
    neckclothPaint.anisotropy = 4;
  }
  return neckclothPaint;
}

/**
 * First person draws this body from inside its own head. The bones whose skin the eye camera
 * skips while it sits there: the head and everything on it (face, eyes, hair, goggles). Cloth
 * ribbons (the scarf) go too. The shadow pass always draws the whole body. When dedicated
 * first-person arms arrive, ViewSystem.draw (systems/view.ts) is where the body is traded for them.
 */
const FP_HIDE = (bone: THREE.Bone, head: THREE.Bone) => { for (let b: THREE.Object3D | null = bone; b; b = b.parent) if (b === head) return true; return false; };
/**
 * ...and the body's own skin round the neck (model space, metres, feet at 0): everything not on the arms above `y`,
 * and within `x` of the middle above `yIn` (collar, scarf, the neck's root; the shoulders start at 1.36), and the
 * arms' own tops above `arm` (the shoulder plates and the ball of the shoulder, a hand's breadth beside the lens).
 */
const FP_NECKLINE = { y: 1.42, yIn: 1.32, x: 0.17, arm: 1.27 };
/**
 * What the eye camera alone sees of the arms: the forearm's girth and the glove's size, as shares of
 * the built model. Rook's armoured forearms and gloves are made to read at five metres; at a forearm's
 * length from a phone's lens they filled a third of the picture. A dedicated first-person arm is an art job.
 */
const FP_ARM = { fore: 0.62, hand: 0.7 };
/**
 * The hero's own first-person arms (art/people/fparms.py) are built slim, so only the glove is brought
 * down, about the grip: the body's hand is a third larger than life so it reads from behind at five metres.
 */
const FP_GLOVE = 0.78;
/** ...and the forearm's girth, a touch: built for the outfit to read, a forearm's length from the lens it is still a lot of picture. */
const FP_FORE = 0.86;
/** Seconds a melee weapon newly in the hand takes to come up into the picture (a swap; a swing that draws it does not wait). */
const FP_DRAW = 0.3;
/**
 * First person: a weapon leaving the hand in a swap is seen going: it is kept in the hand for `down` seconds
 * while it sinks under the picture, point first, and only then does the next one come up (FP_DRAW here,
 * DRAW_T in systems/viewmodel.ts). `calm` is the time under reduced motion, where it is a plain dip. An
 * attack, a blow or leaving the eyes ends it at once: the new weapon is in the hand.
 */
const FP_SWAP = { down: 0.15, calm: 0.09 };

const damp1 = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, k);

/**
 * Skip a mesh's triangles past `keep()` for the cameras that ask. three.js reads the draw range as
 * it issues the draw, after onBeforeRender, and the shadow pass calls neither hook, so the shadow
 * keeps the whole surface while the eye sees only the front part of the index.
 */
function eyeCull(mesh: THREE.Mesh, keep: (cam: THREE.Camera, geo: THREE.BufferGeometry) => number, own?: (cam: THREE.Camera) => boolean) {
  const before = mesh.onBeforeRender, after = mesh.onAfterRender;
  let saved = -1, fadeX = 0, fadeY = 0, faded = false;
  mesh.onBeforeRender = function (r, s, cam, geo, mat, grp) {
    before.call(this, r, s, cam, geo, mat, grp);
    const g = geo as THREE.BufferGeometry, n = keep(cam, g);
    if (n < g.drawRange.count) { saved = g.drawRange.count; g.drawRange.count = n; }
    // what the eyes see of their own body never dissolves near the lens (robots a dash passes through still do)
    if (n > 0 && own?.(cam)) { const v = GU.uNearFade.value; fadeX = v.x; fadeY = v.y; faded = true; v.set(0, 0); }
  };
  mesh.onAfterRender = function (r, s, cam, geo, mat, grp) {
    after.call(this, r, s, cam, geo, mat, grp);
    if (saved >= 0) { (geo as THREE.BufferGeometry).drawRange.count = saved; saved = -1; }
    if (faded) { GU.uNearFade.value.set(fadeX, fadeY); faded = false; }
  };
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const _sole = new THREE.Vector3();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const _inv = new THREE.Matrix4();
const _aimQ = new THREE.Quaternion(), _aimY = new THREE.Vector3(0, 1, 0), _aimZ = new THREE.Vector3(0, 0, 1);
const _side = new THREE.Vector3(), _back = new THREE.Vector3(), _c0 = new THREE.Vector3(), _c1 = new THREE.Vector3(), _anchor = new THREE.Vector3(), _ws = new THREE.Vector3();

const BACK_MOUNT: Record<Exclude<WeaponKind, 'none'>, { pos: [number, number, number]; y: [number, number, number]; z: [number, number, number] }> = {
  // hilt over the right shoulder, blade down toward the left hip, flat against the back
  sword: { pos: [-0.19, 0.25, 0.0], y: [0.52, -0.854, 0], z: [0.854, 0.52, 0] },
  // tip up past the right shoulder
  spear: { pos: [0.02, -0.12, 0.01], y: [-0.26, 0.966, 0], z: [0.966, 0.26, 0] },
  // slung, string outward
  bow: { pos: [0.02, 0.06, 0.02], y: [0.42, 0.908, 0], z: [0, 0, 1] },
  crossbow: { pos: [-0.04, 0.16, 0.03], y: [0, 0, -1], z: [0.3, -0.954, 0] },
  rifle: { pos: [-0.06, -0.14, 0.03], y: [0, 0, -1], z: [0.4, 0.917, 0] },
};

/** Actions that set the jaw and lower the brows. */
const EFFORT = /^(sword|spear|xbow|rifle|bow|hit|stagger|hammer)/;
/** Locomotion that hangs the body from the hands. */
const HANGING = new Set(['zipline', 'ladder', 'climb', 'grapple']);
/** Moves that turn the whole torso through the lens: in first person the torso holds still for them (fpview.ts `fpSteady`). */
const FP_STEADY = /^(swordSkill|spearSpin|spearSkill)/;

/** The rig plus a couple of look-dev extras (triangle stats, animation state). */
export type HumanoidDevRig = HumanoidRig & {
  stats: { meshes: number; tris: number };
  anim: AnimState;
  /** The low-detail surface in its current pose as plain geometry in root space: what a far, unskinned stand-in is made of. */
  bake(): THREE.BufferGeometry;
  /** first person, for measuring: give `mats` an array and it receives the eye camera's bone matrices; `armsN` is the arms' index count */
  fpDev: { mats: Float32Array | null; armsN: number; arm: { fore: number; hand: number }; mesh: THREE.SkinnedMesh | null };
};

const _m4 = new THREE.Matrix4(), _nv = new THREE.Vector3(), _nw = new THREE.Vector3();
/** how deep the shade under each brimmed hat is */
const BRIM_SHADE: Record<string, number> = { hardhat: 0.9, strawhat: 1, felt: 0.85, cap: 0.6 };
export function makeHumanoid(look: HumanLook): HumanoidDevRig {
  const fit = fitLook(look);
  // townsfolk throw their shadow from the far body; the hero's geometry is re-indexed for first person below, so it keeps one level
  const inst = instantiate(fit.model, fit.palette, fit.hide, 2.4, { skinRow: fit.skinRow, shadowDist: Infinity, shadowLow: look.kind !== 'hero', lodDist: fit.lodDist });
  // The shader finds the face's regions and a brim's shade from the model's rest pose, so the head joint is
  // measured in that pose, before the fit moves it. Measured after, it was 2 cm high on every resident: the
  // lips' red and gloss lay on the skin under the nose, the sockets' shade on the brows, the shade under the
  // lower lip on the lip itself.
  inst.root.updateMatrixWorld(true);
  const restNeck = inst.bones.head ? inst.bones.head.getWorldPosition(_nv).y : 0;
  applyFit(inst, fit);
  const mat = inst.material;
  mat.rim.value.set(0.72, 0.69, 0.59, 0.075);
  // a brimmed hat shades the brow: the brim sits 0.21 above the head joint in the rest pose
  const brim = fit.lead === 'ilse' ? 0 : BRIM_SHADE[look.hat ?? 'none'];
  if (inst.bones.head) {
    const neck = restNeck;
    mat.headY.value = neck + 0.15;                     // the head's centre: the face's regions are measured from it
    if (brim) mat.brim.value.set(neck + 0.21, brim);
  }
  const H = look.height ?? 1;
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(H);
  root.add(body);
  body.add(inst.root);
  const B = inst.bones;
  let tris = inst.tris, meshes = 1;
  const lenses = B.opt_glasses && !fit.hide('opt_glasses') ? spectacleLenses(mat) : null;
  if (lenses) {
    B.opt_glasses.add(lenses);
    tris += lenses.geometry.index!.count / 3;
    meshes++;
  }

  const hips = B.hips, spine = B.spine, chest = B.chest, head = B.head;
  const side = <T>(f: (s: 'L' | 'R') => T): [T, T] => [f('L'), f('R')];
  const armU = side((s) => B[`armU_${s}`]), armF = side((s) => B[`armF_${s}`]), hand = side((s) => B[`hand_${s}`]);
  const thigh = side((s) => B[`thigh_${s}`]), shin = side((s) => B[`shin_${s}`]), foot = side((s) => B[`foot_${s}`]);
  const coatTail = side((s) => B[`coatTail_${s}`]);
  const fingA = side((s) => B[`fingA_${s}`]), fingB = side((s) => B[`fingB_${s}`]), fingC = side((s) => B[`fingC_${s}`]), thumb = side((s) => B[`thumb_${s}`]);
  const eye = side((s) => B[`eye_${s}`]), lid = side((s) => B[`lid_${s}`]), lidLo = side((s) => B[`lidLo_${s}`]), brow = side((s) => B[`brow_${s}`]);
  // Blend the hair normals toward the scalp, keeping the bend in the field crop.
  // The lids share geometry with the orbit and use its authored normals throughout a blink.
  {
    const geo = inst.mesh.geometry, nor = geo.getAttribute('normal') as THREE.BufferAttribute & { headDone?: boolean };
    const sk = inst.mesh.skeleton, slot = geo.getAttribute('aSlot');
    if (!nor.headDone && B.head && lid[0] && lidLo[0] && slot) {
      nor.headDone = true;
      const pos = geo.getAttribute('position'), si = geo.getAttribute('skinIndex');
      const at = (b: THREE.Bone) => new THREE.Vector3().setFromMatrixPosition(_m4.copy(sk.boneInverses[sk.bones.indexOf(b)]).invert());
      const head = at(B.head), ey = at(lid[0]), c = new THREE.Vector3(head.x, ey.y - 0.012, head.z + (ey.z - head.z) * 0.1);
      const brows = new Set([brow[0], brow[1]].map((b) => sk.bones.indexOf(b)));
      const HAIR = SLOTS.indexOf('hair');
      // The field crop's cards already follow the scalp. Keep the highlights
      // on their individual bends as the head turns in sunlight.
      const fittedHair = new Set([B.opt_hairCurly, B.opt_hairLong, B.opt_hairLongLower].filter(Boolean).map(bone => sk.bones.indexOf(bone)));
      const cropBlend = fit.model === 'rook' ? .12 : .72;
      for (let v = 0; v < pos.count; v++) {
        const sl = Math.floor((slot.getX(v) + 0.5) % 32), b = si.getX(v);
        if (sl !== HAIR || brows.has(b) || pos.getY(v) <= c.y - 0.2) continue;
        _nv.set(pos.getX(v) - c.x, pos.getY(v) - c.y, pos.getZ(v) - c.z).normalize();
        const hairBlend = fittedHair.has(b) ? .27 : cropBlend;
        _nv.multiplyScalar(hairBlend).add(_nw.set(nor.getX(v), nor.getY(v), nor.getZ(v)).multiplyScalar(1 - hairBlend)).normalize();
        nor.setXYZ(v, _nv.x, _nv.y, _nv.z);
      }
      nor.needsUpdate = true;
    }
  }
  const jaw = B.jaw, corner = side((s) => B[`corner_${s}`]);
  // (the front of the cheek under each eye, on the residents' model: it rises with a smile, art/people/head.py)
  const cheekB = B.cheek, cheekAt = cheekB ? cheekB.position.clone() : null;
  const halfEyeSpacing = Math.abs(eye[L].position.x-eye[R].position.x) * .5 * fit.headScale * H;
  let vergence = 0, gazeYaw = 0, headAim = 0, headAimOn = false;
  const browY = brow[0].position.y + fit.face.browY, cornerAt = corner[0].position.clone();
  // one brow rides a little higher than the other, the same way every time this person is built
  const browSkew = fit.model === 'rook' ? .021 : (((Math.round((fit.face.jawW + fit.face.nose * 3.7 + fit.face.mouthW * 7.3) * 9973) % 200) / 100) - 1) * 0.045;
  for (let s = 0; s < 2; s++) {
    const k = s === L ? 1 : -1;
    brow[s].scale.set(1, fit.face.browThick, 1);
    for (const b of [eye[s], lid[s], lidLo[s]]) b.scale.setScalar(fit.face.eye);
    // the tilt of the eye's opening is the lids', turned about the line of sight
    lid[s].rotation.z = lidLo[s].rotation.z = k * fit.face.eyeTilt;
  }
  const grip = side((s) => {
    const g = new THREE.Object3D(), h = B[`hand_${s}`];
    g.position.set(0, 0, .06);
    // A smaller palm moves the socket in, but a held tool keeps its scale.
    g.scale.set(1/h.scale.x, 1/h.scale.y, 1/h.scale.z);
    h.add(g);
    return g;
  });
  const shX = fit.shoulderX, hipX = fit.hipX;
  const stance = look.kind === 'hero' ? new GroundedFeet() : null;
  let pelvisDrop = 0;

  const headSock = new THREE.Object3D(); headSock.position.set(0, fit.headY, 0); head.add(headSock);
  const back = new THREE.Object3D(); back.position.set(0, 0.04, -fit.backDepth); chest.add(back);
  const backMount = new THREE.Object3D(); back.add(backMount);

  // Cloth shares the figure's bounced light. Keep its grazing edge subdued.
  const clothMat = fit.ribbons.length ? new WorldMaterial({rim:true}) : null;
  if (clothMat) clothMat.rim.value.w = .012;
  if (clothMat && fit.ribbons.some(r => r.gathered)) {
    clothMat.map = neckclothPattern();
    clothMat.alphaTest = .48;
  }
  const ribbons = fit.ribbons.map((spec) => { const r = new Ribbon(spec, clothMat!); r.mesh.castShadow = !!spec.gathered; body.add(r.mesh); meshes++; tris += r.mesh.geometry.index!.count / 3; return r; });

  // ---- first person: the eye camera skips the head's triangles (moved to the end of a private index) and the cloth
  let fpFn: ((cam: THREE.Camera) => FpDraw) | null = null;
  let fpMesh: THREE.SkinnedMesh | null = null;
  /** the zipline's trolley handle, part of the first-person arms: between the fists on the wire, folded to nothing otherwise */
  let zipBar: THREE.Bone | null = null;
  let fpHeld: THREE.Object3D | null = null, fpDrawT = 9;
  /** a swap in progress (FP_SWAP): the weapon to come, and how long the one going has been on its way */
  let fpNext: WeaponModel | null | undefined, fpOutT = 0;
  const fpOutS = { model: null as unknown as WeaponModel, k: 0 };
  let fpGeo: THREE.BufferGeometry | null = null, fpBody = 0, fpArmsN = 0;
  const buildFp = () => {
    const src = inst.mesh.geometry, ix = src.index!, si = src.getAttribute('skinIndex'), sw = src.getAttribute('skinWeight');
    const hidden = inst.mesh.skeleton.bones.map((b) => FP_HIDE(b, head));
    const onHead = (v: number) => { let w = 0; for (let j = 0; j < 4; j++) if (hidden[si.getComponent(v, j)]) w += sw.getComponent(v, j); return w >= 0.5; };
    // the arms come first, so a move that hides the body can still draw them alone
    const armBone = inst.mesh.skeleton.bones.map((b) => FP_HIDE(b, armU[L]) || FP_HIDE(b, armU[R]));
    const onArm = (v: number) => { let w = 0; for (let j = 0; j < 4; j++) if (armBone[si.getComponent(v, j)]) w += sw.getComponent(v, j); return w >= 0.5; };
    // the neckline: what the torso carries round the neck (scarf, collar, the neck's root, the yoke's top edge) sits
    // a hand's breadth under the lens and rides up into it whenever the chest pitches forward (a jump's crouch,
    // a swing, a stagger), so the eye camera never draws it (FP_NECKLINE)
    const pos = src.getAttribute('position');
    const onNeck = (v: number) => {
      const y = pos.getY(v), x = Math.abs(pos.getX(v));
      return onArm(v) ? y > FP_NECKLINE.arm : y > FP_NECKLINE.y || (y > FP_NECKLINE.yIn && x < FP_NECKLINE.x);
    };
    const limbs: number[] = [], front: number[] = [], neck: number[] = [], back: number[] = [];
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
      (onHead(a) || onHead(b) || onHead(c) ? back : onNeck(a) || onNeck(b) || onNeck(c) ? neck : onArm(a) && onArm(b) && onArm(c) ? limbs : front).push(a, b, c);
    }
    const geo = new THREE.BufferGeometry();
    for (const k in src.attributes) geo.setAttribute(k, src.attributes[k]);
    // with a pair of first-person arms the eye draws none of the body's own, so they go behind the front
    const n = src.getAttribute('position').count, all = fpMesh ? front.concat(limbs, neck, back) : limbs.concat(front, neck, back);
    geo.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(all) : new Uint16Array(all), 1));
    geo.boundingSphere = src.boundingSphere ? src.boundingSphere.clone() : null;
    geo.boundingBox = src.boundingBox ? src.boundingBox.clone() : null;
    fpGeo = geo; fpArmsN = fpMesh ? 0 : limbs.length; fpBody = fpMesh ? front.length : limbs.length + front.length; fpDev.armsN = fpArmsN;
  };
  const fpAsk = (cam: THREE.Camera): FpDraw => (fpFn ? fpFn(cam) : 'full');
  const fpMats: WorldMaterial[] = [];
  eyeCull(inst.mesh, (cam, geo) => {
    if (!fpFn || !fpGeo) return Infinity;
    // the private index takes over from the next frame (the draw list for this one is already made)
    if (inst.mesh.geometry !== fpGeo) inst.mesh.geometry = fpGeo;
    const d = fpFn(cam);
    return d === 'full' ? Infinity : geo !== fpGeo ? 0 : d === 'body' ? fpBody : d === 'arms' ? fpArmsN : 0;
  }, (cam) => fpAsk(cam) !== 'full');
  const cullWeapon = (o: THREE.Object3D) => o.traverse((m) => {
    if (!(m as THREE.Mesh).isMesh || m.userData.fpCull) return;
    m.userData.fpCull = true;
    // in the hand it is drawn; slung on the back it would lie across the bottom of the view
    eyeCull(m as THREE.Mesh, (cam) => { const d = fpAsk(cam); return d === 'none' || d === 'arms' || (d === 'body' && weapon?.object.parent === backMount) ? 0 : Infinity; }, (cam) => fpAsk(cam) !== 'full');
  });
  for (const r of ribbons) eyeCull(r.mesh, (cam) => (fpAsk(cam) === 'full' ? Infinity : 0));
  // ---- first person: the eye camera sees slimmer forearms and smaller gloves (FP_ARM). Only its own draw
  // gets the changed bone matrices: they are written after the shadow pass (which calls no hooks) and put
  // back after the draw, so the shadow and any other view keep Rook's arms as built. The hand shrinks about
  // the grip, so it stays closed round the weapon, and the forearm thins about its own axis, so the wrist
  // and the elbow still meet.
  let fpArmK = 0;
  const skel = inst.mesh.skeleton, boneI = (b: THREE.Object3D) => skel.bones.indexOf(b as THREE.Bone);
  const foreI = armF.map(boneI);
  const handI = hand.map((h) => { const out: number[] = []; h.traverse((o) => { const i = boneI(o); if (i >= 0) out.push(i); }); return out; });
  const fpDev = { mats: null as Float32Array | null, armsN: 0, arm: FP_ARM as { fore: number; hand: number }, mesh: null as THREE.SkinnedMesh | null };
  let fpSaved: Float32Array | null = null, fpTouched = false;
  const _mA = new THREE.Matrix4(), _mB = new THREE.Matrix4(), _gp = new THREE.Vector3();
  {
    const before = inst.mesh.onBeforeRender, after = inst.mesh.onAfterRender;
    inst.mesh.onBeforeRender = function (r, s, cam, geo, mat, grp) {
      before.call(this, r, s, cam, geo, mat, grp);
      const bm = skel.boneMatrices;
      if (!bm || fpMesh || fpArmK < 0.01 || fpAsk(cam) === 'full') return;
      if (!fpSaved || fpSaved.length !== bm.length) fpSaved = new Float32Array(bm.length);
      fpSaved.set(bm); fpTouched = true;
      const A = fpDev.arm, thin = 1 + (A.fore - 1) * fpArmK, small = 1 + (A.hand - 1) * fpArmK;
      for (let s = 0; s < 2; s++) {
        const i = foreI[s];
        if (i >= 0) _mA.multiplyMatrices(skel.bones[i].matrixWorld, _mB.makeScale(thin, 1, thin)).multiply(skel.boneInverses[i]).toArray(bm, i * 16);
        grip[s].getWorldPosition(_gp);
        _mB.makeTranslation(-_gp.x, -_gp.y, -_gp.z).premultiply(_mA.makeScale(small, small, small)).premultiply(_mA.makeTranslation(_gp.x, _gp.y, _gp.z));
        for (const j of handI[s]) _mA.multiplyMatrices(_mB, skel.bones[j].matrixWorld).multiply(skel.boneInverses[j]).toArray(bm, j * 16);
      }
      if (skel.boneTexture) skel.boneTexture.needsUpdate = true;
      if (fpDev.mats) fpDev.mats.set(bm);
    };
    inst.mesh.onAfterRender = function (r, s, cam, geo, mat, grp) {
      after.call(this, r, s, cam, geo, mat, grp);
      if (!fpTouched || !fpSaved || !skel.boneMatrices) return;
      skel.boneMatrices.set(fpSaved); fpTouched = false;
      if (skel.boneTexture) skel.boneTexture.needsUpdate = true;
    };
  }
  // ---- first person: the hero's own pair of arms for the lens (art/people/fparms.py), bound to this body's
  // bones, so whatever poses his arms poses them. The eye camera draws them in place of the body's arms; no
  // other camera does, and no shadow pass. Their gloves are brought down about the grip (FP_GLOVE) in their
  // own skeleton's matrices, so the fingers stay closed round what they hold and the body's are untouched.
  if (look.kind === 'hero' && hasModel('fparms')) {
    const fa = instantiate('fparms', fit.palette, undefined, 2.4, { shadowDist: Infinity, lodDist: Infinity });
    const src = fa.mesh.skeleton;
    const bones: THREE.Bone[] = [], inv: THREE.Matrix4[] = [];
    src.bones.forEach((b, i) => {
      let mine = B[b.name];
      if (!mine) {
        // a bone only these arms have (the index finger's chain): hung on this body's bone of the same parent
        mine = new THREE.Bone(); mine.name = b.name; mine.position.copy(b.position); mine.quaternion.copy(b.quaternion);
        B[b.parent!.name].add(mine);
        B[b.name] = mine;
      }
      bones.push(mine);
      const j = skel.bones.indexOf(mine);
      inv.push((j >= 0 ? skel.boneInverses[j] : src.boneInverses[i]).clone());
    });
    const fskel = new THREE.Skeleton(bones, inv);
    const fm = new THREE.SkinnedMesh(fa.mesh.geometry, fa.material);
    fm.name = 'fparms';
    fm.position.copy(inst.mesh.position); fm.quaternion.copy(inst.mesh.quaternion); fm.scale.copy(inst.mesh.scale);
    inst.mesh.parent!.add(fm);
    fm.bind(fskel, inst.mesh.bindMatrix);
    fm.frustumCulled = false; fm.castShadow = false; fm.receiveShadow = true; fm.visible = false;
    fa.material.rim.value.w = 0.075;
    const foreJ = [armF[L], armF[R], armU[L], armU[R]].map((b) => bones.indexOf(b));
    const gloveI = hand.map((h) => { const out: number[] = []; h.traverse((o) => { const i = bones.indexOf(o as THREE.Bone); if (i >= 0) out.push(i); }); return out; });
    const base = fskel.update.bind(fskel);
    fskel.update = () => {
      base();
      const bm = fskel.boneMatrices, small = fpDev.arm.hand, thin = fpDev.arm.fore;
      if (!bm) return;
      if (thin !== 1) for (const i of foreJ) if (i >= 0) _mA.multiplyMatrices(bones[i].matrixWorld, _mB.makeScale(thin, 1, thin)).multiply(inv[i]).toArray(bm, i * 16);
      for (let s = 0; s < 2; s++) {
        grip[s].getWorldPosition(_gp);
        _mB.makeTranslation(-_gp.x, -_gp.y, -_gp.z).premultiply(_mA.makeScale(small, small, small)).premultiply(_mA.makeTranslation(_gp.x, _gp.y, _gp.z));
        for (const j of gloveI[s]) _mA.multiplyMatrices(_mB, bones[j].matrixWorld).multiply(inv[j]).toArray(bm, j * 16);
      }
      if (fskel.boneTexture) fskel.boneTexture.needsUpdate = true;
    };
    eyeCull(fm, (cam) => { const d = fpAsk(cam); return d === 'body' || d === 'arms' ? Infinity : 0; }, () => true);
    fpMesh = fm; fpDev.mesh = fm; fpDev.arm = { fore: FP_FORE, hand: FP_GLOVE };
    zipBar = B.zipbar ?? null;
    if (zipBar) zipBar.scale.setScalar(0);
    fpMats.push(fa.material);
    meshes++;
  }
  const eyeRest = (() => {
    root.updateWorldMatrix(true, true);
    _a.setFromMatrixPosition(eye[0].matrixWorld).add(_b.setFromMatrixPosition(eye[1].matrixWorld)).multiplyScalar(0.5);
    return { y: _a.y, z: _a.z };
  })();

  // ---- adventurers: the weapon is part of the model, on a bone that goes where a weapon of its own would be
  // held (so one draw is body, kit and weapon); capes hang on chains of bones that trail and settle
  const wpnBone = fit.weaponBone ? B[fit.weaponBone] ?? null : null;
  if (wpnBone) wpnBone.matrixAutoUpdate = false;
  const sway = (fit.sway ?? []).map((names) => names.map((n) => B[n]).filter(Boolean)).filter((c) => c.length > 0);
  let swayA = 0, swayV = 0, swayZ = 0;

  let shadowOn = true, detailOn = true;
  {
    // gfx/models.ts decides the shadow by distance as the main pass draws the mesh; a rig told to throw none overrides it
    const before = inst.mesh.onBeforeRender;
    inst.mesh.onBeforeRender = function (r, sc, cam, geo, mt, grp) { before.call(this, r, sc, cam, geo, mt, grp);
      if (!shadowOn) inst.mesh.castShadow = false;
      // ...and one told to keep to its far form does, however near (a crowd gives the near form to one body at a time)
      if (!detailOn && !fpFn) { const g = inst.low(); if (inst.mesh.geometry !== g) inst.mesh.geometry = g; }
    };
  }

  let fpLift = 0;
  const arms = new FpArms();
  const st = new AnimState();
  st.lead = fit.lead;
  const bearing = fit.lead && BEARING[fit.lead];
  const digit = (prefix: string) => side(s => B[prefix+'A_'+s] ?
    [B[prefix+'A_'+s], B[prefix+'B_'+s], B[prefix+'C_'+s]] : null);
  const idx = digit('idx'), little = digit('little');
  const upperLip = B.upperLip, lowerLip = B.lowerLip;
  const mantle = fit.lead === 'odell' ? B.opt_mantle : undefined;
  const mantleRest = mantle?.scale.clone();
  const sleeveLift = (s: number) => THREE.MathUtils.smoothstep(
    _a.copy(armF[s].position).applyQuaternion(armU[s].quaternion).z, .05, .22);
  const upperRest = upperLip?.position.clone(), lowerRest = lowerLip?.position.clone();
  let accent = 0, rounding = 0, gazePitch = 0, stress = 0;
  const indexCurl = [.4,.4], pinkyCurl = [.5,.5];
  let weapon: WeaponModel | null = null;
  let time = 0;
  const shoulder = [new THREE.Vector3(shX, SK.shY, 0), new THREE.Vector3(-shX, SK.shY, 0)];
  const sleeves = fit.model === 'odell' ? side((sideName) => {
    const upper = B['coatU_' + sideName], fore = B['coatF_' + sideName];
    const clavicle = B['coatCl_' + sideName];
    if (!upper || !fore || !clavicle) return null;
    const angle = Math.atan2(fore.position.x, SK.upper - fore.position.y);
    fore.position.set(0, 0, 0);
    return { upper, fore, clavicle, rest: new THREE.Quaternion().setFromAxisAngle(_a.set(0, 0, 1), -angle) };
  }) : null;
  const shRest = [armU[L].position.clone(), armU[R].position.clone()], _sh = new THREE.Vector3(), _eye = new THREE.Vector3();
  const nodes = new GunNodes();
  let steadyK = 0;
  // face and hands
  let blinkIn = 1.5 + Math.random() * 3, blink = 0;
  const curl = [0, 0];
  const _q0 = new THREE.Quaternion();
  const thumbFist = [1, -1].map((k) => new THREE.Quaternion().setFromUnitVectors(_a.set(-k * 0.523, 0.409, 0.748).normalize(), _b.set(-k * 0.72, -0.3, 0.62).normalize()));
  const thumbGrip = [1, -1].map((k) => new THREE.Quaternion().setFromUnitVectors(_a.set(-k * 0.523, 0.409, 0.748).normalize(), _b.set(-k * .82, -.34, .46).normalize()));
  let effort = 0, talk = 0, mouth = 0, attend = 0, glance = 0, glanceIn = 2 + Math.random() * 4;
  const phase = Math.random() * 10;

  /** Put a weapon model on this body: slung on its back mount until the pose draws it. */
  const attach = (model: WeaponModel | null) => {
    if (weapon && weapon !== model) weapon.object.removeFromParent();
    weapon = model;
    if (model && fpFn) cullWeapon(model.object);
    readNodes(model, nodes);
    if (model && model.kind !== 'none') {
      const bm = BACK_MOUNT[model.kind];
      backMount.position.set(bm.pos[0], bm.pos[1], bm.pos[2]);
      basisYZ(backMount.quaternion, _a.set(bm.y[0], bm.y[1], bm.y[2]), _b.set(bm.z[0], bm.z[1], bm.z[2]));
      model.object.position.set(0, 0, 0); model.object.quaternion.identity();
      backMount.add(model.object);
    }
  };
  const workshopFittings = Object.values(B).flatMap(bone => {
    const match = /^opt_(plate|servo)([1-5])_/.exec(bone.name);
    if (!match) return [];
    bone.scale.setScalar(0);
    return [{ bone, plate: match[1] === 'plate', tier: Number(match[2]) }];
  });
  const dampers = side(name => {
    const rod = B['servoRod_' + name], sleeve = B['servoSleeve_' + name];
    return rod && sleeve ? { rod, sleeve } : null;
  });
  let plateTier = 0, bootTier = 0;
  const rig: HumanoidDevRig = {
    root,
    sockets: { handR: grip[R], handL: grip[L], back, head: headSock, chest, hips },
    materials: clothMat ? [mat, clothMat, ...fpMats] : [mat, ...fpMats],
    weapon: null,
    setWorkshopArmor(plates, boots) {
      if (plates === plateTier && boots === bootTier) return;
      plateTier = plates;
      bootTier = boots;
      for (const fitting of workshopFittings) {
        fitting.bone.scale.setScalar(fitting.tier <= (fitting.plate ? plates : boots) ? 1 : 0);
      }
    },
    setShadow(on) { shadowOn = on; if (!on) inst.mesh.castShadow = false; },
    setDetail(on) { detailOn = on; if (lenses) lenses.visible = on; },
    stats: { meshes, tris },
    anim: st,
    eyeRest,
    fpDev,
    eyes(out) {
      eye[0].updateWorldMatrix(true, false); eye[1].updateWorldMatrix(false, false);
      return out.setFromMatrixPosition(eye[0].matrixWorld).add(_b.setFromMatrixPosition(eye[1].matrixWorld)).multiplyScalar(0.5);
    },
    setFirstPerson(fn) {
      fpFn = fn;
      if (fn && !fpGeo) buildFp();
      if (fn && fpGeo) inst.mesh.geometry = fpGeo;
      if (fn && weapon) cullWeapon(weapon.object);
    },
    setWeapon(model) {
      // first person: the weapon in the hand is seen leaving it before the next one arrives (FP_SWAP)
      const p = weapon?.object.parent;
      if (fpFn && fpArmK > 0.9 && weapon && model && weapon !== model && weapon.kind !== 'none' && (p === grip[L] || p === grip[R])) {
        if (fpNext === undefined) fpOutT = 0;
        fpNext = model;
        return;
      }
      // back to the one that was on its way out: it comes up again from where it had got to
      if (fpNext !== undefined && weapon === model) fpDrawT = FP_DRAW * (1 - Math.min(1, fpOutS.k));
      fpNext = undefined; rig.fpOut = null;
      attach(model);
    },
    update(dt, pose: RecitalPose) {
      time += dt;
      // ---- first person: a weapon on its way out of the hand (FP_SWAP). Until it is under the picture the pose is
      // the one that holds it (its kind, drawn), whatever the fight has already moved on to
      const pw = pose.weapon, pd = pose.drawn;
      let out = false;
      {
        const fp0 = pose.fp ?? 0, loc = pose.locomotion, held = weapon && (weapon.object.parent === grip[L] || weapon.object.parent === grip[R]);
        const can = !!fpFn && fp0 > 0.9 && !!held && !pose.action && (loc === 'ground' || loc === 'air');
        if (fpNext !== undefined) {
          const dur = pose.fpCalm ? FP_SWAP.calm : FP_SWAP.down;
          fpOutT += dt;
          if (!can || fpOutT >= dur) {
            const n = fpNext;
            fpNext = undefined; rig.fpOut = null;
            attach(n);
          } else {
            out = true;
            pose.weapon = weapon!.kind; pose.drawn = true;
            fpOutS.model = weapon!; fpOutS.k = fpOutT / dur; rig.fpOut = fpOutS;
          }
        }
      }
      const ud = root.parent?.userData;
      st.rideSync = pose.locomotion === 'ride' && ud && typeof ud.gaitPhase === 'number' ? ud.gaitPhase : -1;
      st.ridePitch = pose.locomotion === 'ride' && ud && typeof ud.pitch === 'number' ? ud.pitch : 0;
      const P = evaluate(pose, st, dt);
      // Keep Tally's count above the ledger. Bring Odell's open palm inside
      // the portrait frame without pulling the elbow across his waistcoat.
      const cue = pose.action === 'talk' ? pose.recital : undefined;
      if (!cue && pose.action === 'talk' && pose.talkK !== undefined && pose.eyeAt) {
        const k = pose.talkK;
        if (fit.lead === 'tally') {
          P.handPos[L].y += .105 * k;
          // Stop the pointing finger at the palm, short of the wrist.
          P.handPos[R].x -= .024 * k;
          P.handPos[R].y += .145 * k;
        } else if (fit.lead === 'odell') {
          P.handPos[R].x += .12 * k;
          P.handPos[R].y += .126 * k;
        }
      }
      const fp = pose.fp ?? 0;
      fpArmK = fp;
      if (fpMesh) fpMesh.visible = fp > 0 && !!fpFn;
      // the shooter stance's named hold over the arms (shootpose.ts); the eyes have their own (fpHold)
      if ((pose.shoot || pose.action === 'bowDraw') && fp < 1) shootPose(P, pose, nodes, pose.shootK ?? 1);
      // first person: a spin or the leap keeps the torso square to the lens
      steadyK = damp1(steadyK, fp > 0 && FP_STEADY.test(pose.action ?? '') ? 0.85 * fp : 0, dt * 10);
      if (steadyK > 0.002) fpSteady(P, steadyK);
      // first person: the eyes sit above a blade swung at chest height, so a drawn melee weapon and the
      // hands on it are re-framed for the eye (fpview.ts); a swing that draws the weapon is re-framed from its
      // first frame (eased in, its wind-up was the third-person hand behind the lens: light 1 had no weapon)
      const fpWant = (pose.fp ?? 0) * (pose.drawn && (pose.weapon === 'sword' || pose.weapon === 'spear') && pose.locomotion !== 'dead' ? 1 : 0);
      fpLift = damp1(fpLift, fpWant, dt * (pose.action && pose.drawn ? 60 : 8));
      // a melee weapon that has just come to the hand without a swing (a swap) is brought up from under the picture:
      // re-framed from its first frame (eased in, that frame was the third-person hand and a blade across the lens)
      const held = weapon && pose.drawn && pose.weapon !== 'none' && pose.locomotion !== 'dead' ? weapon.object : null;
      if (held !== fpHeld) { fpHeld = held; fpDrawT = held && !pose.action ? 0 : 9; if (held && fp > 0.9) fpLift = fpWant; }
      fpDrawT += dt;
      const sc = body.scale.y || 1;
      // how far under the picture the weapon is: on its way out (FP_SWAP), or still coming up (FP_DRAW)
      const ou = out ? fpOutS.k : 0, du = Math.min(1, fpDrawT / FP_DRAW);
      const low = out ? ou * ou : fpDrawT < FP_DRAW ? (1 - du) * (1 - du) : 0;
      fpPresent(P, pose, fpLift < 0.002 ? 0 : fpLift, eyeRest.y / sc, eyeRest.z / sc, arms, sc, dt, low);
      // first person with a ranged weapon: the weapon is on the view (systems/viewmodel.ts) and the hands go to it
      if (pose.fpHold) fpHold(arms, pose.fpHold, pose.shoot === 'bowReload' ? pose.shootT : undefined);
      // ...and whichever it is, the shoulders sit under and outside the lens
      fpShoulders(P, pose, arms.presentK, pose.fpHold ? pose.fpHold.k * fp : 0, arms, sc);
      // first person: the arms of a roll, a knockdown, a death and a ride are posed to the lens
      fpMove(P, pose, dt, pose.fpEye ? _eye.copy(pose.fpEye).divideScalar(sc) : null, pose.fpDir ?? null, arms);
      hips.position.copy(P.hipsPos); hips.quaternion.copy(P.hipsQ);
      if (stance) {
        stance.update(body,P,pose,dt,st.phase);
        // Allow for the horizontal reach too, especially on a switchback.
        if (pose.floorAt && pose.locomotion === 'ground') {
          let drop = 0;
          for (let s=0;s<2;s++) {
            const support = 1-THREE.MathUtils.smoothstep(P.footPos[s].y-SK.ankle,.012,.12);
            if (!support) continue;
            _a.set((s === L ? 1 : -1)*hipX,-SK.hipDrop,0).applyQuaternion(P.hipsQ).add(hips.position);
            _sole.copy(P.footPos[s]).add(stance.offset[s]);
            const d2 = (_sole.x-_a.x)**2 + (_sole.z-_a.z)**2;
            const reach = Math.sqrt(Math.max(0,((SK.thigh+SK.shin)*.965)**2-d2));
            drop = Math.max(drop,(_a.y-_sole.y-stance.lift[s]-reach)*support);
          }
          // Release the crouch gradually as weight leaves a downhill foot.
          pelvisDrop = Math.max(Math.min(.14,drop),pelvisDrop*Math.exp(-dt*11));
          hips.position.y -= pelvisDrop*(1-fp);
        } else pelvisDrop = 0;
      }
      spine.quaternion.copy(P.spineQ); chest.quaternion.copy(P.chestQ); head.quaternion.copy(P.headQ);
      // spoken to, a head turns most of the way to whoever it is speaking to, whatever the body and the
      // gesture are doing: what is left is for the eyes
      if (pose.eyeAt) {
        head.updateWorldMatrix(true, false);
        _inv.copy(head.matrixWorld).invert();
        _a.set(pose.eyeAt.x, pose.eyeAt.y, pose.eyeAt.z).applyMatrix4(_inv);
        const want = THREE.MathUtils.clamp(Math.atan2(_a.x, _a.z) * (.86 - .28 * attend), -.8, .8);
        headAim = headAimOn ? headAim + (want - headAim) * Math.min(1, dt * 6) : want;
        headAimOn = true;
      } else { headAim *= Math.max(0, 1 - dt * 6); headAimOn = false; }
      if (Math.abs(headAim) > 1e-3) head.quaternion.multiply(_aimQ.setFromAxisAngle(_aimY, headAim));
      // (nobody listens with a level head square to the other: it is cocked a little to one side, a shade off the
      // line between them, and it does not hold still)
      if (attend > 1e-3) head.quaternion.multiply(_aimQ.setFromAxisAngle(_aimZ,
        attend * (.015*Math.sin(time*.7+phase) - (bearing?.cant ?? 0)*.55)));
      for (let s = 0; s < 2; s++) {
        // arm, in chest space
        _sh.copy(shoulder[s]);
        if (arms.free > 0) {
          _sh.lerp(arms.shoulder[s], arms.free);
          // never further from the hand than the arm reaches, or the hand would fall short of its grip
          _a.copy(_sh).sub(arms.handPos[s]);
          const d = _a.length(), reach = (SK.upper + SK.fore) * 0.97;
          if (d > reach) _sh.copy(arms.handPos[s]).addScaledVector(_a, reach / d);
        }
        armU[s].position.copy(shRest[s]).add(_sh).sub(shoulder[s]);
        solve(_sh, arms.handPos[s], arms.elbow[s], SK.upper, SK.fore, _q1, _q2);
        armU[s].quaternion.copy(_q1);
        armF[s].quaternion.copy(_q3.copy(_q1).invert()).multiply(_q2);
        hand[s].quaternion.copy(_q3.copy(_q2).invert()).multiply(arms.handQ[s]);
        const sleeve = sleeves?.[s];
        if (sleeve) {
          // The cuff can turn around the wrist. Carry the sewn armhole by the swing
          // to the elbow, then bend the forearm from that frame without twisting the wool.
          _a.set(0, -1, 0).applyQuaternion(_q1);
          _b.set(0, -1, 0).applyQuaternion(_q2);
          sleeve.clavicle.rotation.z = (s === L ? 1 : -1) * Math.max(0, _a.y + 0.8) * 0.49;
          _q0.setFromUnitVectors(DOWN, _a);
          sleeve.upper.quaternion.copy(_q1).invert().multiply(_q0).multiply(sleeve.rest);
          _q3.setFromUnitVectors(_a, _b).multiply(_q0);
          sleeve.fore.quaternion.copy(_q2).invert().multiply(_q3).multiply(sleeve.rest);
        }
        // leg, in root space
        _a.set((s === L ? 1 : -1) * hipX, -SK.hipDrop, 0).applyQuaternion(P.hipsQ).add(hips.position);
        thigh[s].position.copy(_a);
        _sole.copy(P.footPos[s]);
        if (stance) { _sole.add(stance.offset[s]); _sole.y+=stance.lift[s]; }
        solve(_a, _sole, P.knee[s], SK.thigh, SK.shin, _q1, _q2);
        thigh[s].quaternion.copy(_q1);
        const tail = coatTail[s];
        if (tail) {
          // Each back pleat releases below the seat. The thigh moving backwards
          // pushes it immediately. When the knee comes forward the wool trails.
          const free = pose.locomotion === 'ground' || pose.locomotion === 'air';
          _a.copy(DOWN).applyQuaternion(_q1);
          const kneeForward = Math.max(0, Math.atan2(_a.z, -_a.y));
          const drag = Math.max(0, pose.moveZ) * Math.min(pose.speed * .035, .32);
          const lift = free ? Math.min(.64, kneeForward * .62 + drag) : 0;
          tail.rotation.x = THREE.MathUtils.damp(tail.rotation.x, lift, lift > tail.rotation.x ? 14 : 6, dt);
          tail.rotation.z = THREE.MathUtils.damp(tail.rotation.z, free ? pose.lean * .075 : 0, 7, dt);
        }
        shin[s].quaternion.copy(_q3.copy(_q1).invert()).multiply(_q2);
        foot[s].quaternion.copy(_q3.copy(_q2).invert());
        if (stance) foot[s].quaternion.multiply(stance.tilt[s]);
        foot[s].quaternion.multiply(P.footQ[s]);
        const damper = dampers[s];
        if (bootTier >= 3 && damper) {
          // In shin space, both eyes pivot along the line from heel to calf.
          _a.copy(damper.rod.position).applyQuaternion(foot[s].quaternion).add(foot[s].position);
          _b.copy(damper.sleeve.position).sub(_a);
          const span = _b.length();
          _b.normalize();
          damper.sleeve.quaternion.setFromUnitVectors(UP, _b);
          _b.applyQuaternion(_q3.copy(foot[s].quaternion).invert());
          damper.rod.quaternion.setFromUnitVectors(UP, _b);
          // The rest rod is 105 mm; its tip stays 4 mm inside the 86 mm sleeve.
          damper.rod.scale.y = Math.max(0.004, span - 0.082) / 0.105;
        }
      }
      // on the wire, the trolley's handle lies through both fists (first-person arms only)
      if (zipBar) {
        const on = fp > 0.5 && pose.locomotion === 'zipline' && arms.moveK > 0.3;
        if (on) {
          const par = zipBar.parent!;
          grip[L].getWorldPosition(_a); grip[R].getWorldPosition(_b);
          _inv.copy(par.matrixWorld).invert();
          _a.applyMatrix4(_inv); _b.applyMatrix4(_inv);
          zipBar.position.copy(_a).add(_b).multiplyScalar(0.5);
          _side.copy(_a).sub(_b).normalize();
          _back.set(0, 1, 0).addScaledVector(_side, -_side.y).normalize();
          zipBar.quaternion.setFromRotationMatrix(_inv.makeBasis(_side, _back, _c0.crossVectors(_side, _back)));
          zipBar.scale.setScalar(1);
        } else if (zipBar.scale.x !== 0) zipBar.scale.setScalar(0);
      }
      // weapon placement
      const inHand = !!weapon && pose.drawn && pose.weapon !== 'none' && pose.locomotion !== 'dead';
      if (weapon) {
        const parent = inHand ? (weapon.kind === 'bow' ? grip[L] : grip[R]) : backMount;
        if (weapon.object.parent !== parent) { parent.add(weapon.object); weapon.object.position.set(0, 0, 0); weapon.object.quaternion.identity(); }
        weapon.setDraw?.(inHand ? P.draw : 0);
        if (weapon.setArrow) {
          const reload = pose.shoot === 'bowReload' ? pose.shootT ?? 0 : undefined;
          const ready = inHand && (reload !== undefined ? reload >= .92 :
            pose.action !== 'bowRelease' && (!!pose.shoot || pose.action === 'bowDraw' || !!pose.fpHold));
          weapon.setArrow(ready, inHand ? reload : undefined, fp > .5 ? undefined : grip[R]);
        }
        // a thrown spear leaves the hand at the release (combat fires the javelin at 0.42) and is back for the recovery
        const thrown = pose.action === 'spearThrow' && pose.actionT > 0.42 && pose.actionT < 0.9;
        if (weapon.object.visible === thrown) weapon.object.visible = !thrown;
        if (wpnBone?.parent) {
          weapon.object.updateWorldMatrix(true, false);
          wpnBone.matrix.copy(_inv.copy(wpnBone.parent.matrixWorld).invert()).multiply(weapon.object.matrixWorld);
          wpnBone.matrixWorldNeedsUpdate = true;
        }
      }
      // capes: the hem trails with speed, lifts on a fall, and settles with a little life of its own
      if (sway.length) {
        const loco = pose.locomotion;
        const fwd = loco === 'ride' || loco === 'board' ? 0.3 + pose.speed * 0.04 : loco === 'sit' ? 0.3 : pose.speed * 0.075 * Math.max(-0.2, pose.moveZ);
        const want = THREE.MathUtils.clamp(fwd - pose.vy * 0.03 + (pose.action && EFFORT.test(pose.action) ? 0.12 : 0), -0.04, 0.85);
        // a soft spring, so a stop swings the hem forward and back once
        swayV += ((want - swayA) * 38 - swayV * 7.5) * Math.min(dt, 0.05);
        swayA = THREE.MathUtils.clamp(swayA + swayV * Math.min(dt, 0.05), -0.12, 0.95);
        swayZ += (-pose.lean * 0.22 - swayZ) * Math.min(1, dt * 4);
        const flut = 0.014 + Math.min(0.05, pose.speed * 0.006);
        for (let c = 0; c < sway.length; c++) {
          const chain = sway[c];
          for (let i = 0; i < chain.length; i++) {
            const w = i === 0 ? 0.42 : 0.34;
            chain[i].rotation.set(swayA * w + flut * (i + 1) * Math.sin(time * (2.1 + i * 0.7) + phase + i * 1.3 + c), 0, swayZ * 0.5 + flut * 0.6 * Math.sin(time * 1.3 + phase * 2 + i));
          }
        }
      }

      // The reaching sleeve carries the near hem up. Rotate around the
      // binding at the neck and let the leather open across the shoulders.
      if (mantle && mantleRest) {
        const left = sleeveLift(L), right = sleeveLift(R), reach = Math.max(left, right);
        const tilt = .153 * (left - right);
        mantle.rotation.z = tilt;
        mantle.position.set(.26*tilt, .011*reach, .003*reach);
        mantle.scale.set(mantleRest.x+.086*reach, mantleRest.y, mantleRest.z+.113*reach);
      }

      // ---- hands: closed around whatever they hold, loose otherwise
      const act = pose.action ?? '', dead = pose.locomotion === 'dead';
      const hang = HANGING.has(pose.locomotion);
      const two = inHand && weapon!.kind !== 'sword';
      for (let s = 0; s < 2; s++) {
        const holding = grip[s].children.length > 0;
        let want = holding || hang ? 1 : .29 + s*.044 + .044 * Math.sin(time * .7 + s * 2 + phase);
        if (two) want = Math.max(want, 0.85);
        if (pose.locomotion === 'ground' && pose.speed > 4 && !holding) want = 0.85;      // running fists
        if (act === 'cheer' || act === 'carry' || act === 'sweep') want = Math.max(want, 0.9);
        if (!holding) {
          if (act === 'wave' && s === R) want = .035;
          if (act === 'point' && s === R) want = .83;
          if (act === 'talk') {
            const engaged = cue?.lift ?? pose.talkK ?? 1;
            const gesture = fit.lead ? fingerCurl(fit.lead,s,pose.actionT,cue) : .35+.18*Math.sin(time*2+s*2.4+phase);
            want += (gesture-want)*engaged;
          }
          if (act === 'interact' || act === 'pickup') want = .27+.48*Math.sin(Math.PI*pose.actionT)**4;
          if (act === 'hammer' && s === R) want = .96;
          if (inHand && weapon!.kind === 'bow' && s === R) {
            const t = pose.shootT ?? 0;
            want = pose.shoot === 'bowReload' ? .16+.57*THREE.MathUtils.smoothstep(t,.31,.53) : act === 'bowRelease' ? .23 : .73;
          }
        }
        if (dead) want = .25;
        const k = s === L ? 1 : -1;
        const c = curl[s] = THREE.MathUtils.damp(curl[s], want, holding ? 30 : 17, dt);
        const spread = hang || holding || two ? 0 : 1-c;
        const extend = act === 'talk' && ((s === R && (fit.lead === 'pim' || fit.lead === 'tally' || fit.lead === 'brask'))
          || (s === L && fit.lead === 'ilse') || (cue && fit.lead === 'ines'));
        let ci = want;
        if (s === R && inHand) {
          const wk = weapon!.kind;
          if (wk === 'rifle' || wk === 'crossbow') ci = /^(rifle|xbow)/.test(act) ? .78 : .46;
          else if (wk === 'bow') ci = want*.82;
        } else if (!holding && (extend || (act === 'point' && s === R))) {
          ci *= 1 - (extend ? cue?.lift ?? pose.talkK ?? 1 : 1);
        } else if (!holding && !hang && !two) ci = Math.max(.01,want-.102);
        indexCurl[s] = THREE.MathUtils.damp(indexCurl[s],ci,24,dt);
        pinkyCurl[s] = THREE.MathUtils.damp(pinkyCurl[s],Math.min(.98,want+.115*spread),15,dt);
        // Subtract the rest curl baked in base.py. Spread round the root
        // knuckle, so the fingers meet again as they close on a shaft.
        fingA[s].rotation.y = -k*(1.5*c-.5);
        fingB[s].rotation.y = -k*(1.7*c-.75);
        fingC[s].rotation.y = -k*(c-.45);
        for (let i=0;i<2;i++) {
          const d = i === 0 ? idx[s] : little[s];
          if (!d) continue;
          const u = i === 0 ? indexCurl[s] : pinkyCurl[s];
          d[0].rotation.set((i === 0 ? -.056 : .086)*spread,-k*(1.5*u-.5),0);
          d[1].rotation.y = -k*(1.7*u-.75);
          d[2].rotation.y = -k*(u-.45);
        }
        thumb[s].quaternion.slerpQuaternions(_q0.identity(), (holding || (act === 'hammer' && s === R) ? thumbGrip : thumbFist)[s], c);
      }

      // ---- face
      blinkIn -= dt;
      if (blinkIn <= 0) { blink = 0.17; blinkIn = 2.2 + Math.random() * 4.2; }
      let shut = 0;
      if (blink > 0) { blink -= dt; const u = 1 - Math.max(0, blink) / 0.17; shut = u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6; }
      if (dead || pose.locomotion === 'down') shut = 1;
      rig.lids = shut;
      effort += ((EFFORT.test(act) || pose.locomotion === 'roll' ? 1 : 0) - effort) * Math.min(1, dt * 10);
      talk += ((act === 'talk' || act === 'cheer' ? 1 : 0) - talk) * Math.min(1, dt * 8);
      // the eyes lead the head, and wander a little when nothing holds them
      glanceIn -= dt;
      if (glanceIn <= 0) { glance = (Math.random() - 0.5) * 0.5; glanceIn = 1.5 + Math.random() * 3.5; }
      // (the eyeball is large and shallow, so a small turn carries the iris a long way)
      const wandering = pose.focusDistance === undefined && Math.abs(pose.lookYaw) < .08;
      // (eyes held on someone still move: a small shift every few seconds, never a fixed stare)
      let ey = THREE.MathUtils.clamp(pose.lookYaw * .42 + (wandering ? glance*.55*(1-effort)*(1-talk) : pose.focusDistance !== undefined ? glance*.12 : 0), -.36, .36);
      let ep = THREE.MathUtils.clamp(pose.lookPitch * 0.4, -0.25, 0.25);
      if (pose.eyeAt && eye[0].parent) {
        // held on a point: the eyes turn by exactly what the head has not, and flick a little between
        // the listener's two eyes, as a person's do
        // (the head's place as posed this frame, not as last drawn: after a cut the two differ)
        eye[0].parent.updateWorldMatrix(true, false);
        _inv.copy(eye[0].parent.matrixWorld).invert();
        _a.set(pose.eyeAt.x, pose.eyeAt.y, pose.eyeAt.z).applyMatrix4(_inv);
        _a.y -= eye[0].position.y; _a.z -= eye[0].position.z;
        // (the eyeball is large and shallow: about half the true angle carries the iris the right way)
        ey = THREE.MathUtils.clamp(Math.atan2(_a.x, _a.z) * 0.8 + glance * 0.05, -.4, .4);
        ep = THREE.MathUtils.clamp(Math.atan2(_a.y, Math.hypot(_a.x, _a.z)), -.3, .3);
      }
      // Limit toe-in on the shallow eyeballs, especially in the reverse shot.
      const focus = Math.atan2(halfEyeSpacing, Math.max(4, pose.focusDistance ?? 16));
      // (eyes held on a point jump to it, as eyes do: easing there leaves them behind when the view cuts)
      if (pose.eyeAt) gazeYaw = ey; else gazeYaw += (ey - gazeYaw) * (1 - Math.exp(-dt*36));
      vergence += (focus - vergence) * (1 - Math.exp(-dt*12));
      gazePitch = pose.eyeAt ? ep : THREE.MathUtils.damp(gazePitch,ep,32,dt);
      ep = gazePitch;
      const surprise = act === 'cheer' || act === 'wave' ? 1 : 0;
      // Anticipate a stressed syllable with the inner brows. Leave the
      // cheeks and the far corner of the mouth a fraction behind on release.
      const speech = act === 'talk' ? (pose.speak ?? .5) : 0;
      const beat = cue ? .56 : Math.sin(pose.actionT*Math.PI*4-.6)*.5+.5;
      const emphasis = (bearing?.emphasis ?? .82) * (pose.talkK ?? 1);
      const thought = cue?.brow ?? 0;
      // A frown can survive a vowel and a raised brow can survive a pause.
      const lift = speech*emphasis*(.3+.7*beat);
      const expression = cue ? Math.max(lift*(1+Math.min(0,thought)),thought) : lift;
      accent = THREE.MathUtils.damp(accent,expression,speech > accent ? 18 : 7,dt);
      const strain = Math.max(-thought,pose.flinch ?? 0,pose.charge ?? 0,pose.shoot === 'bowAds' ? .42 : 0);
      stress = THREE.MathUtils.damp(stress, strain,14,dt);
      const F = fit.face;
      // in a conversation a face attends: its brows lift, the higher one more, the eyes open a little and the corners
      // of the mouth sit up, one higher than the other, and all of it eases in and breathes
      attend += ((pose.speak !== undefined ? 1 : 0) - attend) * Math.min(1, dt * 3);
      // The close key reaches under the brim. Fade the painted shadow back in
      // when the speaker leaves the shot, without changing the other residents.
      if (brim) mat.brim.value.y = brim * (1 - .58 * attend);
      const lean = browSkew >= 0 ? 1 : -1, breathe = 0.85 + 0.15 * Math.sin(time * 0.9 + phase);
      for (let s = 0; s < 2; s++) {
        const k = s === L ? 1 : -1;
        eye[s].rotation.set(-ep, gazeYaw - k*vergence, 0);
        // Retract the raised cornea under the closing lid without moving
        // the eye joint used by the first-person camera.
        eye[s].scale.z = F.eye * (1-.13*THREE.MathUtils.smoothstep(shut,.46,.81));
        // the upper lid rolls shut over the eye, follows the gaze, droops with age and narrows with effort
        // (no two lids rest alike, and a face attending to someone opens them a little: a gaze through slits
        // cannot be read from across a counter. Only a little: the lid still lies over the top of the iris)
        // (the cheek under the lifted corner of the mouth pushes that eye a little narrower)
        const raised = k * lean > 0;
        const measure = fit.lead === 'odell' ? attend*(1 - accent)*.52 : 0;
        const squint = attend * (raised ? .32 : .86) + measure;
        lid[s].rotation.x = shut * 0.86 + (1 - shut) * (F.lidDrop + k * browSkew * 0.7 + (pose.focusDistance !== undefined ? 0.015 : 0) + effort * .088 + stress * .12 - accent*(raised ? .072 : .022) - ep * .51 - surprise * .08 + squint * .036);
        lidLo[s].rotation.x = -shut*.14 - (stress*.074 + effort * 0.12 + Math.max(0, F.smile) * talk * 0.04 + squint * 0.04) - ep * 0.3;
        // (no face has two brows at one angle: each person carries one a little higher and more arched than the other)
        // (and a face turned to someone opens: the brows lift and their inner ends come up. On the residents this moves
        // the skin their brows are painted on, art/people/head.py; until that was weighted to these bones no brow pose showed)
        brow[s].rotation.z = k * (effort * .19 + stress*.11 - accent*(raised ? .14 : .042) + F.browTilt * (1 - 0.55 * attend) - surprise * 0.1 + (F.browRest ?? 0) - attend * 0.05 * (k * lean > 0 ? 1.6 : 1.45)) + browSkew * 0.9;
        brow[s].position.y = browY + k * browSkew * 0.016 - effort * 0.006 + surprise * 0.007 + talk * 0.0025 * Math.sin(time * 3.1 + phase) - shut * 0.0015
          + (attend*.0045*breathe + accent*.010)*(raised ? 1.38 : .48) - stress*.003 - measure*.003;
      }
      // the jaw drops to talk; the corners of the mouth carry its width and its mood
      // (in a conversation the mouth is given: it follows the words as they are revealed, and rests between them)
      mouth += ((pose.speak ?? 0) - mouth) * Math.min(1, dt * 26);
      const chatter = pose.speak === undefined ? Math.max(0, 0.5 + 0.5 * Math.sin(time * 12.5 + phase) * Math.sin(time * 4.3 + phase * 2)) : mouth * 0.94;
      // Allow a quiet syllable to close the mouth fully between vowels.
      const open = talk * chatter + (act === 'cheer' ? 0.6 : 0) + (act === 'drink' ? 0.5 : 0) + (dead ? 0.25 : 0);
      rounding = THREE.MathUtils.damp(rounding,speech*(1-beat),19,dt);
      jaw.rotation.x = Math.min(1.06,open) * .122 + effort * .022;
      if (upperLip && lowerLip) {
        upperLip.position.copy(upperRest);
        lowerLip.position.copy(lowerRest);
        // Seal the lips between phrases so the tooth line does not sparkle at rest.
        const seal = 1 - THREE.MathUtils.smoothstep(open, .05, .28);
        upperLip.position.y += .0038*accent - .001*rounding - .0016*seal;
        lowerLip.position.y += .002*rounding + .0025*seal;
        upperLip.position.z += .0055*rounding;
        lowerLip.position.z += .006*rounding;
        upperLip.scale.x = lowerLip.scale.x = 1-.065*rounding;
      }
      // (a smile is not the mouth alone: the cheeks rise with its corners and stand a little forward under the eyes)
      const concern = Math.max(0,-thought);
      const warmth = attend * (1-concern);
      if (cheekB && cheekAt) { const lift = accent*.002 + warmth * (0.0055 + 0.042 * THREE.MathUtils.clamp(F.smile, -0.1, 0.1)) * 0.6; cheekB.position.set(cheekAt.x, cheekAt.y + lift, cheekAt.z + lift * 0.35); }
      for (let s = 0; s < 2; s++) {
        const k = s === L ? 1 : -1;
        const wide = (F.mouthW - 1) * 0.02 + Math.max(0, F.smile) * 0.003 + effort * 0.004 - open * 0.004 + talk * 0.0015 * Math.sin(time * 5.7 + phase) + attend * .0009 - rounding*.004;
        // (someone with you in front of them is pleased to be, each as far as their nature goes: the corners lift, one
        // a little more, and take the cheeks with them. The residents' corner bones hold the real corners of their mouths for this, art/people/anatomy.py)
        const up = F.smile * 0.0055 - effort * 0.0025 - open * 0.003 + warmth * (.002 + .007 * F.smile) * (k * lean > 0 ? 1.34 : .54) + accent*(k*lean > 0 ? .0035 : .001) - .002*stress - .006*concern;
        corner[s].position.set(k * (cornerAt.x + wide), cornerAt.y + up, cornerAt.z - Math.abs(wide) * 0.4 + Math.max(0, up) * 0.3);
      }

      // cloth
      if (ribbons.length) {
        root.updateWorldMatrix(true, true);
        _inv.copy(body.matrixWorld).invert();
        const cw = chest.matrixWorld;
        _side.setFromMatrixColumn(cw, 0).normalize();
        _back.setFromMatrixColumn(cw, 2).normalize().multiplyScalar(-1);
        _ws.setFromMatrixScale(body.matrixWorld);
        const sc = _ws.y;
        _c0.setFromMatrixPosition(hips.matrixWorld).addScaledVector(_back, fit.backDepth * 0.42 * sc);
        _c1.setFromMatrixPosition(cw).addScaledVector(_back, fit.backDepth * 0.42 * sc);
        _c1.y -= 0.02 * sc; _c0.y -= 0.12 * sc;
        const floorY = _a.setFromMatrixPosition(root.matrixWorld).y - (pose.locomotion === 'ground' || pose.locomotion === 'dead' || pose.locomotion === 'roll' ? 0 : 100);
        const rad = (0.075 + fit.backDepth * 0.36) * sc;
        for (const r of ribbons) {
          _anchor.set(r.spec.anchor[0], r.spec.anchor[1], r.spec.anchor[2]).applyMatrix4(cw);
          const stowedSword = r.spec.gathered && weapon?.kind === 'sword' && weapon.object.parent === backMount ? weapon : undefined;
          r.update(dt, time, _anchor, _side, _back, _c0, _c1, rad, floorY, _inv, sc, stowedSword, pose.locomotion === 'ride');
        }
      }
      if (out) { pose.weapon = pw; pose.drawn = pd; }
    },
    bake() {
      root.updateWorldMatrix(true, true);
      const sk = inst.mesh.skeleton;
      sk.update();
      const src = inst.low(), M = sk.boneMatrices as Float32Array;
      const pos = src.getAttribute('position'), nor = src.getAttribute('normal'), si = src.getAttribute('skinIndex'), sw = src.getAttribute('skinWeight');
      const n = pos.count, P = new Float32Array(n * 3), N = new Int8Array(n * 3);
      // the raw skin arrays (float weights, byte indices): on Safari, getComponent() here sometimes summed to NaN
      const W = sw.array, S = si.array;
      const e = _inv.copy(root.matrixWorld).invert().elements;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        let wx = 0, wy = 0, wz = 0, top = -1, best = 0;
        for (let j = 0; j < 4; j++) {
          const w = W[i * 4 + j];
          if (w <= 0) continue;
          const o = S[i * 4 + j] * 16;
          if (w > top) { top = w; best = o; }
          wx += w * (M[o] * x + M[o + 4] * y + M[o + 8] * z + M[o + 12]);
          wy += w * (M[o + 1] * x + M[o + 5] * y + M[o + 9] * z + M[o + 13]);
          wz += w * (M[o + 2] * x + M[o + 6] * y + M[o + 10] * z + M[o + 14]);
        }
        P[i * 3] = e[0] * wx + e[4] * wy + e[8] * wz + e[12];
        P[i * 3 + 1] = e[1] * wx + e[5] * wy + e[9] * wz + e[13];
        P[i * 3 + 2] = e[2] * wx + e[6] * wy + e[10] * wz + e[14];
        // the normal rides the vertex's strongest bone, which is all a distant stand-in needs
        const a = nor.getX(i), b = nor.getY(i), c = nor.getZ(i), o = best;
        const nx = M[o] * a + M[o + 4] * b + M[o + 8] * c, ny = M[o + 1] * a + M[o + 5] * b + M[o + 9] * c, nz = M[o + 2] * a + M[o + 6] * b + M[o + 10] * c;
        _b.set(e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz).normalize();
        N[i * 3] = Math.round(_b.x * 127); N[i * 3 + 1] = Math.round(_b.y * 127); N[i * 3 + 2] = Math.round(_b.z * 127);
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(P, 3));
      out.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
      for (const k of ['uv', 'aMRE', 'aSlot']) out.setAttribute(k, src.getAttribute(k));
      if (src.hasAttribute('aSkinChart')) out.setAttribute('aSkinChart', src.getAttribute('aSkinChart'));
      out.setIndex(src.index);
      out.computeBoundingSphere();
      return out;
    },
    dispose() {
      for (const r of ribbons) r.mesh.geometry.dispose();
      lenses?.material.dispose();
      inst.mesh.skeleton.dispose();
      inst.mesh.customDepthMaterial?.dispose();
      mat.dispose(); clothMat?.dispose();
      root.removeFromParent();
    },
  };
  if (wpnBone && look.weaponId) { rig.weapon = makeWeaponNodes(look.weaponId, B); rig.setWeapon(rig.weapon); }
  return rig;
}
