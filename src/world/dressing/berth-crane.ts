import type { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';
import { freightBox } from './dock-freight';

type Point = [number, number, number];
const oak = 0x937451, iron = 0x544f48, forged = 0x3b403e, rim = 0x969184, bronze = 0xb58d51;

/** Travelling bridge crane. The four corner locks register with the castings of the railway box below. */
export function yardCrane(g: Geo, span: number, h: number, cargoColor: number): Point {
  const half = span / 2, end = 3.68, track = 1.5;
  const box = (w: number, height: number, d: number, at: Point, color: number, layer: number = T.METAL) =>
    g.box(w, height, d, {at, color, layer, uvScale: .52, grad: .87, col:'none'});
  const beam = (a: Point, b: Point, w: number, d: number, color: number, layer: number = T.METAL) =>
    g.beam(a, b, w, d, {color, layer, uvScale:.52, col:'none'});
  const axle = (at: Point, radius: number, length: number, alongX: boolean, tone: number) =>
    g.cyl(radius,radius,length,12,{at,rot:alongX?[0,0,Math.PI/2]:[Math.PI/2,0,0],color:tone,layer:T.METAL,col:'none'});
  for (const side of [-1, 1]) {
    const x = side * half;
    box(.34,.06,9.35,[x,.03,0],iron);
    box(.115,.14,9.35,[x,.12,0],forged);
    box(.18,.055,9.35,[x,.215,0],rim);
    for (const sign of [-1,1]) {
      const z = end * sign;
      for (const dz of [-.52,.52]) {
        axle([x,.523,z+dz],.28,.22,true,iron);
        axle([x-side*.121,.523,z+dz],.32,.033,true,forged);
        axle([x,.523,z+dz],.094,.60,true,rim);
      }
      for (const dx of [-.205,.205]) box(.105,.34,1.54,[x+dx,.65,z],forged);
      box(.73,.18,1.54,[x,.89,z],iron);
      const crownX = x - side * .15, crownZ = z - sign * .32;
      beam([x,.92,z],[crownX,h+.33,crownZ],.54,.62,oak,T.TIMBER);
      for (const t of [.035,.13,.83,.965]) {
        const bx = x+(crownX-x)*t, bz=z+(crownZ-z)*t, y=.92+(h+.33-.92)*t;
        box(.61,.19,.70,[bx,y,bz],iron);
        axle([bx,y,bz+sign*.35],.06,.04,false,bronze);
      }
      beam([x,h*.54,z],[x,h+.18,sign*1.54],.23,.31,oak,T.TIMBER);
      beam([crownX,h*.65,crownZ],[x-side*2.18,h+.25,sign*track],.26,.31,oak,T.TIMBER);
      g.colBox(.68,h,.7,{at:[x,h/2,z]});
      g.colBox(.80,.92,1.54,{at:[x,.46,z]});
    }
    box(.62,.52,2*end+.3,[x,h+.25,0],oak,T.TIMBER);
    box(.69,.12,2*end+.33,[x,h+.55,0],iron);
    beam([x,1.34,-end],[x,h-.1,end-.28],.115,.12,iron);
    beam([x,1.34,end],[x,h-.1,-end+.28],.115,.12,iron);
  }

  for (const sign of [-1,1]) {
    const z = sign*track;
    box(span+.84,.42,.48,[0,h+.72,z],oak,T.TIMBER);
    box(span+.88,.14,.56,[0,h+.99,z],iron);
    box(span+.84,.16,.37,[0,h-.31,z],iron);
    const bays = Math.ceil(span/2.25), pitch = span/bays;
    for (let i=0;i<bays;i++) {
      const x=-half+pitch*i;
      beam([x,h+.53,z],[x+pitch*.5,h-.31,z],.10,.125,forged);
      beam([x+pitch*.5,h-.31,z],[x+pitch,h+.53,z],.10,.125,forged);
      box(.19,.44,.52,[x,h+.72,z],iron);
      axle([x,h+.72,z+sign*.269],.06,.035,false,rim);
    }
    // Bridge lamps hang from the lower chord and light the lane below.
    for (const x of [-span*.29,span*.29]) {
      box(.105,.22,.105,[x,h-.49,z],forged);
      g.cyl(.105,.30,.20,10,{at:[x,h-.68,z],color:iron,layer:T.METAL,col:'none'});
      g.sphere(.16,8,5,{at:[x,h-.77,z],color:0xf0d0a0,emit:.95,col:'none'});
      for (const dx of [-.145,.145]) box(.025,.20,.034,[x+dx,h-.80,z],forged);
      box(.31,.035,.055,[x,h-.905,z],forged);
    }
    for (const x of [-.76,.76]) {
      axle([x,h+1.31,z],.25,.23,false,iron);
      axle([x,h+1.31,z-sign*.128],.285,.034,false,forged);
      axle([x,h+1.31,z],.089,.50,false,rim);
    }
    box(2.23,.32,.18,[0,h+1.44,z+sign*.17],forged);
  }
  for (const x of [-.76,.76]) box(.25,.23,3.80,[x,h+1.64,0],iron);
  // Each paired drum pays out one rope on either side of the lower sheave.
  const hookY = h*.68, drumY=h+1.92;
  for (const x of [-.76,.76]) {
    for (const z of [-.84,.84]) {
      axle([x,drumY,z],.27,.69,false,bronze);
      for (const dz of [-.36,.36]) axle([x,drumY,z+dz],.33,.075,false,iron);
      const landing = Math.sign(z)*1.49;
      for (const dir of [-1,1]) {
        const a: Point=[x+dir*.255,drumY,z], b: Point=[x+dir*.17,hookY+.24,landing];
        g.tube([a,b],.027,5,{color:0x554d40,layer:T.METAL,col:'none'});
      }
      axle([x,hookY+.24,landing],.18,.14,false,rim);
      for (const dz of [-.12,.12]) box(.31,.38,.065,[x,hookY+.17,landing+dz],iron);
    }
    box(.24,.21,5.82,[x,hookY,0],iron);
  }
  for (const endSign of [-1,1]) {
    const z=endSign*2.90;
    box(2.37,.24,.21,[0,hookY,z],bronze);
    for (const side of [-1,1]) box(.14,.17,.14,[side*1.10,hookY-.18,z],forged);
  }
  g.push().translate(0,hookY-.265-2.60,0); freightBox(g,6,cargoColor); g.pop();

  // Cantilever the glazed operator's cabin from both trolley crossmembers.
  const cabX=1.72, cabZ=2.31;
  for (const x of [1.12,2.32]) {
    box(.18,.17,1.55,[x,h+1.64,1.93],iron);
    beam([.76,h+1.64,1.53],[x,h+1.64,2.62],.14,.17,iron);
    beam([x,h+1.64,2.62],[x,h-.14,2.62],.095,.10,iron);
  }
  box(2,.18,.22,[1.54,h+1.64,1.48],iron);
  box(1.38,.49,1.07,[cabX,h-.29,cabZ],oak,T.TIMBER);
  box(1.26,.75,.95,[cabX,h+.30,cabZ],0x485958);
  for (const dx of [-.64,0,.64]) box(.061,.82,.07,[cabX+dx,h+.31,cabZ+.49],bronze);
  box(1.48,.13,1.16,[cabX,h+.77,cabZ],iron);
  return [span*.29,h-.8,track];
}
