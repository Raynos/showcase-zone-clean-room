import * as THREE from 'three';
import { Rng, TAU } from '../core/util';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { T } from '../gfx/textures';
import { Raw } from './props';

const IRON = 0x514e48, GUNMETAL = 0x676960, BRASS = 0xad8b56;

/** A broken-bond floor of dressed flags. The single structural slab beneath
 * carries the player. Narrow joints and individual edge bevels take the light. */
export function flagFloor(g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, tone: number) {
  const r = new Rng(14013 + z0), raw = new Raw(g);
  const rows = Math.round((z1-z0)/1.36), span = 2.4;
  for (let row=0; row<rows; row++) {
    const near = z0+(z1-z0)*row/rows+.012, far = z0+(z1-z0)*(row+1)/rows-.012;
    let left = x0;
    while (left<x1-.001) {
      const length = left===x0 && row%2 ? span*.5 : span*r.range(.80,1.14);
      const right = x1-left < length+.60 ? x1 : left+length;
      const x = left+.013, u = right-.013;
      const chip = r.range(.018,.092), relief = r.range(.020,.034);
      const corners = [[x+chip,near],[x,near+chip],[x,far-.04],[x+.04,far],[u-.03,far],[u,far-.03],[u,near+.05],[u-.05,near]];
      const top: number[] = [], edge: number[] = [];
      const offX = r.next(), offZ = r.next(), shade = r.range(.84,1.1);
      raw.mat(tone,T.FREESTONE);
      for (const [px,pz] of corners) {
        const sx=Math.sign(px-(x+u)/2), sz=Math.sign(pz-(near+far)/2);
        const tx=px*.39+offX, tz=pz*.39+offZ;
        top.push(raw.v(px-sx*.009,y+relief,pz-sz*.009,0,1,0,tx,tz,shade));
        edge.push(raw.v(px,y+.002,pz,.3*sx,.87,.3*sz,tx,tz,.74*shade));
      }
      for (let k=1;k<top.length-1;k++) raw.tri(top[0],top[k],top[k+1]);
      for (let k=0;k<top.length;k++){
        const j=(k+1)%top.length;
        raw.quad(top[k],edge[k],edge[j],top[j]);
      }
      left=right;
    }
  }
}

/** The moving tread and its annular glass sit inside a stationary reveal.
 * One to four brass strokes provide a second way to recognise the plates. */
export function pressureTread(index: number, color: number) {
  const g = new Geo();
  g.box(3.37,.09,3.37,{at:[0,-.045,0],bevel:.035,color:GUNMETAL,layer:T.METAL,uvScale:.48});
  const angle=Math.PI/2;
  for(const side of [-1,1]){
    for(const t of [-.94,0,.94]){
      g.box(.19,.012,.64,{at:[side*1.28,.008,t],bevel:.005,color:IRON,layer:T.PLATE});
      g.box(.64,.012,.19,{at:[t,.008,side*1.28],bevel:.005,color:IRON,layer:T.PLATE});
    }
  }
  g.cyl(.91,.96,.042,32,{at:[0,.020,0],color:BRASS,layer:T.METAL});
  g.cyl(.65,.65,.046,32,{at:[0,.025,0],color:IRON,layer:T.METAL});
  for(let i=0;i<=index;i++)g.box(.085,.025,.44,{at:[(i-index/2)*.20,.055,0],bevel:.008,color:0xe5c89a,layer:T.METAL});
  const tread=g.mesh(worldMat());
  const glass=new THREE.Mesh(new THREE.RingGeometry(.67,.834,40).rotateX(-angle),new THREE.MeshBasicMaterial({color}));
  glass.position.y=.048; tread.add(glass);
  return {tread,glass};
}

/** Four stacked signal drums repeat to every side of the hall. */
export function regulator(g: Geo, z: number) {
  const body = 0x777463;
  g.cylUp(1.52,1.85,.55,12,{at:[0,0,z],color:body,layer:T.FREESTONE,col:true});
  g.cylUp(.92,1.28,.61,16,{at:[0,.55,z],color:IRON,layer:T.METAL});
  g.cylUp(.94,.94,3.93,20,{at:[0,1.14,z],color:IRON,layer:T.METAL,col:true});
  for(let j=0;j<4;j++){
    const y=1.73+j*.78;
    for(const dy of [-.22,.22])g.cyl(1.12,1.12,.095,24,{at:[0,y+dy,z],color:BRASS,layer:T.METAL});
  }
  for(let k=0;k<8;k++){
    const a=TAU*k/8;
    g.at(0,0,z,a,()=>{
      g.cyl(.062,.087,3.94,8,{at:[0,2.97,1.045],color:BRASS,layer:T.METAL});
      for(const y of [1.11,4.83])g.cyl(.133,.133,.13,8,{at:[0,y,1.045],color:IRON,layer:T.METAL});
    });
  }
  g.cyl(1.23,.96,.38,16,{at:[0,5.02,z],color:BRASS,layer:T.METAL});
}

/** A hooded landing light. Its backplate bears against the shaft wall.
 * Light cast onto the masonry comes from the same emissive pane. */
export function landingLight(g: Geo, x: number, y: number, z: number, yaw: number) {
  g.at(x,y,z,yaw,()=>{
    g.box(.93,1.52,.16,{at:[0,0,.03],color:IRON,layer:T.METAL,bevel:.06});
    g.box(.64,.84,.23,{at:[0,.13,.17],color:0xe7b875,emit:1.35,bevel:.055});
    for(const side of [-1,1]) g.box(.075,.96,.075,{at:[side*.30,.12,.296],color:BRASS,layer:T.METAL});
    for(const h of [-.15,.13,.41])g.box(.63,.043,.08,{at:[0,h,.304],color:IRON,layer:T.METAL});
    g.box(.91,.14,.57,{at:[0,.61,.19],rot:[.11,0,0],color:IRON,layer:T.METAL,bevel:.035});
  });
}
