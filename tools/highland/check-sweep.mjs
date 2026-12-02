// Drive the shipping Warden attack through both camera views and both turn directions.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

async function exercise(G, g) {
  G.god(true); G.level(14);
  g.hooks.enterVault();
  await G.until(() => g.interior === 'vault' && !g.travelling, 600);
  g.player.teleport(200, -54, -58, Math.PI);
  g.vault.startBoss();
  await G.until(() => g.vault.stage === 'boss', 900);
  const boss = g.vault.warden, rig = boss.rig.root;
  await G.until(() => boss.state !== 'spawn');
  const attack = boss.def.attacks.find(a => a.id === 'sweepbeam');
  const feet = ['legL', 'legR'].map(name => rig.getObjectByName(name));
  const bearing = rig.getObjectByName('bearing');
  const src = g.renderer.gl.domElement, small = document.createElement('canvas');
  small.width = 144; small.height = 80;
  const ctx = small.getContext('2d', { willReadFrequently: true });
  const p = boss.pos.clone(), optic = p.clone(), ray = p.clone(), toEye = p.clone();
  const runs = window.sweepResults = [];
  for (const [view, sign] of [['third', 1], ['first', -1]]) {
    boss.gcd = 90;
    boss.phase = 3;
    boss.flank = sign;
    g.player.teleport(boss.pos.x, boss.pos.y + .05, boss.pos.z + 5, Math.PI);
    g.cameraRig.setView(view, true);
    G.cam(view === 'first' ? 0 : .38, view === 'first' ? -.06 : -.035, .95, 0);
    await G.frames(30);
    if (!boss.forceAttack(attack)) throw Error('Sweep could not start from ' + boss.state);
    await G.until(() => boss.state === 'active', 180);
    const sole = f => f.localToWorld(p.clone().set(0, -1.15, .13));
    let planted;
    const result = { view, frames: 0, angle: 0, footTravel: 0, covered: 0,
      laneError: 0, nearLens: Infinity, whiteFraction: 0 };
    await G.until(() => {
      if (boss.state !== 'active') return true;
      if (!boss.sweepEnd || boss.pose.sweepYaw === undefined) return false;
      result.frames++;
      boss.rig.sockets.weak.getWorldPosition(optic);
      ray.subVectors(boss.sweepEnd, optic);
      toEye.subVectors(g.camera.position, optic);
      const u = Math.max(0, Math.min(1, toEye.dot(ray) / ray.lengthSq()));
      result.nearLens = Math.min(result.nearLens, p.copy(optic).addScaledVector(ray,u).distanceTo(g.camera.position));
      result.angle = Math.max(result.angle, sign*bearing.rotation.y);
      const mark = boss.tele.mesh;
      const endX = mark.position.x + Math.sin(mark.rotation.y)*mark.scale.z;
      const endZ = mark.position.z + Math.cos(mark.rotation.y)*mark.scale.z;
      result.laneError = Math.max(result.laneError, Math.hypot(endX-boss.sweepEnd.x,endZ-boss.sweepEnd.z));
      if (mark.scale.z*2 < attack.length-.1) result.covered++;
      if (!planted) planted = feet.map(sole);
      for (let i = 0; i < feet.length; i++) {
        p.copy(sole(feet[i]));
        result.footTravel = Math.max(result.footTravel, Math.hypot(p.x-planted[i].x,p.z-planted[i].z));
      }
      ctx.drawImage(src,0,0,small.width,small.height);
      const pixels = ctx.getImageData(0,0,small.width,small.height).data;
      let white = 0;
      for (let i=0; i<pixels.length; i+=4) if (Math.min(pixels[i],pixels[i+1],pixels[i+2])>225) white++;
      result.whiteFraction = Math.max(result.whiteFraction, white/(small.width*small.height));
      return false;
    }, 300);
    runs.push(result);
    await G.frames(80);
  }
}
const session = process.env.MEDIA_SESSION || 'warden-sweep';
const page = await connect(browserUrl(session));
try {
  const golden = f => readFileSync(new URL('../golden/'+f, import.meta.url), 'utf8');
  await page.initScript(golden('init.js')); await page.viewport(874,402,1);
  await page.open((process.argv[2] || 'http://localhost:5284')+'/?dev&golden&nosw&q=medium');
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:119,name:"sweep",setup:'+exercise+'}];GOLDEN.start("sweep")');
  for (let i=0; i<240 && await page.eval('GOLDEN.status')==='running'; i++) await new Promise(r=>setTimeout(r,500));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const runs = await page.eval('sweepResults');
  console.log(JSON.stringify(runs));
  for (const r of runs) {
    assert(r.frames>140 && r.angle>5 && r.covered>0);
    assert(r.footTravel<.03 && r.laneError<.002);
    assert(r.nearLens<2.6 && r.whiteFraction<.12);
  }
} finally { page.close(); execFileSync('agent-browser',['--session',session,'close']); }
