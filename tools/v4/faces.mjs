// B2 operator test, from the repo root: node tools/v4/faces.mjs
// Give judges the two PNGs separately. Keep private/ back until both rounds are scored.
import { randomInt } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

function order() {
  const a = Array.from({length:9}, (_,i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i+1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const dir = mkdtempSync('/tmp/v4-faces-');
const session = 'v4locks';
const server = await createServer({
  configFile:false, cacheDir:'/tmp/v4-faces-vite',
  server:{host:'127.0.0.1', port:6573, strictPort:true, watch:null, hmr:false},
});
let page;
try {
  await server.listen();
  console.log('B2', dir);
  page = await connect(await browserUrlAsync(session));
  await page.viewport(1280,720,1);
  await page.initScript('window.__MEDIA_OPTS={touch:false,fresh:true};'+readFileSync('tools/media/init.js','utf8'));
  await page.open('http://127.0.0.1:6573/?dev&nosw&media&q=medium');
  const orders = [order(),order()];
  const run = dir.slice(-6);
  const {sheets, key} = await page.eval(`import('/tools/v4/faces-page.mjs')
    .then(m=>m.capture('${run}',${JSON.stringify(orders)}))`,240000);
  mkdirSync(dir+'/private');
  for (const [name,data] of Object.entries(sheets))
    writeFileSync(dir+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));
  writeFileSync(dir+'/private/key.json',JSON.stringify({run,key},null,2)+'\n');
  console.log('Two rounds, score each out of 9. Target 8/9 in each.');
  console.log(dir+'/silhouettes.png',dir+'/talk.png',dir+'/private/key.png');
} finally {
  page?.close();
  if (page) await closeSession(session);
  await server.close();
}
