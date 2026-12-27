// node --test --import tsx tools/v4/job-panels.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { game, close } from './economy-game.mjs';
import { load } from '../../tests/built-world.ts';

const { questsPanel } = await load('/src/ui/panels/quests.ts');
after(close);

test('each outpost leaves Close in the modal footer, with only finished, unpaid jobs claimable', async () => {
  const g = game(), b = g.boards, jobs = b.s();
  let card;
  g.panels = { confirm: async (...args) => { card = args; return true; } };
  const before = g.state.d.scrip;
  for (let band=1; band<=6; band++) {
    const list = b.jobs(band);
    const [ready,paid] = list;
    jobs.prog[ready.key] = ready.n;
    jobs.prog[paid.key] = paid.n;
    jobs.paid[paid.key] = 1;
    await b.open(band);
    const [html, ...actions] = card;
    assert.deepEqual(actions, ['Close','','quiet']);
    assert.match(html,/class="outpost-jobs"/);
    assert.equal(html.match(/class="job-entry/g).length,list.length);
    assert.equal(html.match(/data-claim=/g).length,1);
    assert.ok(html.includes('data-claim="' + ready.key + '"'));
    assert.match(html,/>Paid</);
    assert.ok(!jobs.paid[ready.key]);
  }
  assert.equal(g.state.d.scrip,before);
});

test('the first-hour Active shortcut can track Dead Freight without reaching the offscreen button', () => {
  const g = game(), d = g.state.d;
  d.level = 4;
  d.quests = {
    q_welcome: {state:'done', prog:[1,1]}, q_411: {state:'done', prog:[1]},
    q_gatecrasher: {state:'done', prog:[1]}, q_docks: {state:'active', prog:[3]},
    b2_freight: {state:'active', prog:[0]},
  };
  d.track = 'q_docks';
  const rect = (top,height) => ({top,height,bottom:top+height});
  const body = {
    scrollTop:0, getBoundingClientRect:()=>rect(58,329),
    querySelector: selector => {
      assert.equal(selector,'[data-a="q"][data-v="b2_freight"]');
      return {getBoundingClientRect:()=>rect(355-body.scrollTop,216)};
    },
  };
  const view = questsPanel.make({game:g, body, setTabs() {}},{});
  view.render();
  const first = body.innerHTML.indexOf('class="pn-q ');
  const quick = body.innerHTML.indexOf('data-a="focus-track" data-v="b2_freight"');
  assert.ok(quick>=0 && quick<first);
  view.act('q','b2_freight');
  assert.equal(g.quests.tracked,'q_docks','reading the second quest must not change the route');
  assert.ok(body.scrollTop>0);
  body.scrollTop = 0;
  view.act('focus-track','b2_freight');
  assert.equal(g.quests.tracked,'b2_freight');
  assert.equal(g.quests.active()[0].name,'Dead Freight');
  assert.equal(body.scrollTop,289);
  assert.match(body.innerHTML,/aria-label="Track Dead Freight" aria-pressed="true"/);
  view.act('tab','avail');
  assert.doesNotMatch(body.innerHTML,/focus-track/);
  assert.equal(body.scrollTop,0);
  delete d.quests.q_docks;
  view.act('tab','active');
  assert.doesNotMatch(body.innerHTML,/focus-track/);
});
