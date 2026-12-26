// Run from the repository root with Node 24. See performance.md.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { loadavg, cpus, platform } from 'node:os';
import { parseArgs } from 'node:util';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { preview } from 'vite';
import { install, route } from './performance-page.mjs';
import { assertFresh, report } from './performance-report.mjs';

const { values } = parseArgs({options: {
  output:{type:'string',default:'/tmp/v4-perf-matrix'}, build:{type:'string'},
  chrome:{type:'string',default: process.env.CHROME || (platform()==='darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome')},
  cells:{type:'string',default:'p1,l1,p4,l4'}, frames:{type:'string',default:'120'},
  warm:{type:'string',default:'45'}, laps:{type:'string',default:'1'},
  control:{type:'boolean'}, bare:{type:'boolean'}, 'opening-only':{type:'boolean'},
}});
const cells = values.cells.split(',');
if (!cells.every(c=>/^[pl][14]$/.test(c))) throw Error('Use p1,l1,p4,l4 or a subset');
const opts = {frames:+values.frames, warm:+values.warm, laps:+values.laps, bare:!!values.bare};
for (const n of [opts.frames,opts.warm,opts.laps]) if (!Number.isSafeInteger(n)||n<1) throw Error('Expected positive integers');
const openingOnly=!!values['opening-only'];
if(openingOnly && opts.laps!==1) throw Error('Opening checks use one lap');
const root=resolve(values.output);
mkdirSync(root,{recursive:true});
const out=mkdtempSync(join(root,'run-'));
console.log(out);
const build=values.build ? resolve(values.build) : join(out,'build');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trimEnd();
const meta={started:new Date(),revision:git('rev-parse','HEAD'),dirty:git('status','--short'),
  build,cells,opts,openingOnly,control:!!values.control,host:[platform(),cpus().length,cpus()[0].model],load:loadavg()};
const save=()=>writeFileSync(join(out,'run.json'),JSON.stringify(meta,null,2));
save();
if (!values.build) execFileSync('node_modules/.bin/vite',['build','--outDir',build],{stdio:'inherit'});
meta.hash=createHash('sha256').update(readFileSync(join(build,'sw.js'))).digest('hex');
const server=await preview({build:{outDir:build},preview:{host:'127.0.0.1',port:6576,strictPort:true}});
const profile=mkdtempSync('/tmp/v4-perf-chrome-');
const chrome=spawn(values.chrome,['--headless=new','--no-first-run','--no-default-browser-check',
  '--disable-background-networking','--disable-component-update','--enable-precise-memory-info',
  '--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe']});
chrome.stderr.on('data',b=>appendFileSync(join(out,'chrome.log'),b));
const exited=once(chrome,'exit').catch(()=>{});
let id=0, buffer='', sid, stopping=false;
const pending=new Map();
function abort(error) { for (const cb of pending.values()) cb({error}); }
chrome.on('error',e=>abort(e.message));
chrome.on('exit',()=>abort('Chrome exited'));
for (const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>{stopping=true;abort(signal);chrome.kill()});
chrome.stdio[3].on('error',e=>abort(e.message));
chrome.stdio[4].setEncoding('utf8').on('data',chunk=>{
  buffer+=chunk;
  for (let i;(i=buffer.indexOf('\0'))>=0;) {
    const msg=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);
    if (msg.id) pending.get(msg.id)?.(msg);
    else if (['Runtime.exceptionThrown','Inspector.targetCrashed'].includes(msg.method))
      appendFileSync(join(out,'exceptions.jsonl'),JSON.stringify(msg)+'\n');
  }
});
function send(method,params={},sessionId) {
  return new Promise((yes,no)=>{
    if (stopping || chrome.exitCode!==null || chrome.signalCode!==null || chrome.stdio[3].destroyed) return no(Error('Chrome stopped'));
    const n=++id;
    const t=setTimeout(()=>done({error:'timeout'}),180000);
    function done({error,result}) {
      clearTimeout(t);pending.delete(n);
      error ? no(Error(method+' '+JSON.stringify(error))) : yes(result);
    }
    pending.set(n,done);
    chrome.stdio[3].write(JSON.stringify({id:n,method,params,sessionId})+'\0');
  });
}
const tab=(method,params)=>send(method,params,sid);
async function evaluate(expression) {
  const r=await tab('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function metrics() {
  return Object.fromEntries((await tab('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
}
async function audit(cell) {
  const [width,height]=cell[0]==='p'?[402,874]:[874,402];
  const rate=Number(cell[1]);
  if(!sid) {
    const {targetId}=await send('Target.createTarget',{url:'about:blank'});
    sid=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  }
  await tab('Storage.clearDataForOrigin',{origin:'http://127.0.0.1:6576',storageTypes:'all'});
  const append=row=>appendFileSync(join(out,'frames.jsonl'),JSON.stringify({cell,load:loadavg(),...row})+'\n');
  await tab('Page.enable');await tab('Runtime.enable');
  await tab('Network.enable');
  await tab('Network.setBypassServiceWorker',{bypass:true});
  await tab('Network.setCacheDisabled',{cacheDisabled:true});
  await tab('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1.5,mobile:true});
  await tab('Emulation.setTouchEmulationEnabled',{enabled:true});
  await tab('Emulation.setCPUThrottlingRate',{rate});
  let domain='threadTicks';
  try { await tab('Performance.enable',{timeDomain:domain}); }
  catch { domain='timeTicks';await tab('Performance.enable',{timeDomain:domain}); }
  const {identifier}=await tab('Page.addScriptToEvaluateOnNewDocument',{source:'('+install+')('+JSON.stringify({...opts,width,height})+')'});
  await tab('Page.bringToFront');
  await tab('Page.navigate',{url:'http://127.0.0.1:6576/?dev&q=medium&nosw'});
  const start=Date.now();
  while(!await evaluate('window.audit?.ready')) {
    if (Date.now()-start>150000) throw Error('Boot timed out '+await evaluate('document.body.innerText.slice(0,400)'));
    await sleep(250);
  }
  const init=await evaluate('audit.init()');
  console.log(cell,domain,init.gpu,init.readyMs);
  append({init,domain,width,height,rate});
  assertFresh(init.spawn);
  console.log(cell,'fresh',init.spawn);
  for (let lap=1;lap<=opts.laps;lap++) {
    for (const step of openingOnly ? route.slice(0,1) : route) {
      if (lap>1 && step.name==='first') continue;
      const before=await metrics();
      const data=await evaluate('audit.run('+JSON.stringify(step)+')');
      const after=await metrics();
      const delta={};
      for(const key of ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','ThreadTime','Timestamp'])
        if(key in after) delta[key]=(after[key]-before[key])*1000;
      append({lap,name:step.name,domain,delta,...data});
      console.log(cell,lap,step.name,data.rows.length,data.rows.at(-1).draw,data.rows.at(-1).tri,data.invalid);
      if (data.invalid) throw Error(step.name+' '+data.invalid);
    }
  }
  if (openingOnly) {
    // Leave a distinguishable save for the next cell, even in a very short run.
    await evaluate('game.state.d.playTime=30;game.env.hour=11;game.savePos();true');
  }
  if (values.control) {
    const control=await evaluate('audit.control()');
    append({control});
    if(!control.pass) throw Error('Positive control failed');
  }
  await tab('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  await tab('Emulation.setCPUThrottlingRate',{rate:1});
  await tab('Performance.disable');
  await tab('Page.navigate',{url:'about:blank'});
  while(await evaluate('location.href')!=='about:blank') await sleep(100);
}
try {
  meta.browser=await send('Browser.getVersion');save();
  for(const cell of cells) await audit(cell);
  meta.complete=true;
} catch(e) {meta.error=String(e);throw e;}
finally {
  meta.finished=new Date();save();
  if(!stopping) await send('Browser.close').catch(()=>{});
  await Promise.race([exited,sleep(2500)]);
  if(chrome.exitCode===null && chrome.signalCode===null) chrome.kill('SIGKILL');
  await exited;
  await server.close();
  rmSync(profile,{recursive:true,force:true,maxRetries:3});
  report(out);
}
