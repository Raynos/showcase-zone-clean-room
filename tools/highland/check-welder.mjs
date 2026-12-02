import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

// Native torch dispatch, with both Welder soles measured against the actual Slagworks grade.
async function weld(G, g) {
  G.noCamps(); G.clearMobs();
  G.place(140, -58.1, Math.PI);
  G.level(12); G.god(false); G.heal();
  const robot = G.spawn('welder',140,-62,{level:9,aggro:false});
  await G.settleMobs();
  robot.yaw = 0;
  const hpBefore = g.state.d.hp;
  if (!robot.forceAttack(robot.attacks.find(move=>move.id==='torch'))) throw Error('Missing torch');
  const gaps = [], here = robot.pos.clone();
  while (robot.state === 'windup' || robot.state === 'active') {
    await G.frames(1);
    for (const name of ['footL','footR']) {
      const foot = robot.rig.root.getObjectByName(name);
      if (!foot) throw Error('Missing articulated foot '+name);
      let gap = Infinity;
      for (const x of [-.13,.13]) for (const z of [-.13,.33]) {
        foot.localToWorld(here.set(x,-.11,z));
        gap = Math.min(gap,here.y-g.terrain.h(here.x,here.z));
      }
      gaps.push(gap);
    }
  }
  window.weldResults={hpBefore,hpAfter:g.state.d.hp,samples:gaps.length,low:Math.min(...gaps),high:Math.max(...gaps)};
}
const session = process.env.MEDIA_SESSION || 'highland-welder-check';
const browser = await connect(browserUrl(session));
try {
  const url = new URL(process.argv[2] || 'http://localhost:5197');
  url.search = 'dev&golden&q=medium&nosw';
  const harness = name => readFileSync(new URL('../golden/'+name,import.meta.url),'utf8');
  await browser.viewport(402,874,1);
  await browser.initScript(harness('init.js'));
  await browser.open(url.href);
  await browser.eval(harness('lib.js'));
  await browser.eval('GOLDEN.scenes=[{n:95,name:"welder",setup:'+weld+'}]; GOLDEN.start("welder")');
  let status = 'running';
  for(let i=0;i<240 && status==='running';i++) {
    await new Promise(r=>setTimeout(r,300));
    status=await browser.eval('GOLDEN.status');
  }
  assert.equal(status,'done',await browser.eval('GOLDEN.error'));
  const r=await browser.eval('weldResults');
  console.log(r);
  assert(r.hpAfter<r.hpBefore && r.samples>100,'Torch did not connect');
  assert(r.low>-.025 && r.high<.045,'Loaded shoes miss the floor');
} catch(error) {
  console.error(error);process.exitCode=1;
} finally {
  browser.close();
  spawnSync('agent-browser',['close'],{env:{...process.env,AGENT_BROWSER_SESSION:session},stdio:'ignore'});
}
process.exit(process.exitCode || 0);
