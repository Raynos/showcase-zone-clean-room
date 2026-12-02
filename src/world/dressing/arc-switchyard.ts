import { TAU } from '../../core/util';
import type { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';
import { gableRoof, pixelText } from '../props';
import { ASHLAR, BRASS, CHALK, IRON, OAK, SLATE, VERDIGRIS, stoneArch } from '../west/millwork';

type Point = [number, number, number];
const iron = { color: IRON, layer: T.METAL, col: 'none' } as const;
const copper = { color: 0xa56c42, layer: T.BRASS, col: 'none' } as const;
const stone = { color: ASHLAR, layer: T.FREESTONE, uvScale: 0.58, col: 'none' } as const;
const porcelain = { color: 0xc4c4ac, layer: T.TILE, col: 'none' } as const;
const live = { color: 0x81c4ca, layer: T.FLAT, emit: 0.72, col: 'none' } as const;

/** Wound sections sit on an octagonal switching chamber. Its four feed heads line up with the apron. */
export function greatInductionCoil(g: Geo) {
  g.cylUp(4.08,4.32,0.36,8,{...stone,col:true});
  g.cylUp(3.71,3.94,3.15,8,{at:[0,0.36,0],color:0x947f69,layer:T.BRICK,uvScale:0.43,col:true});
  g.cylUp(4.03,3.74,0.43,8,{at:[0,3.51,0],...stone});
  g.cylUp(3.84,4.00,0.36,16,{at:[0,3.94,0],...iron});
  for(const yaw of [2.16,0.11,-1.53,-2.97]) g.at(0,0,0,yaw,()=>{
    g.at(0,0.36,3.59,0,()=>{
      g.box(1.61,1.93,0.18,{at:[0,0.965,0],...iron});
      for(const side of [-1,1]) g.box(0.29,1.70,0.56,{at:[side*0.97,0.85,0.03],...stone});
      stoneArch(g,0.83,0.62,1.67,0.32,0.52,9);
      for(let j=0;j<5;j++)g.box(1.18,0.07,0.11,{at:[0,0.69+j*0.21,0.14],...copper});
      g.box(1.21,0.12,0.08,{at:[0,1.71,0.12],...live});
    });
  });
  const bottom=4.30, pitch=4.75, sections=8;
  for(let i=0;i<sections;i++){
    const y=bottom+i*pitch, r=2.83-i*0.126;
    // Cast ring, insulating throat, two turns of copper, then a weather hood and its sight glass.
    g.cylUp(r+0.36,r+0.40,0.30,24,{at:[0,y,0],...iron});
    g.cylUp(r*0.93,r*0.94,3.12,24,{at:[0,y+0.30,0],...porcelain});
    const wire:Point[]=[];
    for(let j=0;j<=52;j++){
      const a=TAU*j/26;
      wire.push([Math.sin(a)*(r*0.94+0.055),y+0.53+j*2.66/52,Math.cos(a)*(r*0.94+0.055)]);
    }
    g.tube(wire,0.115,6,{...copper,curve:false,div:52});
    g.cylUp(r+0.18,r-0.08,0.21,24,{at:[0,y+3.42,0],...copper});
    g.cylUp(r+0.16,r+0.16,0.44,24,{at:[0,y+3.63,0],...live});
    g.cylUp(r+0.45,r+0.19,0.18,24,{at:[0,y+4.07,0],...iron});
    g.cylUp(r+0.03,r+0.45,0.50,24,{at:[0,y+4.25,0],color:VERDIGRIS,layer:T.METAL,col:'none'});
    for(let j=0;j<8;j++){
      const a=(j+i%2*0.5)*TAU/8,x=Math.sin(a),z=Math.cos(a);
      g.cylUp(0.105,0.105,3.28,7,{at:[x*(r+0.23),y+0.18,z*(r+0.23)],...iron});
      g.cylUp(0.15,0.15,0.14,6,{at:[x*(r+0.23),y+0.30,z*(r+0.23)],...copper});
      g.box(0.14,0.51,0.21,{at:[x*(r+0.17),y+3.86,z*(r+0.17)],rot:[0,a,0],...iron});
    }
  }
  const crown=bottom+sections*pitch;
  g.cylUp(2.67,1.94,0.78,24,{at:[0,crown,0],...porcelain});
  g.torus(2.49,0.29,8,28,{at:[0,crown+0.81,0],rot:[Math.PI/2,0,0],...copper});
  g.cylUp(0.28,0.52,1.92,12,{at:[0,crown+0.78,0],...copper});
  g.sphere(0.35,12,8,{at:[0,45.0,0],...live});
  return 45.35;
}

/** Field spare, laid along local X in two chocked saddles. */
export function spareBushing(g: Geo) {
  for(const x of [-0.54,0.54]){
    g.box(0.30,0.18,0.94,{at:[x,0.09,0],color:OAK,layer:T.TIMBER,col:'none'});
    for(const side of [-1,1])g.box(0.25,0.28,0.18,{at:[x,0.25,side*0.30],rot:[side*0.36,0,0],...iron});
  }
  const shaft={rot:[0,0,Math.PI/2] as Point};
  g.cyl(0.24,0.24,1.69,12,{at:[0,0.51,0],...shaft,...porcelain});
  for(let j=0;j<6;j++)g.cyl(0.23,0.37,0.16,12,{at:[-.42+j*.17,0.51,0],...shaft,...porcelain});
  for(const side of [-1,1]){
    g.cyl(0.30,0.30,0.24,12,{at:[side*.73,0.51,0],...shaft,...copper});
    g.cyl(0.12,0.12,0.17,8,{at:[side*.93,0.51,0],...shaft,...iron});
  }
}

/** Last Light's relay desk in the existing insulator rack footprint. Its switchgear faces the camp. */
export function relayHouse(g:Geo) {
  for(const side of [-1,1]){
    g.box(0.42,0.26,2.13,{at:[side*1.34,0.13,0],...stone});
    for(const z of [-0.82,0.82])g.box(0.16,2.68,0.18,{at:[side*1.34,1.60,z],color:OAK,layer:T.TIMBER,col:true});
    g.box(0.22,0.21,2.18,{at:[side*1.34,2.97,0],color:OAK,layer:T.TIMBER,col:'none'});
  }
  g.at(0,3.08,0,0,()=>gableRoof(g,3.05,2.35,0.78,{color:SLATE,trim:OAK,ov:0.17,ovG:0.18}));
  g.box(2.42,1.01,0.65,{at:[0,0.505,-0.36],...iron,col:true});
  g.box(2.62,0.13,0.91,{at:[0,1.075,-0.32],color:OAK,layer:T.TIMBER,col:'none'});
  g.box(2.30,1.29,0.20,{at:[0,1.785,-0.58],color:VERDIGRIS,layer:T.PANEL,col:'none'});
  for(const x of [-0.69,0,0.69]){
    g.cyl(0.21,0.21,0.10,14,{at:[x,2.09,-0.435],rot:[Math.PI/2,0,0],...copper});
    g.cyl(0.17,0.17,0.045,14,{at:[x,2.09,-0.368],rot:[Math.PI/2,0,0],color:CHALK,emit:0.18,col:'none'});
    g.beam([x,2.09,-0.338],[x+0.095,2.18,-0.338],0.022,0.022,iron);
    g.beam([x,1.30,-0.42],[x,1.62,-0.13],0.09,0.10,copper);
    g.box(0.25,0.10,0.10,{at:[x,1.63,-0.13],...iron});
  }
  g.box(2.56,0.38,0.12,{at:[0,2.78,0.88],...iron});
  g.at(0,2.78,0.95,0,()=>pixelText(g,'RELAY HOUSE',0.041,{color:CHALK,emit:0.14}));
  for(const x of [-0.82,0,0.82]){
    g.cylUp(0.09,0.16,0.67,8,{at:[x,2.44,-0.58],...porcelain});
    for(let i=0;i<3;i++)g.cylUp(0.09,0.20,0.09,10,{at:[x,2.56+i*.14,-0.58],...porcelain});
  }
}
