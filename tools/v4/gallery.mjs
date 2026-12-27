#!/usr/bin/env node
// Reuse the V3 scene book without altering its archive or the player's save.
// Run against a private production preview only. One clean document per scene.
// node tools/v4/gallery.mjs http://127.0.0.1:5884/showcase-zone-clean-room/ /tmp/yard [01 02 ...]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { runPool } from '../media/pool.mjs';

const [base, dest, ...pick] = process.argv.slice(2);
if (!dest || !['localhost','127.0.0.1'].includes(new URL(base).hostname)) throw Error('Specify a disposable localhost build and a destination');
const out=resolve(dest), source = name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const scripts = new Function('window', source('media/shots.js')+'; return MEDIA_SHOTS;')({});
const adapter = new Function('window',source('media/adapter.js')+'; return window.MEDIA_ADAPTER;')({});
const jobs=scripts.filter(s=>s.id.startsWith('golden/now/') && (!pick.length || pick.includes(s.id.split('/').pop().split('-')[0])));
if (!jobs.length) throw Error('No golden frames selected');
const init='window.__MEDIA_OPTS={touch:false,fresh:true,virtualNow:true};\n'+source('media/init.js');
const wrap=(s,t='')=>'(()=>{'+s+'\n'+t+'})();';
const inject=[wrap(source('media/runner.js')),source('media/adapter.js'),
  ...adapter.inject.map(x=>wrap(source(x.file.slice(6)),x.after)),
  wrap(source('media/shots.js'),'MEDIA.shots=MEDIA_SHOTS; MEDIA.clips=[];')].join('\n');
const w=1536,h=960,dpr=2.5;
for(const dir of ['play','clear','data']) mkdirSync(join(out,dir),{recursive:true});
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));

async function take(P,item) {
  const name=item.id.split('/').pop(), t0=Date.now();
  console.log('staging',name);
  await P.viewport(w,h,dpr);
  await P.open(new URL('?media&nosw&q=ultra'+(item.dev===false?'':'&dev'),base).href);
  await P.eval(inject);
  await P.eval(`(() => {
    const a=MEDIA_ADAPTER, orig=a.freshStart;
    a.freshStart=async function(item,v,M) {
      this.g.renderer.setAdaptive(false);
      await orig.call(this,item,v,M);
    };
    return MEDIA.start(${JSON.stringify(item.id)},'d',{same:false,fast:true,real:3});
  })()`);
  const status=await P.eval('MEDIA.done',150000);
  if(status!=='done') throw Error(await P.eval('MEDIA.error'));
  await P.eval('document.fonts.ready.then(()=>true)');
  await pause(280);
  const snap=await P.eval(`(() => {
    const g=game, r=g.renderer, gl=r.gl.getContext();
    return {name:MEDIA.cur.id, frame:__media.frame, notes:MEDIA.notes, world:g.state.world, hour:g.env.hour, weather:g.env.weather,
      size:[gl.drawingBufferWidth,gl.drawingBufferHeight], lost:gl.isContextLost(), quality:r.quality.name,
      eye:g.camera.position.toArray(), xyz:g.player.pos.toArray(), yaw:g.player.yaw,
      look:g.camera.quaternion.toArray(), fov:g.camera.fov, showing:g.hooks.storyScene?.()||null, panel:g.panels.current?.id,
      boot:!!document.querySelector('#boot:not([hidden])'), story:g.state.flag('cine_open'), swing:g.combat.swing?.id, hit:g.combat.swingHit,
      enemies:g.mobs.list.filter(m=>m.alive).slice(0,25).map(m=>[m.kind,m.hp,m.maxHp,m.pos.x,m.pos.z]),
      timing:performance.getEntriesByType('resource').filter(e=>/512|rook/.test(e.name)).map(e=>[e.name.split('/').pop(),e.transferSize])};
  })()`);
  writeFileSync(join(out,'data',name+'.json'),JSON.stringify(snap,null,2));
  if(snap.lost||snap.quality!=='ultra'||snap.size[0]!==w*dpr||snap.size[1]!==h*dpr)throw Error('render target mismatch '+snap.size);
  for (const pass of ['play','clear']) {
    if (pass==='clear') {
      if (/^(01|24b?)-/.test(name)) continue;
      // A lookout is already HUD-free. Present the same render target
      // without the cinematic matte for the scenery view. Keep the lens,
      // exposure, world clock and the normal gameplay capture unchanged.
      await P.eval(`(() => {
        const r=game.renderer, pass=r.mFinal, bars=pass.uniforms.uLetter;
        if (bars.value > 0) {
          const old=bars.value;
          try { bars.value=0; r.pass(pass,null); }
          finally { bars.value=old; }
        }
        return true;
      })()`);
      await P.eval(`(()=>{const s=document.createElement('style');s.textContent='body > :not(#c){visibility:hidden!important;opacity:0!important}';document.head.append(s);return true})()`);
      await pause(100);
    }
    const raw=await P.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    const img=Buffer.from(raw.data,'base64');
    if (img.readUInt32BE(16)!==w*dpr || img.readUInt32BE(20)!==h*dpr) throw Error('capture dimensions');
    writeFileSync(join(out,pass,name+'.png'),img);
  }
  console.log('captured',name,snap.size,snap.showing,snap.notes,((Date.now()-t0)/1000).toFixed(1)+'s');
}
const failed=await runPool({ jobs,n:1,session:process.env.MEDIA_SESSION||'cf4gallery',init,recycle:6,work:take,label:j=>j.id });
if(failed)process.exitCode=1;
