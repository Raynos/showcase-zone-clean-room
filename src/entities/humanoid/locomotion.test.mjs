// node --import tsx --test src/entities/humanoid/locomotion.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { AnimState, evaluate, L, R, SK } from './anim.ts';
import { GroundedFeet } from './footing.ts';

function runner(hz = 60, slope = 0) {
  const dt = 1/hz, state = new AnimState(), feet = new GroundedFeet(), root = new Group();
  state.seed = 0;
  let queries = 0;
  const hp = {
    locomotion: 'ground', speed: 0, moveX: 0, moveZ: 1, vy: 0, time: 0,
    landT: 9, settleT: 9, jumpT: 9, weapon: 'sword', drawn: false,
    action: null, actionT: 0, aimPitch: 0, lean: 0, rollT: 0, lookYaw: 0, lookPitch: 0,
    floorAt(x,z,n) { queries++; n.set(0,1,-slope).normalize(); return slope*z; },
  };
  function frame(speed, overrides) {
    Object.assign(hp, { speed, time: hp.time + dt }, overrides);
    root.position.z += speed * dt;
    // Player's lower hemisphere has a .36 m radius and .03 m of skin.
    // Its centre sits that distance from the slope along the normal.
    root.position.y = slope*root.position.z + .39*Math.hypot(1,slope) - .36;
    queries = 0;
    const pose = evaluate(hp, state, dt);
    feet.update(root, pose, hp, dt, state.phase);
    assert.ok(queries <= (hp.locomotion !== 'ground' || hp.fp ? 0 : speed < 1.4 ? 6 : 2));
    return pose;
  }
  function sole(side, z) {
    const pos = new Vector3(0,-.094,z).applyQuaternion(state.out.footQ[side])
      .applyQuaternion(feet.tilt[side]).add(state.out.footPos[side]).add(feet.offset[side]);
    pos.y += feet.lift[side];
    return root.localToWorld(pos);
  }
  return { state, frame, sole };
}

test('a one-frame stall on a road joint pauses distance without snapping to idle', () => {
  for (const hz of [30,60,120]) {
    const { frame, state } = runner(hz);
    frame(0);
    for (let i=0; i<hz; i++) frame(6.6);
    const phase = state.phase;
    const before = state.out.footPos.map(p => p.clone());
    frame(.03, { moveZ: 0 });
    assert.equal(state.phase,phase);
    for (const s of [L,R]) assert.ok(before[s].distanceTo(state.out.footPos[s]) < .09);
    for (let i=0; i<hz/2; i++) frame(0);
    for (const p of state.out.footPos) assert.equal(p.y,SK.ankle);
  }
});

test('walking alternates support at each half-stride and a downhill toe stays put through push-off', () => {
  const slope = -.35;
  const { frame, state, sole } = runner(60,slope);
  let last = 0, changes = 0, locks = 0, mark;
  for (let i=0; i<180; i++) {
    const pose = frame(2);
    const id = state.supportFoot;
    if (!id) continue;
    const s = id-1;
    if (id !== last) { changes++; last = id; mark = null; }
    const heel = sole(s,-.096), toe = sole(s,.243);
    const gap = Math.min(heel.y-slope*heel.z,toe.y-slope*toe.z);
    assert.ok(Math.abs(gap)<.001);
    if (pose.footQ[s].x > .01) {
      if (mark) { assert.ok(toe.distanceTo(mark) < .001); locks++; }
      mark = toe;
    }
  }
  assert.equal(changes,9);
  assert.ok(locks>30);
});

test('the heel clears a ridge before the toe bears weight on the other side', () => {
  const { frame, sole } = runner(60,.18);
  const ground = z => z <= .45 ? .18*z : .18*.45 - .35*(z-.45);
  const gap = v => v.y-ground(v.z);
  let queries = 0, loaded = 0;
  function floorAt(x,z,n) {
    queries++;
    n.set(0,1,z <= .45 ? -.18 : .35).normalize();
    return ground(z);
  }
  for (let i=0; i<22; i++) {
    queries = 0;
    const pose = frame(2,{floorAt});
    assert.ok(queries<=2);
    if (pose.footQ[L].x<=.02) continue;
    const heel = gap(sole(L,-.096)), toe = gap(sole(L,.243));
    assert.ok(Math.abs(Math.min(heel,toe))<.001);
    if (heel>.01 && Math.abs(toe)<.001) loaded++;
  }
  assert.ok(loaded>=2);
});

test('a second jump blends back from the reach without a one-frame knee snap', () => {
  const { frame } = runner();
  for (let i=0; i<12; i++) frame(6.6,{ locomotion:'air', vy:-9 });
  const start = frame(6.6).footPos[L].clone();
  const first = frame(6.6,{ vy:8.6, jumpT:0 }).footPos[L];
  assert.ok(first.distanceTo(start)<.07);
  for (let i=1; i<6; i++) frame(6.6,{ vy:8.6-23*i/60, jumpT:i/60 });
  assert.ok(frame(6.6,{ vy:6.3, jumpT:.1 }).footPos[L].y>.5);
});

test('a running jump arrives on its lead heel with the other leg free to pass', () => {
  const { frame, sole } = runner();
  for (let i=0; i<12; i++) frame(6.6,{ locomotion:'air', vy:-10 });
  frame(6.6,{ locomotion:'ground', vy:0, landT:0 });
  const at = sole(L,-.096);
  assert.ok(Math.abs(at.y)<.001);
  assert.ok(sole(R,.243).y>.05);
  for (let i=1; i<=3; i++) {
    frame(6.6,{landT:i/60});
    assert.ok(sole(L,-.096).distanceTo(at)<.001);
  }
});

test('the bracing leg stays on the same side as a reversal turns through the slide', () => {
  const { frame } = runner();
  const start = frame(3,{ pivot:1, pivotX:.32, pivotZ:-.947 }).footPos[L].clone();
  const end = frame(3,{ pivot:1, pivotX:.28, pivotZ:-.96 }).footPos[L];
  assert.ok(start.distanceTo(end)<.03);
  assert.ok(end.x>0 && end.z<-.3);
});

test('the trailing toe clears higher ground when sprinting downhill at 30 Hz', () => {
  const slope = -.68;
  const { frame, sole } = runner(30,slope);
  let samples = 0;
  for (let i=0; i<120; i++) {
    const pose = frame(9.8);
    for (const s of [L,R]) {
      const target = pose.footPos[s];
      if (i<30 || target.z>-.15 || target.y<=SK.ankle) continue;
      const toe = sole(s,.243);
      assert.ok(toe.y-slope*toe.z>=-.005);
      samples++;
    }
  }
  assert.ok(samples>20);
});
