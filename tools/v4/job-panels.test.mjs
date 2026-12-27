// node --test --import tsx tools/v4/job-panels.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { game, close } from './economy-game.mjs';
import { load } from '../../tests/built-world.ts';

const { questsPanel } = await load('/src/ui/panels/quests.ts');
const { boardPanel } = await load('/src/ui/panels/board.ts');
const { navigation } = await load('/src/systems/navigation.ts');
after(close);

test('a range recommendation can be read and marked without accepting it, then disappears once taken', () => {
  const g=game(), d=g.state.d;
  d.level=2;
  d.quests={q_welcome:{state:'done',prog:[1,1]},q_411:{state:'done',prog:[1]}};
  g.town={npcs:[{x:1,z:2,id:'quest1'}]};
  const body={scrollTop:0,querySelector:()=>null};
  let closed=0;
  const log=questsPanel.make({game:g,body,close:()=>closed++,setTabs(){}});
  log.render();
  assert.match(body.innerHTML,/Suggested jobs/);
  assert.match(body.innerHTML,/360 XP · Find the Weapon Range/);
  log.act('job','q_range');
  assert.match(body.innerHTML,/data-a="mark-giver" data-v="q_range"/);
  assert.equal(navigation(g).pin,null);
  assert.equal(closed,0);
  log.act('mark-giver','q_range');
  assert.deepEqual(navigation(g).pin,{x:1,z:2,label:'quest1'});
  assert.equal(closed,1);
  assert.equal(g.quests.status('q_range'),'available');
  g.quests.accept('q_range');
  navigation(g).pin=null;
  log.act('mark-giver','q_range');
  assert.equal(closed,1);
  assert.equal(navigation(g).pin,null);
  log.act('tab','active');
  assert.doesNotMatch(body.innerHTML,/Suggested jobs/);
});

test('a scrolled Wanted board and an explicit Bounties tab respect the player’s selection', () => {
  const g=game(), d=g.state.d;
  d.kills.gatecrasher=1;
  let tab;
  const body={scrollTop:0,querySelector:()=>null};
  const host={game:g,body,setTabs:(_,id)=>tab=id,setFoot(){}};
  const board=boardPanel.make(host);
  board.render();
  assert.equal(tab,'wanted');
  assert.match(body.innerHTML,/Claim bounty/);
  board.act('tab','bounties');
  board.update();
  assert.equal(tab,'bounties');
  boardPanel.make(host,{tab:'hunts'}).render();
  assert.equal(tab,'hunts');
  assert.equal(d.trophies.length,0);
});

test('returning to Hunts brings a later earned row up without moving buttons during a claim', () => {
  const g=game(), d=g.state.d;
  d.kills.drone=10;
  d.kills.pallet=10;
  const body={scrollTop:0,querySelector:()=>null};
  const board=boardPanel.make({game:g,body,setTabs(){},setFoot(){}},{tab:'bounties'});
  board.render();
  board.act('tab','hunts');
  const index=id=>body.innerHTML.indexOf('data-v="c_'+id+'"');
  assert.ok(index('pallet')>=0 && index('drone')>index('pallet') && index('mite')>index('drone'));
  board.act('claim','c_pallet');
  assert.ok(index('pallet')>=0 && index('drone')>index('pallet'));
  assert.equal(d.contracts.c_drone??0,0);
  board.act('tab','wanted');
  board.act('tab','hunts');
  assert.ok(index('pallet')>index('drone'));
});

test('an earned hunt opens on its claim and a stale mark never takes over the player’s route', () => {
  const g = game(), d = g.state.d;
  d.level=2; d.xp=500; d.kills.mite=10;
  d.quests={q_welcome:{state:'done',prog:[1,1]},q_411:{state:'done',prog:[1]}};
  g.interact.list.push({id:'contract_board',pos:{x:2,z:-7}});
  let tab, closed=0;
  const box=(top,height)=>({top,bottom:top+height,height});
  const body={scrollTop:0,getBoundingClientRect:()=>box(10,155),
    querySelector(sel) {
      assert.equal(sel,'[data-a="claim"][data-v="c_mite"]');
      return {closest:()=>({getBoundingClientRect:()=>box(520-body.scrollTop,220)}),
        getBoundingClientRect:()=>box(671-body.scrollTop,45)};
    }};
  const host={game:g,body,setTabs:(_,id)=>tab=id,close:()=>closed++,setFoot(){}};
  const log=questsPanel.make(host);
  d.xp=499;
  log.render();
  assert.match(body.innerHTML,/41 XP to level 3 · Pest Control · \+40 XP/);
  assert.doesNotMatch(body.innerHTML,/on collection/);
  d.xp=500;
  log.render();
  assert.match(body.innerHTML,/Level 3 on collection · Pest Control · \+40 XP/);
  assert.equal(body.innerHTML.match(/Pest Control/g)?.length,1);
  assert.match(body.innerHTML,/Mark Contract Board/);
  assert.equal(navigation(g).pin,null);
  log.act('mark-pay','c_mite');
  assert.equal(closed,1);
  assert.deepEqual(navigation(g).pin,{x:2,z:-7,label:'Contract Board'});
  const board=boardPanel.make(host);
  board.render();
  assert.equal(tab,'hunts');
  assert.ok(body.scrollTop>550);
  assert.equal(d.level,2);
  board.act('claim','c_mite');
  board.act('claim','c_mite');
  assert.equal(d.level,3);
  assert.equal(d.xp,0);
  assert.equal(d.contracts.c_mite,1);
  assert.equal(d.trophies.filter(id=>id==='c_mite').length,1);
  const old = navigation(g).pin = {x:1,z:2,label:'Lake'};
  log.act('mark-pay','c_mite');
  assert.equal(closed,1);
  assert.equal(navigation(g).pin,old);
  assert.doesNotMatch(body.innerHTML,/Mark Contract Board/);
  const reopened=boardPanel.make(host);
  reopened.render();
  assert.equal(tab,'bounties');
});

test('the last board saves one receipt including the all-board award even if a level-up listener saves immediately', () => {
  const g = game(), s = g.state, b = g.boards, jobs = b.s();
  for (let band=1;band<=6;band++) for(const j of b.jobs(band)) {
    jobs.prog[j.key]=j.n;
    jobs.paid[j.key]=1;
  }
  const j=b.jobs(1)[0];
  delete jobs.paid[j.key];
  const writes=[];
  s.onSave=()=>writes.push({job:jobs.paid[j.key],all:jobs.all,level:s.d.level});
  s.d.xp=299;
  s.events.on('levelUp',()=>s.save());
  assert.ok(b.claim(j.key));
  assert.ok(s.d.level>1);
  assert.equal(b.claim(j.key),false);
  assert.deepEqual(writes,[{job:1,all:1,level:s.d.level}]);
});

test('each outpost leaves Close in the modal footer, with only finished, unpaid jobs claimable', async () => {
  const g = game(), b = g.boards, jobs = b.s();
  const { Panels } = await load('/src/ui/panels.ts');
  let html;
  g.panels = Object.assign(Object.create(Panels.prototype), {
    ask: async body => { html = body; return '1'; },
  });
  const before = g.state.d.scrip;
  for (let band=1; band<=6; band++) {
    const list = b.jobs(band);
    const [ready,paid] = list;
    jobs.prog[ready.key] = ready.n;
    jobs.prog[paid.key] = paid.n;
    jobs.paid[paid.key] = 1;
    await b.open(band);
    assert.match(html,/class="pn-mcard quiet"/);
    assert.match(html,/class="pn-mrow"><div class="pn-btn ghost" data-m="1">Close<\/div><\/div>/);
    assert.match(html,/class="outpost-jobs"/);
    assert.equal(html.match(/class="job-entry/g).length,list.length);
    assert.equal(html.match(/data-claim=/g).length,1);
    assert.ok(html.includes('data-m="' + ready.key + '" data-claim="' + ready.key + '"'));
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
