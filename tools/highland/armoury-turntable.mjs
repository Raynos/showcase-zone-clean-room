// Photograph each native weapon from sixteen angles on a local Vite build.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { browserUrl, connect } from '../media/cdp.mjs';

const [base, output] = process.argv.slice(2);
if (!base || !output) throw Error('Usage: node tools/highland/armoury-turntable.mjs <vite-url> <output-dir>');
const session = process.env.MEDIA_SESSION || 'armoury-turntable';
const page = await connect(browserUrl(session));
mkdirSync(output, { recursive: true });
try {
  await page.initScript(readFileSync(new URL('../golden/init.js',import.meta.url),'utf8'));
  await page.open(base.replace(/\/$/,'') + '/?dev&golden&nosw&q=high');
  await page.eval(readFileSync(new URL('../golden/lib.js',import.meta.url),'utf8'));
  await page.eval(`GOLDEN.scenes=[{n:205,name:'armoury',hour:14,async setup(G,g) {
    await G.frames(24);
    window.plates = await (await import('/tools/highland/armoury-plates.js')).photographWeapons(g);
  }}];GOLDEN.start('armoury')`);
  for (let i=0; i<400 && await page.eval('GOLDEN.status')==='running'; i++)
    await new Promise(resolve=>setTimeout(resolve,200));
  if (await page.eval('GOLDEN.status')!=='done') throw Error(await page.eval('GOLDEN.error') || 'Capture timed out');
  for (const id of await page.eval('Object.keys(plates)')) {
    const data = await page.eval('plates['+JSON.stringify(id)+']');
    writeFileSync(join(output,id+'.webp'),Buffer.from(data,'base64'));
  }
} finally {
  page.close();
  execFileSync('agent-browser',['--session',session,'close']);
}
