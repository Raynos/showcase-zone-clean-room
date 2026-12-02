// Photograph the outdoor horizon above the Titan yard for its high workshop windows.
// Run against Vite so the camera can use the same Three.js build as the game.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

async function photograph(G,g) {
  const module = performance.getEntriesByType('resource').find(e=>e.name.includes('/deps/three.js'))?.name;
  const THREE = await import(module || '/node_modules/.vite/deps/three.js');
  G.place(24,-118); G.clearMobs(); await G.frames(160);
  g.player.root.visible=false;
  const renderer=g.renderer.gl;
  const eye=new THREE.Vector3(24,g.terrain.h(24,-118)+17,-118);
  const camera=new THREE.PerspectiveCamera(90,1,7,1050);
  camera.position.copy(eye);
  const faces=[], canvas=document.createElement('canvas');
  canvas.width=canvas.height=768;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  for(const [x,y,z,ux,uy,uz] of [[1,0,0,0,1,0],[-1,0,0,0,1,0],[0,0,1,0,1,0],[0,0,-1,0,1,0],[0,1,0,0,0,-1],[0,-1,0,0,0,1]]){
    const axis=new THREE.Vector3(x,y,z);
    camera.up.set(ux,uy,uz); camera.lookAt(eye.clone().add(axis)); camera.updateMatrixWorld(true);
    g.chunks.update(camera,768,650);
    g.renderer.render(g.scene,camera,0);
    ctx.drawImage(renderer.domElement,0,0,768,768);
    faces.push({axis,right:axis.clone().cross(camera.up),up:camera.up.clone(),rgb:ctx.getImageData(0,0,768,768).data});
  }
  // This cylindrical strip covers the entire sky and extends 20 degrees below its horizon.
  const w=3072,h=832, min=-20*Math.PI/180, max=Math.PI/2, ray=new THREE.Vector3();
  const out=document.createElement('canvas'); out.width=w;out.height=h;
  const dc=out.getContext('2d'), image=dc.createImageData(w,h);
  for(let j=0;j<h;j++){
    const elev=max+(j+.5)/h*(min-max), cy=Math.cos(elev);
    for(let i=0;i<w;i++){
      const a=(i+.5)/w*Math.PI*2-Math.PI;
      ray.set(Math.sin(a)*cy,Math.sin(elev),Math.cos(a)*cy);
      let face=faces[0],den=ray.dot(face.axis);
      for(const f of faces){const d=ray.dot(f.axis);if(d>den){face=f;den=d;}}
      const xx=Math.max(0,Math.min(767,Math.floor((1+ray.dot(face.right)/den)*384)));
      const yy=Math.max(0,Math.min(767,Math.floor((1-ray.dot(face.up)/den)*384)));
      const k=(yy*768+xx)*4,p=(j*w+i)*4;
      image.data[p]=face.rgb[k]; image.data[p+1]=face.rgb[k+1]; image.data[p+2]=face.rgb[k+2]; image.data[p+3]=255;
    }
  }
  dc.putImageData(image,0,0);
  window.hallHorizon=out.toDataURL('image/webp',.91).split(',')[1];
}
const session=process.env.MEDIA_SESSION||'titan-quarry-horizon';
const page=await connect(browserUrl(session));
try{
  await page.viewport(768,768,1);
  await page.initScript(readFileSync('tools/golden/init.js','utf8'));
  await page.open((process.argv[2]||'http://localhost:5197')+'/?dev&golden&q=high&nosw');
  await page.eval(readFileSync('tools/golden/lib.js','utf8'));
  await page.eval('GOLDEN.scenes=[{name:"panorama",hour:13.6,setup:'+photograph+'}];GOLDEN.start("panorama")');
  for(let i=0;i<600 && await page.eval('GOLDEN.status')==='running';i++)await new Promise(r=>setTimeout(r,160));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  writeFileSync(process.argv[3]||'public/tex/titan-yard-horizon.webp',Buffer.from(await page.eval('hallHorizon'),'base64'));
}finally{page.close();spawnSync('agent-browser',['--session',session,'close']);}
