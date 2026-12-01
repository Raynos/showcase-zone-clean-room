import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import type { Chunks } from './chunks';
import { anvil, barrel, cloth, gableRoof, hipRoof, slab } from './props';

const OAK = 0x51483b, IRON = 0x494943, STONE = 0xb8ae99, SLATE = 0x62686a;
type Point = [number, number, number];

function beam(g: Geo, a: Point, b: Point, width: number, depth = width) {
  const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
  const length=Math.hypot(dx,dy,dz);
  g.push().translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
    .rotateY(Math.atan2(dx,dz)).rotateX(-Math.atan2(dy,Math.hypot(dx,dz)));
  g.box(width,depth,length,{color:OAK,layer:T.TIMBER,uvScale:0.65,col:'none'});
  g.pop();
}

/** A roadside smithy lean-to. The aisle through the adjacent weapon shop stays open. */
function smithy(g: Geo, flags: Geo) {
  const x=-39.9,z=-12.6;
  g.push().translate(x,0,z);
  flags.push().translate(x,0,z);
  // A masonry footing spreads each post load. Iron bands clamp the scarf joints.
  for (const xx of [-2.3,2.3]) for (const zz of [-4.15,0,4.15]) {
    g.box(0.88,0.43,0.88,{at:[xx,0.215,zz],color:STONE,layer:T.BRICK,uvScale:0.7,col:'none'});
    g.box(0.46,3.85,0.46,{at:[xx,2.20,zz],color:OAK,layer:T.TIMBER,uvScale:0.85,col:true});
    for (const h of [0.63,3.65]) g.box(0.50,0.12,0.50,{at:[xx,h,zz],color:IRON,layer:T.METAL,col:'none'});
    for (const side of [-1,1]) {
      if (zz*side>1) continue;
      const curve=new Array<Point>();
      for(let j=0;j<=7;j++){
        const theta=j/7*Math.PI/2;
        curve.push([xx,2.65+1.33*Math.sin(theta),zz+side*(1.52-1.52*Math.cos(theta))]);
      }
      for(let j=1;j<curve.length;j++)beam(g,curve[j-1],curve[j],0.24,0.29);
    }
  }
  for(const xx of [-2.3,2.3]) beam(g,[xx,4.1,-4.75],[xx,4.1,4.75],0.4,0.42);
  for(const zz of [-4.15,0,4.15]){
    beam(g,[-2.8,4.11,zz],[2.8,4.11,zz],0.32,0.34);
    beam(g,[-2.75,4.14,zz],[0,6.63,zz],0.31);
    beam(g,[0,6.63,zz],[2.75,4.14,zz],0.31);
    beam(g,[0,4.25,zz],[0,6.57,zz],0.24);
    for(const side of [-1,1])beam(g,[0,4.25,zz],[side*1.15,5.50,zz],0.17);
  }
  g.push().translate(0,4.17,0);
  gableRoof(g,5.65,9.25,2.55,{color:SLATE,trim:OAK,ov:0.34,ovG:0.26,tiles:true,thick:0.13});
  g.pop();
  for (const zz of [-2.1,2.1]){
    beam(g,[2.3,4.25,zz],[3.48,4.25,zz],0.10);
    flags.push().translate(3.28,4.19,zz).rotateY(Math.PI/2);
    cloth(flags,1.85,0.65,0x86513d,'banner',0.16,0xc4af83);
    flags.pop();
  }
  g.push().translate(0.8,0,-2.0);anvil(g);g.pop();
  barrel(g,0.92,{x:-1.55,z:2.85});
  barrel(g,0.76,{x:-1.3,z:1.96});
  flags.pop();g.pop();
}

function masonryArc(g:Geo,r:number,w:number,spring:number,depth:number) {
  for(let i=0;i<17;i++){
    const a=Math.PI*(i+0.012)/17,b=Math.PI*(i+0.988)/17;
    const point=(t:number,radius:number):Point=>[radius*Math.cos(t),spring+radius*Math.sin(t),depth/2];
    slab(g,[point(a,r),point(a,r+w),point(b,r+w),point(b,r)],[0,0,-depth],
      {color:i%4===0?0xcbc1aa:STONE,layer:T.BRICK,uvScale:0.34},{color:0x948e81,layer:T.BRICK});
  }
}

/** The old upper aqueduct crosses a high ridge. Repeating real arches give the hills a human scale. */
export function aqueduct(g:Geo) {
  const span=13.4,r=5.25,spring=10.8,depth=3.3;
  for(let i=0;i<12;i++){
    g.push().translate((i-5.5)*span,0,0);
    g.box(span-2*r,spring+65,depth,{at:[-span/2, (spring-65)/2,0],color:STONE,layer:T.BRICK,uvScale:0.17,col:'none'});
    masonryArc(g,r,1.28,spring,depth);
    g.box(span,1.2,depth+0.6,{at:[0,spring+r+1.55,0],color:0xb6afa1,layer:T.BRICK,uvScale:0.24,col:'none'});
    for(const s of [-1,1]) g.box(span,1.0,0.43,{at:[0,spring+r+2.45,s*(depth/2+0.05)],color:0xaaa190,layer:T.BRICK,uvScale:0.24,col:'none'});
    g.pop();
  }
}

export function buildGuildCourt(chunks:Chunks) {
  const g=chunks.solid(-62,-12);
  g.at(-62.6,10.55,-12.2,0,()=>{
    g.box(12.36,5.7,6.36,{at:[0,2.7,0],color:STONE,layer:T.BRICK,uvScale:0.44,col:'none'});
    for(const x of [-6.2,-3.1,0,3.1,6.2]){
      g.box(0.32,5.7,0.42,{at:[x,2.7,3.25],color:STONE,layer:T.PAVER,uvScale:0.5,col:'none'});
      g.cylUp(0.05,0.27,1.35,6,{at:[x,5.55,3.25],color:0x978d7a,layer:T.BRICK,col:'none'});
    }
    g.push().translate(0,5.55,0).rotateY(Math.PI/2);
    gableRoof(g,6.85,12.75,4.8,{color:SLATE,trim:OAK,tiles:true,ov:0.26});
    g.pop();
  });
  const south=chunks.solid(-48,11);
  south.at(-48,9.36,11.4,0,()=>{
    south.box(8.4,4.0,5.54,{at:[0,1.99,0],color:STONE,layer:T.BRICK,uvScale:0.42,col:'none'});
    south.push().translate(0,3.96,0);
    hipRoof(south,9.15,6.15,1.54,{color:SLATE,trim:OAK,ridge:2.5,ov:0.2});
    // An octagonal roof lantern draws smoke through the louvres above the works.
    for(const [y,h,bottom,top,color] of [[0.82,0.46,2.31,2.03,0x746958],
        [1.28,1.62,1.92,1.92,0x3f423d],[2.90,0.18,2.14,2.21,0x887c61],
        [3.08,0.62,2.23,1.97,0x61756e],[3.7,0.65,1.97,1.30,0x768780],
        [4.35,0.37,1.30,0.57,0x71817b],[4.72,0.23,0.57,0.23,0x937f5b]]) {
      south.cylUp(top,bottom,h,8,{at:[0,y,0],rot:[0,Math.PI/8,0],color,layer:T.METAL,uvScale:0.42,col:'none'});
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      south.push().rotateY(a).translate(0,0,1.79);
      for(let k=0;k<5;k++)south.box(1.46,0.12,0.24,{at:[0,1.53+k*0.25,0.05],rot:[-0.27,0,0],color:OAK,layer:T.TIMBER,col:'none'});
      south.box(0.14,1.53,0.21,{at:[-0.74,2.06,0.05],color:STONE,layer:T.BRICK,col:'none'});
      south.pop();
    }
    south.cylUp(0.035,0.087,1.65,8,{at:[0,4.9,0],color:IRON,layer:T.METAL,col:'none'});
    south.sphere(0.19,10,6,{at:[0,5.14,0],color:0xae945d,layer:T.BRASS,col:'none'});
    south.pop();
  });
  smithy(chunks.solid(-39.9,-12.6),chunks.leaf(-39.9,-12.6));
}
