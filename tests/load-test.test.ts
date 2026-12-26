import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_LEVEL, questXp, xpToNext } from '../src/data/balance';
import { MAIN_QUESTS, QUEST_BY_ID } from '../src/data/quests';
import { BED, KEY_RISE, LOAD_TEST, LoadTest, SEAT, TRAVEL, canTest, loadPose, loadTestXp } from '../src/systems/load-test';
import { BASE_KEY, State } from '../src/systems/state';
import { installStorage } from './fake-storage';

function waiting() {
  installStorage();
  const s = new State();
  s.d.level = QUEST_BY_ID.q_heights.level;
  s.d.flags.shift_chapter = 4;
  for (const id of MAIN_QUESTS.slice(0,4))
    s.d.quests[id] = { state: 'done', prog: QUEST_BY_ID[id].objectives.map(o => o.n) };
  return s;
}
function lower(m: LoadTest) {
  assert.equal(m.set('winch', 1), true);
  m.advance(1);
  assert.equal(m.observed, true);
  assert.equal(m.pose.forkKg, 1000);
}
function complete() {
  const m = new LoadTest();
  lower(m);
  assert.equal(m.set('wedge', 1), true);
  m.advance(1);
  assert.equal(m.pull(), 'pull');
  assert.equal(m.pull(), 'busy');
  assert.equal(m.set('wedge', 0), false);
  m.advance(1);
  assert.equal(m.phase, 'held');
  return m;
}

test('the load shifts smoothly from the chain to the forks and then to the wedge', () => {
  assert.equal(loadPose(0,0).chainKg, 1000);
  assert.equal(loadPose(.65,0).sag, 0);
  assert.equal(loadPose(1,0).sag, TRAVEL);
  assert.equal(loadPose(1,1).sag, 0);
  assert.ok(loadPose(1,0).tip < SEAT);
  let last = 0;
  for (let j=0; j<=100; j++) {
    for (let i=0; i<=100; i++) {
      const p = loadPose(i/100, j/100);
      assert.equal(p.chainKg+p.forkKg+p.wedgeKg, 1000);
      assert.ok(p.chainKg >= 0 && p.forkKg >= 0 && p.wedgeKg >= 0);
      assert.ok(p.sag >= 0 && p.sag <= TRAVEL);
      assert.ok(p.crateY > BED-p.sag);
      if (p.tip <= SEAT) assert.equal(p.wedgeKg, 0);
    }
    const fraction = loadPose(1,j/100).wedgeKg;
    assert.ok(fraction >= last);
    last = fraction;
  }
  assert.equal(last, 1000);
});

test('a premature pull hits the catch, recovers and can be corrected without restarting', () => {
  const m = new LoadTest();
  assert.equal(m.set('wedge', 1), false);
  assert.equal(m.set('winch', NaN), false);
  assert.equal(m.pull(), 'lower');
  lower(m);
  assert.equal(m.pull(), 'catch');
  m.advance(.18);
  assert.equal(m.pose.sag, KEY_RISE);
  assert.equal(m.pull(), 'busy');
  m.advance(.75);
  assert.equal(m.phase, 'free');
  assert.equal(m.pose.sag, TRAVEL);
  assert.ok(m.set('wedge', .85)); m.advance(1);
  assert.ok(m.pose.forkKg > 0 && m.pose.wedgeKg > 0);
  assert.equal(m.pull(), 'catch');
  m.advance(1);
  assert.equal(m.wedge, .85);
  m.set('wedge', 1); m.advance(1);
  m.set('winch', 0); m.advance(1);
  assert.equal(m.pose.chainKg,1000);
  assert.equal(m.pull(),'lower');
  m.set('winch', 1); m.advance(1);
  assert.equal(m.pose.wedgeKg,1000);
  assert.equal(m.pull(),'pull');
  m.advance(1);
  assert.equal(m.pose.withdrawn,1);
  assert.equal(m.pose.sag,0);
});

test('unlock requires Big Pallet hand-in and early exits leave no receipt or partial reward', () => {
  const s = waiting();
  s.d.quests.q_bigpallet.state = 'active';
  assert.equal(canTest(s), false);
  assert.equal(loadTestXp(s), 0);
  assert.equal(complete().signOff(s), 0);
  s.d.quests.q_bigpallet.state = 'done';
  s.save();
  const before = localStorage.getItem(BASE_KEY);
  const m = new LoadTest();
  lower(m);
  assert.equal(m.signOff(s), 0);
  m.set('wedge',1); m.advance(1); m.pull(); m.advance(.6);
  assert.equal(m.signOff(s), 0);
  assert.equal(s.flag(LOAD_TEST), 0);
  assert.equal(localStorage.getItem(BASE_KEY), before);
});

test('the completed transfer pays once through level-up, nested save, reload and replay', () => {
  const s = waiting(), expected = questXp(QUEST_BY_ID.q_heights.level,.25);
  assert.equal(loadTestXp(s), expected);
  const l = s.d.level, jobs = structuredClone(s.d.quests), bag = structuredClone(s.d.inv);
  s.d.xp = xpToNext(l)-1;
  s.save();
  const old = localStorage.getItem(BASE_KEY);
  let levels = 0;
  s.events.on('levelUp', () => {
    levels++;
    assert.equal(s.flag(LOAD_TEST), 1);
    s.save();
    assert.equal(localStorage.getItem(BASE_KEY), old);
  });
  const m = complete();
  assert.equal(m.signOff(s), expected);
  assert.equal(levels,1);
  assert.equal(s.d.level, l+1);
  assert.equal(s.d.xp, expected-1);
  assert.equal(m.signOff(s),0);
  assert.equal(loadTestXp(s),0);
  const after = new State();
  assert.equal(after.flag(LOAD_TEST),1);
  assert.equal(complete().signOff(after),0);
  assert.equal(after.d.xp,expected-1);
  assert.equal(after.flag('shift_chapter'),4);
  assert.deepEqual(after.d.inv,bag);
  assert.deepEqual(after.d.quests,jobs);
  const capped = waiting();
  capped.d.level = MAX_LEVEL;
  assert.equal(loadTestXp(capped),0);
  assert.equal(complete().signOff(capped),0);
  assert.equal(capped.flag(LOAD_TEST),1);
});
