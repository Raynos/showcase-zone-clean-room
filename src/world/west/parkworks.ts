import * as THREE from 'three';
import { Rng } from '../../core/util';
import type { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';
import { Raw } from '../props';
import { PARK, type Rail } from './kitB';
import { ASHLAR, BRASS, IRON, VERDIGRIS } from './millwork';

/** Separate pours share the flat collision surface. Their narrow cut joints
 * and chipped edges reveal the darker bedding just below the riding surface. */
export function parkPaving(g: Geo) {
  const rng = new Rng(1369), raw = new Raw(g);
  const width = PARK.sx1 - PARK.sx0, length = PARK.sz1 - PARK.sz0;
  const cols = Math.round(width / 4.8), rows = Math.round(length / 4.8);
  const tones = [0xb7ada2, 0xb8ada0, 0xb2a99e, 0xbab1a6, 0xb8afa3];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x0 = PARK.sx0 + width * i / cols + .014, x1 = PARK.sx0 + width * (i + 1) / cols - .014;
    const z0 = PARK.sz0 + length * j / rows + .014, z1 = PARK.sz0 + length * (j + 1) / rows - .014;
    const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
    const u = rng.next(), v = rng.next(), rotation = rng.int(0, 3) * Math.PI / 2;
    const cs = Math.cos(rotation) / 5, sn = Math.sin(rotation) / 5;
    const cut = () => rng.chance(.20) ? rng.range(.07, .22) : rng.range(.01, .045);
    const a = cut(), b = cut(), c = cut(), d = cut();
    const outline = [[x0+a,z0],[x0,z0+a],[x0,z1-b],[x0+b,z1],[x1-c,z1],[x1,z1-c],[x1,z0+d],[x1-d,z0]];
    raw.mat(rng.pick(tones), T.YARD_CONCRETE);
    const face: number[] = [], rim: number[] = [];
    for (const [x,z] of outline) {
      const dx = x - xc, dz = z - zc;
      const tx = u + cs * dx - sn * dz, tz = v + sn * dx + cs * dz;
      face.push(raw.v(x-.012*Math.sign(dx),PARK.base,z-.012*Math.sign(dz),0,1,0,tx,tz));
      rim.push(raw.v(x,PARK.base-.017,z,.28*Math.sign(dx),.92,.28*Math.sign(dz),tx,tz,.76));
    }
    for (let k=1; k<face.length-1; k++) raw.tri(face[0],face[k],face[k+1]);
    for (let k=0; k<face.length; k++) {
      const next=(k+1)%face.length;
      raw.quad(face[k],rim[k],rim[next],face[next]);
    }
  }
}

/** The bright crown is the bearing surface of the same rail the board follows. */
export function grindBar(g: Geo, rail: Rail) {
  const raw = new Raw(g), segments = 12, rings: number[][] = [];
  const tangent = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();
  for (let j=0; j<rail.pts.length; j++) {
    const p = rail.pts[j];
    tangent.subVectors(rail.pts[Math.min(j+1,rail.pts.length-1)],rail.pts[Math.max(0,j-1)]).normalize();
    side.set(-tangent.z,0,tangent.x).normalize();
    up.crossVectors(side,tangent).normalize();
    const ring: number[] = [];
    for (let k=0; k<segments; k++) {
      const a = k*2*Math.PI/segments, t=Math.cos(a), s=Math.sin(a);
      const nx=up.x*t+side.x*s, ny=up.y*t, nz=up.z*t+side.z*s;
      raw.mat(t>.49 ? 0xc2a37b : t>-.26 ? 0x998267 : 0x675f54, T.BRASS);
      ring.push(raw.v(p.x+.077*nx,p.y+.077*ny,p.z+.077*nz,nx,ny,nz,rail.cum[j]*.55,k/segments));
    }
    rings.push(ring);
    if (j) for (let k=0;k<segments;k++) {
      const next=(k+1)%segments, prev=rings[j-1];
      raw.quad(prev[k],prev[next],ring[next],ring[k]);
    }
  }
  for(let i=1;i<segments-1;i++){
    raw.tri(rings[0][0],rings[0][i+1],rings[0][i]);
    const end=rings[rings.length-1]; raw.tri(end[0],end[i],end[i+1]);
  }
}

/** Twin cast reflectors hang from a crossarm. Each head pivots in its own iron
 * yoke, faces into the yard and tilts down toward the riding surface. */
export function parkLights(g: Geo) {
  g.box(.86,.64,.86,{at:[0,.32,0],bevel:.05,color:ASHLAR,layer:T.FREESTONE,col:'none'});
  g.cylUp(.31,.39,.13,8,{at:[0,.62,0],color:IRON,layer:T.METAL,col:'none'});
  g.cylUp(.12,.22,8.23,10,{at:[0,.73,0],color:IRON,layer:T.METAL,col:'none'});
  g.colBox(.33,9,.33,{at:[0,4.5,0]});
  for(const y of [1.0,4.8,8.83]) g.cylUp(y<2?.25:.17,y<2?.25:.17,.13,12,{at:[0,y,0],color:VERDIGRIS,layer:T.METAL,col:'none'});
  g.box(1.52,.13,.15,{at:[0,8.98,0],color:IRON,layer:T.METAL,col:'none'});
  for(const x of [-.54,.54]) {
    g.tube([[x-.26,9.13,.08],[x-.26,8.99,0],[x+.26,8.99,0],[x+.26,9.13,.08]],.044,6,{curve:false,color:IRON,layer:T.METAL,col:'none'});
    g.cyl(.058,.058,.57,8,{at:[x,9.13,.08],rot:[0,0,Math.PI/2],color:IRON,layer:T.METAL,col:'none'});
    g.push().translate(x,9.13,.08).rotateX(.34);
    g.cyl(.225,.135,.28,14,{at:[0,0,.01],rot:[Math.PI/2,0,0],color:VERDIGRIS,layer:T.METAL,col:'none'});
    g.cyl(.24,.24,.055,14,{at:[0,0,.16],rot:[Math.PI/2,0,0],color:BRASS,layer:T.BRASS,col:'none'});
    g.cyl(.202,.20,.016,14,{at:[0,0,.193],rot:[Math.PI/2,0,0],color:0xf7dea8,emit:1.15,col:'none'});
    g.pop();
  }
}
