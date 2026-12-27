// node --test --import tsx src/data/tests/economy.test.mjs
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGame, close, load } from '../../../tests/built-world.ts';

after(close);

test('Pim, the Wear tab and the clock in the built world', async t => {
  const { game } = await buildGame({
    game(g) { g.dev = true; },
    save(d) {
      d.level = 18;
      d.scrip = 30000;
      d.inv = { kit: 1, cell: 40, core: 10, servo: 20 };
    },
  });
  const { UPGRADES } = await load('/src/data/upgrades.ts');
  const { ELITES } = await load('/src/data/enemies.ts');
  const { CLOCK, KEEPSAKES, wearing, changeWear, restoreKeepsakes, repairClock } = await load('/src/data/economy.ts');
  const { State } = await load('/src/systems/state.ts');
  const { finishChapter, setClockHeart } = await load('/src/systems/shift-progress.ts');
  const { tinkerPanel } = await load('/src/ui/panels/shop.ts');
  const { bagPanel } = await load('/src/ui/panels/bag.ts');
  const { confirmClock } = await load('/src/ui/panels/wardrobe.ts');
  const host = {
    game, body: { querySelectorAll: () => [], querySelector: () => document.createElement('div') },
    setFoot(html) { this.foot = html; }, setTabs() {}, confirm: async () => true,
  };
  const pim = tinkerPanel.make(host), st = game.state;
  const root = game.player.rig.root;

  await t.test('all fittings charge the quote, improve the stat, change geometry and persist', () => {
    for (const u of UPGRADES.filter(u => ['armor','boots','forge'].includes(u.id))) {
      st.d.inv.scrap = 99;
      const stat = () => u.id === 'armor' ? st.maxHp : u.id === 'boots' ? st.moveMult : st.attackPower;
      const fitting = () => root.getObjectByName('Pim/' + ({ armor:'guardL', boots:'springR', forge:'forge' })[u.id]);
      for (let tier = 1; tier <= u.max; tier++) {
        const before = stat(), wallet = st.d.scrip, old = fitting();
        pim.render();
        assert.equal(st.d.scrip, wallet);
        pim.act('buy',u.id);
        assert.equal(wallet - st.d.scrip, u.cost(tier).scrip);
        assert.equal(new State().up(u.id), tier);
        assert.ok(stat() > before);
        const mesh = fitting();
        assert.ok(mesh && mesh !== old);
        assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
        st.events.emit('stateChanged',{});
        assert.equal(fitting(),mesh);
      }
    }
  });

  await t.test('one cosmetic per gate, removable and restored on older saves', () => {
    // The built world's DOM sink discards writes. Retain the live Wear
    // controls in the body so that each assertion sees the latest fitting.
    const caption = {}, actions = { contains: () => false };
    const choices = KEEPSAKES.map(() => ({
      dataset: {}, setAttribute(key,value) { this[key] = value; }, querySelector: () => ({}),
    }));
    const rack = {
      style: { setProperty() {} }, addEventListener() {},
      querySelectorAll: () => choices,
      querySelector: sel => sel === '.wear-caption' ? caption : sel === '.wear-actions' ? actions : document.createElement('div'),
    };
    const body = { querySelector: () => body.innerHTML ? rack : null };
    const foot = { querySelector: () => null };
    const wear = bagPanel.make({ ...host, body, foot, setFoot(html) { foot.innerHTML = html; } },{ tab:'wear' });
    wear.render();
    assert.equal(foot.innerHTML,'');
    assert.equal(body.innerHTML.match(/data-a="wear-try"/g)?.length, KEEPSAKES.length);
    assert.deepEqual(KEEPSAKES.map(k => k.id).sort(), ELITES.filter(e => e.gate).map(e => e.id).sort());
    const stats = () => [st.moveMult, st.attackPower, st.maxHp, st.maxEnergy, st.critChance, st.packUsed, st.d.scrip];
    for (const [i,k] of KEEPSAKES.entries()) {
      assert.equal(changeWear(st,k.slot),false);
      wear.act('wear-try',String(k.slot));
      assert.equal(choices[i]['aria-pressed'], 'true');
      assert.equal(choices[i].dataset.state, 'Locked');
      assert.ok(caption.innerHTML.includes(k.name) && caption.innerHTML.includes(k.source));
      assert.doesNotMatch(actions.innerHTML,/wear-fit/);
      assert.equal(wearing(st),undefined);
      st.addKill(k.id);
      const kill = () => st.events.emit('kill',{ id:k.id, kind:'mite', variant:'elite', level:3, name:k.source });
      kill();
      const before = stats();
      wear.update(0);
      assert.equal(choices[i].dataset.state,'Owned');
      assert.ok(actions.innerHTML.includes(`data-a="wear-fit" data-v="${k.slot}"`));
      assert.match(actions.innerHTML,/>Equip</);
      wear.act('wear-fit',String(k.slot));
      assert.equal(choices[i].dataset.state,'Wearing');
      assert.match(actions.innerHTML,/data-a="wear-fit" data-v="0"[^>]*>Remove</);
      assert.equal(wearing(new State()),k);
      assert.equal(root.getObjectByName('Pim/headpiece').parent,game.player.rig.sockets.head);
      wear.act('wear-fit','0');
      assert.equal(choices[i].dataset.state,'Owned');
      assert.equal(root.getObjectByName('Pim/headpiece'),undefined);
      assert.equal(wearing(new State()),undefined);
      assert.deepEqual(stats(),before);
      kill();
      assert.equal(st.flag(k.flag),1);
      assert.equal(wearing(st),undefined);
    }
    const legacy = new State();
    for (const k of KEEPSAKES) delete legacy.d.flags[k.flag];
    restoreKeepsakes(legacy);
    assert.ok(KEEPSAKES.every(k => legacy.flag(k.flag) === 1));
  });

  await t.test('the street and workshop share five charges, old quotes and double taps are safe', async () => {
    game.player.pos.set(-66,1,4.9);
    game.interact.update();
    assert.equal(game.interact.current?.id,'clock_repair');
    const panel = game.scene.getObjectByName('Brasswick strike');
    const visibleSize = () => {
      let indices = 0;
      panel.traverseVisible(mesh => { indices += mesh.geometry.index.count; });
      return indices;
    };
    const sizes = new Set([visibleSize()]);
    assert.equal(CLOCK.length,5);
    st.d.scrip = CLOCK.reduce((sum,c) => sum + c.cost,0);
    game.panels.confirm = async () => false;
    game.interact.current.onUse();
    await Promise.resolve();
    assert.equal(st.flag('clock_repair'),0);
    for (const [i,step] of CLOCK.entries()) {
      const wallet = st.d.scrip;
      pim.render();
      assert.ok(host.body.innerHTML.includes(step.part));
      pim.act('clock-repair',String(i));
      await confirmClock(host,String(i));
      assert.equal(new State().flag('clock_repair'),i+1);
      assert.equal(repairClock(st,i),false);
      assert.equal(wallet-st.d.scrip,step.cost);
      sizes.add(visibleSize());
    }
    assert.equal(sizes.size,6);
    assert.equal(st.d.scrip,0);
    assert.equal(st.flag('shift_bell'),0);
    st.d.quests.q_titan = { state:'done', prog:[1] };
    finishChapter(st,'q_titan');
    assert.equal(st.flag('shift_bell'),1);
  });

  await t.test('the heart can also wait for the last payment', () => {
    const late = new State();
    late.d.quests.q_titan = { state:'done', prog:[1] };
    late.setFlag('clock_repair',4);
    late.setFlag('shift_bell',0);
    late.events.on('flag',({key}) => { if (key === 'clock_repair') setClockHeart(late); });
    setClockHeart(late);
    assert.equal(late.count('shift_heart'),1);
    late.d.scrip = CLOCK[4].cost-1;
    assert.equal(repairClock(late,4),false);
    late.addScrip(1);
    assert.equal(repairClock(late,4),true);
    assert.equal(late.d.scrip,0);
    assert.equal(late.flag('shift_bell'),1);
    assert.equal(late.count('shift_heart'),0);
  });
});
