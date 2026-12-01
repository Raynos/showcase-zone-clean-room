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
  hang(-42.51,8.1,10.7,Math.PI/2,2.05,3.20,1);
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

/** The workshop shaft drives a crank pin, connecting rod and vertical pump slide. */
export function startWorkshop(game:Game, loader:THREE.TextureLoader) {
  const {group:standards,time} = guildStandards(loader);
  const frame=new THREE.Group();
  frame.name='Pim’s pump house';
  frame.position.set(-42.6,2.68,11.45);
  frame.rotation.y=Math.PI/2;
  const bronze=new THREE.MeshStandardMaterial({color:0x746348,metalness:0.68,roughness:0.54});
  const iron=new THREE.MeshStandardMaterial({color:0x444b48,metalness:0.62,roughness:0.56});
  const footing=new THREE.MeshStandardMaterial({color:0x837e72,roughness:0.94});
  const supportParts:THREE.BufferGeometry[]=[];
  function brace(ax:number, ay:number, bx:number, by:number, width:number) {
    const dx=bx-ax, dy=by-ay;
    supportParts.push(new THREE.BoxGeometry(width,Math.hypot(dx,dy),0.20)
      .rotateZ(-Math.atan2(dx,dy)).translate((ax+bx)/2,(ay+by)/2,-0.20));
  }
  for (const side of [-1,1]) {
    const foot=new THREE.Mesh(new THREE.BoxGeometry(0.74,0.46,0.82),footing);
    foot.position.set(side*1.24,-2.46,-0.19);
    foot.receiveShadow=true;
    frame.add(foot);
    brace(side*1.24,-2.25,side*0.29,-0.06,0.19);
    brace(side*1.24,-2.25,side*1.24,-1.02,0.13);
    brace(side*1.24,-1.02,side*0.18,-0.34,0.13);
    supportParts.push(new THREE.BoxGeometry(0.58,0.09,0.54).translate(side*1.24,-2.19,-0.21));
    brace(side*0.25,2.01,side*0.25,3.30,0.10);
  }
  supportParts.push(new THREE.BoxGeometry(0.84,0.57,0.41).translate(0,0,-0.21));
  const support=new THREE.Mesh(mergeGeometries(supportParts),iron);
  support.castShadow=support.receiveShadow=true;
  supportParts.forEach(part=>part.dispose());
  frame.add(support);
  const wheel=new THREE.Group();
  const tire=new THREE.Mesh(new THREE.TorusGeometry(1.68,0.132,10,72),iron);
  tire.castShadow=tire.receiveShadow=true;
  wheel.add(tire);
  const parts:THREE.BufferGeometry[]=[
    new THREE.TorusGeometry(1.70,0.031,8,72).translate(0,0,0.118),
    new THREE.TorusGeometry(1.48,0.052,6,72).translate(0,0,0.055),
    new THREE.CylinderGeometry(0.32,0.34,0.5,20).rotateX(Math.PI/2),
  ];
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const spoke=new THREE.CatmullRomCurve3([new THREE.Vector3(0.25,0,0),new THREE.Vector3(0.68,-0.16,0),new THREE.Vector3(1.12,-0.17,0),new THREE.Vector3(1.60,0,0)]);
    parts.push(new THREE.TubeGeometry(spoke,11,0.078,7,false).rotateZ(a));
  }
  const casting=new THREE.Mesh(mergeGeometries(parts),bronze);
  casting.castShadow=casting.receiveShadow=true;
  parts.forEach(part=>part.dispose());
  wheel.add(casting);
  const pin=new THREE.Mesh(new THREE.CylinderGeometry(0.135,0.135,0.31,12).rotateX(Math.PI/2),bronze);
  pin.position.set(0.85,0,0.18);
  wheel.add(pin);
  frame.add(wheel);
  const beam=new THREE.Mesh(new THREE.BoxGeometry(0.14,1,0.13),iron);
  const slide=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.91,0.23),bronze);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(0.42,1.5,0.3),iron);
  rail.position.set(0,2.50,0.12);
  frame.add(beam,slide,rail);
  game.scene.add(frame,standards);
  game.addSystem({update(){
    standards.visible=frame.visible=!game.interior;
    if(!frame.visible)return;
    time.value=game.time;
    const a=game.time*0.85, x=0.85*Math.cos(a),y=0.85*Math.sin(a);
    const rise=Math.sqrt(2.42**2-x*x);
    wheel.rotation.z=a;
    slide.position.set(0,y+rise,0.35);
    beam.position.set(x/2,y+rise/2,0.35);
    beam.scale.y=2.42;
    beam.rotation.z=Math.atan2(x,rise);
  }});
}
