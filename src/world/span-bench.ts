import * as THREE from 'three';
import type { Game } from '../game';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { BED, KEY_LENGTH, KEY_RISE, SEAT, loadPose, workshops, type LoadPose } from '../systems/load-test';
import { pixelText } from './props';

// On the stone landing, inside the east arch of the quest hall. The entire
// machine fits behind the stair rail, clear of Ines and the street.
export const BENCH = { x: -58.125, y: 1.63, z: -7.33 };
const iron = { color: 0x25313a, layer: T.METAL, emit: .13 };
const brass = { color: 0xc79048, layer: T.BRASS, emit: .28 };
const oak = { color: 0x874628, layer: T.TIMBER, emit: .18 };
const honey = { color: 0xd88d48, layer: T.TIMBER, emit: .27 };
const teal = { color: 0x1e827c, layer: T.METAL, emit: .24 };
const enamel = { color: 0xffdb97, layer: T.FLAT, emit: .42 };
const jack = { color: 0xffa325, layer: T.METAL, emit: .47 };
const key = { color: 0x44ffdf, layer: T.TIMBER, emit: .45 };
const red = { color: 0xe64023, layer: T.METAL, emit: .39 };
const PI = Math.PI, face: [number, number, number] = [PI / 2, 0, 0];
const dialX = -.51, dialY = .91, drumX = .62, drumY = .94;
const pivot = -.69, sling = 1.21;

function casework(g: Geo) {
  // Mortised bench and deep green instrument case with a brass rule.
  for (const x of [-.79,.79]) for (const z of [-.24,.24]) {
    g.box(.11,.68,.11,{ ...oak, at:[x,-.39,z] });
    g.box(.13,.065,.13,{ ...brass, at:[x,-.65,z] });
  }
  g.box(1.71,.24,.54,{ ...oak, at:[0,-.19,0] });
  g.box(1.9,.11,.76,{ ...honey, at:[0,-.055,0], bevel:.012 });
  g.box(1.89,.019,.768,{ ...brass, at:[0,-.08,0] });
  g.box(1.8,1.33,.06,{ ...iron, at:[0,.665,-.335] });
  g.box(1.73,1.24,.027,{ color:0x174546, layer:T.CANVAS, emit:.19, at:[0,.66,-.29] });
  for (let i = -5; i <= 5; ++i)
    g.box(.004,1.1,.004,{ ...teal, at:[i*.15,.66,-.274] });
  for (let i = 1; i <= 7; ++i)
    g.box(1.64,.004,.004,{ ...teal, at:[0,i*.15,-.274] });
  for (const x of [-.87,.87]) {
    g.box(.082,1.34,.13,{ ...oak, at:[x,.67,-.285] });
    g.box(.026,1.32,.015,{ ...brass, at:[x,.66,-.217] });
    for (const y of [.1,1.21]) g.box(.108,.13,.16,{ ...brass, at:[x,y,-.285] });
    g.box(.06,.47,.12,{ ...iron, at:[x,.235,.01] });
  }
  g.box(1.93,.076,.44,{ ...oak, at:[0,1.335,-.17], bevel:.011 });
  g.box(1.90,.027,.43,{ ...brass, at:[0,1.325,-.156] });
  g.box(1.47,.016,.026,{ ...enamel, emit:1.4, at:[0,1.286,-.121] });

  // Fork pressure dial. Numerical readouts on the controls name all three
  // supports. This needle is bolted to the machine itself.
  g.at(dialX,dialY,-.223,0,() => {
    g.cyl(.239,.239,.098,28,{ ...brass, rot:face });
    g.cyl(.212,.212,.018,28,{ ...enamel, rot:face, at:[0,0,.055] });
    for (let i=0; i<=16; i++) {
      g.push().translate(0,0,.067).rotateZ(1.23-i*2.46/16);
      g.box(.012,i%4 ? .023 : .046,.009,{ ...(i>12 ? red : iron), at:[0,.165,0] });
      g.pop();
    }
    g.at(0,-.088,.066,0,() => pixelText(g, 'FORK', .014, { color:iron.color, depth:.004, emit:.12 }));
  });
  // Upper block, drive belt and the drum axle.
  for (const y of [sling-.046,sling+.044])
    g.beam([SEAT,y,-.083],[drumX,y-.227,-.083],.012,.011,iron);
  for (const x of [SEAT-.126,SEAT+.126]) {
    g.cyl(.058,.058,.112,12,{ ...brass, at:[x,sling,-.052], rot:face });
    g.cyl(.023,.023,.12,8,{ ...iron, at:[x,sling,-.047], rot:face });
  }
  g.cyl(.16,.16,.085,20,{ ...iron, at:[drumX,drumY,-.21], rot:face });

  // Fixed trestle and the guide for Hob's sliding wedge.
  for (const x of [pivot-.10,pivot+.10]) g.beam([x,0,.014],[pivot,BED,.014],.085,.19,oak);
  g.box(.29,.06,.28,{ ...iron, at:[pivot,.03,.01] });
  g.cyl(.062,.062,.39,12,{ ...brass, rot:face, at:[pivot,BED+.025,.02] });
  g.box(1.22,.08,.136,{ ...iron, at:[-.051,BED-KEY_RISE-.04,.242] });
  g.box(1.23,.015,.143,{ ...brass, at:[-.051,BED-KEY_RISE-.011,.242] });
  for (const x of [-.54,SEAT,.48]) g.box(.079,.201,.12,{ ...teal, at:[x,.10,.24] });
  for (let i=0; i<=10; i++) g.box(.008,i%5 ? .018 : .038,.01,
    { ...enamel, at:[SEAT-KEY_LENGTH+i*.04,.218,.31] });
  g.box(1.13,.04,.26,{ ...iron, at:[.28,.025,-.047] });
  for (const z of [-.14,.052]) g.box(1.12,.018,.019,{ ...brass, at:[.28,.049,z] });
}

type Pose = [number, number, number, number?, number?];
type Component = { name: string; pose(p: LoadPose): Pose; build(g: Geo): void };
const parts: Component[] = [
  { name:'span', pose:p => [pivot,BED,0,-Math.atan(p.sag/(SEAT-pivot))], build(g) {
    g.box(1.13,.078,.285,{ ...oak, at:[.465,.039,.005] });
    g.box(1.15,.03,.306,{ ...honey, at:[.465,.093,.005] });
    for (let i=0; i<6; ++i) {
      const x = -.045+i*.206;
      g.box(.043,.092,.294,{ ...iron, at:[x,.046,.005] });
      g.cyl(.012,.012,.012,6,{ ...brass, at:[x,.045,.155], rot:face });
    }
    g.box(.061,.057,.35,{ ...brass, at:[SEAT-pivot,.029,.105] });
  } },
  { name:'cargo', pose:p => [SEAT,p.crateY,-.015,-Math.atan(p.sag/(SEAT-pivot))], build(g) {
    g.box(.34,.294,.26,{ ...honey, at:[0,.147,0], bevel:.007 });
    for (const x of [-.133,.133]) g.box(.028,.305,.272,{ ...iron, at:[x,.151,0] });
    for (const y of [.018,.276]) g.box(.352,.035,.277,{ ...oak, at:[0,y,0] });
    for (const side of [-1,1]) g.beam([-.117,.147-.109*side,.135],[.117,.147+.109*side,.135],.02,.036,honey);
    g.box(.17,.11,.018,{ ...red, at:[0,.143,.157] });
    g.at(0,.143,.169,0,() => pixelText(g,'1T',.013,{ color:0xffefc2, emit:.52, depth:.004 }));
    for (const x of [-.126,.126]) g.box(.054,.036,.064,{ ...brass, at:[x,.308,0] });
  } },
  { name:'lines', pose:p => [SEAT,sling,-.03,0,sling-p.crateY-.287], build(g) {
    for (const x of [-.126,.126]) g.cyl(.008,.008,1,6,{ ...enamel, hseg:7, at:[x,-.5,0] });
  } },
  { name:'wedge', pose:p => [p.tip,BED-KEY_RISE,.25], build(g) {
    g.extrude([[-KEY_LENGTH,0],[0,0],[-KEY_LENGTH,KEY_RISE]],.118,key);
    g.box(.031,KEY_RISE+.007,.138,{ ...brass, at:[-KEY_LENGTH,.062,0] });
    g.box(.049,.074,.114,{ ...oak, at:[-KEY_LENGTH-.04,.05,0] });
    g.box(.021,.10,.134,{ ...red, at:[-KEY_LENGTH-.071,.057,0] });
  } },
  { name:'forks', pose:p => [.50+.337*p.withdrawn+.045*p.catchDrop, BED-p.sag-.092*p.withdrawn,-.04], build(g) {
    for (const z of [-.074,.074]) {
      g.box(.456,.042,.06,{ ...jack, at:[-.221,-.021,z] });
      g.box(.056,.147,.067,{ ...jack, at:[0,-.074,z] });
    }
    g.box(.084,.144,.17,{ ...brass, at:[0,-.103,0] });
  } },
  { name:'pallet', pose:p => [.50+.337*p.withdrawn,0,-.04], build(g) {
    g.box(.11,.255,.224,{ ...iron, at:[0,.216,0] });
    g.box(.168,.184,.295,{ ...jack, at:[0,.154,0], bevel:.012 });
    for (let i=-1;i<=1;i++) g.box(.022,.088,.006,{ ...iron, at:[i*.042,.18,.15], rot:[0,0,-.36] });
    for (const x of [-.055,.055]) g.cyl(.04,.04,.304,8,{ ...iron, at:[x,.082,0], rot:face });
  } },
  { name:'drum', pose:p => [drumX,drumY,-.117,-p.winch*PI*2.5], build(g) {
    g.torus(.144,.021,6,20,brass);
    for(let i=0;i<3;i++) g.box(.28,.021,.026,{ ...brass, rot:[0,0,i*PI/3] });
    g.cyl(.042,.042,.084,10,{ ...iron, rot:face });
    g.cyl(.025,.025,.103,8,{ ...red, at:[.121,0,.05], rot:face });
  } },
  { name:'needle', pose:p => [dialX,dialY,-.138,1.23-p.forkKg*.00246], build(g) {
    g.box(.019,.182,.011,{ ...red, at:[0,.057,0] });
    g.cyl(.029,.029,.035,10,{ ...iron, rot:face });
  } },
];

/** The street sees a single batched object. Only a close inspection needs
 * articulated parts, and only while this character is using the bench. */
export class SpanBench {
  readonly centre = BENCH;
  readonly root = new THREE.Group();
  private idle: THREE.Mesh;
  private active: THREE.Mesh[] = [];
  private cables?: Float32Array;
  constructor() {
    const rest = loadPose(0,0), g = new Geo();
    casework(g);
    for (const part of parts) {
      const [x,y,z,angle=0,sy=1] = part.pose(rest);
      g.push().translate(x,y,z).rotateZ(angle).scale(1,sy,1);
      part.build(g);
      g.pop();
    }
    this.idle = g.mesh(worldMat(),false);
    this.root.name = 'Ines • span model';
    this.root.position.set(BENCH.x,BENCH.y,BENCH.z);
    this.root.add(this.idle);
  }
  show(p: LoadPose) {
    if (!this.active.length) {
      for (const part of [...parts,{ name:'case', build:casework }]) {
        const g = new Geo();
        part.build(g);
        const mesh = g.mesh(worldMat(), false);
        mesh.name = part.name;
        this.root.add(mesh);
        this.active.push(mesh);
      }
    }
    if (this.idle.visible) {
      this.idle.visible = false;
      for (const mesh of this.active) mesh.visible = true;
    }
    for (let i=0; i<parts.length; ++i) {
      const m = this.active[i], [x,y,z,a=0,sy=1] = parts[i].pose(p);
      m.position.set(x,y,z); m.rotation.z = a; m.scale.y = sy;
      if (m.name === 'lines') this.reel(m,p);
    }
  }
  /** Follow both top corners as the crate tips. Slack appears only
   * after the last weight leaves the chain, growing as the wedge lifts. */
  private reel(mesh: THREE.Mesh, p: LoadPose) {
    const points = mesh.geometry.attributes.position;
    const rest = this.cables ??= Float32Array.from(points.array);
    const a = -Math.atan(p.sag/(SEAT-pivot)), c = Math.cos(a), s = Math.sin(a);
    const slack = Math.max(0,1-p.chainKg/100) * Math.max(0,.096-p.sag);
    mesh.scale.y = 1;
    for (let i=0; i<points.count; ++i) {
      const j=i*3, t=-rest[j+1], side=Math.sign(rest[j]), hook=.126*side;
      const bend = slack*Math.sin(t*PI);
      points.setXYZ(i,rest[j]+t*(hook*(c-1)-.31*s)+side*bend,
        t*(p.crateY+.31*c+hook*s-sling),rest[j+2]+.015*t+.33*bend);
    }
    points.needsUpdate = true;
  }
  close() {
    for (const mesh of this.active) mesh.visible = false;
    this.idle.visible = true;
  }
}

export function mountSpanBench(game: Game) {
  const bench = new SpanBench();
  workshops.set(game,bench);
  game.scene.add(bench.root);
  game.physics.addBox(BENCH.x,1.264,BENCH.z,.91,.365,.34);
  return () => {
    const p = game.player.pos;
    bench.root.visible = !game.interior && Math.hypot(p.x-BENCH.x,p.z-BENCH.z) < 33;
  };
}
