// Probe the shipping warning material against the actual terrain and a raised deck.
// Each sample is taken from the drawn frame at a projected world coordinate.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

function exercise() {
  const g = window.game, marks = g.fx.marks, gl = g.renderer.gl;
  const scene = new g.scene.constructor(), camera = g.camera.clone();
  scene.background = g.scene.fog.color.clone().setHex(0);
  const mesh = marks.mesh.clone();
  scene.add(mesh);
  const canvas = document.createElement('canvas');
  canvas.width = gl.domElement.width; canvas.height = gl.domElement.height;
  const ctx = canvas.getContext('2d', { willReadFrequently:true });
  let x = 90, z = 30;
  for (let i=60;i<130;i+=2) {
    const grade = Math.abs(g.terrain.h(i+2,z)-g.terrain.h(i-2,z))/4;
    if (grade>.25 && grade<.55) { x=i; break; }
  }
  const rows=[];
  const anchor = g.terrain.h(x,z);
  for (const lift of [0,4]) for (const yaw of [0,Math.PI*.5,Math.PI,-Math.PI*.5]) {
    const t = g.fx.telegraph({shape:1,x,y:anchor+lift,z,radius:3,angle:.61,yaw,dur:1,hold:true});
    t.life=.75;
    marks.update(0);
    mesh.visible=true;
    const at = (dist, side=0) => {
      const px=x+Math.sin(yaw)*dist+Math.cos(yaw)*side, pz=z+Math.cos(yaw)*dist-Math.sin(yaw)*side;
      return g.player.pos.clone().set(px, lift ? anchor+lift+.07 : g.terrain.h(px,pz)+.055, pz);
    };
    camera.position.set(x+4,anchor+lift+7.5,z+4);
    camera.lookAt(at(0)); camera.updateMatrixWorld();
    gl.setRenderTarget(null); gl.clear(); gl.render(scene,camera);
    ctx.drawImage(gl.domElement,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const energy=(distance,radius) => {
      const p=at(distance).project(camera);
      const px=Math.round((p.x+1)*canvas.width*.5), py=Math.round((1-p.y)*canvas.height*.5);
      let peak=0;
      for(let dy=-radius;dy<=radius;dy++) for(let dx=-radius;dx<=radius;dx++){
        const i=((py+dy)*canvas.width+px+dx)*4;
        peak=Math.max(peak,pixels[i]);
      }
      return peak;
    };
    rows.push({lift,yaw,front:energy(1.25,1),back:energy(-1.25,2),rim:energy(3,2),
      off:energy(3.6,1), heightChange:at(3).y-at(0).y, projected:marks.Cc[3]});
    t.active=false;
  }
  return rows;
}

const session=process.env.MEDIA_SESSION || 'ground-warnings';
const page=await connect(browserUrl(session));
try {
  const url=new URL(process.argv[2] || 'http://localhost:5197');
  url.search='dev&nosw&q=medium';
  await page.viewport(874,402,1);
  await page.open(url.href);
  for(let i=0;i<300&&!await page.eval('!!window.game?.started');i++) await new Promise(r=>setTimeout(r,200));
  const result=await page.eval('('+exercise+')()');
  console.log(JSON.stringify(result,null,2));
  for(const side of result) {
    assert(side.front>8 && side.back<3 && side.off<3, 'Cone must cover the attack and clear behind its owner');
    assert(side.rim>80,'Missing damage boundary on the sampled ground');
    assert.equal(side.projected,side.lift ? 0 : 1);
  }
  assert(Math.max(...result.map(r=>Math.abs(r.heightChange)))>.6,'Expected a sloping test site');
} finally {
  page.close();
  execFileSync('agent-browser',['--session',session,'close'],{stdio:'ignore'});
}
