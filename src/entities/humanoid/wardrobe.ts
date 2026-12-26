import * as THREE from 'three';
import type { HumanoidRig, WeaponModel } from './types';
import { Geo } from '../../gfx/geo';
import { WorldMaterial } from '../../gfx/material';
import { T } from '../../gfx/textures';
import type { Keepsake } from '../../data/economy';

const pi = Math.PI;
const brass = { color: 0xe0ad61, layer: T.BRASS, uvScale: 4 };
const steel = { color: 0x94a9af, layer: T.METAL, uvScale: 4 };
const iron = { color: 0x394452, layer: T.METAL, uvScale: 3 };
const lamp = { color: 0xffbf57, emit: .47 };
const enamel = { color: 0x286675, layer: T.METAL, uvScale: 4 };
const signal = { color: 0x71f6ec, emit: .42 };

/** A lathed shell with turned lip, in head space. The socket is at skull centre. */
function cap(g: Geo, color: number) {
  g.push().scale(1, 1, 1.1);
  g.cyl(.205, .197, .048, 20, { ...iron, at: [0, .078, 0] });
  g.cyl(.201, .205, .012, 20, { ...brass, at: [0, .06, 0] });
  const rings = [[.099, .206], [.158, .186], [.198, .134], [.214, .065], [.216, .004]];
  for (let i = 1; i < rings.length; i++) {
    const [y, r] = rings[i], [y0, r0] = rings[i - 1];
    g.cyl(r, r0, y - y0, 20, { at: [0, (y + y0) / 2, 0], color, layer: T.METAL, uvScale: 4, grad: .86 });
  }
  for (let i = 0; i < 10; i++) {
    g.push().rotateY(i * pi / 5).ico(.009, 0, { ...brass, at: [0, .083, .205] }).pop();
  }
  g.pop();
}

function headdress(g: Geo, k: Keepsake) {
  const paint = { ...steel, color: k.tint };
  cap(g, k.tint);
  switch (k.id) {
    case 'gatecrasher':
      // A mite's split shell and two sprung feelers, each with a light under its cap.
      for (const s of [-1, 1]) {
        g.push().scale(s, 1, 1);
        g.tube([[.081, .175, .082], [.123, .295, .093], [.208, .364, .065]], .014, 6, { ...iron, div: 7 });
        g.cyl(.032, .044, .044, 8, { ...brass, at: [.092, .198, .085], rot: [0, 0, -.36] });
        g.ico(.034, 1, { ...lamp, at: [.21, .365, .065] });
        g.tube([[.015,.103,.219], [.027,.191,.123], [.032,.219,0], [.022,.191,-.119], [.015,.096,-.22]], .009, 5, { ...brass, div: 13 });
        g.pop();
      }
      break;
    case 'big_pallet':
      for (const s of [-1, 1]) {
        g.push().scale(s, 1, 1).translate(.184, .098, 0);
        g.cyl(.085, .085, .059, 10, { ...iron, rot: [0, 0, pi/2] });
        g.extrude([[0,-.042],[.115,-.042],[.18,.017],[.224,.214],[.183,.199],[.123,.045],[0,.042]], .076, paint);
        for (let i = 0; i < 2; i++) g.box(.031,.088,.08,{ ...iron, at: [.04+i*.052,0,0], rot:[0,0,-.32] });
        g.box(.057,.034,.083,{ ...brass, at: [.186,.155,0], rot: [0,0,-.26] });
        g.pop();
      }
      break;
    case 'plumb_prime':
      for (const s of [-1, 1]) {
        g.push().scale(s, 1, 1).translate(.19,.078,0).rotateY(.47);
        for (let i = 0; i < 3; i++) {
          g.push().rotateZ(.76-i*.48).translate(0,0,-i*.012);
          g.extrude([[0,-.036],[.19-.022*i,-.021],[.268-.035*i,.044],[.069,.036]], .026, i === 1 ? steel : paint);
          g.box(.154,.01,.034,{ ...brass, at: [.107,0,0] });
          g.pop();
        }
        g.cyl(.062,.062,.122,10,{ ...brass, rot:[pi/2,0,0] });
        g.cyl(.04,.04,.134,10,{ ...signal, rot:[pi/2,0,0] });
        g.pop();
      }
      break;
    case 'slag_boss':
      // Flip-up smoked visor with two ratchets. Open position keeps the eyes clear in dialogue.
      g.box(.343,.176,.057,{ ...iron, at:[0,.158,.189], bevel:.024, rot:[-.23,0,0] });
      g.box(.29,.106,.024,{ ...brass, at:[0,.161,.216], bevel:.008, rot:[-.23,0,0] });
      g.box(.26,.08,.021,{ ...enamel, at:[0,.164,.228], bevel:.007, rot:[-.23,0,0] });
      for (const s of [-1,1]) {
        g.beam([s*.195,.067,0],[s*.15,.135,.197],.04,.054,paint);
        g.cyl(.067,.067,.052,10,{ ...brass, at:[s*.195,.067,0], rot:[0,0,pi/2] });
        g.cyl(.045,.045,.06,8,{ ...iron, at:[s*.197,.067,0], rot:[0,0,pi/2] });
      }
      for (let i = -2; i <= 2; i++) g.box(.022,.075,.037,{ ...lamp, at:[i*.047,.118,-.204+Math.abs(i)*.012], rot:[.3,-i*.22,0] });
      break;
    case 'old_reliable':
      for (let i = 0; i < 7; i++) {
        g.push().rotateY(i*2*pi/7).translate(0,.1,.202).rotateX(.29);
        g.extrude([[-.068,0],[-.041,.13],[-.055,.174],[.055,.174],[.041,.13],[.068,0]],.034,brass);
        g.box(.06,.06,.046,{ ...iron, at:[0,.091,0], rot:[0,0,pi/4], bevel:.005 });
        g.ico(.026,0,{ ...signal, at:[0,.091,.019] });
        g.pop();
      }
      break;
    case 'foreman':
      g.cyl(.266,.204,.103,18,{ ...paint, at:[0,.154,0], rot:[.17,0,0] });
      g.cyl(.249,.266,.035,18,{ ...brass, at:[0,.22,.011], rot:[.17,0,0] });
      g.cyl(.19,.25,.028,18,{ ...paint, at:[0,.25,.016], rot:[.17,0,0] });
      g.cyl(.188,.183,.021,18,{ ...iron, at:[0,.046,.144], scale:[1,1,.87], rot:[.13,0,0] });
      g.box(.112,.112,.036,{ ...brass, at:[0,.122,.248], rot:[0,0,pi/4], bevel:.013 });
      g.box(.064,.064,.049,{ ...signal, at:[0,.122,.248], rot:[0,0,pi/4], bevel:.009 });
      break;
  }
}

/** Match the rolled edge of Rook's existing arm cop. The arm's local X is reversed in the bind pose. */
function pauldrons(g: Geo, tier: number, sign: number) {
  g.scale(sign,1,1).translate(-.019,-.004,0).rotateZ(.21);
  const vtx = new THREE.Vector3(), rot = new THREE.Matrix4().makeRotationZ(.21);
  for (let i = 0; i < tier; i++) {
    const y = .03 - i*.043, r = .144 - i*.006;
    // A tapered bank of overlapping lames. Cut the inner half away to leave the armpit free.
    const arc = (t: number, radius: number, h: number): [number,number,number] =>
      [-radius*Math.cos(t), h + .018*Math.sin(t)**2, radius*1.06*Math.sin(t)];
    const points = Array.from({length:13}, (_, j) => (j - 6)*.268);
    const col = i % 2 === 0 ? enamel : iron;
    const color = new THREE.Color(col.color);
    // Roll both edges back into the older steel cop. The underside shows in an overhead strike.
    const rows = [[r-(i ? .029 : .076),.012,.84,.7], [r-.014,.006,.48,1.25],
                  [r,-.032,.25,.85], [r-.032,-.039,-.96,.45]];
    const base = g.vertexCount;
    for (const [radius,offset,ny,light] of rows) {
      const k = Math.sqrt(1-ny*ny);
      for (const t of points) {
        g.worldPoint(...arc(t,radius,y+offset),vtx);
        g.pos.push(vtx.x,vtx.y,vtx.z);
        vtx.set(-k*Math.cos(t),ny,k*Math.sin(t)).transformDirection(rot);
        g.nor.push(sign*vtx.x,vtx.y,vtx.z);
        g.col.push(color.r*light,color.g*light,color.b*light);
        g.uv.push(t*.3,offset*4);
        g.lay.push(col.layer); g.emi.push(0);
      }
    }
    for (let row=0; row<rows.length-1; row++) {
      for (let j=0; j<points.length-1; j++) {
        const a = base+row*points.length+j, b = a+points.length;
        if (sign === 1) g.idx.push(a,b+1,a+1,a,b,b+1);
        else g.idx.push(a,a+1,b+1,a,b+1,b);
      }
    }
    g.tube(points.map(t => arc(t,r,y-.032)),.005,5,{...brass,div:12});
    for (const s of [-1,1]) g.ico(.009,0,{...brass,at:arc(s*1.32,r-.006,y-.016)});
  }
}

function greave(g: Geo, tier: number) {
  // Warm spring bands high on the calf read above grass. No new geometry below the ankle.
  g.translate(0,-.157,.004);
  g.cyl(.116,.114,.057,14,{...enamel,scale:[1,1,1.04]});
  for (const s of [-1,1]) {
    g.cyl(.117,.117,.012,14,{...brass,at:[0,s*.025,0],scale:[1,1,1.04]});
    g.box(.046,.046,.022,{...lamp,at:[0,0,s*.12],rot:[0,0,pi/4],bevel:.005});
  }
  for (let i = 1; i < tier; i++) {
    g.push().translate(.106,-.044*i,.017);
    g.extrude([[-.026,-.048],[.047,-.021],[.09,.068],[.044,.052],[0,.005]],.042,i === 1 ? brass : steel);
    g.box(.039,.016,.048,{...signal,at:[.04,.008,0],rot:[0,0,.94]});
    g.pop();
  }
}

/** A hot-set collar with a bright maker's mark for each temper. No change to the hit sockets. */
function temper(g: Geo, weapon: WeaponModel, tier: number) {
  const gun = weapon.kind === 'rifle' || weapon.kind === 'crossbow';
  const hot = tier >= 5 ? signal : lamp;
  if (weapon.kind === 'bow') {
    // Split the tally between the ends of the rigid grip. The outer limbs bend on draw.
    const compound = weapon.id === 'tension_bow';
    const sweep = compound ? .021 : weapon.id === 'arcstring' ? .013 : .002;
    for (const s of [-1,1]) {
      g.push().translate(0,s*.126,sweep).rotateX(s*(compound ? .42 : -.2));
      g.cyl(.04,.04,.07,10,iron);
      for (const n of [-1,1]) g.cyl(.044,.044,.011,10,{...brass,at:[0,n*.035,0]});
      for (let i = s > 0 ? 0 : 1; i < tier; i += 2) {
        g.cyl(.042,.042,.012,10,{...hot,at:[0,s*(Math.floor(i/2)-1)*.02,0]});
      }
      g.pop();
    }
    return;
  }
  if (gun) {
    const p = weapon.tip.position;
    g.translate(0,p.y,p.z-.115).rotateX(pi/2);
  } else if (weapon.kind === 'spear') g.translate(0,weapon.base.position.y-.045,0);
  else g.translate(0,.117,.01);
  const blade = weapon.kind === 'sword';
  if (blade) g.scale(.66,.82,.81);
  else g.scale(.83,.91,.83);
  g.cyl(.056,.05,.107,10,{...iron,scale:[1,1,blade?1.48:1]});
  for (const s of [-1,1]) {
    g.cyl(.058,.058,.018,10,{...brass,at:[0,s*.05,0],scale:[1,1,blade?1.51:1]});
    if (blade) {
      g.push().scale(1,1,s);
      g.beam([0,0,.045],[0,.034,.171],.06,.047,{...brass,bevel:.006});
      g.box(.054,.073,.056,{...iron,at:[0,.043,.163],rot:[.43,0,0],bevel:.009});
      g.box(.058,.037,.031,{...hot,at:[0,.045,.164],rot:[.43,0,0]});
      g.pop();
    }
  }
  for (let i=0; i<tier; i++) {
    const y = .084+i*.036;
    if (blade) {
      g.box(.053,.023,.071,{...brass,at:[0,y,.009],rot:[.36,0,0]});
      g.box(.056,.014,.053,{...hot,at:[0,y,.009],rot:[.36,0,0]});
    } else {
      g.cyl(.044,.044,.021,8,{...hot,at:[0,-y,0]});
    }
  }
}

export interface Outfit { armor: number; boots: number; forge: number; hat?: Keepsake }

/** Body and portrait share fittings. One merged surface per moving joint, rebuilt only on change. */
export class Wardrobe {
  private material = new WorldMaterial({ rim: true });
  private parts = new Map<string, { mesh: THREE.Mesh; tier: number }>();
  private limbs: { side: string; sign: number; arm?: THREE.Object3D; shin?: THREE.Object3D }[];
  constructor(private rig: HumanoidRig, private show?: (camera: THREE.Camera) => boolean) {
    this.limbs = ['L','R'].map(side => ({
      side, sign: side === 'L' ? 1 : -1,
      arm: rig.root.getObjectByName('armU_'+side), shin: rig.root.getObjectByName('shin_'+side),
    }));
  }

  private fit(key: string, node: THREE.Object3D | undefined, tier: number, draw: (g: Geo) => void) {
    const old = this.parts.get(key);
    if (old && old.tier === tier && old.mesh.parent === node) return;
    if (old) {
      old.mesh.removeFromParent();
      old.mesh.geometry.dispose();
      this.parts.delete(key);
    }
    if (!tier || !node) return;
    const g = new Geo();
    draw(g);
    const mesh = g.mesh(this.material, false);
    mesh.name = 'Pim/' + key;
    // Ask at draw time so even the first frame of a switch to the eye camera is safe.
    if (this.show) mesh.onBeforeRender = (_r,_s,cam,geo) => {
      geo.setDrawRange(0,this.show!(cam) ? Infinity : 0);
    };
    node.add(mesh);
    this.parts.set(key, {mesh, tier});
  }
  dress(weapon: WeaponModel | null, o: Outfit) {
    // Bound procedural geometry even on an imported or edited save.
    const armor = Math.min(5,Math.max(0,o.armor|0));
    const boots = Math.min(3,Math.max(0,o.boots|0));
    const forge = Math.min(6,Math.max(0,o.forge|0));
    this.rig.setWorkshopArmor?.(armor,boots);
    weapon?.setForgeTier?.(forge);
    this.fit('headpiece', this.rig.sockets.head, o.hat?.slot ?? 0, g => headdress(g,o.hat!));
    this.fit('forge', weapon?.object, forge, g => temper(g,weapon!,forge));
    for (const {side,sign,arm,shin} of this.limbs) {
      this.fit('guard'+side,arm,armor,g => pauldrons(g,armor,sign));
      this.fit('spring'+side,shin,boots,g => greave(g.scale(sign,1,1),boots));
    }
  }
  dispose() {
    for (const {mesh} of this.parts.values()) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.parts.clear();
    this.material.dispose();
  }
}
