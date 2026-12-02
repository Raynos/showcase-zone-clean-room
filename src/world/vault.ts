import { BOSS_TAKEN } from '../data/bosses';
import * as THREE from 'three';
import type { RAPIER } from '../core/physics';
import { TAU, clamp, rand } from '../core/util';
import type { RobotKind, RobotVariant } from '../entities/robots/types';
import type { Game, System } from '../game';
import { portalMat, shaftMat } from '../gfx/energy';
import { SP } from '../gfx/fx';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import type { Mob } from '../systems/mobs';
import type { InteriorLook } from './environment';
import { PAL, VAULT, VAULT_PORTAL } from './layout';
import { piece } from './pieces';
import { cloth, crate, pixelText } from './props';
import { addEmitter } from '../systems/emitters';
import { EXAM_LAMP_HEIGHT, EXAM_PILLARS, WardenExam } from '../systems/mechanics/exam';

/**
 * The Training Vault: four chambers strung north along x = VAULT.x, 70 m under the Slagworks.
 *   entry (z 60..78) -> LOGIC plates (30..60) -> COMBAT (-8..26) -> ASCENT shaft (-42..-12, +16 m)
 *   -> EXAMINATION hall with the Vault Warden (-88..-42, on the upper level)
 */
const X = VAULT.x, Y = VAULT.y, UP = 16;
const LOOK: InteriorLook = { fog: 0x464a48, fogD: 0.0042, hemiSky: 0xc8d1dd, hemiGround: 0x87745e, hemiI: 1.8, exposure: 1.04, light: 0xffe3bb, lightI: 3.0, lightDir: [0.82, 1, 0.32] };
const PLATE_COL = [0x3fe3ff, 0xff8a2e, 0xffd23a, 0xb07cff];
const PLATE_POS: Array<[number, number]> = [[-6.5, 51.5], [6.5, 51.5], [-6.5, 38.5], [6.5, 38.5]];

interface RoomDoor { side: 'n' | 's'; w: number; h: number; y?: number }
const LIMESTONE = 0xb2aa99, BASALT = 0x716e65, CAST_IRON = 0x544f43, BRONZE = 0x9c8053;
const STONE_COURSES = [0xc5bca9, 0xb0a795, 0xbcb3a0, 0xa7a08f, 0xb3ae9f];

/** Individual tapering voussoirs support a shallow elliptical vault. Local floor lies in XY. */
function stoneArch(g: Geo, rx: number, rise: number, spring: number, depth: number, thickness: number, count = 13) {
  const point = (a: number, t: number): [number, number] => [(rx + t) * Math.cos(a), spring + (rise + t) * Math.sin(a)];
  for (let i = 0; i < count; i++) {
    const a = (i + 0.018) * Math.PI / count, b = (i + 0.982) * Math.PI / count;
    const key = i === (count - 1) / 2;
    const t = thickness * (key ? 1.23 : 1);
    g.extrude([point(a,0),point(a,t),point(b,t),point(b,0)],depth + (key ? 0.11 : 0),
      {color:STONE_COURSES[i % STONE_COURSES.length],layer:T.CONCRETE,uvScale:0.55,col:'none'});
  }
}

/** A shielded glass lamp under a pitched hood, against the wall in local XY. */
function wallLamp(g: Geo, x: number, y: number, z: number, yaw: number) {
  g.at(x,y,z,yaw,()=>{
    g.box(0.55,0.93,0.26,{at:[0,0,-0.03],color:CAST_IRON,layer:T.METAL});
    g.cyl(0.28,0.20,0.66,6,{at:[0,0,0.22],color:0xffcd85,emit:0.90});
    g.cyl(0.16,0.43,0.28,6,{at:[0,0.45,0.22],color:BRONZE,layer:T.METAL});
    g.cyl(0.26,0.16,0.16,6,{at:[0,-0.40,0.22],color:CAST_IRON,layer:T.METAL});
    for(const side of [-1,1]) g.box(0.04,0.66,0.04,{at:[side*0.16,0,0.39],color:CAST_IRON,layer:T.METAL});
  });
}

function room(g: Geo, roof: Geo, x0: number, x1: number, z0: number, z1: number, y: number, h: number, doors: RoomDoor[], o: { floor?: number } = {}) {
  const w=x1-x0, d=z1-z0, cx=(x0+x1)/2, cz=(z0+z1)/2, th=1.6;
  g.box(w+th*2,1.2,d+th*2,{at:[cx,y-0.6,cz],color:BASALT,layer:T.CONCRETE,col:true,uvScale:0.4});
  g.box(w-0.6,0.06,d-0.6,{at:[cx,y+0.02,cz],color:o.floor??0x999487,layer:T.PAVER,uvScale:0.28});
  g.box(Math.min(4.0,w*0.25),0.04,d-0.6,{at:[cx,y+0.045,cz],color:0x858078,layer:T.PLATE,uvScale:0.32});
  const wall = (x:number,z:number,sw:number,sd:number,py=y,ph=h) => {
    g.box(sw,ph,sd,{at:[x,py+ph/2,z],color:LIMESTONE,layer:T.BRICK,col:true,grad:0.71,uvScale:0.29});
  };
  const rise=Math.min(h*0.31,w*0.22), spring=h-rise-0.60;
  const bays=Math.max(2,Math.round(d/8.5));
  for(const side of [-1,1]){
    const face=cx+side*w/2;
    wall(face+side*th/2,cz,th,d+th*2);
    g.box(0.25,0.95,d,{at:[face-side*0.1,y+0.47,cz],color:BASALT,layer:T.BRICK,uvScale:0.35});
    g.box(0.32,0.19,d,{at:[face-side*0.13,y+1.02,cz],color:0x9f988c,layer:T.CONCRETE});
    for(let i=0;i<bays;i++){
      const z=z0+(i+0.5)*d/bays;
      g.box(0.65,spring,0.84,{at:[face-side*0.28,y+spring/2,z],color:0xa8a08e,layer:T.BRICK,uvScale:0.34,grad:0.72});
      g.box(0.91,0.54,1.15,{at:[face-side*0.31,y+0.28,z],color:BASALT,layer:T.CONCRETE});
      g.box(0.91,0.32,1.1,{at:[face-side*0.31,y+spring-0.13,z],color:0xc3bba7,layer:T.CONCRETE});
      wallLamp(g,face-side*0.57,y+Math.min(3.65,spring-0.75),z,-side*Math.PI/2);
    }
  }
  for(const side of ['n','s'] as const){
    const face=side==='n'?1:-1, pz=side==='n'?z0-th/2:z1+th/2;
    const door=doors.find(d=>d.side===side);
    if(!door){wall(cx,pz,w,th);continue;}
    const dy=door.y??0, sw=(w-door.w)/2;
    wall(cx-door.w/2-sw/2,pz,sw,th);wall(cx+door.w/2+sw/2,pz,sw,th);
    if(dy>0.01)wall(cx,pz,door.w,th,y,dy);
    if(h-dy-door.h>0.01)wall(cx,pz,door.w,th,y+dy+door.h,h-dy-door.h);
    const trimZ=pz+face*(th/2+0.15);
    for(const s of [-1,1]){
      const x=cx+s*(door.w/2+0.42);
      g.box(0.84,door.h,0.65,{at:[x,y+dy+door.h/2,trimZ],color:STONE_COURSES[2],layer:T.BRICK,uvScale:0.41});
      g.box(1.08,0.28,0.79,{at:[x,y+dy+door.h-0.12,trimZ],color:LIMESTONE,layer:T.CONCRETE});
    }
    g.at(cx,y+dy,trimZ,0,()=>stoneArch(g,door.w/2+0.02,Math.min(0.72,h-dy-door.h-0.46),door.h,0.70,0.52,9));
    if(w>=22){
      for(const s of [-1,1]){
        const x=cx+s*(door.w/2+sw*0.48), hanger=y+dy+Math.min(door.h+1.35,h-dy-0.6);
        g.at(x,hanger,trimZ+face*0.37,side==='n'?0:Math.PI,()=>{
          g.box(2.14,0.16,0.41,{color:BRONZE,layer:T.METAL});
          cloth(g,Math.min(4.05,hanger-y-0.6),1.82,dy>0?0x35444a:0x764a36,'banner',0,0xc7a875);
        });
      }
    }
  }
  // Continuous curved soffit, with transverse ribs below it and supports at each spring.
  roof.at(cx,y+h-rise-0.2,cz,0,()=>{
    const arc:Array<[number,number]>=[];
    for(let i=0;i<=14;i++){const a=i*Math.PI/14;arc.push([w/2*Math.cos(a),rise*Math.sin(a)]);}
    arc.push([-w/2, rise+0.8],[w/2,rise+0.8]);
    roof.extrude(arc,d+0.14,{color:0x887e6d,layer:T.REDBRICK,uvScale:0.29,col:'none'});
  });
  for(let i=0;i<bays;i++){
    const z=z0+(i+0.5)*d/bays;
    roof.at(cx,y,z,0,()=>stoneArch(roof,w/2-0.57,rise,spring,0.76,0.52));
  }
}
function platMesh(w: number, d: number, trim: number = PAL.cyan): THREE.Mesh {
  const g = new Geo();
  g.box(w, 0.5, d, { at: [0, -0.25, 0], color: PAL.slate, layer: T.PLATE, uvScale: 0.4, bevel: 0.06 });
  g.box(w + 0.16, 0.18, d + 0.16, { at: [0, -0.3, 0], color: BRONZE, layer: T.METAL, uvScale: 0.6 });
  g.box(w * 0.5, 0.3, d * 0.5, { at: [0, -0.62, 0], color: PAL.slateDeep, layer: T.METAL });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.box(0.3, 0.06, 0.3, { at: [sx * (w / 2 - 0.3), 0.02, sz * (d / 2 - 0.3)], color: trim, emit: 0.60 });
  g.cyl(0.3, 0.5, 0.5, 8, { at: [0, -1.0, 0], color: BRONZE, layer:T.METAL });
  const m = g.mesh(worldMat());
  m.frustumCulled = false;
  return m;
}

/** Static shell. */
export function build(game: Game) {
  const g = game.chunks.named('vault'), roof = game.chunks.named('vault_roof');
  g.at(X, Y, 0, 0, () => {
    roof.push().translate(X, Y, 0);
    // -------- entry hall --------
    room(g, roof, -6, 6, 60, 78, 0, 7, [{ side: 'n', w: 5, h: 5 }]);
    g.cyl(3.2, 3.5, 0.3, 20, { at: [0, 0.15, 74], color: PAL.concrete, layer: T.CONCRETE, col: true });
    // the way back out is a round vault door standing open, its leaf swung into the hall
    if (piece(g, 'vault-door', { at: [0, 0.05, 77.1], rot: [0, Math.PI, 0] })) g.colBox(1.6, 4.6, 3.6, { at: [-4.0, 2.4, 74.3] });
    else {
      g.torus(2.3, 0.4, 8, 26, { at: [0, 3.2, 77.1], color: PAL.slate, layer: T.METAL });
      g.torus(2.3, 0.16, 6, 26, { at: [0, 3.2, 76.85], color: PAL.cyan, emit: 2 });
    }
    for (const [cx, cz, n] of [[-4.6, 64, 2], [4.5, 66.5, 3], [-4.4, 70.5, 1]] as const) for (let i = 0; i < n; i++)
      crate(g, 1.3, { x: cx, y: i * 1.3, z: cz, ry: cx + i * 0.6, color: i % 2 ? 0xb98548 : PAL.crate, alt: i % 2 === 0, col: i === 0 });
    g.push().translate(0, 6.0, 60.9); pixelText(g, 'CHAMBER 1  LOGIC', 0.12, { color: 0xe0cba3, emit: 0.18 }); g.pop();
    // -------- chamber 1: logic plates --------
    room(g, roof, -12, 12, 30, 60, 0, 9, [{ side: 's', w: 5, h: 5 }, { side: 'n', w: 5, h: 5 }]);
    // central pylon
    g.cyl(1.5, 1.9, 0.6, 8, { at: [0, 0.3, 45], color: PAL.slateDeep, layer: T.METAL, col: true });
    g.cyl(0.9, 1.1, 4.4, 8, { at: [0, 2.8, 45], color: PAL.slate, layer: T.PANEL, col: true, grad: 0.6 });
    g.cyl(1.3, 0.9, 0.5, 8, { at: [0, 5.2, 45], color: BRONZE, layer: T.METAL });
    // Differential regulator. The four rods meet their respective indicator on the central shaft.
    g.cyl(0.23,0.32,1.62,10,{at:[0,5.78,45],color:BRONZE,layer:T.METAL});
    for(const r of [0.86,1.20]) g.torus(r,0.085,6,24,{at:[0,5.94,45],rot:[Math.PI/2,0,0],color:BRONZE,layer:T.METAL});
    for(const [px,pz] of PLATE_POS){
      const a=Math.atan2(px,pz-45);
      g.at(0,5.94,45,a,()=>{
        g.box(0.12,0.11,1.38,{at:[0,0,0.6],color:CAST_IRON,layer:T.METAL});
        g.cyl(0.09,0.09,1.63,8,{at:[0,-0.85,1.12],color:BRONZE,layer:T.METAL});
      });
    }
    PLATE_POS.forEach(([px, pz], i) => {
      g.box(3.6, 0.16, 3.6, { at: [px, 0.08, pz], color: PAL.slateDeep, layer: T.METAL, bevel: 0.05 });
      g.box(3.9, 0.06, 0.2, { at: [px, 0.1, pz + 1.95], color: PLATE_COL[i], layer: T.METAL, emit: 0.15 }); g.box(3.9, 0.06, 0.2, { at: [px, 0.1, pz - 1.95], color: PLATE_COL[i], layer: T.METAL, emit: 0.15 });
      g.box(0.2, 0.06, 3.9, { at: [px + 1.95, 0.1, pz], color: PLATE_COL[i], layer: T.METAL, emit: 0.15 }); g.box(0.2, 0.06, 3.9, { at: [px - 1.95, 0.1, pz], color: PLATE_COL[i], layer: T.METAL, emit: 0.15 });
      // cable trench from plate to pylon
      const dx = -px, dz = 45 - pz, len = Math.hypot(dx, dz);
      g.box(0.22, 0.05, len - 3.6, { at: [px / 2, 0.07, (pz + 45) / 2], rot: [0, Math.atan2(dx, dz), 0], color: BRONZE, layer:T.METAL });
    });
    g.push().translate(0, 7.6, 30.9); pixelText(g, 'CHAMBER 2  COMBAT', 0.12, { color: 0xe0cba3, emit: 0.18 }); g.pop();
    // -------- chamber 2: combat --------
    room(g, roof, -14, 14, -8, 26, 0, 10, [{ side: 's', w: 5, h: 5 }, { side: 'n', w: 5, h: 5 }], { floor: 0x99938a });
    // thresholds: two rooms' end walls stand 0.8 m apart, and the floor slabs stop at the walls, so
    // each doorway had a 5 x 0.8 m slot the hero's capsule (0.72 m across) could drop through
    // (QA 2026-11-26: walking south at x 199.9, the hero sank at z 28.2 and fell to y -260)
    for (const tz of [28, -10]) {
      g.box(6.2, 1.2, 4.2, { at: [0, -0.6, tz], color: PAL.slateDeep, layer: T.CONCRETE, col: true, uvScale: 0.25 });
      g.box(5, 0.05, 0.8, { at: [0, 0.025, tz], color: PAL.slate, layer: T.PLATE, uvScale: 0.3 });
    }
    for (const [px, pz] of [[-7.5, 16], [7.5, 16], [-7.5, 2], [7.5, 2]] as const) {
      g.box(2.2, 10, 2.2, { at: [px, 5, pz], color: LIMESTONE, layer: T.BRICK, uvScale:0.30,col: true, bevel: 0.14, grad: 0.55 });
      g.box(2.5, 0.7, 2.5, { at: [px, 1.6, pz], color: BRONZE, layer: T.METAL, uvScale: 0.5 });
      g.box(2.6, 0.6, 2.6, { at: [px, 0.3, pz], color: PAL.slateDeep, layer: T.METAL });
      for (const a of [0, 1, 2, 3]) g.box(0.14, 5, 0.14, { at: [px + Math.cos(a * TAU / 4 + 0.785) * 1.56, 5.5, pz + Math.sin(a * TAU / 4 + 0.785) * 1.56], color: BRONZE, layer: T.METAL });
    }
    g.torus(4.5, 0.1, 4, 36, { at: [0, 0.07, 9], rot: [Math.PI / 2, 0, 0], color: BRONZE, layer: T.METAL });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.cyl(1.6, 1.6, 0.08, 12, { at: [sx * 11, 0.07, 9 + sz * 13.5], color: PAL.slateDeep, layer: T.GRATE });
    g.push().translate(0, 8.4, -7.1); pixelText(g, 'CHAMBER 3  ASCENT', 0.12, { color: 0xe0cba3, emit: 0.18 }); g.pop();
    // -------- chamber 3: the ascent shaft --------
    room(g, roof, -10, 10, -42, -12, 0, UP + 9, [{ side: 's', w: 5, h: 5 }, { side: 'n', w: 6, h: 5.5, y: UP }]);
    const ledge = (x0: number, x1: number, z0: number, z1: number, h: number, sup = true) => {
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      g.box(w, 0.5, d, { at: [cx, h - 0.25, cz], color: PAL.slate, layer: T.PLATE, col: true, uvScale: 0.35, bevel: 0.05 });
      g.box(w + 0.14, 0.2, d + 0.14, { at: [cx, h - 0.34, cz], color: BRONZE, layer: T.METAL, uvScale: 0.6 });
      g.box(w - 0.5, 0.05, 0.14, { at: [cx, h + 0.02, z0 + 0.25], color: 0xbfaa72, emit: 0.42 }); g.box(w - 0.5, 0.05, 0.14, { at: [cx, h + 0.02, z1 - 0.25], color: 0xbfaa72, emit: 0.42 });
      if (sup) g.box(0.5, h - 0.5, 0.5, { at: [cx, (h - 0.5) / 2, cz], color: PAL.slateDeep, layer: T.METAL, col: true });
    };
    // warm-up steps on the west side
    ledge(-9.5, -5.5, -19.5, -15.5, 1.3); ledge(-9.5, -5.5, -25.5, -21, 2.6);
    ledge(5, 9.5, -27, -22, 2.9);                 // east landing after mover 1
    ledge(5, 9.5, -33.5, -29, 4.2);               // step up to the lift
    ledge(-9.5, 5.5, -41.5, -37.5, 9, false);     // north gallery (lift top + express lift landing)
    g.box(15, 0.5, 0.5, { at: [-2, 8.3, -41.2], color: PAL.slateDeep, layer: T.METAL });
    ledge(-9.5, 9.5, -16, -12.5, 12.6, false);    // south balcony
    g.box(19, 0.5, 0.5, { at: [0, 11.9, -12.9], color: PAL.slateDeep, layer: T.METAL });
    ledge(-9.5, 9.5, -42, -38.5, UP, false);      // top landing in front of the exit door
    // railings on galleries
    for (const [x0, x1, z, h] of [[-9.5, 9.5, -16, 12.6], [-9.5, 9.5, -38.5, UP]] as const) {
      for (let x = x0 + 0.3; x <= x1; x += 2.35) g.box(0.1, 1.0, 0.1, { at: [x, h + 0.5, z], color: PAL.slateDeep, layer: T.METAL });
    }
    // hazard floor decals + shaft uplights
    // Rope drums and sheaves over the lift rails mark the shaft's height from below.
    for(const side of [-1,1]){
      const x=side*8.3;
      g.box(1.35,0.42,8.1,{at:[x,21.1,-29.8],color:CAST_IRON,layer:T.METAL});
      for(const z of [-33.4,-26.2]){
        g.cyl(1.12,1.12,0.65,20,{at:[x,21.85,z],rot:[0,0,Math.PI/2],color:BRONZE,layer:T.METAL});
        for(const xx of [x-0.40,x+0.40])g.torus(1.16,0.11,6,20,{at:[xx,21.85,z],rot:[0,Math.PI/2,0],color:CAST_IRON,layer:T.METAL});
      }
      // Ropes follow the wall outside the existing lift travel.
      for(const z of [-34.5,-25.1])g.cyl(0.055,0.055,19.5,5,{at:[side*9.82,11.35,z],color:0x4d493e,layer:T.METAL});
    }
    g.box(18, 0.04, 1.2, { at: [0, 0.06, -27], color: BRONZE, layer: T.METAL, uvScale: 0.5 });
    for (const sx of [-1, 1]) for (const pz of [-18, -27, -36]) g.box(0.5, 0.2, 0.5, { at: [sx * 9.3, 0.1, pz], color: 0xeac493, emit: 0.68 });
    g.push().translate(0, UP + 6.6, -41.1); pixelText(g, 'EXAMINATION', 0.14, { color: 0xe0cba3, emit: 0.18 }); g.pop();
    // -------- chamber 4: examination hall (upper level) --------
    room(g, roof, -18, 18, -88, -42, UP, 14, [{ side: 's', w: 6, h: 5.5 }], { floor: 0x87847c });
    g.torus(13, 0.14, 4, 48, { at: [0, UP + 0.07, -65], rot: [Math.PI / 2, 0, 0], color: 0xa47a4c, layer: T.METAL });
    g.torus(6, 0.1, 4, 36, { at: [0, UP + 0.07, -65], rot: [Math.PI / 2, 0, 0], color: 0xad9270, layer: T.METAL });
    for (const { x: px, z, yaw, lampX, lampZ } of EXAM_PILLARS) {
      const pz = z - 65;
      g.cyl(0.9, 1.2, 14, 8, { at: [px, UP + 7, pz], color: LIMESTONE, layer:T.BRICK, uvScale:0.33,col: true, grad: 0.5 });
      g.lathe([[1.24,0.02],[1.37,0.12],[1.37,0.40],[1.20,0.52],[1.14,0.74]],12,
        {at:[px,UP,pz],color:0xa99e87,layer:T.CONCRETE});
      g.lathe([[0.95,0],[1.06,0.15],[1.07,0.57],[1.23,0.72],[1.28,0.88]],12,
        {at:[px,UP+12.94,pz],color:0xb6aa93,layer:T.CONCRETE});
      g.cyl(1.22,1.22,0.18,10,{at:[px,UP+2,pz],color:BRONZE,layer:T.METAL});
      g.at(lampX, UP + EXAM_LAMP_HEIGHT, lampZ - 65, yaw, () => {
        g.cyl(.53,.56,.38,16,{at:[0,0,-.30],rot:[Math.PI/2,0,0],color:CAST_IRON,layer:T.METAL});
        g.torus(.46,.082,6,20,{at:[0,0,-.025],color:BRONZE,layer:T.METAL});
        g.sphere(.40,16,8,{at:[0,0,-.03],scale:[1,1,.53],color:0x484c46,layer:T.METAL});
        for (const y of [-.18,.18]) {
          g.cyl(.023,.023,.80,8,{at:[0,y,.235],rot:[0,0,Math.PI/2],color:BRONZE,layer:T.METAL});
        }
      });
    }
    // examiner's dais + certification seal on the back wall
    for(const side of [-1,1]){
      const x=side*7.2;
      g.at(x,UP+11.6,-87.1,0,()=>{
        g.cyl(0.09,0.09,3.25,9,{rot:[0,0,Math.PI/2],color:BRONZE,layer:T.METAL});
        cloth(g,6.15,2.80,0x664033,'banner',0,0xc3a975);
      });
    }
    g.at(0,UP,-87.19,0,()=>stoneArch(g,5.35,4.50,4.35,0.78,0.76));
    g.cyl(5, 5.6, 0.5, 20, { at: [0, UP + 0.25, -82], color: PAL.concrete, layer: T.CONCRETE, col: true });
    g.torus(3.2, 0.5, 8, 28, { at: [0, UP + 5.6, -87.2], color: PAL.slate, layer: T.METAL });
    g.torus(3.2, 0.2, 6, 28, { at: [0, UP + 5.6, -86.95], color: BRONZE, layer: T.METAL });
    g.push().translate(0, UP + 10.4, -87.1); pixelText(g, 'CERTIFICATION', 0.18, { color: 0xe0cba3, emit: 0.18 }); g.pop();
    // chest plinth
    g.box(2.4, 0.5, 1.8, { at: [0, UP + 0.75, -78.5], color: PAL.slateDeep, layer: T.METAL, bevel: 0.08, col: true });
    roof.pop();
  });
}

interface Door { mesh: THREE.Group; col: RAPIER.Collider | null; open: number; want: boolean; x: number; y: number; z: number; half: number }
type Stage = 'idle' | 'logic' | 'combatWait' | 'combat' | 'ascent' | 'bossWait' | 'intro' | 'boss' | 'done';
const FIGHT: Array<Array<[RobotKind, number, RobotVariant?, string?]>> = [
  [['mite', 5], ['pallet', 2]],
  [['drone', 3], ['welder', 2]],
  [['welder', 1, 'elite', 'Proctor Slagjaw'], ['drone', 2], ['mite', 3]],
];

export class Vault implements System {
  private doors: Door[] = [];
  private stage: Stage = 'idle';
  private t = 0;
  // logic
  private plateGlow: THREE.Mesh[] = []; private lamps: THREE.Mesh[] = []; private pips: THREE.Mesh[] = [];
  private seq: number[] = []; private round = 0; private step = 0; private showT = 0; private on = -1; private plateT = [0, 0, 0, 0]; private errT = 0;
  // combat
  private wave = -1; private waveMobs: Mob[] = []; private waveDelay = 0;
  // ascent
  private express!: import('../systems/world').Mover; private expressLamp!: THREE.Mesh; private reachedGallery = false;
  // boss
  private warden: Mob | null = null; private chest!: THREE.Group; private chestLid!: THREE.Mesh; private chestOpen = 0; private looted = false;
  private exitPortal!: THREE.ShaderMaterial; private exitShaft!: THREE.Mesh;
  private group = new THREE.Group();
  /** the Warden's final: the lamp question on the pillars and the marking lines (systems/mechanics/exam.ts) */
  readonly exam: WardenExam;

  constructor(private game: Game) {
    const g = game;
    g.scene.add(this.group); this.group.visible = false;
    this.exam = new WardenExam(g, this.group, X, Y + UP, -65);
    const roof = g.chunks.namedMeshes.get('vault_roof');
    if (roof) roof.castShadow = false;
    // the shell is lit evenly from above; only characters and platforms cast shadows down here
    const shell = g.chunks.namedMeshes.get('vault');
    if (shell) shell.castShadow = false;
    // floors for mobs / fx / loot
    g.floors.push((_x, z) => (g.interior === 'vault' ? (z < -42 ? Y + UP : Y) : null));
    // the floors are polished plate: they show the rooms' lights and whoever stands on them (gfx/mirror.ts)
    g.mirror.plane = () => (g.interior === 'vault' ? (g.player.pos.z < -42 ? Y + UP : Y) + 0.06 : null);
    // doors: 0 logic exit, 1 combat entry, 2 combat exit, 3 boss entry
    this.doors.push(this.door(30 - 0.8, 0, 2.5, 5), this.door(26 + 0.8, 0, 2.5, 5), this.door(-8 - 0.8, 0, 2.5, 5), this.door(-42 - 0.8, UP, 3, 5.5));
    // arrival portal (the way back out)
    const back = new THREE.Mesh(new THREE.CircleGeometry(2.1, 36), portalMat(0x3fe3ff, 0xffffff));
    back.position.set(X, Y + 3.2, 76.9); back.rotation.y = Math.PI; this.group.add(back);
    addEmitter(g, { loop: 'portal', x: X, y: Y + 3.2, z: 76.9, r: 18, vol: 0.7, interior: 'vault' });
    addEmitter(g, { loop: 'portal', x: X, y: Y + UP + 5.6, z: -86.9, r: 22, vol: 0.7, interior: 'vault', on: () => this.stage === 'done' });
    g.interact.add({ id: 'vault_leave', pos: new THREE.Vector3(X, Y + 1, 74.5), radius: 3, icon: 'star', label: 'Leave the vault', enabled: () => g.interior === 'vault', onUse: () => this.leave() });
    // ---- logic plates ----
    PLATE_POS.forEach(([px, pz], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 3.3), new THREE.MeshBasicMaterial({ color: PLATE_COL[i] }));
      m.position.set(X + px, Y + 0.17, pz); this.group.add(m); this.plateGlow.push(m);
      const a = Math.atan2(px, pz - 45);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.2), new THREE.MeshBasicMaterial({ color: PLATE_COL[i] }));
      l.position.set(X + Math.sin(a) * 1.02, Y + 3.2, 45 + Math.cos(a) * 1.02); l.rotation.y = a; this.group.add(l); this.lamps.push(l);
    });
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0x20262c }));
      p.position.set(X + (i - 1) * 1.1, Y + 6.3, 30.95); this.group.add(p); this.pips.push(p);
    }
    // ---- ascent movers ----
    const mv = (w: number, d: number, path: (t: number, out: THREE.Vector3) => void, trim?: number) => {
      const mesh = platMesh(w, d, trim); this.group.add(mesh);
      return g.movers.add(mesh, [w / 2, 0.25, d / 2], path, { tag: 'metal', offsetY: -0.25 });
    };
    const ease = (t: number, period: number, hold = 0.18) => { const p = (t / period) % 1, tri = p < 0.5 ? p * 2 : 2 - p * 2; const e = clamp((tri - hold) / (1 - hold * 2), 0, 1); return e * e * (3 - 2 * e); };
    // 1: sweeps east-west from the second step to the east landing
    mv(3.2, 3.2, (t, o) => { o.set(X - 3.6 + ease(t, 7) * 6.6, Y + 2.9, -24.2); });
    // 2: lift from the step (4.2) up to the north gallery (9)
    mv(3.2, 3.2, (t, o) => { o.set(X + 7.2, Y + 4.2 + ease(t + 1.5, 8) * 4.8, -36.2); });
    // 3: carries from the gallery south and up to the balcony
    mv(3.4, 3.4, (t, o) => { const e = ease(t + 3, 9); o.set(X - 0.5, Y + 9 + e * 3.6, -35.4 + e * 17.5); });
    // 4: balcony north and up to the top landing
    mv(3.4, 3.4, (t, o) => { const e = ease(t + 0.5, 9); o.set(X + 5.5 - e * 2, Y + 12.6 + e * 3.4, -18.0 - e * 18.4); });
    // express lift (unlocks once the gallery has been reached): floor -> gallery
    this.express = mv(3.6, 3.6, (t, o) => { o.set(X - 7.5, Y + 0.3 + ease(t, 9, 0.2) * 8.7, -35.6); }, PAL.amber);
    this.express.active = false;
    this.expressLamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3c1a }));
    this.expressLamp.position.set(X - 9.4, Y + 2.2, -35.6); this.group.add(this.expressLamp);
    // light shafts down the ascent
    for (const [sx, sz] of [[-6, -20], [6, -32], [0, -27]] as const) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, UP + 8, 12, 1, true), shaftMat(0x7fe6ff, 0.5));
      s.position.set(X + sx, Y + (UP + 8) / 2, sz); s.rotation.x = Math.PI; this.group.add(s);
    }
    // ---- boss hall: chest + exit portal ----
    this.chest = new THREE.Group();
    {
      const cg = new Geo();
      cg.box(1.7, 0.8, 1.1, { at: [0, 0.4, 0], color: PAL.orangeDeep, layer: T.CRATE, uv: 'fit', bevel: 0.06 });
      cg.box(1.8, 0.14, 1.2, { at: [0, 0.14, 0], color: PAL.slateDeep, layer: T.METAL }); cg.box(1.8, 0.1, 1.2, { at: [0, 0.74, 0], color: PAL.slateDeep, layer: T.METAL });
      cg.box(0.3, 0.34, 0.1, { at: [0, 0.62, 0.58], color: PAL.cyan, emit: 2.5 });
      this.chest.add(cg.mesh(worldMat()));
      const lg = new Geo();
      lg.box(1.7, 0.36, 1.1, { at: [0, 0.18, 0.55], color: PAL.orange, layer: T.CRATE2, uv: 'fit', bevel: 0.1 });
      lg.box(1.8, 0.1, 1.2, { at: [0, 0.06, 0.55], color: PAL.slateDeep, layer: T.METAL });
      this.chestLid = lg.mesh(worldMat()); this.chestLid.position.set(0, 0.8, -0.55); this.chest.add(this.chestLid);
    }
    this.chest.position.set(X, Y + UP + 1.0, -78.5); this.chest.visible = false; this.group.add(this.chest);
    g.interact.add({ id: 'vault_chest', pos: new THREE.Vector3(X, Y + UP + 1, -77.2), radius: 2.8, icon: 'bag', priority: 2, label: "Open the examiner's chest",
      enabled: () => g.interior === 'vault' && this.stage === 'done' && !this.looted, onUse: () => this.loot() });
    this.exitPortal = portalMat(0x3fe3ff, 0xffffff); this.exitPortal.uniforms.uOn.value = 0;
    const ep = new THREE.Mesh(new THREE.CircleGeometry(2.9, 40), this.exitPortal);
    ep.position.set(X, Y + UP + 5.6, -86.9); this.group.add(ep);
    this.exitShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 13, 16, 1, true), shaftMat(0x3fe3ff, 0.9));
    this.exitShaft.position.set(X, Y + UP + 6.5, -83.5); this.exitShaft.visible = false; this.group.add(this.exitShaft);
    g.interact.add({ id: 'vault_exit', pos: new THREE.Vector3(X, Y + UP + 1, -83.5), radius: 3.2, icon: 'star', priority: 1, label: 'Return to the surface',
      enabled: () => g.interior === 'vault' && this.stage === 'done', onUse: () => this.leave() });

    g.hooks.enterVault = () => this.enter();
    g.addSystem(this);
  }

  private door(z:number, y:number, half:number, h:number):Door {
    const mesh=new THREE.Group();
    for(const side of [-1,1]){
      const leaf=new Geo(), cx=side*half/2;
      for(let i=0;i<5;i++) leaf.box(half/5-0.015,h-0.04,0.32,
        {at:[side*(i+0.5)*half/5,h/2,0],color:i%3?0x635744:0x70614a,layer:T.TIMBER,uvScale:0.62});
      for(const face of [-1,1]){
        for(const py of [0.46,h*0.54,h-0.43]){
          leaf.box(half,0.25,0.12,{at:[cx,py,face*0.20],color:CAST_IRON,layer:T.METAL});
          for(const i of [0.16,0.80])leaf.cyl(0.078,0.084,0.10,6,
            {at:[side*i*half,py,face*0.29],rot:[Math.PI/2,0,0],color:BRONZE,layer:T.METAL});
        }
        leaf.box(0.13,h,0.14,{at:[side*0.09,h/2,face*0.21],color:BRONZE,layer:T.METAL});
        leaf.torus(0.25,0.048,6,14,{at:[side*0.39,h*0.47,face*0.26],color:BRONZE,layer:T.METAL});
      }
      mesh.add(leaf.mesh(worldMat()));
    }
    mesh.position.set(X,Y+y,z);this.group.add(mesh);
    return {mesh,col:null,open:0,want:false,x:X,y:Y+y,z,half};
  }
  private poseDoor(d:Door){
    const offset=d.open*d.open*(3-2*d.open)*(d.half+0.12);
    d.mesh.children[0].position.x=-offset;
    d.mesh.children[1].position.x=offset;
    d.mesh.visible=d.open<1;
  }
  private setDoor(i: number, open: boolean, snap = false) {
    const d = this.doors[i], g = this.game;
    if (d.want !== open && !snap) g.sfx(open ? 'gate_open' : 'gate_close', { pos: d.mesh.position });
    d.want = open;
    if (!open && !d.col) d.col = g.physics.addBox(d.x, d.y + 4, d.z, d.half + 0.4, 5, 0.5);
    else if (open && d.col) { g.physics.remove(d.col); d.col = null; }
    if (snap) { d.open = open ? 1 : 0; this.poseDoor(d); }
  }

  enter() {
    const g = this.game;
    void g.travel({ x: X, y: Y, z: 69, yaw: Math.PI, interior: 'vault', look: LOOK, onArrive: () => {
      this.group.visible = true;
      this.reset();
      g.zoneName = 'Training Vault'; g.zoneDanger = true;
      g.hud.banner('TRAINING VAULT', 'Logic · Combat · Ascent · Examination', '');
    } });
  }
  leave() {
    const g = this.game, P = VAULT_PORTAL;
    void g.travel({ x: P.x - 4, y: g.terrain.h(P.x - 4, P.z), z: P.z, yaw: -Math.PI / 2, interior: null, onArrive: () => this.shutdown() });
  }
  private shutdown() {
    const g = this.game;
    if (this.stage === 'intro') { if (g.cameraRig.cine) g.cameraRig.endCine(); g.player.controllable = true; }
    this.group.visible = false; this.stage = 'idle'; this.exam.stop();
    g.combat.checkpoint = null; g.mobs.bounds = null; g.musicOverride = null;
    for (let i = 0; i < 4; i++) this.setDoor(i, true, true);
  }
  /** Fresh run. */
  private reset() {
    const g = this.game;
    this.stage = 'logic'; this.round = 0; this.step = 0; this.wave = -1; this.waveMobs.length = 0; this.warden = null;
    this.looted = false; this.chest.visible = false; this.chestOpen = 0; this.chestLid.rotation.x = 0;
    this.exitPortal.uniforms.uOn.value = 0; this.exitShaft.visible = false;
    this.setDoor(0, false, true); this.setDoor(1, true, true); this.setDoor(2, false, true); this.setDoor(3, true, true);
    for (const p of this.pips) (p.material as THREE.MeshBasicMaterial).color.setHex(0x20262c);
    this.newSeq();
    g.musicOverride = 'dungeon';
    g.combat.checkpoint = { x: X, y: Y, z: 69, yaw: Math.PI, onRespawn: () => this.onRespawn() };
    g.mobs.bounds = (pos, r) => this.clamp(pos, r);
  }
  private onRespawn() {
    const g = this.game;
    g.mobs.clear(); g.combat.clearShots();
    this.waveMobs.length = 0; this.warden = null; this.exam.stop();
    if (this.stage === 'combat' || this.stage === 'combatWait') { this.stage = 'combatWait'; this.wave = -1; this.setDoor(1, true); this.setDoor(2, false); }
    if (this.stage === 'boss' || this.stage === 'intro' || this.stage === 'bossWait') { this.stage = 'bossWait'; this.setDoor(3, true); g.musicOverride = 'dungeon'; }
  }
  private clamp(pos: THREE.Vector3, r: number) {
    if (pos.z < -42) { pos.x = clamp(pos.x, X - 17 + r, X + 17 - r); pos.z = clamp(pos.z, -87 + r, -43.5 - r); }
    else { pos.x = clamp(pos.x, X - 13.2 + r, X + 13.2 - r); pos.z = clamp(pos.z, -7 + r, 25 - r); }
  }
  private checkpoint(z: number, y = Y) { const c = this.game.combat.checkpoint; if (c) { c.z = z; c.y = y; } }

  // ---------------------------------------------------------------- logic
  private newSeq() {
    const n = 3 + this.round;
    this.seq.length = 0;
    let last = -1;
    for (let i = 0; i < n; i++) { let k = Math.floor(Math.random() * 4); if (k === last) k = (k + 1) % 4; this.seq.push(k); last = k; }
    this.step = 0; this.showT = -1.2;
  }
  private updateLogic(dt: number) {
    const g = this.game, p = g.player.pos;
    // sequence playback on the pylon lamps (and the plates themselves) until the player starts answering
    let lit = -1;
    if (this.step === 0 && this.errT <= 0) {
      this.showT += dt;
      const per = 0.62, total = this.seq.length * per + 1.6;
      if (this.showT > total) this.showT = 0;
      const k = Math.floor(this.showT / per);
      if (this.showT >= 0 && k < this.seq.length && this.showT - k * per < per * 0.72) {
        lit = this.seq[k];
        if (this.lastShown !== k) { this.lastShown = k; if (Math.abs(p.z - 45) < 16) g.sfx('plate_click', { pitch: 0.8 + lit * 0.14, vol: 0.5 }); }
      } else this.lastShown = -1;
    }
    this.errT = Math.max(0, this.errT - dt);
    // stepping on plates
    let on = -1;
    if (g.player.grounded) PLATE_POS.forEach(([px, pz], i) => { if (Math.abs(p.x - (X + px)) < 1.75 && Math.abs(p.z - pz) < 1.75 && Math.abs(p.y - Y) < 1) on = i; });
    if (on !== this.on) {
      this.on = on;
      if (on >= 0 && this.errT <= 0) {
        this.plateT[on] = 1;
        if (this.seq[this.step] === on) {
          this.step++;
          g.sfx('plate_click', { pitch: 0.8 + on * 0.14 }); g.haptic(12);
          g.fx.ring(new THREE.Vector3(X + PLATE_POS[on][0], Y + 0.25, PLATE_POS[on][1]), 2.6, PLATE_COL[on], 0.45, 2.5);
          if (this.step >= this.seq.length) {
            (this.pips[this.round].material as THREE.MeshBasicMaterial).color.setRGB(0.6, 4, 5);
            this.round++;
            g.sfx('quest_progress');
            if (this.round >= 3) {
              this.stage = 'combatWait'; this.setDoor(0, true);
              g.hud.banner('CHAMBER CLEARED', 'Logic certified', ''); g.sfx('secret');
              g.state.addXp(400);
            } else { g.hud.toast(`Sequence ${this.round} / 3`, 'good', 'Watch the pylon'); this.newSeq(); }
          }
        } else {
          this.step = 0; this.errT = 0.9; this.showT = -0.9;
          g.sfx('ui_error'); g.cameraRig.shake(0.15); g.haptic(30);
          g.hud.toast('Wrong plate', 'warn', 'The pylon repeats the order');
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      this.plateT[i] = Math.max(0, this.plateT[i] - dt * 2.2);
      const k = this.errT > 0 ? 0 : Math.max(lit === i ? 1 : 0, this.plateT[i], this.on === i ? 0.7 : 0);
      const c = (this.plateGlow[i].material as THREE.MeshBasicMaterial).color.setHex(this.errT > 0 ? 0xff2a1a : PLATE_COL[i]);
      c.multiplyScalar(this.errT > 0 ? 1.5 + Math.sin(this.t * 40) : 0.18 + k * 3.2);
      (this.lamps[i].material as THREE.MeshBasicMaterial).color.setHex(PLATE_COL[i]).multiplyScalar(0.12 + (lit === i ? 4.5 : 0) + this.plateT[i] * 1.5);
    }
  }
  private lastShown = -1;

  // ---------------------------------------------------------------- combat
  private spawnWave(i: number) {
    const g = this.game, lvl = clamp(g.state.d.level, 10, 12);
    g.hud.banner(`WAVE ${i + 1} / ${FIGHT.length}`, i === FIGHT.length - 1 ? 'The Proctor' : '', 'danger'); g.sfx('wave_start');
    let k = 0;
    for (const [kind, n, variant, name] of FIGHT[i]) for (let j = 0; j < n; j++) {
      const c = k++ % 4, x = X + (c & 1 ? 11 : -11) + rand(-1, 1), z = 9 + (c & 2 ? 13.5 : -13.5) + rand(-1, 1);
      g.mobs.after(0.22 * k, null, () => {
        if (this.stage !== 'combat') return;
        const m = g.mobs.spawn(kind, { level: lvl, variant: variant ?? 'normal', name, x, z, floor: Y, aggro: true, leash: 400, xpMul: 0.9 });
        this.waveMobs.push(m); g.fx.ring(m.pos, 3, 0xff8a2e, 0.5, 2);
      });
    }
    this.waveDelay = 0.22 * k + 0.6;
  }
  private updateCombat(dt: number) {
    const g = this.game, p = g.player.pos;
    if (this.stage === 'combatWait') {
      if (p.z < 21.5 && p.z > -8 && !g.player.dead) { this.stage = 'combat'; this.wave = 0; this.setDoor(1, false); this.checkpoint(40); this.spawnWave(0); }
      return;
    }
    this.waveDelay -= dt;
    const alive = this.waveMobs.filter((m) => m.alive).length;
    g.hud.setTimer('Chamber 2 · Combat', `WAVE ${this.wave + 1} / ${FIGHT.length}`, `${alive} left`);
    if (this.waveDelay <= 0 && alive === 0) {
      this.waveMobs.length = 0;
      if (this.wave >= FIGHT.length - 1) {
        this.stage = 'ascent'; this.setDoor(1, true); this.setDoor(2, true);
        g.hud.banner('CHAMBER CLEARED', 'Combat certified', ''); g.sfx('wave_clear');
        g.state.d.hp = g.state.maxHp; g.fx.heal(p);
        this.checkpoint(-10);
      } else { this.wave++; this.waveDelay = 99; g.state.d.hp = Math.min(g.state.maxHp, g.state.d.hp + g.state.maxHp * 0.2); g.mobs.after(1.6, null, () => { if (this.stage === 'combat') this.spawnWave(this.wave); }); }
    }
  }

  // ---------------------------------------------------------------- boss
  private startBoss() {
    const g = this.game, lvl = 12;
    this.stage = 'intro'; this.setDoor(3, false); this.checkpoint(-36, Y + UP + 0.2);
    const c = g.combat.checkpoint; if (c) { c.x = X; }
    const m = g.mobs.spawn('warden', { level: lvl, x: X, z: -74, floor: Y + UP, aggro: false, leash: 400, name: 'Vault Warden' });
    m.yaw = 0; this.warden = m;
    // boss-side weapon balance by the class in hand (data/bosses.ts)
    const hit = m.takeHit.bind(m);
    m.takeHit = (h) => hit({ ...h, dmg: h.dmg * BOSS_TAKEN.warden[g.combat.kind] });
    g.musicOverride = 'boss'; g.sfx('elite_roar', { pos: m.pos });
    g.player.controllable = false;
    const from = new THREE.Vector3(X + 7, Y + UP + 2.2, -60), to = new THREE.Vector3(X - 3, Y + UP + 3.4, -66);
    g.cameraRig.startCine({ pos: (t) => from.clone().lerp(to, Math.min(1, t / 2.8)), look: () => new THREE.Vector3(X, Y + UP + 2.2, -74), fov: 48 });
    g.hud.banner('VAULT WARDEN', 'Chief Examiner', 'danger');
    g.mobs.after(2.9, null, () => {
      g.cameraRig.endCine(); g.player.controllable = true;
      if (this.warden?.alive) { this.warden.aggro = true; this.stage = 'boss'; }
    });
    m.onPhase = (ph) => {
      g.hud.banner(ph === 2 ? 'EXAM: PRACTICAL' : 'EXAM: FINAL', ph === 2 ? 'The Warden calls its drones' : 'Answer the lamps to break it', 'danger');
      g.sfx('elite_roar', { pos: m.pos }); g.cameraRig.shake(0.5); g.fx.play('boss.phase', m.pos, undefined, 0x7ff0ff, m.radius, ph);
      if (ph === 3) {
        // the final: the shield plates blow off and the core runs hot. It hits harder and faster
        // (sweeping beam that the pillars stop, triple rings, a slam that chases, lines across the
        // hall) and only a right answer on the lamps puts it down for a real beating.
        const c = m.center(new THREE.Vector3());
        g.fx.chunks(c, 22, [0x5b6470, 0x383e47, 0xf28a2e], 12, 0.4); g.fx.explosion(c, 1.4, 0x7ff0ff);
        m.dmgTakenMul = 0.85;
        this.exam.start(m);
      }
    };
    m.onDeath = () => {
      this.exam.stop();
      this.stage = 'done'; this.setDoor(3, true);
      g.mobs.clear((x) => x !== m);
      g.musicOverride = 'victory';
      g.mobs.after(4.2, null, () => { if (g.interior === 'vault') g.musicOverride = 'dungeon'; });
      g.slowMo(0.25, 1.6); g.cameraRig.shake(0.8);
      g.hud.banner('CERTIFIED', 'The Vault Warden is defeated', 'level');
      const first = !g.state.flag('vault_clear');
      g.state.setFlag('vault_clear');
      if (first) g.state.addXp(3000);
      this.chest.visible = true; this.exitShaft.visible = true;
      g.fx.levelUp(this.chest.position);
    };
  }
  private loot() {
    const g = this.game, st = g.state, pos = this.chest.position.clone().add(new THREE.Vector3(0, 0.8, 0.4));
    this.looted = true; g.sfx('chest_open'); g.haptic(30);
    const first = !st.flag('vault_chest');
    st.setFlag('vault_chest');
    g.loot.scrip(pos, first ? 800 : 250, 1.6); g.loot.item(pos, 'core', first ? 2 : 1, 1.4); g.loot.item(pos, 'cell', 3, 1.4); g.loot.item(pos, 'lens', 3, 1.4); g.loot.item(pos, 'kit', 2, 1.4);
    if (first) g.loot.item(pos, 'cog', 1, 1.4);
    g.fx.emit(pos, { count: 26, speed: [2, 6], up: 5, life: [0.5, 1.1], size: [0.15, 0.4], color: 0xffd23a, color2: 0x3fe3ff, glow: 3, gravity: 6, sprite: SP.STAR });
  }

  update(dt: number, rdt: number) {
    const g = this.game;
    if (this.stage === 'idle') return;
    if (g.interior !== 'vault') { if (!g.travelling) this.shutdown(); return; }   // left by some other road (Return to Brasswick, dev teleport)
    this.t += rdt;
    const p = g.player.pos;
    g.mirror.show(g.player.root);
    for (const m of g.mobs.list) g.mirror.show(m.rig.root);
    for (const d of this.doors) {
      const target = d.want ? 1 : 0;
      if (d.open !== target) {
        d.open = target > d.open ? Math.min(1, d.open + rdt / 0.9) : Math.max(0, d.open - rdt / 0.4);
        this.poseDoor(d);
      }
    }
    if (this.stage === 'logic') this.updateLogic(dt);
    else {
      for (let i = 0; i < 4; i++) { (this.plateGlow[i].material as THREE.MeshBasicMaterial).color.setHex(PLATE_COL[i]).multiplyScalar(0.9); (this.lamps[i].material as THREE.MeshBasicMaterial).color.setHex(PLATE_COL[i]).multiplyScalar(1.2); }
    }
    if (this.stage === 'combatWait' || this.stage === 'combat') this.updateCombat(dt);
    if (this.stage === 'ascent' || this.stage === 'bossWait') {
      if (!this.reachedGallery && p.y > Y + 8.6 && p.z < -36 && g.player.grounded) {
        this.reachedGallery = true; this.express.active = true;
        (this.expressLamp.material as THREE.MeshBasicMaterial).color.setRGB(0.5, 5, 1.2);
        g.hud.toast('Express lift online', 'good', 'A way back up if you fall'); g.sfx('lift_start');
      }
      if (p.z < -45.5 && p.y > Y + UP - 1 && !g.player.dead) this.startBoss();
    }
    if (this.stage === 'boss') {
      this.exam.update(dt);
      // broken under a quarter of its health, however it got there: the finisher ends the exam
      const w = this.warden;
      if (w?.alive && w.state === 'broken' && w.hpFrac <= 0.25) w.freeFinish = Math.max(w.freeFinish, 0.3);
    }
    if (this.stage === 'done') {
      const u = this.exitPortal.uniforms.uOn; u.value = Math.min(1, u.value + rdt * 0.8);
      if (this.looted && this.chestOpen < 1) { this.chestOpen = Math.min(1, this.chestOpen + rdt * 3); this.chestLid.rotation.x = -1.9 * (1 - Math.pow(1 - this.chestOpen, 3)); }
    }
  }
}

export function start(game: Game) { (game as any).vault = new Vault(game); }
