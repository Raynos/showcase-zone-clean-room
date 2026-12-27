import test from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Vector3 } from 'three';
import { MAIN_QUESTS, QUEST_BY_ID } from '../src/data/quests';
import { AnimState, evaluate, L, R, SK } from '../src/entities/humanoid/anim';
import { solve2 } from '../src/entities/humanoid/ik';
import { beginRecital, type RecitalPose } from '../src/entities/humanoid/recital';

const welcome = QUEST_BY_ID.q_welcome, docks = QUEST_BY_ID.q_bigpallet;
const roles = { quest1: 'odell', quest_b1: 'tally', quest2: 'ines' } as const;

// The jaw stays installed during breaths, even if the player has already
// revealed the whole caption. The audio clock can outpace the capped game dt.
function take(id: keyof typeof roles, text: string, hz = 60) {
  const cue = beginRecital(id)!;
  let frame = 0;
  const speech = { text, shown: text.length, jaw: () => 0 };
  function to(seconds: number) {
    while (frame / hz <= seconds) cue.update(1/hz, speech, 40 + frame++/hz);
    return cue;
  }
  return { cue, to };
}

test('Odell checks again before stopping the load, but draws in on the report about Hob', () => {
  for (const hz of [30,60,120]) {
    const a = take('quest1', welcome.intro[0], hz);
    assert.ok(a.to(2.2).pitch < -.3);
    assert.ok(a.to(3.55).yaw > .15);
    assert.ok(a.to(4.16).yaw < -.12);
    assert.ok(a.to(4.32).yaw > .28 && a.cue.turnPalm === 0, 'eyes before hand');
    assert.ok(a.to(4.95).turnPalm > .9);
    const b = take('quest1', docks.outro[0], hz);
    assert.ok(b.to(2.7).pitch < -.3 && b.cue.pressure > .9);
    assert.ok(b.to(4.1).yaw < -.35 && b.cue.pressure > .9 && b.cue.turnPalm === 0);
    assert.ok(Math.abs(b.to(5.7).yaw) < .03 && b.cue.brow < 0);
  }
});

test('Tally suspends the count, corrects it without looking up and holds under the choices', () => {
  const { cue, to } = take('quest_b1', welcome.outro[0]);
  assert.ok(to(1.23).pressure > .9);
  assert.ok(to(2.04).pressure < .4 && cue.reach > .9);
  assert.ok(to(3.84).pressure > .9 && cue.reach < .03 && cue.pitch < -.5);
  const listen = { text: welcome.outro[0], shown: welcome.outro[0].length };
  for (let i=0; i<400; i++) {
    cue.update(1/30,listen);
    assert.ok(cue.pressure > .9 && cue.pitch < -.5 && cue.turnPalm === 0);
  }
  const serious = take('quest_b1', QUEST_BY_ID.q_411.intro[0]).to(3.4);
  assert.ok(serious.turnPalm > .9 && Math.abs(serious.pitch) < .02 && serious.brow < 0);
});

test('Ines holds the gap as she looks beyond Rook, even on a text-only bridge report', () => {
  const { cue, to } = take('quest2', QUEST_BY_ID.q_prime.outro[1]);
  assert.ok(to(.8).reach < .05);
  assert.ok(to(1.6).reach > .8 && cue.pitch < 0);
  assert.ok(to(2.8).pitch > .2 && cue.reach > .8);
  const text = 'Hob’s right. I built those forks to hold their load. This time the load was a bridge.';
  for (let i=0; i<=80; i++) cue.update(.03,{ text, shown: text.length*i/100 });
  assert.ok(cue.reach > .95 && cue.pitch > .2);
});

test('silent reveal, skip to terms and replay do not queue skipped gestures', () => {
  assert.equal(beginRecital('quest3'), undefined);
  const cue = beginRecital('quest1')!, text = welcome.intro[0], last = welcome.intro[2];
  for (let i=0; i<=95; i++) cue.update(.03,{ text, shown: text.length*i/100 });
  assert.ok(cue.turnPalm > .8);
  for (let i=0; i<30; i++) cue.update(.03,{ text:last, shown:last.length });
  assert.ok(cue.lift < .01 && cue.turnPalm < .01);
  const jaw = () => .65;
  for (let i=0; i<15; i++) cue.update(1/30,{ text, shown:i },100+i/30);
  for (let i=0; i<25; i++) cue.update(1/30,{ text, shown:text.length, jaw },100.5+i/30);
  assert.ok(cue.voiced && cue.lift > .6 && Math.abs(cue.yaw) < .01);
  cue.update(.03,{ text, shown:text.length, jaw },105.4);
  assert.ok(cue.yaw > .24, 'follow the audio clock across a missed frame');
  const replay = () => .42;
  for (let i=0; i<20; i++) cue.update(1/30,{ text, shown:text.length, jaw:replay },110+i/30);
  assert.ok(Math.abs(cue.yaw) < .01 && cue.lift > .6);
});

test('all three speakers keep their feet planted and wrists within reach through the main road', () => {
  const upper = new Quaternion(), fore = new Quaternion(), arm = new Vector3(), fingers = new Vector3();
  let lines = 0;
  for (const id of MAIN_QUESTS) for (const side of ['intro','outro'] as const) {
    const quest = QUEST_BY_ID[id], who = side === 'intro' ? quest.giver : quest.turnIn ?? quest.giver;
    const cue = beginRecital(who);
    if (!cue) continue;
    const st = new AnimState();
    st.seed = 0;
    st.lead = roles[who as keyof typeof roles];
    const p: RecitalPose = {
      recital:cue, time:0, action:'talk', actionT:0, talkK:1, gesture:1, speed:0, moveX:0, moveZ:0,
      weapon:'none', drawn:false, locomotion:'ground', vy:0, landT:9, aimPitch:0, lean:0,
      rollT:0, lookYaw:0, lookPitch:0, climbPhase:0,
    };
    const feet = evaluate(p,st,0).footPos.map(v => v.clone());
    for (const text of quest[side]) {
      lines++;
      const speech = { text, shown:text.length, jaw:() => .4 };
      for (let frame=0; frame<=210; frame++) {
        p.time += 1/30;
        cue.update(1/30,speech,frame/30);
        const pose = evaluate(p,st,1/30);
        for (const s of [L,R]) {
          assert.ok(pose.footPos[s].equals(feet[s]), text);
          const shoulder = new Vector3(s === L ? SK.shX : -SK.shX, SK.shY, 0);
          assert.ok(pose.handPos[s].distanceTo(shoulder) < SK.upper+SK.fore, text);
          solve2(shoulder,pose.handPos[s],pose.elbow[s],SK.upper,SK.fore,upper,fore);
          arm.set(0,-1,0).applyQuaternion(fore);
          fingers.set(0,0,1).applyQuaternion(pose.handQ[s]);
          assert.ok(arm.angleTo(fingers) < 1.32, text);
        }
      }
    }
  }
  assert.equal(lines,31);
});
