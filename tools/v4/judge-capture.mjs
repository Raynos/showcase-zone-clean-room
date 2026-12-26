// Operator only. Run at the repository root. One browser, one page at a time.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, browserUrlAsync, closeSession } from '../media/cdp.mjs';
import { take } from './judge-page.mjs';

process.umask(0o077);
const root = '/tmp/v4calibration/private';
const snapshot = join(root,'world');
mkdirSync(root,{recursive:true});
if (!existsSync(snapshot)) {
  mkdirSync(snapshot);
  for (const name of ['src','index.html','public','tools/audio','package.json'])
    cpSync(name,join(snapshot,name),{recursive:true});
  symlinkSync(resolve('node_modules'),join(snapshot,'node_modules'),'dir');
}
const server = await createServer({root:snapshot,configFile:false,cacheDir:join(root,'cache'),
  server:{host:'127.0.0.1',port:6637,strictPort:true,hmr:false,watch:null}});
const session = 'v4captain';
const read = name => readFileSync('tools/'+name+'.js','utf8');
const wrap = code => '(()=>{'+code+'\n})();\n';
const inject = wrap(read('media/runner'))+read('media/adapter')+'\n'+wrap(read('golden/lib'));
const scripts = read('media/shots');
const all = ['strike','road','street','turn','court','canal','quay','bridge']
  .flatMap((name,i)=>i<6?[name+0,name+1]:[name+0]);
const args = process.argv.slice(2);
const test = args.includes('--sample');
const valid = test ? [...all,'odell0','odell1'] : all;
const jobs = args.filter(a=>valid.includes(a));
if (args.some(a=>a!=='--sample' && !valid.includes(a))) throw Error('Unknown take');
let page;
try {
  await server.listen();
  let count=0;
  async function launch() {
    page = await connect(await browserUrlAsync(session));
    await page.viewport(960,540,1);
    await page.initScript('window.__MEDIA_OPTS={touch:false,fresh:true,virtualNow:true};'+read('media/init'));
  }
  for (const job of jobs.length ? jobs : all) {
    if (count++ % 4 === 0) {
      if (page) { page.close(); await closeSession(session); }
      await launch();
    }
    const dir = join(root,test?'sample-v2':'frames-v2',job);
    mkdirSync(dir,{recursive:true});
    // Never accept a partially rewritten take after an interrupted capture.
    rmSync(join(dir,'trace.json'),{force:true});
    console.log(new Date().toISOString(),job);
    await page.open('http://127.0.0.1:6637/?media&dev&nosw&q=medium');
    await page.eval(inject);
    await page.eval(`(async()=>{const {YARD}=await import('/src/gfx/lighting.ts');
      ${scripts}
      MEDIA.clips=[(${take})(MS,'${job.slice(0,-1)}',${job.at(-1)},YARD)];
      MEDIA.start('take','d',{fast:true});
      await MEDIA.done;
      if(MEDIA.status!=='done')throw Error(MEDIA.error);
    })()`,120000);
    await page.eval('MEDIA.act()');
    const trace = [];
    for (let i=0;i<90;i++) {
      const row = await page.eval('(async()=>{await MEDIA.step(2);return MEDIA.cur.sample()})()',15000);
      if (row.t!==2*i+2 || row.lost || row.paused) throw Error(JSON.stringify(row));
      trace.push(row);
      if (!test || [4,24,32,45,58,70,85].includes(i))
        writeFileSync(join(dir,String(i).padStart(3,'0')+'.jpg'),await page.shot(960,540,1,95));
    }
    writeFileSync(join(dir,'trace.json'),JSON.stringify(trace));
    console.log(trace.flatMap(r=>r.events),trace[0].pos,trace[89].pos,
      'visible',trace.filter(r=>r.shown).length,'maxZ',Math.max(...trace.map(r=>r.lens[2])));
  }
} finally {
  page?.close();
  if (page) await closeSession(session);
  await server.close();
}
