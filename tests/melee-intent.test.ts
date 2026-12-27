import assert from 'node:assert/strict';
import test from 'node:test';
import { buildGame, close } from './built-world';
import type { Btn } from '../src/core/input';

// One built yard. Keep the machines still between steps to isolate steering,
// button edges and Rook's actual slide against the terrain.
test('melee intent in the yard', async t => {
  try {
    const { game: g } = await buildGame();
    const { player: p, state: st, cameraRig: rig, camera: cam, input, mobs } = g;
    const c = g.combat;
    const spawn = c.spawnShot.bind(c);
    let bolts = 0;
    c.spawnShot = (...args) => { if (args[0] === 'bolt') bolts++; spawn(...args); };
    const gate = mobs.elites.find(e => e.def.id === 'gatecrasher')!.def;
    const pallet = mobs.elites.find(e => e.def.id === 'big_pallet')!.def;
    st.giveWeapon('bolt_driver');
    st.equip('shop_blade', 0); st.equip('bolt_driver', 1);
    const tap = (action: Btn = 'attack') => { input.press(action); input.release(action); };
    let frames = [1/60], f = 0;
    function tick() {
      const dt = frames[f++ % frames.length];
      g.time += dt; g.simTime += dt;
      if (g.holdingImpact) (g as any).stopT -= dt;
      input.update(dt); rig.setStick(input.moveX, input.moveY);
      p.update(dt); c.update(dt,dt); g.physics.step(dt); input.endFrame();
    }
    function until(check: () => boolean) {
      for (let n = 0; n < 200; n++) { tick(); if (check()) return; }
      assert.fail('timed out during ' + p.action);
    }
    function reset(active: 0|1 = 0) {
      mobs.clear(); c.resetForTest(); c.target = null;
      input.stick.active = false; input.discardActions(); input.endFrame();
      st.d.active = active;
      p.teleport(65, g.terrain.h(65,53) + .05, 53, 0);
      p.grounded = p.controllable = true; p.rolling = false;
      p.rollCd = p.stunT = p.invuln = 0;
      p.faceYaw = null; p.actionSlow = 1;
      rig.snap(Math.PI, .2);
      cam.position.copy(p.pos); cam.position.y += 3; cam.position.z -= 5;
      cam.lookAt(p.pos.x, p.pos.y, p.pos.z + 3); cam.updateMatrixWorld();
      for (let n = 0; n < 8; n++) tick();
      f = 0;
    }
    function machine(x: number, z: number, elite?: typeof gate) {
      const m = mobs.spawn(elite?.kind ?? 'mite', { level: 1, x: p.pos.x+x, z: p.pos.z+z, elite, aggro: true, noLoot: true });
      m.state = 'chase';
      return m;
    }

    for (frames of [[1/30], [1/60], [1/120], [.011,.039,.016,.008,.045,.021,.023]]) {
      const rate = frames.length === 1 ? 1/frames[0]+' Hz' : 'variable';
      await t.test(rate + ' · a roll keeps the direction at press if the stick lifts before the frame', () => {
        for (const side of [-1,1]) {
          reset();
          Object.assign(input.stick, { active:true,x:side,y:0 });
          tap('dodge');
          Object.assign(input.stick, { active:false,x:0 });
          tick();
          assert.ok(p.rolling && -side*Math.sin(p.yaw)>.99,'roll followed the released thumb');
          assert.equal(input.moveX,0,'no phantom walking sample');
          assert.equal(input.holdingMove,false);
          reset();
          tap('dodge'); tick();
          assert.ok(Math.cos(p.yaw)>.99,'the next neutral roll forgot the old direction');
        }
      });

      await t.test(rate + ' · a brief turn queues one cut, a fresh tap after release survives the heavy', () => {
        reset();
        c.target = machine(0,3);
        const right = machine(-2,0);
        tap(); tick();
        // The ongoing lunge will carry this mite outside the turn cone.
        input.stick.active = true; input.stick.x = 1; tap(); tick(); input.stick.active = false;
        until(() => p.action === 'sword2');
        assert.ok(c.target === right);
        until(() => !c.busy);
        assert.ok(right.hp < right.maxHp);
        reset();
        input.press('attack'); until(() => p.action === 'swordHeavy');
        input.release('attack'); tick(); tap(); tick();
        until(() => p.action !== 'swordHeavy');
        assert.equal(p.action, 'sword1');
        until(() => !c.busy);
      });

      await t.test(rate + ' · a buffered roll remembers its side and the final Counter frame answers the visible ram', () => {
        reset(); p.rollCd = .12;
        input.stick.active = true; input.stick.x = 1; tap('dodge'); tick(); input.stick.active = false;
        until(() => p.rolling);
        assert.ok(Math.sin(p.yaw) < -.99);
        const ram = machine(0,6,pallet);
        ram.atk = ram.attacks.find(a => a.id === 'ram')!;
        c.target = machine(-2,0);
        c.evaded(ram);
        (c as any).counterT = .006;
        assert.equal(c.actionBar().find(a => a.id === 'attack')?.label, 'Counter');
        tap(); tick();
        assert.equal(p.action, 'swordRise');
        assert.ok(!p.rolling && c.target === ram && !c.canAnswer(ram));
        until(() => !c.busy);
        assert.ok(ram.hp < ram.maxHp);
        reset(); c.evaded();
        until(() => c.counterFraction === 0);
        assert.ok(!c.busy, 'an opening alone does not strike');
        tap(); tick(); assert.equal(p.action, 'sword1', 'no late counter');
      });

      await t.test(rate + ' · swap strikes start on the incoming controls and leave the magazine alone', () => {
        reset();
        const enemy = machine(0,2);
        tap(); tick(); until(() => enemy.hp < enemy.maxHp);
        bolts = 0;
        tap('swap'); tick();
        assert.equal(c.stance, 'shooter');
        assert.ok(input.shooter && !c.busy);
        assert.equal(bolts, 1);
        const rounds = c.shooter.mag;
        for (let n=0; n<30; n++) tick();
        assert.equal(bolts, 3);
        assert.equal(c.shooter.mag, rounds);
        reset(1);
        const m = machine(1,3);
        (c as any).sinceHit = 0;
        tap('swap'); tick();
        assert.equal(c.stance, 'melee');
        assert.ok(c.target === m && p.yaw > .2 && !input.shooter);
      });
    }

    await t.test('a swap during a roll keeps the entry without storing a slide for after the roll', () => {
      frames = [1/60]; reset();
      st.giveWeapon('rebar_pike'); st.equip('rebar_pike', 1);
      const m = machine(0,5.8);
      tap(); until(() => m.hp < m.maxHp);
      input.stick.active = true; input.stick.x = 1; tap('dodge'); tick(); input.stick.active = false;
      tap('swap'); tick();
      assert.ok(p.rolling && p.action === 'spearHeavy');
      until(() => !p.rolling);
      assert.equal(p.lungeT, 0);
      st.equip('bolt_driver', 1);
    });

    await t.test('a long frame can cross both heavy recovery and buffer expiry, in either order', () => {
      for (const freeze of [0, .06]) {
        frames = [.01]; reset();
        input.press('attack'); until(() => p.action === 'swordHeavy');
        input.release('attack'); until(() => (c as any).swingHit);
        g.hitStop(freeze); tap('dodge'); tick();
        frames = [.04];
        for (let n=0; n<4; n++) { tick(); assert.ok(!p.rolling); }
        frames = [.05]; tick();
        assert.equal(p.rolling, !freeze);
        tick(); assert.equal(p.rolling, !freeze, 'an expired roll cannot fire later');
      }
    });

    await t.test('Tab during the slide selects the next cut without turning the current one away', () => {
      frames = [1/60];
      reset();
      const front = machine(0,3), back = machine(0,-3);
      c.target = front; tap(); tick();
      tap('target'); tap(); tick();
      assert.ok(c.target === back);
      until(() => p.action === 'sword2');
      assert.ok(front.hp < front.maxHp && back.hp === back.maxHp);
      until(() => !c.busy);
      assert.ok(back.hp < back.maxHp);
    });

    await t.test('crossing camps drops a returning auto-target and keeps a deliberate pick', () => {
      frames = [1/60];
      try {
        reset();
        const first = machine(0,2);
        first.camp = mobs.camps[0];
        mobs.inCombat = 1;
        c.target = first;
        tick();
        assert.ok(c.target === first);
        const next = machine(-1,4);
        next.camp = mobs.camps[2];
        first.state = 'return'; // still aggro on this tick
        tick();
        assert.ok(c.target === next, 'target the new attacker on the first frame, even with a nearer returning guard');
        next.aggro = false;
        next.state = 'idle';
        mobs.inCombat = 0;
        tick();
        assert.ok(!c.target, 'a returning camp should not keep its frame');
        tap('target');
        tick();
        assert.ok(c.target === first && c.targetChosen, 'Tab can still choose a retreating robot');
        first.aggro = false;
        first.state = 'idle';
        next.state = 'chase';
        next.aggro = true;
        mobs.inCombat = 1;
        tick();
        assert.ok(c.target === first && c.targetChosen, 'another crew cannot take a deliberate choice');
      } finally {
        mobs.inCombat = 0;
      }
    });

    await t.test('a bar tap stays in the fight and reaches each moving attacker before repeating', () => {
      frames = [1/60];
      try {
        reset();
        cam.position.copy(p.pos).add({x:0,y:1.3,z:-1});
        cam.lookAt(p.pos.x,p.pos.y+.5,p.pos.z+3); cam.updateMatrixWorld();
        const active = [machine(0,2),machine(-1,3),machine(0,-2),machine(1,4)];
        const old = machine(1,2);
        old.state = 'idle'; old.aggro = false;
        const waking = machine(0,2.1);
        waking.state = 'spawn';
        const retreat = machine(0,3.2);
        retreat.state = 'return';
        retreat.camp = mobs.camps[1];
        mobs.inCombat = active.length;
        c.target = active[0];
        const seen = new Set([active[0]]);
        for (let i=1;i<4;i++) {
          tap('target'); tick();
          const picked=active.find(m=>m===c.target);
          assert.ok(picked && !seen.has(picked), 'no unengaged, waking, returning or repeated pick');
          assert.ok(c.targetChosen);
          if (i===1) assert.ok(c.target===active[1], 'visible before the nearer machine behind Rook');
          seen.add(picked);
          picked.pos.z = p.pos.z + 1; // make the previous ordering stale
        }
        assert.equal(seen.size,4);
        for (const m of active.slice(1)) { m.alive=false; m.targetable=false; }
        mobs.inCombat=1;
        tap('target'); tick(); tap('target'); tick();
        assert.ok(c.target===active[0], 'the lone remaining attacker owns the bar');
        old.state='chase'; old.aggro=true;
        mobs.inCombat=2;
        tap('target'); tick();
        assert.ok(c.target===old, 'a newly aggroed guard joins the cycle');
        old.aggro=false; active[0].aggro=false; waking.aggro=false; retreat.aggro=false;
        old.state=active[0].state='idle';
        mobs.inCombat=0;
        tap('target'); tick();
        assert.ok(c.target!==old && c.targetChosen, 'the next idle pick still works');
      } finally { mobs.inCombat=0; }
    });

    await t.test('tapping through the hatch does not pin the closed shell over live larvae', () => {
      reset();
      const owner=machine(0,2,gate), left=machine(-2,3), right=machine(2,3);
      left.summoner=right.summoner=owner;
      left.state=right.state='spawn';
      mobs.inCombat=3;
      try {
        c.target=owner;
        tap('target'); tick();
        assert.ok(c.target===owner && !c.targetChosen, 'wait for a real larva instead of pinning the shield');
        left.state='chase'; tick();
        assert.ok(c.target===left && !c.targetChosen, 'the sight follows the first usable power source');
        right.state='chase';
        tap('target'); tick();
        assert.ok(c.target===right && c.targetChosen, 'cycle reaches the other power source before the closed shell');
        tap('target'); tick();
        assert.ok(c.target===owner && c.targetChosen, 'a deliberate full rotation can still reach the shell');
        tick(); assert.ok(c.target===owner && c.targetChosen);
        c.target=null; tick();
        c.target=left;
        right.alive=false; tick();
        assert.ok(c.target===owner && !c.targetChosen, 'go back to the exposed machine when one larva remains');
      } finally { mobs.inCombat=0; }
    });

    await t.test('a live exam fitting can be picked in a fight while dormant fittings stay out', () => {
      reset();
      const boss = machine(0,3);
      const lamp = {
        name:'Exam Pillar', pos:boss.pos.clone().setX(p.pos.x+3),
        level:12, cls:'elite', radius:1.3, height:5, hpFrac:1,
        alive:true, targetable:true, takeHit(){return 1;},
        center(out: typeof p.pos) {return out.copy(this.pos);}
      };
      c.extras.push(lamp);
      const outside = g.interior;
      try {
        g.interior='vault';
        mobs.inCombat=1;
        c.target=boss;
        tap('target');tick();
        assert.ok(c.target===lamp);
        lamp.targetable=false;
        tap('target');tick();
        assert.ok(c.target===boss);
      } finally {
        g.interior=outside;
        c.extras.pop();
        mobs.inCombat=0;
      }
    });

    await t.test('a reachable mite beats a distant soft lock, a live larva beats a hatching one, Tab still wins', () => {
      reset();
      c.target = machine(0,10);
      const close = machine(1,2);
      tap(); tick(); assert.ok(c.target === close);
      reset();
      const owner = machine(0,3,gate), hatching = machine(0,2), live = machine(2,1);
      hatching.summoner = live.summoner = owner;
      hatching.state = 'spawn'; c.target = owner;
      live.pos.set(p.pos.x, p.pos.y, p.pos.z + live.radius + 6.15);
      assert.ok(c.inBroodRange(owner), 'the heavy can step into reach');
      assert.ok(!c.inBroodRange(owner, 'whirlwind'), 'the sweep cannot');
      live.pos.set(p.pos.x+2, p.pos.y, p.pos.z+1);
      tap(); tick(); assert.ok(c.target === live);
      reset();
      const pick = machine(0,2,gate);
      machine(-3,0).summoner = machine(-4,0).summoner = pick;
      tap('target'); input.stick.active = true; input.stick.x = 1; tap(); tick();
      assert.ok(c.target === pick);
    });

    await t.test('a long frame on the press cannot spend the counter wind-up before Rook moves', () => {
      frames = [.05,.04,.04,.04,.04];
      for (const gap of [7.83, 7.97]) {
        reset();
        const m = machine(0,3);
        m.pos.z = p.pos.z + m.radius + gap;
        c.evaded(m); tap(); tick();
        until(() => !c.busy);
        assert.equal(m.hp < m.maxHp, gap < 7.9, '3.4 m blade plus 4.5 m slide');
      }
    });
  } finally { await close(); }
});
