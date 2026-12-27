import { test } from 'node:test';
import assert from 'node:assert/strict';
import { talkPanel } from '../src/ui/panels/dialog';
import type { Host } from '../src/ui/panels/common';
import { QUEST_BY_ID } from '../src/data/quests';

const no = () => {};
const q = QUEST_BY_ID.q_welcome;

for (const quick of [false, true]) for (const offer of [true, false]) {
  test((offer ? 'First Day offer' : 'Tally’s hand-in') + (quick ? ' can skip to terms without committing' : ' holds confirmation until the last line'), () => {
    const orig = Object.getOwnPropertyDescriptor(globalThis, 'window');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { addEventListener: no, removeEventListener: no } });
    let active = -1, payments = 0;
    const lines: string[] = [];
    const body = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
    const game = {
      sfx: no, state: { xpBoost: 1, d: { level: 1 }, rewardXp: (xp: number) => Math.min(11, xp) },
      quests: {
        status: () => 'active',
        forGiver: () => ({ ready: offer ? [] : [q], offer: offer ? [q] : [], active: [], low: [] }),
        accept: () => { assert.ok(offer); payments++; return true; },
        turnIn: () => { assert.ok(!offer); payments++; return true; },
      },
      hooks: { questVoice: (id: string, side: string, index: number, npc: string, line: string) => {
        assert.equal(id, q.id);
        assert.equal(active, -1);
        assert.equal(side, offer ? 'intro' : 'outro');
        assert.equal(npc, offer ? q.giver : q.turnIn);
        lines.push(line); active = index;
        return () => { assert.equal(active, index); active = -1; };
      } },
    };
    const talk = talkPanel.make({ game, body } as unknown as Host, { npc: offer ? q.giver : q.turnIn });
    const act = (key: string, id = q.id) => talk.act!(key, id, {} as HTMLElement);
    try {
      talk.render();
      act(offer ? 'offer' : 'turnin');
      const done = offer ? 'accept' : 'complete', script = offer ? q.intro : q.outro;
      assert.doesNotMatch(body.innerHTML, /data-a="(accept|complete)"/);
      assert.match(body.innerHTML, /Skip dialogue/);
      assert.match(body.innerHTML, new RegExp('1 / ' + script.length));
      act(done); // a stale commit on the first line is harmless
      if (quick) {
        act('terms');
        assert.equal(active, -1);
        assert.deepEqual(lines, [script[0]]);
      } else {
        for (let i = 1; i < script.length; i++) {
          talk.update!(100);
          act('skip');
          assert.equal(active, i);
        }
        assert.deepEqual(lines, script);
      }
      assert.ok(body.innerHTML.includes('data-a="' + done + '"'));
      assert.match(body.innerHTML, />11 XP<\/span>/); // The sheet's quote can be lower than the nominal reward.
      assert.doesNotMatch(body.innerHTML, /Skip dialogue/);
      act(done, 'q_411');
      act(offer ? 'complete' : 'accept');
      assert.equal(payments, 0);
      act(done);
      act(done);
      assert.equal(payments, 1);
      assert.equal(active, -1);
    } finally {
      talk.dispose?.();
      if (orig) Object.defineProperty(globalThis, 'window', orig);
      else Reflect.deleteProperty(globalThis, 'window');
    }
  });
}
