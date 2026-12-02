import * as THREE from 'three';
import type { Game } from '../game';
import type { Mob } from '../systems/mobs';
import { FLATS, inTown, roadDist } from './layout';

const capacity = 320, lifetime = 48;
interface Contact {
  x: number; z: number; lateralX: number; lateralZ: number;
}

/** Four adjacent shoe prints in each strip. The soil colour and its lighting show
 * through the depressions. All nearby crawlers share one bounded draw buffer. */
export function startCrawlerTracks(game: Game) {
  const contacts = new WeakMap<Mob, Contact[]>();
  const verts = new THREE.Float32BufferAttribute(new Float32Array(capacity * 12),3);
  const birth = new THREE.Float32BufferAttribute(new Float32Array(capacity * 4),1);
  verts.setUsage(THREE.DynamicDrawUsage);
  birth.setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.BufferGeometry(), uv: number[] = [], index: number[] = [];
  for (let i=0; i<capacity; i++) {
    const v = 4*i;
    uv.push(0,0, 1,0, 1,1, 0,1);
    index.push(v,v+1,v+2,v,v+2,v+3);
  }
  geo.setAttribute('position',verts);
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('birth',birth);
  geo.setIndex(index);
  geo.setDrawRange(0,0);
  const now = {value:0};
  const material = new THREE.ShaderMaterial({
    uniforms:{now}, transparent:true, premultipliedAlpha:true, depthWrite:false,
    side:THREE.DoubleSide, forceSinglePass:true,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1,
    vertexShader:`
      attribute float birth;
      varying vec2 shoe, ground;
      varying float born;
      void main() {
        born=birth; shoe=uv; ground=position.xz;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float now;
      varying vec2 shoe, ground;
      varying float born;
      float hash(vec2 p) {return fract(sin(dot(p,vec2(17.13,49.71)))*7893.53);}
      void main() {
        float life=1.-smoothstep(28.,${lifetime.toFixed(1)},now-born);
        if(life<=0.)discard;
        float grit=hash(floor(ground*41.));
        float edge=min(shoe.x,1.-shoe.x);
        float rim=smoothstep(.012,.105,edge+(grit-.5)*.06);
        float phase=4.*shoe.y+.29*(shoe.x-.5);
        float wave=cos(6.283185*phase);
        float relief=smoothstep(.06,.85,wave)*(1.-smoothstep(.22,.54,fwidth(phase)));
        float depth=rim*(.20+.37*relief)*(.68+.32*grit)*life;
        // Multiplication retains cast shadows, grass blades and local lighting.
        gl_FragColor=vec4(mix(vec3(1.),vec3(.49,.36,.25),depth),1.);
      }`, blending:THREE.MultiplyBlending
  });
  const mesh = new THREE.Mesh(geo,material);
  mesh.name='Crawler tread impressions'; mesh.frustumCulled=false; mesh.renderOrder=1;
  game.scene.add(mesh);
  let cursor=0, count=0, lastPrint=-Infinity;
  const left=new THREE.Vector3(), right=new THREE.Vector3();

  function corner(v:number,x:number,z:number) {
    verts.setXYZ(v,x,game.terrain.h(x,z)+.012,z);
    birth.setX(v,now.value);
  }
  function trace(c:Contact,p:THREE.Vector3,ax:number,az:number,halfWidth:number,length:number) {
    const dx=p.x-c.x, dz=p.z-c.z, travel=Math.hypot(dx,dz);
    if (travel>2 || Math.abs(p.y-game.terrain.h(p.x,p.z))>.20 ||
        c.lateralX*ax+c.lateralZ*az<.74) {
      Object.assign(c,{x:p.x,z:p.z,lateralX:ax,lateralZ:az});
      return;
    }
    if (travel<length) return;
    const stepX=length*dx/travel, stepZ=length*dz/travel;
    // Stop sideways shoves from producing long, overlapping shoe faces.
    const rolling=Math.abs(dx*az-dz*ax)/travel > .58;
    for(let n=Math.floor(travel/length); n>0; n--) {
      const x=c.x+stepX, z=c.z+stepZ, midX=(x+c.x)*.5, midZ=(z+c.z)*.5;
      if(rolling && !inTown(midX,midZ) && roadDist(midX,midZ)>.05 &&
          !FLATS.some(r=>midX>=r.x0 && midX<=r.x1 && midZ>=r.z0 && midZ<=r.z1)) {
        const v=cursor*4;
        corner(v,c.x-c.lateralX*halfWidth,c.z-c.lateralZ*halfWidth);
        corner(v+1,c.x+c.lateralX*halfWidth,c.z+c.lateralZ*halfWidth);
        corner(v+2,x+ax*halfWidth,z+az*halfWidth);
        corner(v+3,x-ax*halfWidth,z-az*halfWidth);
        cursor=(cursor+1)%capacity; count=Math.min(capacity,count+1);
        lastPrint=now.value;
        verts.needsUpdate=birth.needsUpdate=true;
      }
      c.x=x; c.z=z; c.lateralX=ax; c.lateralZ=az;
    }
  }
  game.addSystem({update(){
    now.value=game.time;
    for(const m of game.mobs.list) {
      if(m.kind!=='pallet')continue;
      if(game.interior || !m.alive || m.state==='spawn' || m.floor!==null ||
          m.pos.distanceToSquared(game.player.pos)>36*36) {
        contacts.delete(m); continue;
      }
      m.rig.sockets.trackL.getWorldPosition(left);
      m.rig.sockets.trackR.getWorldPosition(right);
      const gauge=Math.hypot(left.x-right.x,left.z-right.z);
      if(gauge<.1)continue;
      const ax=(left.x-right.x)/gauge, az=(left.z-right.z)/gauge;
      const state=contacts.get(m);
      if(!state) {
        contacts.set(m,[left,right].map(p=>({x:p.x,z:p.z,lateralX:ax,lateralZ:az})));
        continue;
      }
      // The model spans 1.42 units between runs, carries .286-wide shoes and
      // has thirty shoes around two .45 straights and two .224-radius wheels.
      const scale=gauge/1.42, span=4*(.90+2*Math.PI*.224)*scale/30;
      trace(state[0],left,ax,az,.143*scale,span);
      trace(state[1],right,ax,az,.143*scale,span);
    }
    mesh.visible=!game.interior && now.value-lastPrint<lifetime;
    geo.setDrawRange(0,count*6);
  }});
}
