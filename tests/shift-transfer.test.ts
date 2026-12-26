import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUEST_BY_ID } from '../src/data/quests';
import { catchPath, HOB, LANDING, SAVE_HOB, spanHeight } from '../src/data/rescue';

test('the catch has upward impulse, gravity, compression time and exact foot contacts', () => {
  const { leave, land } = SAVE_HOB;
  for (const delta of [0,.22,-.25]) {
    const high = spanHeight(HOB.x,-.341), path = (t:number) => catchPath(t,high,delta);
    const start=path(leave), falling=path(land-.01), end=path(land);
    assert.equal(start.x,HOB.x);
    assert.equal(start.y,high);
    assert.equal(start.z,HOB.z);
    assert.ok(start.vy>0 && falling.vy<0);
    assert.ok(Math.abs(start.vy - falling.vy - 9.81*(land-.01-leave)) < .00001);
    assert.ok(Math.abs(end.y-delta) < .00001);
    assert.equal(end.x,LANDING.x);
    assert.equal(end.z,LANDING.z);
    assert.equal(end.flying,false);
    assert.equal(end.landT,0);
    assert.ok(path(land+.2).landT > .19);
    assert.ok(falling.flying);
  }
});

test('the published save table quotes the live XP and scrip for every job', () => {
  const text = readFileSync(new URL('../docs/v4/STORY-SAVES.md',import.meta.url),'utf8');
  const listed = new Set<string>();
  for (const row of text.split('\n')) {
    const [,key,,xp,scrip] = row.split('|').map(s=>s.trim());
    if (!/^[qb]\d?_/.test(key)) continue;
    const q=QUEST_BY_ID[key];
    assert.ok(q && !listed.has(key),key);
    assert.equal(+xp,q.xp,key+' XP');
    assert.equal(+scrip,q.scrip,key+' scrip');
    listed.add(key);
  }
  assert.deepEqual([...listed].sort(),Object.keys(QUEST_BY_ID).sort());
});
