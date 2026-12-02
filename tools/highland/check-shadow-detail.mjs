// Run against a production build. Send neutral radiance steps through its actual HDR and display passes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

function sample(G, game) {
  const renderer = game.renderer;
  const empty = new game.scene.constructor();
  empty.background = game.env.hemi.color.clone();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 8;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const frame = renderer.gl.domElement;
  const steps = [0, .008, .016, .024, .032, .05, .10, .18, .5, 1, 5];
  renderer.post.godrays = 0;
  window.greyRamp = steps.map(radiance => {
    empty.background.setRGB(radiance, radiance, radiance);
    renderer.render(empty, game.camera, 0);
    ctx.drawImage(frame, Math.floor(frame.width/2)-4, Math.floor(frame.height/2)-4, 8, 8, 0, 0, 8, 8);
    const data = ctx.getImageData(0,0,8,8).data;
    let sum = 0;
    for (let i=0;i<data.length;i+=4) sum += .2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
    return { radiance, display: Math.round(sum/64) };
  });
}

const [url, tier = 'medium'] = process.argv.slice(2);
const session = process.env.MEDIA_SESSION || 'highland-shadow-detail';
const page = await connect(browserUrl(session));
try {
  await page.viewport(402,874,1);
  await page.initScript(readFileSync(new URL('../golden/init.js',import.meta.url),'utf8'));
  await page.open(url+'/?dev&golden&nosw&q='+tier);
  await page.eval(readFileSync(new URL('../golden/lib.js',import.meta.url),'utf8'));
  await page.eval('GOLDEN.scenes=[{n:94,name:"ramp",hour:13.6,setup:'+sample+'}]; GOLDEN.start("ramp")');
  for (let i=0;i<200 && await page.eval('GOLDEN.status')==='running';i++) await new Promise(r=>setTimeout(r,250));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const ramp = JSON.parse(await page.eval('JSON.stringify(window.greyRamp)'));
  console.table(ramp);
  for (let i=1;i<ramp.length;i++) assert(ramp[i].display>ramp[i-1].display,'lost radiance step at '+ramp[i].radiance);
} finally {
  page.close();
  execFileSync('agent-browser',['--session',session,'close']);
}
