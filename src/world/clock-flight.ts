import { DynamicDrawUsage, type BufferAttribute, type Material } from 'three';
import { GU } from '../gfx/material';
import { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { CLOCK_CENTRE } from './clock-hands';
import { face, Raw } from './props';

const pi = Math.PI, arm = 1.05, pin = .583;
const iron = { color: 0x152e36, layer: T.METAL };
const enamel = { color: 0x086064, layer: T.FLAT, emit: .08 };
const brass = { color: 0xf6ab42, layer: T.BRASS, emit: .24 };
const polish = { color: 0xffde94, layer: T.BRASS, emit: .42 };
const axle: [number, number, number] = [pi/2, 0, 0];
type Point = [number, number, number];

/** Folded brass on both faces of the wing. The ridges catch the sun at
 * different angles as the flight opens. Each feather ends in a swept cut. */
function wing(g: Geo, side: number) {
  const raw = new Raw(g);
  for (const [length, y, rise, width] of [[1.36,.28,.22,.30], [1.11,-.002,.13,.24], [.82,-.247,.068,.197]]) {
    for (const front of [-1, 1]) {
      let prev: Point[] = [];
      for (const u of [0, .33, .72, 1]) {
        const edge = (v: number, depth: number): Point => [
          side * (length*u - v*.25*u),
          y + rise*u*u - v*width*(.7 + .30*u) - .08*u*(1-u),
          front * depth * (1-.54*u),
        ];
        const row = [edge(0,0),edge(.08,.078),edge(.28,.122),edge(.78,.095),edge(.94,.07),edge(1,0)];
        if (prev.length) {
          const band = (i: number, color: number, emit: number) => {
            const panel = [prev[i],prev[i+1],row[i+1],row[i]];
            if (side !== front) panel.reverse();
            raw.mat(color, T.BRASS, emit);
            face(raw, panel, 1.4);
          };
          band(0,0x164551,.05);
          band(1,0xffeab4,.62);
          band(2,0xf3a533,.30);
          band(3,0xbd5819,.26);
          band(4,0x242b29,.03);
        }
        if (u === 1) {
          raw.mat(0x69442b,T.BRASS,.08);
          for (let i=0;i<row.length-1;i++) {
            const a = row[i], b = row[i+1];
            const end: Point[] = [a,b,[b[0],b[1],0],[a[0],a[1],0]];
            if (a[2] === 0) end.pop();
            if (b[2] === 0) end.splice(2,1);
            if (side !== front) end.reverse();
            face(raw,end,1);
          }
        }
        prev = row;
      }
    }
  }
  g.push().scale(side,1,1);
  g.extrude([[-.063,.193],[.012,.302],[.32,.191],[.161,-.339],[.001,-.425],[-.046,-.26]],.255,iron);
  g.cyl(.185,.185,.272,12,{ ...enamel, rot:axle });
  g.cyl(.144,.144,.313,12,{ ...brass, rot:axle });
  g.cyl(.103,.103,.33,10,{ ...enamel, rot:axle });
  g.cyl(.052,.052,.36,6,{ ...polish, rot:axle });
  g.pop();
}

/** The strapped case in the yard stamp, seen corner on from either road. */
function parcel(g: Geo) {
  g.torus(.56,.079,6,28,iron);
  for (const z of [-.063,.063]) {
    g.torus(.565,.029,4,28,{ ...brass, at:[0,0,z] });
  }
  g.box(.107,1.1,.112,{ ...brass });
  g.push().rotateY(.565);
  const red = { color:0xd63519, layer:T.FLAT, emit:.17 };
  g.box(.775,.678,.636,{ ...red, bevel:.046, grad:.64 });
  // Deep oxblood end caps under a lighter rolled lid.
  for (const side of [-1,1]) {
    g.box(.03,.468,.597,{ color:0x861c13, at:[side*.379,-.084,0], bevel:.013, grad:.68, emit:.12 });
  }
  g.box(.80,.165,.66,{ ...red, at:[0,.257,0], bevel:.022, color:0xe5451c });
  g.box(.799,.038,.66,{ ...iron, at:[0,.162,0] });
  // Bindings turn over the lid and meet underneath the crate.
  g.box(.104,.71,.683,{ ...brass, bevel:.014, at:[-.29,0,0] });
  g.box(.82,.718,.11,{ ...polish, bevel:.012 });
  for (const dir of [-1,1]) {
    g.at(0,-.073,dir*.33,dir<0?pi:0,()=>{
      for (const s of [-1,1]) {
        g.beam([-.29,s*.195,0],[.29,-s*.195,0],.041,.079,{ ...polish });
      }
      g.cyl(.108,.105,.069,12,{ ...iron, rot:axle });
      g.cyl(.076,.08,.051,10,{ ...brass, rot:axle, at:[0,0,.032] });
    });
  }
  g.pop();
}

/** The parcel sign hangs inside the east lip, clear of the central lamp.
 * All five rotating parts use parallel axles, so one draw and one material
 * suffice. Keep the original vertices for the next absolute pose. */
export function clockFlight(material: Material) {
  const g = new Geo();
  g.box(.63,.23,.34,{ ...iron, at:[0,.236,0], bevel:.048 });
  g.cyl(.243,.243,.39,16,{ ...enamel, rot:axle });
  g.cyl(.113,.113,.59,10,{ ...iron, rot:axle });
  g.cyl(.072,.072,.63,12,{ ...polish, rot:axle });
  const start = g.vertexCount;
  for (const s of [-1,1]) {
    g.beam([s*.063,0,0],[s*.18,-.57,0],.065,.11,brass);
    // Guide rollers straddle the rim as the parcel banks under the sling.
    g.cyl(.083,.083,.217,10,{ ...iron, at:[s*.18,-.545,0], rot:axle });
    g.cyl(.043,.043,.252,8,{ ...polish, at:[s*.18,-.545,0], rot:axle });
  }
  const balance = g.vertexCount;
  // The two lobes of the rocking balance share the arbor above the sling.
  for (const z of [-.25,.25]) {
    g.box(.574,.116,.064,{ ...brass, at:[0,0,z] });
    for (const s of [-1,1]) {
      g.cyl(.096,.096,.088,10,{ ...iron, at:[s*.293,0,z], rot:axle });
      g.cyl(.069,.069,.109,10,{ ...brass, at:[s*.293,0,z], rot:axle });
    }
  }
  const caseStart = g.vertexCount;
  parcel(g);
  const left = g.vertexCount;
  wing(g,-1);
  const right = g.vertexCount;
  wing(g,1);
  const end = g.vertexCount;
  const mesh = g.mesh(material,false);
  mesh.name = 'Brasswick winged freight';
  mesh.position.set(CLOCK_CENTRE.x + 2.40,6.47,0);
  mesh.rotation.y = pi/2;
  const geo = mesh.geometry;
  const pos = (geo.getAttribute('position') as BufferAttribute).setUsage(DynamicDrawUsage);
  const nor = (geo.getAttribute('normal') as BufferAttribute).setUsage(DynamicDrawUsage);
  const p = pos.array.slice(), n = nor.array.slice();
  const box = geo.boundingBox!, sphere = geo.boundingSphere!;
  box.min.set(-2.6,-1.85,-.62); box.max.set(2.6,.38,.62);
  box.getBoundingSphere(sphere);

  function turn(first:number,last:number,x:number,y:number,a:number) {
    const c = Math.cos(a), s = Math.sin(a);
    for (let i=first;i<last;i++) {
      const j = i*3;
      pos.setXY(i,x+c*p[j]-s*p[j+1],y+s*p[j]+c*p[j+1]);
      nor.setXY(i,c*n[j]-s*n[j+1],s*n[j]+c*n[j+1]);
    }
  }
  let phase = .72, clutch = 0;
  function update(dt: number, powered: boolean) {
    // In the draught the sign can rock even with the dial stopped at 4:12.
    // Once the movement runs, the balance drives a full stroke on each pass.
    clutch += ((powered ? 1 : 0) - clutch) * Math.min(1, dt*2);
    const free = 1.22 + .14*Math.sin(phase*.5);
    phase += dt * (free + (pi/2 - free)*clutch);
    const gust = GU.uWind.value.w;
    const swing = (.405 + .065*(clutch + (1-clutch)*gust)) * Math.sin(phase);
    const x = arm*Math.sin(swing), y = -arm*Math.cos(swing);
    const bank = -.44*swing;
    const lift = (.196 + .014*clutch)*Math.cos(2*phase-.26) - .136;
    const dx = pin*Math.cos(bank), dy = pin*Math.sin(bank);
    turn(start,balance,0,0,swing);
    turn(balance,caseStart,0,0,-.94*swing);
    turn(caseStart,left,x,y,bank);
    turn(left,right,x-dx,y-dy,bank-lift);
    turn(right,end,x+dx,y+dy,bank+lift);
    pos.needsUpdate = nor.needsUpdate = true;
  }
  update(0,false);
  return { mesh, update };
}
