import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import type { Chunks } from './chunks';
import { buildWagonCrane } from './wagon-crane';
import { WAGON_HALL } from './layout';
import { crate, gableRoof, slab, wallLantern, workbench } from './props';
import { stoneArch } from './west/millwork';

type Point = [number, number, number];
const stone = 0xb7ad98, sill = 0xc3bba6, iron = 0x535853, oak = 0x635140;
const bay = 5.5, bays = 5, halfLength = bays*bay/2, halfWidth = 6.8;
const eave = 21.0, rise = 6.5, roofSpan = halfWidth+.84;
// Keep the wheelwright's two workshops under cover. The lifting well and
// receiving end have to be open from the crane rail down to the wagon beds.
const coverStart = 1, coverEnd = 3;
const frontCut = -halfLength + coverEnd*bay, backCut = -halfLength + coverStart*bay;
const roofCentre = (frontCut+backCut)/2;
const roofMetal = [0x758780, 0x808e83, 0x70847c, 0x89948a, 0x7a8980];

function masonry(g: Geo, w: number, h: number, d: number, at: Point, color = stone, solid = false) {
  g.box(w,h,d,{at,color,layer:T.BRICK,uvScale:.44,col:solid,grad:.86});
}
function ironwork(g: Geo, a: Point, b: Point, w: number, d: number) {
  g.beam(a,b,w,d,{color:iron,layer:T.METAL,uvScale:.8,col:false});
}

// A masonry arch carries the wall above the opening. Its infill follows the
// extrados so daylight reaches the aisle through the actual opening.
function archWall(g: Geo, radius: number, spring: number, lift: number, ring: number, top: number, depth: number) {
  const segments = 11;
  stoneArch(g,radius,lift,spring,ring,depth+.08,segments);
  for (let j=0; j<segments; j++) {
    const a=Math.PI*j/segments, b=Math.PI*(j+1)/segments;
    const x0=(radius+ring)*Math.cos(a), x1=(radius+ring)*Math.cos(b);
    const y0=spring+(lift+ring)*Math.sin(a), y1=spring+(lift+ring)*Math.sin(b);
    const z=depth/2;
    slab(g,[[x0,y0,z],[x0,top,z],[x1,top,z],[x1,y1,z]],[0,0,-depth],
      {color:stone,layer:T.BRICK,uvScale:.44},{color:stone,layer:T.BRICK});
    g.colBox(x0-x1,top-(y0+y1)/2,depth,{at:[(x0+x1)/2,top/2+(y0+y1)/4,0]});
  }
}

function wallBay(g: Geo, loading: boolean, covered: boolean) {
  const radius = 2.02, ring = .27, depth = .72;
  // The central western arch accepts a loaded cart from the north road.
  if (!loading) {
    masonry(g,radius*2,1.48,depth,[0,.74,0],stone,true);
    g.box(radius*2+.12,.17,depth+.20,{at:[0,1.53,0],color:sill,layer:T.ROCK,col:false});
  }
  for (const side of [-1,1]) masonry(g,ring,4.6,depth,[side*(radius+ring/2),2.3,0],sill,true);
  archWall(g,radius,4.6,1.56,ring,7.25,depth);
  // The upper fabric is narrow brick between two limestone dressings.
  const panelWidth = 2*(radius+ring), ventBottom = 9.74, ventTop = 11.46;
  masonry(g,panelWidth,ventBottom-7.25,depth,[0,(ventBottom+7.25)/2,0],0x9d927e,true);
  masonry(g,panelWidth,12.85-ventTop,depth,[0,(12.85+ventTop)/2,0],0x9d927e,true);
  for (const [x,width] of [[-1.90,.78],[0,1.24],[1.90,.78]]) {
    masonry(g,width,ventTop-ventBottom,depth,[x,(ventTop+ventBottom)/2,0],0x9d927e,true);
  }
  for(const x of [-1.065,1.065]) {
    for(let j=0;j<5;j++) g.box(.90,.13,.30,{at:[x,9.96+.29*j,0],rot:[-.37,0,0],
      color:0x756855,layer:T.TIMBER,col:false});
    g.box(1.14,.16,.92,{at:[x,ventBottom,0],color:sill,layer:T.ROCK,col:false});
  }
  g.box(2*(radius+ring),.32,depth+.26,{at:[0,12.86,0],color:sill,layer:T.ROCK,col:false});
  if (!covered) {
    g.box(panelWidth+.08,.20,depth+.15,{at:[0,13.08,0],color:iron,layer:T.METAL,col:true});
    return;
  }
  for (const side of [-1,1]) masonry(g,ring,5.18,depth,[side*(radius+ring/2),15.61,0],sill,true);
  archWall(g,radius,18.20,1.86,ring,eave,depth);
  // Cast-iron glazing bars divide the high lights. Leave the panes clear.
  for (const x of [-1.01,0,1.01]) {
    const head=18.20+1.86*Math.sqrt(1-(x/radius)**2);
    ironwork(g,[x,13.02,0],[x,head,0],.085,.12);
  }
  ironwork(g,[-radius,17.1,0],[radius,17.1,0],.10,.13);
}

function roofPoint(angle: number, z: number, offset = 0): Point {
  return [(roofSpan+offset)*Math.cos(angle),eave+(rise+offset)*Math.sin(angle),z];
}

function roof(g: Geo) {
  const courses=16, sheetOverhang=.35;
  for (let j=0;j<courses;j++) {
    const a=Math.PI*j/courses, b=Math.PI*(j+1)/courses;
    const [x0,y0]=roofPoint(a,0), [x1,y1]=roofPoint(b,0);
    const len=Math.hypot(x1-x0,y1-y0), tilt=Math.atan2(y1-y0,x1-x0);
    for (let i=coverStart;i<coverEnd;i++) {
      // Leave a real daylight opening under the louvred ridge monitor.
      if (j===7 || j===8) continue;
      const z0=-halfLength+bay*i-(i===coverStart?sheetOverhang:0), z1=-halfLength+bay*(i+1)+(i+1===coverEnd?sheetOverhang:0);
      g.box(len+.018,.15,z1-z0,{at:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],
        rot:[0,0,tilt],color:roofMetal[(i*3+Math.floor(j/2))%roofMetal.length],layer:T.PLATE,uvScale:.5,col:true});
    }
  }
  for(let i=coverStart;i<=coverEnd;i++) {
    const z=-halfLength+bay*i;
    // Paired curved angles, tied at the feet. Short web plates transfer the
    // load between the two flanges and down onto the masonry piers.
    for (const offset of [.16,-.40]) {
      const pts=Array.from({length:courses+1},(_,j)=>roofPoint(Math.PI*j/courses,z,offset));
      g.tube(pts,offset>0?.14:.17,6,{curve:false,div:courses,color:iron,layer:T.METAL,col:false});
    }
    for(let j=0;j<courses;j++) ironwork(g,roofPoint(Math.PI*j/courses,z,.11),
      roofPoint(Math.PI*(j+1)/courses,z,-.40),.105,.13);
    ironwork(g,[-halfWidth,eave-.41,z],[halfWidth,eave-.41,z],.12,.12);
    ironwork(g,[0,eave-.41,z],[0,eave+rise-.40,z],.09,.10);
  }
  const sillY = roofPoint(7*Math.PI/courses,0)[1], halfMonitor = roofPoint(7*Math.PI/courses,0)[0];
  const length = frontCut-backCut;
  g.push().translate(0,0,roofCentre);
  for (const side of [-1,1]) {
    const x=side*halfMonitor;
    for (let j=0;j<=4;j++) g.box(.16,1.48,.16,{at:[x,sillY+.74,-length/2+j*bay/2],color:oak,layer:T.TIMBER,col:false});
    for (const y of [.08,1.4]) g.box(.22,.16,length+.18,{at:[x,sillY+y,0],color:oak,layer:T.TIMBER,col:false});
    for (const y of [.45,.81,1.17]) g.box(.32,.095,length,{at:[x,sillY+y,0],rot:[0,0,side*.40],color:0x848c7e,layer:T.PLATE,col:false});
  }
  g.at(0,sillY+1.48,0,0,()=>gableRoof(g,2*halfMonitor+.2,length+.2,.81,
    {color:0x927d62,layer:T.PLATE,trim:oak,ov:.19,ovG:.24,gable:{color:oak,layer:T.PLANKS}}));
  const run = halfMonitor+.10, overhang = .19, slope = .81/run;
  for (const side of [-1,1]) {
    const w=run+overhang;
    g.colBox(w*Math.hypot(1,slope),.16,length+.68,{at:[side*w/2,sillY+1.48+.81-w*slope/2-.08,0],
      rot:[0,0,-side*Math.atan(slope)]});
    g.box(1.5,.48,length+2*sheetOverhang,{at:[side*(halfWidth+.1),eave-.18,0],color:sill,layer:T.ROCK,col:false});
    g.box(.3,.31,length+2*sheetOverhang,{at:[side*roofSpan,eave-.11,0],color:iron,layer:T.METAL,col:false});
  }
  g.pop();
  for(const z of [backCut,frontCut]) g.at(0,0,z,0,()=>fanlight(g));
}

// The end window follows the same ellipse as the roof. Its radial bars land
// on the sill and the outer rib; the lower arch remains open to the tracks.
function endWall(g: Geo) {
  const mouth=3.22, ring=.47, depth=.86;
  for (const side of [-1,1]) {
    const inner=mouth+ring, outer=halfWidth-.46;
    masonry(g,outer-inner,12.86,depth,[side*(inner+outer)/2,6.43,0],stone,true);
    masonry(g,ring,5.85,depth,[side*(mouth+ring/2),5.85/2,0],sill,true);
  }
  archWall(g,mouth,5.85,2.56,ring,10.14,depth);
  masonry(g,(mouth+ring)*2,1.86,depth,[0,11.07,0],stone,true);
  masonry(g,(mouth+ring)*2,.86,depth,[0,12.43,0],stone,true);
  g.box(2*halfWidth,.32,depth+.25,{at:[0,12.87,0],color:sill,layer:T.FREESTONE,col:true});
  g.box(2*halfWidth,.14,depth+.12,{at:[0,13.10,0],color:iron,layer:T.METAL,col:true});
}

function fanlight(g: Geo) {
  for (let i=1;i<8;i++) ironwork(g,[0,eave,0],roofPoint(Math.PI*i/8,0,-.40),.13,.18);
  for (const f of [.47,.78]) {
    const arc:Point[]=Array.from({length:17},(_,j)=>[f*(roofSpan-.4)*Math.cos(j*Math.PI/16),
      eave+f*(rise-.4)*Math.sin(j*Math.PI/16),0]);
    g.tube(arc,.075,5,{curve:false,div:16,color:iron,layer:T.METAL,col:false});
  }
}

function repairBay(g: Geo) {
  // A travelling bridge rests on two runways with shoes seated on the pier corbels.
  for (const side of [-1,1]) {
    const x=side*(halfWidth-.86);
    for(let i=0;i<=bays;i++) masonry(g,1.7,.55,1.20,[side*(halfWidth-.42),8.74,-halfLength+bay*i],sill);
    g.box(.38,.58,2*halfLength+.66,{at:[x,9.29,0],color:iron,layer:T.METAL,col:false});
    g.box(.57,.12,2*halfLength+.66,{at:[x,9.62,0],color:iron,layer:T.METAL,col:false});
  }
  const z=-bay;
  for(const offset of [-.65,.65]) {
    g.box(2*(halfWidth-.86),.72,.22,{at:[0,10.27,z+offset],color:iron,layer:T.METAL,col:false});
    for(const side of [-1,1]) g.cyl(.24,.24,.14,12,{at:[side*(halfWidth-.86),9.92,z+offset],rot:[0,0,Math.PI/2],color:iron,layer:T.METAL,col:false});
  }
  // The lifting belt runs from the trolley down around a spare axle on cribbing.
  const loadX=3.05;
  g.box(1.4,.39,1.65,{at:[loadX,10.65,z],color:0x77684c,layer:T.PLATE,col:false});
  for(const d of [-.43,.43]) g.box(.20,.66,1.30,{at:[loadX+d,10.21,z],color:iron,layer:T.METAL,col:false});
  g.cyl(.43,.43,.76,16,{at:[loadX,10.07,z],rot:[0,0,Math.PI/2],color:iron,layer:T.METAL,col:false});
  // Both falls of the strop run round the actual shaft. Use straight sections
  // for the long fall so distance sampling cannot erase the much smaller bight.
  const strop:Point[]=[[loadX,10.07,z+.43],[loadX,1.72,z+.185]];
  for (let j=1;j<=8;j++) {
    const a=Math.PI*j/8;
    strop.push([loadX,1.72-.185*Math.sin(a),z+.185*Math.cos(a)]);
  }
  strop.push([loadX,10.07,z-.43]);
  for (let j=1;j<strop.length;j++) g.beam(strop[j-1],strop[j],.115,.042,
    {color:0x836b50,layer:T.CANVAS,col:false});
  for(const x of [-.95,.95]) {
    g.box(.64,.69,2.10,{at:[loadX+x,.45,z],color:oak,layer:T.TIMBER,col:true});
    for(const d of [-.76,.76]) g.box(.51,.44,.28,{at:[loadX+x,1.01,z+d],rot:[d>0?-.30:.30,0,0],color:oak,layer:T.TIMBER,col:true});
    g.push().translate(loadX+x,1.72,z).rotateZ(-Math.PI/2);
    g.lathe([[.80,-.107],[.94,-.107],[.98,-.07],[.98,.075],[1.014,.09],[1.014,.12],[.80,.12],[.80,-.107]],28,
      {color:0x74746a,layer:T.METAL,uvScale:.8,col:false});
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      ironwork(g,[.22*Math.cos(a),0,.22*Math.sin(a)],[.84*Math.cos(a+.13),0,.84*Math.sin(a+.13)],.115,.105);
    }
    g.cyl(.28,.28,.31,16,{color:iron,layer:T.METAL,col:false});
    g.pop();
  }
  g.cyl(.16,.16,2.82,12,{at:[loadX,1.72,z],rot:[0,0,Math.PI/2],color:iron,layer:T.METAL,col:false});
  g.colBox(2.35,1.91,1.54,{at:[loadX,1.14,z]});
}

export function buildWagonHall(chunks: Chunks) {
  const pad=WAGON_HALL, cx=(pad.x0+pad.x1)/2, cz=(pad.z0+pad.z1)/2;
  const g=chunks.solid(cx,cz);
  g.at(cx,pad.y,cz,0,()=>{
    g.box(halfWidth*2+.92,.13,halfLength*2+1.22,{at:[0,.035,0],color:0xa79d85,layer:T.PAVER,uvScale:.76,col:true});
    for(const side of [-1,1]) {
      g.box(.105,.055,halfLength*2+1.14,{at:[side*.83,.115,0],color:0x78776d,layer:T.METAL,col:false});
      for(let i=0;i<=bays;i++) {
        const x=side*halfWidth,z=-halfLength+bay*i;
        const pierTop=i>=coverStart&&i<=coverEnd?eave:13.23;
        masonry(g,1.23,pierTop,.97,[x,pierTop/2,z],stone,true);
        masonry(g,1.74,1.47,1.5,[x,.735,z],0x9b947f,true);
        for(const y of [1.52,7.18,pierTop-.38]) g.box(1.46,.32,1.25,{at:[x,y,z],color:sill,layer:T.ROCK,col:false});
      }
      for(let i=0;i<bays;i++) g.at(side*halfWidth,0,-halfLength+(i+.5)*bay,side*Math.PI/2,
        ()=>wallBay(g,side<0 && i===2,i>=coverStart && i<coverEnd));
      g.at(0,0,side*halfLength,side>0?0:Math.PI,()=>endWall(g));
      g.at(side*(halfWidth-1.38),.10,side<0?-4.6:6.4,-side*Math.PI/2,()=>workbench(g,2.85));
      g.at(side*(halfWidth-.47),3.65,bay*1.5,-side*Math.PI/2,()=>wallLantern(g,0xd6b67e,.95));
    }
    crate(g,1.02,{x:4.8,y:.10,z:10.2,col:true});
    repairBay(g);
    roof(g);
    buildWagonCrane(g);
  });
}
