import * as THREE from 'three';
import { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';

const TAU = Math.PI * 2;
export const BAY = 0x915739;
const chestnut = new THREE.Color(BAY), flank = new THREE.Color(0xa66842);
const underside = new THREE.Color(0x674432), seal = new THREE.Color(0x3f302a);
const ink = new THREE.Color();
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const mix = THREE.MathUtils.lerp;

// Each surface carries its own hair direction in the UV tag. Tack retains the normal yard material.
const BODY = 40, NECK = 50, LEG = 60, FACE = 70, HAIR = 80, HORN = 90;

class Surface {
  pos: number[] = [];
  color: number[] = [];
  index: number[] = [];

  point(x: number, y: number, z: number, color: THREE.Color) {
    this.pos.push(x, y, z);
    this.color.push(color.r, color.g, color.b);
    return this.pos.length / 3 - 1;
  }
  bridge(a: number[], b: number[]) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      this.index.push(a[i], a[j], b[i], a[j], b[j], b[i]);
    }
  }
  cap(ring: number[], reverse: boolean) {
    for (let i = 1; i < ring.length - 1; i++) {
      this.index.push(ring[0], ring[reverse ? i + 1 : i], ring[reverse ? i : i + 1]);
    }
  }
  addTo(g: Geo, tag: number) {
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    b.setIndex(this.index);
    b.computeVertexNormals();
    const first = g.vertexCount;
    g.add(b, { color: 0xffffff, layer: T.FLAT, grad: 1 });
    for (let i = 0; i < this.color.length / 3; i++) {
      const v = first + i;
      g.col[v * 3] = this.color[i * 3];
      g.col[v * 3 + 1] = this.color[i * 3 + 1];
      g.col[v * 3 + 2] = this.color[i * 3 + 2];
      g.uv[v * 2] = tag;
      g.uv[v * 2 + 1] = 0;
    }
    b.dispose();
  }
}

// z, half-width, underline, topline. Keep the withers, girth and short back under the fitted tack.
const barrel = [
  [-.87,.043,.055,.215],[-.825,.204,-.082,.345],[-.755,.312,-.177,.412],
  [-.65,.363,-.231,.445],[-.51,.378,-.27,.442],[-.39,.354,-.26,.398],
  [-.29,.331,-.247,.36],[-.15,.325,-.3,.346],[.07,.34,-.355,.353],
  [.23,.335,-.367,.385],[.34,.331,-.368,.435],[.46,.316,-.341,.477],
  [.565,.276,-.308,.43],[.656,.203,-.237,.344],[.728,.09,-.162,.231],[.75,.028,-.066,.13],
];
interface WeightBand { first: number; count: number; weight: number }
interface LimbSkin { front: boolean; side: number; rows: WeightBand[] }
interface LegJoint { upper: THREE.Bone; joint: THREE.Vector3; front: boolean; side: number }

function coat(x: number, y: number, z: number) {
  const warm = Math.exp(-((z + .15) ** 2 / .23 + (y + .05) ** 2 / .17));
  return ink.copy(chestnut).lerp(flank, warm * .73)
    .lerp(underside, clamp((-y - .14) * 2.7 + (1 - clamp(Math.abs(x) * 3.6)) * .14));
}

/** The upper limbs grow out of four openings in the barrel. The ring around each opening
 * is shared by both surfaces, with common normals and progressively more influence from the IK. */
export function addHorseBody(g: Geo): LimbSkin[] {
  const surface = new Surface(), sides = 32, base = g.vertexCount;
  const rings = barrel.map(([z, w, bottom, top]) => Array.from({ length: sides }, (_, i) => {
    const a = i * TAU / sides, x = w * Math.cos(a);
    const y = (top + bottom) * .5 + (top - bottom) * .5 * Math.sin(a);
    return surface.point(x,y,z,coat(x,y,z));
  }));
  const sockets = [];
  for (const front of [false, true]) for (const side of [-1, 1]) {
    sockets.push({ front, side, lo: front ? 9 : 1, hi: front ? 14 : 6,
      a0: side > 0 ? 25 : 14, a1: side > 0 ? 34 : 23 });
  }
  for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < sides; i++) {
    if (sockets.some(s => k >= s.lo && k < s.hi && (i < s.a0 ? i + sides : i) < s.a1)) continue;
    const j = (i + 1) % sides;
    surface.index.push(rings[k][i],rings[k][j],rings[k+1][i],rings[k][j],rings[k+1][j],rings[k+1][i]);
  }
  surface.cap(rings[0], true);
  surface.cap(rings[rings.length - 1], false);

  const skin: LimbSkin[] = [];
  for (const {front,side,lo,hi,a0,a1} of sockets) {
    const border: [number, number][] = [];
    for (let a = a0; a < a1; a++) border.push([lo,a]);
    for (let k = lo; k < hi; k++) border.push([k,a1]);
    for (let a = a1; a > a0; a--) border.push([hi,a]);
    for (let k = hi; k > lo; k--) border.push([k,a0]);
    const edge = border.map(([k,a]) => rings[k][a % sides]);
    const jx = side * (front ? .2 : .215), jz = front ? .47 : -.5, jy = front ? -.2 : -.16;
    // Below the scapula the forearm tapers to the carpus. The stifle projects forward
    // and the gaskin runs back to the hock. Last row meets the lower bone at its pivot.
    // relative height, width, depth, fore/aft centre, socket contribution, IK weight
    const profile = front ? [
      [.042,.122,.177,-.018,.55,.15],[-.065,.110,.145,-.041,.2,.42],
      [-.14,.093,.113,-.04,0,.71],[-.215,.083,.102,-.018,0,.89],
      [-.34,.059,.074,.003,0,1],[-.415,.048,.056,.011,0,1],
      [-.471,.054,.055,.011,0,1],[-.496,.051,.057,0,0,1],[-.522,.044,.045,-.004,0,1],
    ] : [
      [.046,.146,.206,.028,.6,.11],[-.045,.147,.187,.055,.24,.36],
      [-.131,.128,.155,.083,0,.60],[-.205,.102,.133,.077,0,.84],
      [-.283,.088,.114,.046,0,1],[-.37,.068,.087,.016,0,1],
      [-.435,.054,.076,-.009,0,1],[-.491,.052,.074,-.018,0,1],
      [-.52,.051,.069,-.019,0,1],[-.542,.044,.05,-.008,0,1],
    ];
    const rows: WeightBand[] = [];
    let previous = edge;
    for (const [dy, width, depth, dz, fromEdge, weight] of profile) {
      const first = surface.pos.length / 3;
      const ring = border.map(([k,a], i) => {
        const angle = Math.atan2(2*(barrel[k][0]-barrel[lo][0])/(barrel[hi][0]-barrel[lo][0])-1, 2*(a-a0)/(a1-a0)-1);
        const source = edge[i] * 3;
        const x = mix(jx + width * Math.cos(angle),surface.pos[source],fromEdge);
        const y = mix(jy + dy,surface.pos[source+1],fromEdge);
        const z = mix(jz + dz + depth * Math.sin(angle),surface.pos[source+2],fromEdge);
        const color = coat(x,y,z).lerp(seal,clamp((-dy-.16)*2.95));
        return surface.point(x,y,z,color);
      });
      surface.bridge(previous,ring);
      rows.push({first:base+first,count:ring.length,weight});
      previous = ring;
    }
    surface.cap(previous,false);
    skin.push({front,side,rows});
  }
  surface.addTo(g, BODY);
  return skin;
}

/** The trunk and haunches were sculpted in barrel space. Express the IK bones' bind
 * transforms in that same space; solve2 faces the hind bones' local +Z toward the hock. */
export function bindHorseLegs(mesh: THREE.SkinnedMesh, body: THREE.Object3D, legs: LegJoint[], skin: LimbSkin[]) {
  const { bones, boneInverses } = mesh.skeleton;
  const bodyIndex = bones.findIndex(bone => bone === body);
  const idx = mesh.geometry.getAttribute('skinIndex'), weights = mesh.geometry.getAttribute('skinWeight');
  for (const {front,side,rows} of skin) {
    const leg = legs.find(l => l.front === front && l.side === side)!;
    const joint = bones.length;
    bones.push(leg.upper);
    boneInverses.push(new THREE.Matrix4().makeRotationY(front ? 0 : Math.PI).setPosition(leg.joint).invert());
    for (const {first,count,weight} of rows) for (let i = first; i < first + count; i++) {
      idx.setXY(i, bodyIndex, joint);
      weights.setXY(i, 1 - weight, weight);
    }
  }
  mesh.skeleton.init();
}

// section = height, half-width, rear edge, front edge, sRGB. Top to bottom, +Z is forward.
type Section = [number, number, number, number, number];
function vertical(g: Geo, rows: Section[], tag: number, forward = 1, sides = 18) {
  const surface = new Surface();
  let previous: number[] = [];
  for (const [y,width,back,front,tone] of rows) {
    const ring = Array.from({length:sides}, (_,i) => {
      const a = i * TAU / sides;
      const x = width * Math.cos(a) * forward, z = ((back+front) + (front-back)*Math.sin(a))*.5*forward;
      return surface.point(x,y,z,ink.setHex(tone));
    });
    if (previous.length) surface.bridge(previous,ring);
    else surface.cap(ring,true);
    previous = ring;
  }
  surface.cap(previous,false);
  surface.addTo(g,tag);
}

export function addHorseNeck(g: Geo) {
  vertical(g,[
    [.762,.085,-.079,.11,0x74442f],[.69,.109,-.13,.132,0x865135],
    [.57,.131,-.171,.117,0x8d5335],[.44,.15,-.202,.128,0x915638],
    [.28,.177,-.229,.162,0x92583a],[.11,.196,-.252,.206,0x8d5436],
    [-.04,.224,-.278,.24,0x845035],[-.19,.212,-.238,.196,0x754932],
  ],NECK,1,24);
}

export function addHorseLowerLeg(g: Geo, front: boolean, side: number) {
  const f = front ? 1 : -1, sock = front && side > 0;
  vertical(g,[
    [.038,.044,-.047,.045,0x46332b],[.012,.054,front?-.057:-.081,.058,0x43332b],
    [-.026,.057,front?-.061:-.077,.052,0x3f302a],[-.069,.044,-.053,.032,0x392c28],
    [-.15,.036,-.046,.027,0x382c27],[-.242,.035,-.045,.027,0x392d2a],
    [-.282,.041,-.052,.031,sock?0x736151:0x392d28],[-.309,.052,-.071,.035,sock?0xbba88a:0x3b302b],
    [-.335,.055,-.077,.035,sock?0xcebfa6:0x3a2d27],[-.36,.048,-.064,.045,sock?0xcab99d:0x403029],
    [-.399,.043,-.036,.059,sock?0xc9b79b:0x47362b],[-.438,.057,-.028,.08,sock?0xb5a185:0x49382d],
    [-.452,.062,-.033,.087,sock?0x9b886e:0x45352b],
  ],LEG,f,16);
  vertical(g,[
    [-.429,.053,-.023,.071,sock?0x87725b:0x433a32],
    [-.445,.063,-.042,.087,sock?0x94816b:0x51463a],[-.474,.071,-.052,.105,sock?0x897662:0x51463e],
    [-.509,.077,-.060,.123,sock?0x796857:0x473d36],[-.52,.075,-.058,.124,0x332f2a],
  ],HORN,f,18);
}
