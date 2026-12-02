// Exercise the docked load and the four real summon callbacks on a field mother.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { connect, browserUrl } from '../media/cdp.mjs';

async function exercise(G,g) {
  G.level(3); G.place(50,48,0); g.player.invuln = 300;
  const mother = () => g.mobs.elites.find(e => e.def.id === 'gatecrasher')?.mob;
  if (!await G.until(()=>mother()?.state === 'idle',300)) throw Error('Gatecrasher did not arrive');
  const m = mother(), a = m.attacks.find(a=>a.id === 'unpack');
  const root = m.rig.root, rack = root.getObjectByName('opt_elite_rack');
  const pods = [0,1,2,3].map(i=>root.getObjectByName('opt_elite_pod'+i));
  const result = window.broodCheck = { stages: [], returning: [], variants: {} };
  // Count only submitted triangles. An omitted optional bone can still exist in the skin.
  function rackTriangles(rig) {
    const mesh = rig.skinned, geo = mesh.geometry, idx = geo.index, skin = geo.attributes.skinIndex;
    const names = mesh.skeleton.bones.map(b=>/^opt_(elite|nightElite)_(rack|pod)/.test(b.name));
    let total = 0;
    for (let i=0;i<Math.min(idx.count,geo.drawRange.count);i+=3)
      if (names[skin.getX(idx.getX(i))]) total++;
    return total;
  }
  for (const variant of ['normal','rare','night','elite','nightElite']) {
    const rig = g.makeRobot('mite',{variant,scale:1});
    rig.update(0,{...m.pose,broodPacked:undefined});
    const part = rig.root.getObjectByName('opt_'+variant+'_rack');
    result.variants[variant] = { tris:rackTriangles(rig), hidden:!part || part.scale.x < .001 };
    rig.dispose();
  }
  G.place(63,70,0);
  g.combat.target = m;
  if (!m.forceAttack(a)) throw Error('Unpack unavailable');
  for (const count of [4,3,2,1,0]) {
    const ready = () => m.pose.broodPacked===count && (count<4 || (m.pose.action==='windup' && m.pose.t>.90))
      && pods.filter(b=>b.scale.x>.5).length===count;
    if (!await G.until(ready,160)) throw Error('Missing tray state '+count);
    const eye = root.getObjectByName('chassis').localToWorld(m.pos.clone().set(-.078,.122,.329));
    const weak = g.combat.shooter.weakCentre(m,0);
    const shoe = (i) => {
      const p = root.getObjectByName('knee'+i).localToWorld(m.pos.clone().set((i<3?1:-1)*.075,-.472,0));
      return p.y-g.terrain.h(p.x,p.z);
    };
    result.stages.push({ packed: count, living:m.mech.brood(), shell:m.mech.shielded, rack:rack.position.y,
      stroke:pods[0].position.y, feet:[0,1,2,3,4,5].map(shoe), eyeGap:eye.distanceTo(weak) });
  }
  const children = g.mobs.list.filter(n=>n.summoner===m && n.alive);
  result.childrenPlain = children.every(c=>c.pose.broodPacked===undefined && rackTriangles(c.rig)===0 && c.scale===.62);
  for (const child of children) {
    child.die(); await G.frames(1);
    result.returning.push({living:m.mech.brood(),shell:m.mech.shielded,allow:m.mech.allow(a),packed:m.pose.broodPacked});
  }
  if (!m.forceAttack(a)) throw Error('Reload unavailable');
  await G.frames(3);
  result.reload = pods.filter(b=>b.scale.x>.5).length;
}
const page = await connect(browserUrl(process.env.MEDIA_SESSION || 'brood-check'));
try {
  const golden = f=>readFileSync(new URL('../golden/'+f,import.meta.url),'utf8');
  await page.initScript(golden('init.js')); await page.viewport(874,402,1);
  await page.open((process.argv[2] || 'http://localhost:5173')+'/?dev&golden&nosw&q=medium');
  await page.eval(golden('lib.js'));
  await page.eval('GOLDEN.scenes=[{n:122,name:"brood",setup:'+exercise+'}];GOLDEN.start("brood")');
  for (let i=0;i<350 && await page.eval('GOLDEN.status')==='running';i++) await new Promise(r=>setTimeout(r,500));
  assert.equal(await page.eval('GOLDEN.status'),'done',await page.eval('GOLDEN.error'));
  const r = await page.eval('broodCheck'); console.log(JSON.stringify(r));
  assert.deepEqual(r.stages.map(s=>[s.packed,s.living,s.shell]),[[4,0,false],[3,1,false],[2,2,true],[1,3,true],[0,4,true]]);
  assert(r.stages.every(s=>s.rack>.22 && s.feet.every(n=>Math.abs(n)<.04) && s.eyeGap<.15*2.1));
  assert(r.stages[0].stroke>.075 && r.childrenPlain);
  assert.deepEqual(r.returning.map(s=>[s.living,s.shell,s.allow,s.packed]),[[3,true,false,0],[2,true,false,0],[1,false,false,0],[0,false,true,0]]);
  assert.equal(r.reload,4);
  for (const [variant,part] of Object.entries(r.variants)) {
    assert.equal(part.tris>0,variant==='elite' || variant==='nightElite');
    assert(part.hidden);
  }
} finally { page.close(); }
