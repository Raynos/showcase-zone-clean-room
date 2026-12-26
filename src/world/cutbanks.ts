import { Rng } from '../core/util';
import type { Game } from '../game';
import type { Geo } from '../gfx/geo';
import { T } from '../gfx/textures';
import { Raw } from './props';
import { Ctx } from './dressing/kit';
import type { Terrain } from './terrain';

type P = [number,number,number];
type Bed = [number,number,number,number,number]; // centre, bearing, length, across slope
const ochre = [0xa77a59,0x976b53,0xc49873,0x825842,0xb78360];
const rubble = [...ochre,0xd6b387,0x745543];
const iron = { color:0x695441, layer:T.METAL, col:false };
const brass = { color:0xe1ad5d, layer:T.BRASS, col:false };

// Break a dipping bed into tongues. The lips are only a hand above the
// actual ground and the return faces run back below it on all four sides.
function flake(raw: Raw, t: Terrain, r: Rng, [x,z,a,w,d]: Bed, pigment:number, lift:number) {
  const c=Math.cos(a), s=Math.sin(a);
  const lean=r.range(-.87,.87);
  const point=(u:number,v:number,k:number):P=>{
    const X=x+c*u*w-s*v*d, Z=z+s*u*w+c*v*d;
    return [X,t.h(X,Z)+(k+1.68*v+lean*u)*lift,Z];
  };
  const outline=[[-.67,-.44],[-.47,.3],[-.27,.41],[.27,.43],[.5,.32],[.43,-.05],[.51,-.47],[-.14,-.65]];
  const rim=outline.map(([u,v])=>[u+r.range(-.09,.09),v+r.range(-.13,.13)]);
  const ring=(scale:number,h:number)=>rim.map(([u,v])=>point(u*scale,v*scale,h));
  const toe=ring(1.13,-2.4);
  const peak=point(-.08,-.045,w<1.32?1.01:.52), edge=r.range(1.18,1.55);
  raw.mat(pigment,T.ROCK);
  if(w<1.32) {
    for(let i=0;i<8;i++) raw.flatTri(toe[i],toe[(i+1)%8],peak,.54,i%3?.91:.68);
    return;
  }
  const lip=ring(.98,.44), top=ring(.86,.73);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    raw.flatQuad(toe[i],toe[j],lip[j],lip[i],.62,.57);
    raw.flatQuad(lip[i],lip[j],top[j],top[i],.45,edge);
    raw.flatTri(top[i],top[j],peak,.46,1);
  }
}

// A cast-in survey bolt with a chiselled broad arrow. The level bar, not
// the head of the fastener, is the point the surveyors read through the scope.
function datum(g:Geo,t:Terrain,x:number,z:number,yaw:number) {
  const side:P=[Math.cos(yaw),0,-Math.sin(yaw)];
  const fwd:P=[-side[2],0,side[0]];
  const rise=(v:P)=>Math.atan2(t.h(x-v[0]*.3,z-v[2]*.3)-t.h(x+v[0]*.3,z+v[2]*.3),.6);
  g.at(x,t.h(x,z)+.037,z,yaw,()=>{
    g.rotateX(rise(fwd)).rotateZ(-rise(side));
    g.cyl(.37,.42,.27,8,{...iron,at:[0,-.045,0]});
    g.cyl(.321,.335,.03,8,{...brass,at:[0,.095,0]});
    g.cyl(.281,.281,.032,8,{...iron,at:[0,.105,0]});
    const chalk = {color:0xf1d7a1,layer:T.FLAT,col:false};
    g.box(.405,.014,.035,{...chalk,at:[0,.126,-.09]});
    for(const s of [-1,0,1])g.beam([0,.127,-.065],[s*.145,.127,.137],.032,.016,chalk);
    g.cyl(.044,.05,.032,6,{...brass,at:[0,.125,-.18]});
  });
}

// Split shale and dry oat grass gather in the sheltered ends of joints.
function scree(raw:Raw,t:Terrain,r:Rng,x:number,z:number,a:number) {
  for(let i=0;i<15;i++) {
    const u=r.range(-1.5,1.5),v=r.range(-.52,.52);
    const X=x+Math.cos(a)*u-Math.sin(a)*v,Z=z+Math.sin(a)*u+Math.cos(a)*v;
    const w=r.range(.025,.139),h=w*r.range(.32,.76);
    const peak:P=[X,t.h(X,Z)+h,Z];
    const foot=(k:number):P=>{
      const dx=w*Math.cos(k*Math.PI*.4+a), dz=w*.78*Math.sin(k*Math.PI*.4+a);
      return [X+dx,t.h(X+dx,Z+dz)-.014,Z+dz];
    };
    raw.mat(r.pick(rubble),T.GRAVEL);
    for(let k=0;k<5;k++)raw.flatTri(foot(k+1),foot(k),peak,.91,k%2?.87:1.06);
  }
  for(let j=0;j<5;j++) {
    const X=x+r.range(-.51,.51),Z=z+r.range(-.32,.32),y=t.h(X,Z)-.025;
    raw.mat(r.pick([0x929754,0xc9ac5e,0xa79458,0x808341]),T.FLAT,.13);
    for(let k=0;k<8;k++) {
      const dir=r.range(0,6.28),dx=Math.cos(dir),dz=Math.sin(dir),h=r.range(.08,.34);
      const p:P=[X+dx*.06,y,Z+dz*.06], q:P=[p[0]-dz*.067,y,p[2]+dx*.067];
      const tip:P=[X+dx*.29+.09,y+h,Z+dz*.29];
      raw.flatTri(p,q,tip,1,1.2);raw.flatTri(q,p,tip,1,1.13);
    }
  }
}

export function cutbanks(game:Game) {
  const {terrain:t,chunks}=game, soil=new Ctx(game);
  // A worn approach to the Workings. Leave the sward on both verges.
  for(const [x,z,r] of [[150,102,4.5],[146,100,3.45],[142,98,3],[138,95.6,2.4],[134,92,2]]) {
    t.stories.thinGrass?.(x,z,r,0);
    t.stories.stamp(x,z,r*.58,{wear:.67});
  }

  const r=new Rng(31763);
  // The same iron-rich seam appears at the pass, under the camp and in
  // the east cut. Shorter tongues run out into the slope on either end.
  const outcrop=(beds:Bed[], grasses:number[][], mark?:[number,number,number])=>{
    const g=chunks.solid(beds[0][0],beds[0][1]);
    const raw=new Raw(g,false);
    const trim=g.trim;
    g.trim=true;
    for(const [x,z,a,w,d] of beds)g.group(()=>{
      const c=Math.cos(a),s=Math.sin(a);
      const strata=r.pick(ochre);
      for(let u=-w*.5;u<w*.5-.2;) {
        const span=Math.min(w*.5-u,r.range(1.35,3.16)),m=u+span*.5;
        const shift=r.range(-.14,.14);
        const X=x+c*m-s*shift,Z=z+s*m+c*shift;
        flake(raw,t,r,[X,Z,a+r.range(-.13,.13),span*1.27,d*r.range(.97,1.48)],r.chance(.53)?strata:r.pick(ochre),r.range(.057,.11));
        // Fractures in the weaker beds run out into fans of pale angular chips.
        for(let j=0;j<3;j++) {
          const offset=r.range(-span*.68,span*.68), runout=d*r.range(.4,.94);
          flake(raw,t,r,[X+c*offset-s*runout,Z+s*offset+c*runout,a+r.range(-.34,.34),
            r.range(.28,1.28),r.range(.18,.63)],r.pick(ochre),r.range(.04,.091));
        }
        soil.paint(X,Z,d*1.39+.87,{color:0x916d56,k:.47,gravel:.82});
        t.stories.stamp(X,Z,d*1.2,{scorch:.24,wear:.27});
        u+=span;
      }
    });
    for(const [x,z,a] of grasses) {
      // Separate from the geology seed so grass edits cannot move rock.
      g.group(()=>scree(raw,t,new Rng((x*173+z*97)*100),x,z,a));
    }
    if(mark)g.group(()=>datum(g,t,...mark));
    g.trim=trim;
  };
  outcrop([[139.7,161.2,.11,8,1.26],[144,162.5,.18,9,1.05],[151,164,.23,6,1.27],
    [141.4,163.39,.2,5.5,.67],[149,164.75,.31,3.1,.61],[155,164.5,.28,4.4,1.23]],
    [[139.5,162.8,.1],[144.6,163.4,.2],[150,165,.22],[154,165,.25]], [144.6,162.5,-.2]);
  outcrop([[177,155.1,-.83,5.6,1.47],[177.5,156.58,-.79,5.35,1.09],
    [176.75,158.29,-.84,3.05,.72],[177.1,159.67,-.67,2.65,.93],[180.34,154.85,-1,3.13,.75],
    [181,151,-1.24,5.55,1.14],[181.7,149.42,-1.29,4.21,1.19],[181.8,145,-1.42,6.6,.83]],
    [[176.74,156.55,-.81],[177.66,157.48,-.8],[177.56,158.7,-.67],[179.8,155.44,-.81],
      [180.7,153.34,-1],[181.95,151.54,-1.23],[182.4,149,-1.22],[182,143,-1.47]], [177.33,156.73,.79]);
  outcrop([[180,109,-1.4,9,1.36],[181.38,112,-1.54,8,1.75],[181.95,106.5,-1.39,5.73,.85],
    [182.59,113.62,-1.42,5.5,.65],[180.57,121,-1.56,8,1.05],[182,123,-1.43,6,1.37]],
    [[181.4,106,1.45],[182.5,110,1.51],[183,107,1.42],[182.5,116,1.53],[181.8,121,1.4]]);
  outcrop([[228,145,1.56,10,1.5],[226.6,149,1.22,7,1.43],[224.7,152,.55,7.8,1.85],
    [221.9,155,-.79,7.5,1.6],[222.5,157,-1.31,5.7,1.49],[217,158,-.4,4.8,.88],[224.5,146,1.4,4.2,.8]],
    [[225,146,1.5],[224,151,1],[222,153,.7],[219.5,155,.73],[217,157,.6]]);
  const bend=chunks.solid(178,157), trim=bend.trim;
  bend.trim=true;
  const gravel=new Raw(bend,false);
  bend.group(()=>{
    for(const [x,z] of [[178.3,158.4],[179.25,156.43],[181.7,155],[182.65,154.8]]) {
      scree(gravel,t,r,x,z,-.8);
      soil.paint(x,z,1.14,{color:0xb38c66,k:.42,gravel:.76});
    }
  });
  bend.trim=trim;
  fractureWall(game);
  soil.flushPaint();
}

// The hot wall fractured as it cooled. Across the ridge a strike has
// fused pale glass into the dark rock below the switchyard's earth straps.
function fractureWall({terrain:t,chunks}:Game) {
  const r=new Rng(743);
  for(const slag of [true,false]) {
    const g=chunks.solid(slag?145:90,slag?70:-88),raw=new Raw(g,false);
    const trim=g.trim;
    g.trim=true;
    const sill=slag?68:-91;
    const rock=slag?[0x392c2e,0x443233,0x543b37,0x663d31]:[0x445869,0x596c77,0x485965];
    const runs=slag?[[133,5],[141,7],[151,4],[158,3]]:[[79,4],[86,3],[94,6],[102,2]];
    for(const [mid,count] of runs)g.group(()=>{
      for(let i=0;i<count;i++) {
        const x=mid+(i-count*.5)*(slag?1.31:1.77);
        const z=sill+r.range(1,3.23);
        const a=(slag?1.53:1.27)+r.range(-.18,.14);
        flake(raw,t,r,[x,z,a,r.range(2.6,4.2),slag?1.79:2.63],r.pick(rock),.186);
        flake(raw,t,r,[x+.12,z-1.87,a,r.range(1.05,3.6),r.range(.68,1.94)],r.pick(rock),.186);
      }
    });
    // Follow the actual folds of the bank so a vein never bridges a gully.
    const vein=(path:number[][],width:number)=>{
      g.group(()=>{
        const line:P[]=[];
        for(let i=0;i<path.length;i++) {
          const [x,z]=path[i];
          if(i) {
            const [px,pz]=path[i-1];
            const k=r.range(.31,.71), X=px+(x-px)*k+r.range(-.2,.2), Z=pz+(z-pz)*k;
            line.push([X,t.h(X,Z)+.37,Z]);
          }
          line.push([x,t.h(x,z)+.41,z]);
        }
        for(let i=1;i<line.length;i++){
          const [x,y,z]=line[i-1], [X,Y,Z]=line[i];
          const w=width*(1-i/(line.length+.2))*r.range(.67,1.37)+.014;
          const strip=(v:number,h:number)=>{
            raw.flatQuad([x+v,y+h,z],[X+v*.74,Y+h,Z],[X-v*.74,Y+h,Z],[x-v,y+h,z],.33);
          };
          // Turn the blackened margins into the rock. From the side the
          // cracks have a continuous flank all the way into the slope.
          const edge=w*3.9;
          raw.mat(slag?0x2d1e21:0x1c3848,T.ROCK);
          strip(edge,0);
          for(const sign of [-1,1]) {
            const a:P=[x+sign*edge,y,z], b:P=[X+sign*edge*.74,Y,Z];
            const foot=([u,,v]:P):P=>[u,t.h(u,v)-.12,v];
            if(sign>0) raw.flatQuad(foot(a),foot(b),b,a,.33);
            else raw.flatQuad(foot(b),foot(a),a,b,.33);
          }
          raw.mat(slag?0x9b3215:0x41858b,T.ROCK,.17);strip(w*2.15,.026);
          raw.mat(slag?0xeb4c15:0x77b9c7,T.FLAT,.33);strip(w,.046);
          if(i<line.length*.6){
            raw.mat(slag?0xffac45:0xc6e6eb,T.FLAT,.38);strip(w*.41,.08);
          }
        }
      });
    };
    if(slag) {
      vein([[143,73],[143.5,72],[143,71.5],[143.3,70.7],[142.6,70],[142.8,69],[141.9,68],[142,67.4]],.19);
      vein([[143.3,70.7],[144.1,70],[144.7,69.7],[144.5,69.35]],.087);
      vein([[152.4,71.7],[152,71],[152.3,70],[151.7,69.5],[151.58,68.7],[150.63,68],[150,67.5]],.125);
      for(const x of [140,144,150,154]) t.stories.stamp(x,67.2,3.7,{scorch:.92});
    } else {
      vein([[94,-86],[93,-87],[94,-87.75],[91.8,-88.5],[92.75,-89],[91.7,-90],[92.5,-91],[93.8,-92]],.13);
      vein([[91.8,-88.5],[90,-88.94],[89.2,-89.63],[87.25,-90],[86.5,-90.58]],.08);
      vein([[94,-87.75],[97,-88.2],[97.4,-88.8],[99,-89.34]],.075);
      // Porcelain standoffs carry a weathered copper bus along the face.
      g.group(()=>{
        let last:P|undefined;
        for(const x of [79,83,87,91,95,99,103]) {
          const y=t.h(x,-88)+.09;
          const tip:P=[x,y,-88.84];
          g.beam([x,y,-87.32],tip,.22,.24,iron);
          for(let k=0;k<4;k++)g.cyl(.46,.32,.148,6,{at:[x,y,-88.73+k*.184],
            rot:[Math.PI/2,0,0],color:k===0?0xb98a47:0xa4c8ba,layer:k===0?T.BRASS:T.TILE,open:k>0,col:false});
          if(last) {
            g.beam(last,tip,.17,.18,{...iron,color:0x458681});
            const low:P=[x-2,(last[1]+y)*.5-.62,-88.96];
            g.beam(last,low,.075,.075,brass);
            g.beam(low,tip,.075,.075,brass);
          }
          last=tip;
        }
      });
    }
    g.trim=trim;
  }
}
