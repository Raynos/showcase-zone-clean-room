import { Rng } from '../../core/util';
import type { Geo } from '../../gfx/geo';
import { T } from '../../gfx/textures';
import type { Ctx } from '../dressing/kit';
import { ROAD_SAMPLES } from '../layout';
import { Raw, gableRoof, pixelText, toWorld } from '../props';
import { ASHLAR, CHALK, IRON, OAK, SLATE, stoneArch } from './millwork';

type Point = [number, number, number];
const origin = [-157, -35.8] as const, yaw = -2.22;
const timber = { color: OAK, layer: T.TIMBER, uvScale: .50 };
const metal = { color: IRON, layer: T.METAL };
const lime = { color: ASHLAR, layer: T.BRICK, uvScale: .34 };
const dressed = { color: 0xbfb69e, layer: T.FREESTONE, uvScale: .39 };
const grit = [0xa79b80, 0xada187, 0x99907b, 0xb2a58d];

function world(x: number, z: number) { return toWorld(...origin, yaw, x, z); }

/** Keep the original scattered fence outside the pull-in. The adjoining
 * pasture sections retain their positions and the main trail stays open. */
export function crossesCarterBay(x: number, z: number) {
  const dx = x-origin[0], dz = z-origin[1];
  const across = dx*Math.cos(yaw)-dz*Math.sin(yaw);
  const along = dx*Math.sin(yaw)+dz*Math.cos(yaw);
  return across > 2.3 && across < 10.5 && Math.abs(along) < 8.2;
}

function roadbed(c: Ctx) {
  const route = ROAD_SAMPLES.find(points => points[0][0] === -125 && points.at(-1)?.[0] === -190)!;
  const vertices: number[] = [], indices: number[] = [];
  // Cambered centre and broken outer lips, with two polished wheel hollows.
  const offsets = [-1.66,-1.28,-.96,-.72,-.49,0,.48,.70,.98,1.32,1.71];
  const rise = [.012,.068,.104,.052,.103,.138,.105,.050,.098,.063,.012];
  let distance = 0;
  for (let i=0;i<route.length;i++) {
    const [x,z] = route[i], prev = route[Math.max(0,i-1)], next = route[Math.min(route.length-1,i+1)];
    const dx=next[0]-prev[0], dz=next[1]-prev[1], len=Math.hypot(dx,dz);
    distance += Math.hypot(x-prev[0],z-prev[1]);
    const fade=Math.min(1,distance/6,(route.length-1-i)/5);
    for(let k=0;k<offsets.length;k++) {
      const verge = k===0 || k===offsets.length-1;
      const off=offsets[k]+Math.sin(distance*(verge?.58:.16)+k)* (verge?.13:.043);
      const wx=x+off*dz/len, wz=z-off*dx/len;
      vertices.push(wx,c.h(wx,wz)+.040+rise[k]*fade,wz);
    }
    if(i===0)continue;
    const geo=c.game.chunks.solid(x,z), r=new Raw(geo,false);
    for(let k=0;k<offsets.length-1;k++) {
      const a=(i-1)*offsets.length+k, b=i*offsets.length+k;
      const point=(n:number):Point=>[vertices[3*n],vertices[3*n+1],vertices[3*n+2]];
      const groove=k===2||k===3||k===6||k===7, shoulder=k===0||k===offsets.length-2;
      r.mat(groove?0x978770:shoulder?0xab9e83:0xbaac91,groove?T.DIRT:T.GRAVEL);
      r.flatQuad(point(a),point(b),point(b+1),point(a+1),groove?.51:.65);
      indices.push(a,b,b+1,a,b+1,a+1);
    }
  }
  c.game.physics.addTrimesh(new Float32Array(vertices),new Uint32Array(indices));

  // Transverse courses of worn pitched stone take the turn off the paved
  // road and the last pull into the yard. Each crown meets the running grade.
  const rng = new Rng(4617);
  for(const [first,count] of [[9,5],[route.length-13,4]]) {
    for(let row=0;row<count;row++) {
      const i=first+row,[x,z]=route[i], p=route[i+1], bearing=Math.atan2(p[0]-x,p[1]-z);
      let l=-1.27;
      while(l<1.26) {
        const width=Math.min(1.27-l,rng.range(.42,.97)), off=l+width/2;
        const [xx,zz]=toWorld(x,z,bearing,off,0);
        const ground=c.h(xx,zz), top=ground+.135+.05*(1-Math.abs(off)/1.3);
        const g = c.game.chunks.solid(xx,zz);
        g.at(xx,top,zz,bearing,()=>g.box(width-.018,.106,rng.range(.56,.70),{at:[0,-.053,0],color:rng.pick(grit),layer:T.FREESTONE,uvScale:.56,bevel:.025,col:true}));
        l+=width;
      }
    }
  }
}

/** Mud-splashed lower courses on the returns, dressed coping above. Each
 * wall is founded independently on the local height at its ends. */
function fieldWall(g: Geo, ground:(x:number,z:number)=>number,x:number,z0:number,z1:number,rng:Rng) {
  let z=z0;
  while(z<z1-.06) {
    const length=Math.min(z1-z,rng.range(.78,1.49)), mid=z+length/2, foot=ground(x,mid)-.11;
    const high=.68+.10*Math.sin(mid*.57);
    g.box(.75,high,length-.018,{at:[x,foot+high/2,mid],...lime,bevel:.022,col:true});
    const caps=Math.max(1,Math.round(length/.53));
    for(let j=0;j<caps;j++) {
      const size=length/caps;
      g.box(.79,.20,size-.025,{at:[x,foot+high+.067,z+(j+.5)*size],rot:[rng.range(-.12,.12),0,0],color:rng.pick(grit),layer:T.ROCK,bevel:.044});
    }
    z+=length;
  }
}

function cartersShelter(c: Ctx) {
  const g=c.game.chunks.solid(...origin), datum=c.h(...world(6,0));
  const ground=(x:number,z:number)=>c.h(...world(x,z))-datum;
  const floor=Math.max(...[4.45,8.55].flatMap(x=>[-3.4,3.4].map(z=>ground(x,z))))+.13;
  const rng=new Rng(6072);
  c.paintRect(...world(5,.05),3.55,4.8,yaw,{grass:0,dirt:.48,gravel:.75});
  c.reserve(...world(7,0),4.1);
  g.at(origin[0],datum,origin[1],yaw,()=>{
    // Threshold stones continue into the covered room. A single level bed
    // supports every flag, including the worn joints under the bench.
    g.box(4.73,.39,7.24,{at:[6.72,floor-.22,0],...lime,col:true});
    for(let row=0;row<7;row++) {
      let x=4.36;
      while(x<9.06) {
        const w=Math.min(rng.range(.84,1.61),9.08-x);
        g.box(w-.009,.10,1.019,{at:[x+w/2,floor-.05,(row-3)*1.03],color:rng.pick(grit),layer:T.FREESTONE,uvScale:.65,bevel:.013});
        x+=w;
      }
    }
    const walls=floor+2.65, eave=walls+.19;
    // Back wall split around an actual daylight opening, with stone reveals.
    for(const [a,b] of [[-3.57,-.66],[.96,3.57]])g.box(.44,2.65,b-a,{at:[8.82,floor+1.325,(a+b)/2],...lime,col:true});
    g.box(.44,1.05,1.62,{at:[8.82,floor+.525,.15],...lime,col:true});
    g.box(.48,.45,1.62,{at:[8.82,walls-.225,.15],...lime,col:true});
    g.box(.66,.16,1.89,{at:[8.79,floor+1.08,.15],...dressed});
    for(const z of [-3.39,3.39]) {
      // The gable meeting the town approach has a low shoulder at the open bay.
      g.box(3.04,2.64,.37,{at:[7.36,floor+1.32,z],...lime,col:true});
      g.box(1.36,.82,.51,{at:[5.18,floor+.41,z],...lime,col:true});
      g.box(1.50,.17,.58,{at:[5.17,floor+.87,z],...dressed,bevel:.026});
      g.box(.31,1.85,.32,{at:[4.66,floor+1.86,z],...timber,col:true});
      g.box(.35,.14,.36,{at:[4.66,floor+1.10,z],...metal});
      for(let j=0;j<5;j++)g.box(.55,.28,.49,{at:[5.96+(j%2)*.11,floor+1.18+j*.30,z],...dressed});
      const ridge=6.74;
      g.beam([4.52,eave,z],[ridge,eave+1.40,z],.16,.19,timber);
      g.beam([ridge,eave+1.40,z],[8.96,eave,z],.16,.19,timber);
      g.box(4.57,.20,.25,{at:[ridge,eave,z],...timber});
      g.beam([4.72,walls-.65,z],[5.48,eave,z],.16,.18,timber);
      for(let j=-4;j<=4;j++) {
        const x=ridge+j*.43, h=1.37-Math.abs(j*.43)*.63;
        g.box(.42,h,.095,{at:[x,eave+h/2,z],...timber});
      }
    }
    for(const x of [4.63,8.83])g.box(.28,.25,7.28,{at:[x,walls+.06,0],...timber});
    for(const z of [-1.70,0,1.70]) {
      for(const s of [-1,1])g.beam([6.74+s*2.23,eave,z],[6.74,eave+1.41,z],.12,.16,timber);
    }
    g.at(6.74,eave+.06,0,0,()=>gableRoof(g,4.45,7.28,1.44,{color:SLATE,trim:OAK,ov:.41,ovG:.36,tiles:true}));
    for(const side of [-1,1])g.colBox(2.65*1.19,.15,8,{at:[6.74+side*1.325,eave+.64,0],rot:[0,0,-side*.574],});
    // A hearth and its chimney share the gable, leaving both the bench and door clear.
    g.at(7.4,floor,-3.28,0,()=>{
      g.box(1.40,4.84,.72,{at:[0,2.42,-.34],...lime,col:true});
      g.box(1.58,.17,.88,{at:[0,4.66,-.34],...dressed});
      g.box(1.52,.14,.84,{at:[0,4.90,-.34],...dressed});
      g.box(.84,.065,.38,{at:[0,4.99,-.34],color:0x484541,layer:T.ROCK});
      g.at(0,0,.17,0,()=>stoneArch(g,.45,.36,.52,.19,.38,9));
      g.box(.90,.68,.06,{at:[0,.34,.035],color:0x514b42,layer:T.ROCK});
      g.box(1.48,.11,.80,{at:[0,.052,.31],...dressed,col:true});
    });
    for(const z of [1.05,2.61])g.box(.37,.46,.27,{at:[8.28,floor+.23,z],...lime,col:true});
    g.box(.59,.14,2.32,{at:[8.25,floor+.50,1.84],...timber,col:true,bevel:.026});
    // Worn curb ends turn out around the hauling bay, with continuous access on the road side.
    fieldWall(g,ground,8.84,-10.45,-3.56,rng);
    fieldWall(g,ground,8.84,3.57,11.30,rng);
    for(const z of [-4.75,4.62]) {
      const x=3.97, base=ground(x,z);
      g.cylUp(.25,.39,.67,7,{at:[x,base-.10,z],color:0xa7a18f,layer:T.ROCK,col:true});
      g.torus(.10,.021,5,12,{at:[x-.21,base+.37,z],rot:[0,Math.PI/2,0],...metal});
    }
    g.at(6.55,eave-.12,-3.62,Math.PI,()=>{
      g.box(2.1,.42,.11,{color:OAK,layer:T.TIMBER});
      g.at(0,0,.064,0,()=>pixelText(g,'CARTERS REST',.039,{color:CHALK,emit:.12}));
    });
    // Fan the cart apron out from the wheel track; the ramp shares its mesh with physics.
    const r=new Raw(g), start=g.pos.length/3, first=g.idx.length;
    for(let j=-4;j<=3;j++) {
      const row=(n:number):Point[]=>{
        const z=n*.89;
        return [[1.39,ground(1.39,z)+.096,z],[3.06,ground(3.06,z)+.077,z],[4.40,floor,z]];
      };
      const a=row(j),b=row(j+1);
      for(let k=0;k<2;k++)r.mat(k?0xa79b82:0xad9e80,T.GRAVEL).flatQuad(a[k],b[k],b[k+1],a[k+1],.61);
    }
    c.game.physics.addTrimesh(new Float32Array(g.pos.slice(start*3)),new Uint32Array(g.idx.slice(first).map(i=>i-start)));
  });
}

export function buildClimbCartway(c: Ctx) {
  roadbed(c);
  cartersShelter(c);
}
