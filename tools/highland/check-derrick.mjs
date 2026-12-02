// Run a real mite pounce across the gate crane's masonry footing and another down the clear verge.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

async function sweep(G, g) {
  G.noCamps();
  const result = [];
  for (const [x,fromZ,toZ] of [[15.6,21,10.1],[64,1,6]]) {
    G.clearMobs();
    G.place(x,toZ,0);
    G.god(true);
    const mite = G.spawn('mite',x,fromZ, { level: 1, aggro: false });
    await G.settleMobs();
    const move = mite.attacks.find(a => a.id === 'pounce');
    if (!mite.forceAttack(move)) throw Error('Missing mite pounce');
    if (!await G.until(() => mite.locked, 180)) throw Error('Missing locked warning');
    const landing = mite.aimPt.clone();
    let closest = Infinity;
    while (mite.state === 'windup' || mite.state === 'active') {
      closest = Math.min(closest,Math.hypot(mite.pos.x-15.6,mite.pos.z-15.6));
      await G.frames(1);
    }
    result.push({ x, closest, contact: mite.pos.distanceTo(landing), landing: [landing.x,landing.z] });
  }
  window.derrickResults=result;
}

const session = process.env.MEDIA_SESSION || 'highland-derrick-check';
const browser = await connect(browserUrl(session));
try {
  const url = new URL(process.argv[2] || 'http://localhost:5197');
  url.search = 'dev&golden&q=medium&nosw';
  const harness = name => readFileSync(new URL('../golden/'+name,import.meta.url),'utf8');
  await browser.viewport(402,874,1);
  await browser.initScript(harness('init.js'));
  await browser.open(url.href);
  await browser.eval(harness('lib.js'));
  await browser.eval('GOLDEN.scenes=[{n:95,name:"derrick",setup:'+sweep+'}]; GOLDEN.start("derrick")');
  let status = 'running';
  for(let i=0;i<240 && status==='running';i++) {
    await new Promise(r=>setTimeout(r,300));
    status=await browser.eval('GOLDEN.status');
  }
  assert.equal(status,'done',await browser.eval('GOLDEN.error'));
  const [blocked,clear]=await browser.eval('derrickResults');
  console.log(JSON.stringify({blocked,clear},null,2));
  assert(blocked.closest>2.35 && blocked.landing[1]>17.95,'Mite crossed the footing');
  assert(Math.abs(clear.landing[1]-6)<.2,'Open verge prevented a legal landing');
  assert(blocked.contact<.55 && clear.contact<.55,'Creature missed its own locked warning');
} catch(error) {
  console.error(error);process.exitCode=1;
} finally {
  browser.close();
  spawnSync('agent-browser',['close'],{env:{...process.env,AGENT_BROWSER_SESSION:session},stdio:'ignore'});
}
process.exit(process.exitCode || 0);
