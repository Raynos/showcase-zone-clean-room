// Run with node --test --import tsx art/people/motion.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Vector3 } from 'three';
import { AnimState, evaluate, L, Pose, R, SK } from '../../src/entities/humanoid/anim';
import { BOW_SHAPE, DRAW_LEN, NOCK_X, NOCK_Y } from '../../src/entities/humanoid/archery';
import { GroundedFeet } from '../../src/entities/humanoid/footing';
import { GunNodes, shootPose } from '../../src/entities/humanoid/shootpose';
import { BEARING } from '../../src/entities/humanoid/performance';
import type { HumanPose, Lead } from '../../src/entities/humanoid/types';

const idle: HumanPose = {
  time: 1, locomotion: 'ground', speed: 0, moveX: 0, moveZ: 1, vy: 0, landT: 9,
  weapon: 'none', drawn: false, action: null, actionT: 0, aimPitch: 0, lean: 0,
  rollT: 0, lookYaw: 0, lookPitch: 0, climbPhase: 0,
};
const dt = 1/60;

test('each lead has an individual stance and a continuous gesture loop', () => {
  const stances = new Set<string>(), gestures = new Set<string>();
  for (const lead of Object.keys(BEARING) as Lead[]) {
    const sample = (actionT: number, talkK = 1) => {
      const state = new AnimState();
      state.seed = 0;
      state.lead = lead;
      return evaluate({ ...idle, action: 'talk', actionT, talkK }, state, dt);
    };
    const start = sample(0), end = sample(1), mid = sample(.5), listening = sample(.5, 0);
    for (const s of [L,R]) {
      assert.ok(start.handPos[s].distanceTo(end.handPos[s]) < 1e-6, lead);
      assert.ok(start.handQ[s].angleTo(end.handQ[s]) < 1e-6, lead);
      assert.ok(mid.footPos[s].distanceTo(listening.footPos[s]) < 1e-6, lead);
    }
    assert.ok(mid.handPos.some((v,s) => v.distanceTo(listening.handPos[s]) > .08), lead);
    stances.add(JSON.stringify(mid.footPos));
    gestures.add(JSON.stringify(mid.handPos));
  }
  assert.equal(stances.size, 9);
  assert.equal(gestures.size, 9);
});

test('both wrists reach the stave and nock across the entire draw', () => {
  const nodes = new GunNodes();
  for (const { z } of Object.values(BOW_SHAPE)) {
    nodes.brace = -z;
    for (const aimPitch of [-.8,0,.8]) for (const shoot of ['bowAds','bowDraw'] as const) {
      for (let i=0; i<=20; i++) {
        const t = i/20;
        const hp: HumanPose = { ...idle, weapon:'bow', drawn:true, action:'bowDraw',
          actionT:t, shoot, shootT:t, aimPitch };
        const p = evaluate(hp, new AnimState(), dt);
        shootPose(p, hp, nodes, 1);
        const nock = new Vector3(NOCK_X, NOCK_Y, z-DRAW_LEN*t)
          .applyQuaternion(p.handQ[L]).add(p.handPos[L]);
        assert.ok(nock.distanceTo(p.handPos[R]) < .001);
        for (const s of [L,R]) {
          const shoulder = new Vector3(s === L ? SK.shX : -SK.shX, SK.shY, 0);
          assert.ok(shoulder.distanceTo(p.handPos[s]) <= SK.upper+SK.fore);
        }
      }
    }
  }
});

test('turns transfer support one boot at a time and release it in the air', () => {
  const body = new Group(), feet = new GroundedFeet(), pose = new Pose();
  const hp: HumanPose = { ...idle, floorAt(x,z,n) {
    n.set(-.18,1,-.23).normalize();
    return .18*x+.23*z;
  }};
  const last = [new Vector3(), new Vector3()];
  let steps = 0;
  for (let i=0; i<240; i++) {
    body.rotation.y = 1.2*i*dt;
    pose.footPos[L].set(.115, SK.ankle, .05);
    pose.footPos[R].set(-.115, SK.ankle, -.05);
    feet.update(body, pose, hp, dt);
    let anchors = 0;
    for (const s of [L,R]) {
      const at = pose.footPos[s].clone().add(feet.offset[s]);
      at.y += feet.lift[s];
      const toe = new Vector3(0,-.094,.243).applyQuaternion(feet.tilt[s]).add(at);
      body.localToWorld(toe);
      const clearance = toe.y-.18*toe.x-.23*toe.z;
      assert.ok(clearance > -.001);
      if (clearance > .03) steps++;
      if (toe.distanceTo(last[s]) < .001 && clearance < .001) anchors++;
      last[s].copy(toe);
    }
    if (i) assert.ok(anchors > 0, 'missing support on frame '+i);
  }
  assert.ok(steps > 0);
  feet.update(body, pose, { ...hp, floorAt: undefined }, dt);
  assert.deepEqual(feet.lift, [0,0]);
  assert.ok(feet.offset.every(v => v.length() === 0));
});
