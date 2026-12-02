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
  const hoseSets = ['L','R'].map((side, s) => {
    const sign = s ? -1 : 1, barrel = root.getObjectByName('arm' + side);
    return [0,1].map(j => {
      const joints = Array.from({length:7}, (_, i) => root.getObjectByName('hose' + side + j + '_' + i));
      const length = () => joints.reduce((total,b,i) => total + (i ? b.position.distanceTo(joints[i-1].position) : 0), 0);
      return { joints, length, cut: length(), barrel, inlet: joints[0].position.clone(), sign, j };
    });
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
  const hoses = { frames: 0, maxStretch: 0, portError: 0, trackGap: Infinity, pairGap: Infinity };
  const vec = v.clone();
  for (const action of ['idle','move','windup','attack','attack2','recover','stagger','broken','stun','roar','spawn','death']) {
    pose.action = action;
    pose.cue = action === 'attack2' ? 'charge' : 'melee';
    for (let frame=0; frame<80; frame++) {
      pose.t = Math.min(1,frame/60); update(); hoses.frames++;
      for (const pair of hoseSets) {
        for (const line of pair) {
          const { joints, barrel, length, cut, inlet, sign, j } = line;
          vec.set(sign*.168,.092+j*.060,-.042+j*.060).applyQuaternion(barrel.quaternion).add(barrel.position);
          hoses.portError = Math.max(hoses.portError,vec.distanceTo(joints[6].position),inlet.distanceTo(joints[0].position));
          hoses.maxStretch = Math.max(hoses.maxStretch,Math.abs(length()-cut));
          for (const joint of joints) {
            const p = joint.position;
            if (p.z >= -.95 && p.z <= -.16 && Math.abs(p.x) > .54)
              hoses.trackGap = Math.min(hoses.trackGap,p.y-.535-.015);
          }
        }
        // Sample the entire pair to catch lines crossing at different stations.
        const samples = pair.map(l => Array.from({length:37},(_,i) => {
          const j=Math.min(5,Math.floor(i/6));
          return l.joints[j].position.clone().lerp(l.joints[j+1].position,i/6-j);
        }));
        for(const a of samples[0]) for(const b of samples[1])
          hoses.pairGap = Math.min(hoses.pairGap,a.distanceTo(b)-.028);
      }
    }
  }
  rig.dispose();
  return { shoes: tracks.map(t=>t.shoes.length), circleError, slip, samples, pivot, parked, hoses };
}

// Exercise a loaded crawler on a cross-slope through the real 60 Hz jab and charge
// timing. The two forks share a carriage and the shoe grousers stay on the grade.
function checkFooting() {
  const groundAt = (x, z) => .16 * x - .12 * z;
  const rig = game.makeRobot('pallet', { variant: 'normal', scale: 1, groundAt });
  const root = rig.root, tip = root.position.clone(), forks = root.getObjectByName('forks');
  root.position.set(3, groundAt(3, -5), -5);
  root.rotation.order = 'YXZ';
  root.rotation.set(.19, -.64, -.12);
  root.scale.set(1.08, .86, 1.08);
  const shoes = [];
  root.traverse(bone => {
    if (!/^shoe[LR]/.test(bone.name) || bone.position.y > .025) return;
    shoes.push(bone);
  });
  const clearance = (bone, x, y, z) => {
    bone.localToWorld(tip.set(x, y, z));
    return tip.y - groundAt(tip.x, tip.z);
  };
  const pose = { time: 0, speed: 0, action: 'idle', cue: 'melee', t: 0, aimYaw: 0, aimPitch: 0, charge: 0, damage: 0, phase: 1 };
  const links = ['L', 'R'].flatMap((side, i) => {
    const sign = i === 0 ? 1 : -1;
    return [
      { barrel: 'arm', rod: 'rod', pin: [sign * .40, .189, .30], seat: .26 },
      { barrel: 'guide', rod: 'slide', pin: [sign * .245, .140, .27], seat: .29 },
    ].map(link => ({ ...link, barrel: root.getObjectByName(link.barrel + side), rod: root.getObjectByName(link.rod + side) }));
  });
  const pin = tip.clone(), sleeve = tip.clone();
  let maxShoeError = 0, minForkClearance = Infinity, maxLinkError = 0;
  function run(action, frames) {
    pose.action = action;
    for (let frame = 0; frame < frames; frame++) {
      pose.time += 1 / 60;
      pose.t = frame / frames;
      rig.update(1 / 60, pose);
      root.updateMatrixWorld(true);
      for (const link of links) {
        forks.localToWorld(pin.set(...link.pin));
        link.barrel.localToWorld(sleeve.set(0, link.seat, 0));
        maxLinkError = Math.max(maxLinkError, link.rod.getWorldPosition(tip).distanceTo(pin),
          link.rod.localToWorld(tip.set(0, 1, 0)).distanceTo(sleeve));
      }
      for (const shoe of shoes) maxShoeError = Math.max(maxShoeError, Math.abs(clearance(shoe, 0, -.024, 0)));
      for (const x of [-.4, .4]) {
        minForkClearance = Math.min(minForkClearance, clearance(forks, x, -.071, .848), clearance(forks, x, -.022, 1.43));
      }
    }
  }
  run('idle', 15);
  run('windup', 33);
  const contactReach = forks.position.z;
  run('attack', 12);
  run('recover', 36);
  const recoveredReach = forks.position.z;
  pose.cue = 'charge';
  run('windup', 57);
  run('attack2', 45);
  run('recover', 66);
  rig.dispose();
  return { shoes: shoes.length, maxShoeError, minForkClearance, maxLinkError, contactReach, recoveredReach };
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
  assert(result.hoses.maxStretch<.003 && result.hoses.portError<.0001);
  assert(result.hoses.trackGap>.015 && result.hoses.pairGap>0);
  const footing = await p.eval('('+checkFooting.toString()+')()');
  console.log(JSON.stringify(footing));
  assert(footing.shoes >= 8 && footing.maxShoeError < .007);
  assert(footing.minForkClearance >= .012 && footing.maxLinkError < .0001);
  assert(footing.contactReach > .45 && Math.abs(footing.recoveredReach) < .045);
} finally {
  p.close();
  if (!process.env.MEDIA_KEEP) execFileSync('agent-browser', ['--session', session, 'close']);
}
