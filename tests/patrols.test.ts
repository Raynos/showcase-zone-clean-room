import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Game } from '../src/game';
import { CAMPS, type CampDef } from '../src/data/enemies';
import { MAIN_QUESTS, QUEST_BY_ID } from '../src/data/quests';
import { huntCamp } from '../src/systems/navigation';
import { Router } from '../src/systems/route';
import { Quests } from '../src/systems/quests';
import { BASE_KEY, State, freshSave } from '../src/systems/state';
import { installStorage } from './fake-storage';

function route(level: number, x: number, z: number, locks: string[], empty: CampDef[] = []) {
  const router = new Router(k => locks.includes(k), () => level);
  const g = { state: { d: { level } }, player: { pos: { x, z } }, env: { isNight: () => false },
    mobs: { camps: empty.map(def => ({ def, slots: [{ respawn: 17, mob: null }] })) } } as unknown as Game;
  return (id: string, kind: string, previous?: CampDef) => {
    const target = huntCamp(g, router, kind, false, QUEST_BY_ID[id].patrolBand, previous);
    assert.ok(target, id);
    assert.ok(!router.nextHop(x, z, target.x, target.z).path?.some(p => p.lock), id);
    const camp = CAMPS.find(c => c.x === target.x && c.z === target.z);
    assert.ok(camp);
    return camp;
  };
}

test('the first Heights and Rivet patrols send you down a released road to a suitable pack', () => {
  const open = ['gate_g12', 'gate_g23'];
  for (const hunt of [route(6, -57.15, -4.7, open), route(6, 172, 132, open), route(6, 116, 18, open)]) {
    for (const id of ['q_heights', 'q_lenses']) {
      const camp = hunt(id, 'drone', CAMPS.find(c => c.x === 150 && c.z === 30));
      assert.equal(camp.band, 3);
      assert.equal(camp.lo, 7);
    }
  }
  const riveters = route(11, -2.4, 4.4, [...open, 'gate_g34', 'gate_g45'])('q_row', 'riveter');
  assert.equal(riveters.band, 5);
  assert.equal(riveters.lo, 13);
});

test('patrol keeps the living pack through a turn, leaves an empty camp, and respects an open shortcut', () => {
  const open = ['gate_g12', 'gate_g23', 'gate_g34'];
  const a = CAMPS.find(c => c.x === 140 && c.z === 180)!;
  assert.equal(route(7, 150, 211, open)('q_heights', 'drone', a), a);
  assert.notEqual(route(7, 150, 211, open, [a])('q_heights', 'drone', a), a);
  assert.equal(route(12, 150, 30, open)('q_heights', 'drone').band, 3);
  assert.equal(route(12, 150, 30, open)('q_welcome', 'drone').band, 4);
});

function patrol(id: string, jobs: object) {
  const d = freshSave();
  d.level = QUEST_BY_ID[id].level;
  for (const q of MAIN_QUESTS.slice(0, id === 'q_heights' ? 4 : 8))
    d.quests[q] = { state: 'done', prog: QUEST_BY_ID[q].objectives.map(o => o.n) };
  Object.assign(d, { field: { jobs } });
  installStorage().setItem(BASE_KEY, JSON.stringify(d));
  const state = new State();
  const g = { state, hud: { toast() {}, log() {} }, hooks: {}, sfx() {}, addSystem() {},
    interact: { add() {} }, npcName: (name: string) => name, terrain: { h: () => 0 } } as unknown as Game;
  g.quests = new Quests(g);
  const purse = state.d.scrip;
  assert.ok(g.quests.accept(id));
  assert.equal(state.d.scrip, purse);
  return g.quests.progress(QUEST_BY_ID[id])[0];
}

test('only the matching board proves local work and a ten-robot receipt cannot clear a fourteen-robot patrol', () => {
  assert.equal(patrol('q_heights', { prog: { '3:kind': 7, '2:kind': 9 } }), 7);
  assert.equal(patrol('q_heights', { paid: { '2:kind': 1 } }), 0);
  assert.equal(patrol('q_heights', { paid: { '3:kind': 1 } }), 10);
  assert.equal(patrol('q_row', { paid: { '5:kind': 1 } }), 10);
  assert.equal(patrol('q_row', { prog: { '5:kind': 42 } }), 10);
});
