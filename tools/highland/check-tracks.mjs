// Check the shipping crawler's shoe contacts under travel, reversing and a pivot turn.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { connect, browserUrl } from '../media/cdp.mjs';

function checkDrive() {
  const g = window.game, rig = g.makeRobot('pallet', { variant: 'elite', scale: 1.35 });
  const v = rig.root.position.clone(), root = rig.root;
  const pose = { time: 0, speed: 0, action: 'idle', t: 0, aimYaw: 0, aimPitch: 0, charge: 0, damage: 0, phase: 1 };
  const axle = 0.248, radius = 0.224, rear = -0.74, front = -0.29;
  const tracks = ['L', 'R'].map(side => {
    const shoes = [];
    root.traverse(b => { if (b.isBone && b.name.startsWith('shoe' + side)) shoes.push(b); });
    return { shoes, hub: root.getObjectByName('sprocket' + side) };
  });
  const update = () => { pose.time += 1 / 60; rig.update(1 / 60, pose); root.updateMatrixWorld(true); };
  function sole(shoe) { return shoe.getWorldPosition(v.clone()); }
  let circleError = 0, slip = 0, samples = 0;
  root.position.set(0, 0, 0); update();
  // On either straight, the lateral shoe remains fixed on the lower run while the truck advances.
  for (const direction of [1, -1]) for (let frame = 0; frame < 90; frame++) {
    const under = tracks.flatMap(track => track.shoes.filter(b => b.position.y < .025 && b.position.z > rear+.05 && b.position.z < front-.05));
    const before = under.map(sole);
    root.position.z += direction * .018; update();
    under.forEach((shoe, i) => { const after = sole(shoe); slip = Math.max(slip, Math.hypot(after.x-before[i].x, after.z-before[i].z)); samples++; });
    for (const track of tracks) for (const shoe of track.shoes) {
      const p = shoe.position, nearest = Math.min(front, Math.max(rear, p.z));
      circleError = Math.max(circleError, Math.abs(Math.hypot(p.y-axle, p.z-nearest)-radius));
    }
  }
  const before = tracks.map(t => t.hub.rotation.x);
  for (let i=0; i<60; i++) { root.rotation.y+=.01; update(); }
  const pivot = tracks.map((t,i) => t.hub.rotation.x - before[i]);
  const held = tracks.map(t => t.hub.rotation.x);
  pose.action = 'windup'; pose.t = .6;
  for (let i=0; i<30; i++) update();
  const parked = tracks.every((t,i) => t.hub.rotation.x === held[i]);
  rig.dispose();
  return { shoes: tracks.map(t=>t.shoes.length), circleError, slip, samples, pivot, parked };
}

const session = process.env.MEDIA_SESSION || 'crawler-contact';
const p = await connect(browserUrl(session));
try {
  await p.viewport(402, 874, 1);
  await p.open((process.argv[2] || 'http://localhost:5284')+'/?dev&q=medium&nosw');
  for (let i=0; i<240 && !await p.eval('!!window.game?.started'); i++) await new Promise(r=>setTimeout(r,200));
  const result = await p.eval('('+checkDrive.toString()+')()');
  console.log(JSON.stringify(result));
  assert.deepEqual(result.shoes,[30,30]);
  assert(result.samples>1200 && result.circleError<.001 && result.slip<.0015);
  assert(result.pivot[0]<-1 && Math.abs(result.pivot[0]+result.pivot[1])<.01);
  assert(result.parked);
} finally { p.close(); execFileSync('agent-browser',['--session',session,'close']); }
