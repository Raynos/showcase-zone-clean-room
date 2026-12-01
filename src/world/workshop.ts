import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Game } from '../game';

/** Raking daylight reveals the folds and the emblems can be read from the square. */
function guildStandards(loader:THREE.TextureLoader) {
  const map=loader.load('tex/foundry-standards.webp');
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const cloth=new THREE.MeshStandardMaterial({map,roughness:0.99,side:THREE.DoubleSide});
  const group=new THREE.Group();
  const mounts:THREE.BufferGeometry[]=[], flags:THREE.BufferGeometry[]=[];
  const time={value:0};
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.uGuildTime=time;
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aFlutter; uniform float uGuildTime;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.xz += aFlutter.xy * aFlutter.z * sin(uGuildTime*1.7+position.y*1.9+position.x*0.31);`);
  };
  // The rods run across each banner, with two stays back to the wall.
  function hang(x:number,y:number,z:number,yaw:number,w:number,h:number,emblem:number) {
    const transform = new THREE.Matrix4().makeRotationY(yaw).setPosition(x,y,z);
    const rod = new THREE.CylinderGeometry(0.048,0.048,w+0.34,8).rotateZ(Math.PI/2);
    mounts.push(rod.applyMatrix4(transform));
    for(const side of [-1,1]) {
      mounts.push(new THREE.CylinderGeometry(0.041,0.065,0.62,8).rotateX(Math.PI/2).translate(side*w*0.45,0,-0.28).applyMatrix4(transform));
      mounts.push(new THREE.SphereGeometry(0.089,8,6).translate(side*(w/2+0.14),0,0).applyMatrix4(transform));
    }
    const panel=new THREE.PlaneGeometry(w,h,16,20),pos=panel.getAttribute('position'),uv=panel.getAttribute('uv');
    const flutter:number[]=[];
    for(let i=0;i<pos.count;i++){
      const u=uv.getX(i),v=uv.getY(i),drop=1-v;
      const pleat=Math.sin(u*Math.PI*5+drop*1.65)*(0.075+0.05*drop);
      const tail=drop**8*(0.14+0.16*Math.cos((u-0.5)*Math.PI*2));
      pos.setXYZ(i,pos.getX(i)+0.095*drop*drop,pos.getY(i)-h/2-tail,pleat+0.06*drop);
      uv.setX(i,(emblem+0.005+0.99*u)/2);
      flutter.push(Math.sin(yaw),Math.cos(yaw),0.12*drop*drop);
    }
    panel.computeVertexNormals();
    panel.setAttribute('aFlutter',new THREE.Float32BufferAttribute(flutter,3));
    flags.push(panel.applyMatrix4(transform));
  }
  hang(-37.20,5.0,-11.1,Math.PI/2,1.75,2.65,0);
  hang(-55.98,14.98,-12.2,Math.PI/2,2.4,4.05,0);
  hang(-68.65,14.80,0,Math.PI/2,2.2,3.8,1);
  const metal=new THREE.MeshStandardMaterial({color:0x78674d,metalness:0.70,roughness:0.50});
  for(const [pieces,mat] of [[mounts,metal],[flags,cloth]] as const){
    const mesh=new THREE.Mesh(mergeGeometries(pieces),mat);
    mesh.receiveShadow=true;
    group.add(mesh);
    pieces.forEach(g=>g.dispose());
  }
  return {group,time};
}

export function startWorkshop(game:Game, loader:THREE.TextureLoader) {
  const {group,time}=guildStandards(loader);
  group.name='Brasswick guild standards';
  game.scene.add(group);
  game.addSystem({update(){
    group.visible=!game.interior;
    if(group.visible) time.value=game.time;
  }});
}
