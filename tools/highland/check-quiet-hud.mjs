// Checks delivery through live chat and the persisted Pack → Gear tuning controls at phone size.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { browserUrl, connect } from '../media/cdp.mjs';

const session = process.env.MEDIA_SESSION || 'highland-quiet-hud';
const base = new URL(process.argv[2] || 'http://localhost:5197/');
const page = await connect(browserUrl(session));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(test) {
  for (let n=0; n<200; n++) {
    if (await page.eval(test).catch(() => false)) return;
    await sleep(400);
  }
  throw Error('Timed out waiting for ' + test);
}
const tap = `(sel) => {
  const el = document.querySelector(sel);
  if (!el) throw Error('Missing control ' + sel);
  for (const type of ['pointerdown','pointerup']) el.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:2,pointerType:'touch'}));
}`;
async function stage(G,g) {
  const chat = g.living.chat;
  for (let i=0; i<16; i++) chat.post('zone','Peony','Ambient conversation ' + i);
  const feed = document.querySelector('.lz-feed-lines');
  const read = () => ({
    ambient: feed.textContent.includes('Ambient conversation'),
    badge: document.querySelector('.lz-cb .badge').textContent,
    archive: chat.msgs.filter(m => m.text.startsWith('Ambient conversation')).length,
  });
  window.hudResult = { quiet: read() };
  chat.post('group','Peony','Your reply',{direct:true});
  chat.system('Lens recovered','loot');
  window.hudResult.reply = { badge: read().badge, direct: feed.textContent.includes('Your reply'), system: feed.textContent.includes('Lens recovered') };
  g.grind.offerTrait('shop_blade','serrated','Pallet Royale');
  g.grind.offerTrait('shop_blade','capacitor','Pallet Royale');
  await G.secs(1);
  window.hudResult.immediate = !!document.querySelector('.gr-tune.on');
  await G.secs(13);
  window.hudResult.expired = !document.querySelector('.gr-tune.on');
  g.state.save();
}
try {
  const lib = name => readFileSync(new URL('../golden/'+name, import.meta.url), 'utf8');
  await page.initScript(lib('init.js')); await page.viewport(402,874,1);
  base.search='dev&golden&q=medium&nosw'; await page.open(base.href); await page.eval(lib('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:112,name:"hud",setup:'+stage+'}];GOLDEN.start("hud")');
  await until('GOLDEN.status === "done" || GOLDEN.status === "error"');
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const result = await page.eval('hudResult');
  assert.deepEqual(result.quiet,{ambient:false,badge:'',archive:16});
  assert.deepEqual(result.reply,{badge:'1',direct:true,system:true});
  assert(result.immediate && result.expired);
  base.search='dev&q=medium&nosw'; await page.open(base.href);
  await until('window.game?.started && !!game.panels');
  await page.eval('if (game.panels.titleOpen) ('+tap+')(".tt-btn[data-t=go]");');
  await page.eval('game.panels.open("bag");');
  await page.eval('('+tap+')("[data-a=tab][data-v=gear]")');
  await until('!!document.querySelector("[data-a=tune-fit]")');
  await page.eval('('+tap+')("[data-a=tune-fit]")');
  result.savedTrait = await page.eval('game.state.d.wtraits.shop_blade');
  result.remaining = await page.eval('game.state.d.grind.tunes.length');
  assert.equal(result.savedTrait,'capacitor'); assert.equal(result.remaining,0);
  console.log(JSON.stringify(result,null,2));
} finally {
  page.close();
  spawnSync('agent-browser',['close'],{env:{...process.env,AGENT_BROWSER_SESSION:session},stdio:'ignore'});
}
