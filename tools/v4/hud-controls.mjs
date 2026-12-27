// Synthetic U4 input and geometry check in an isolated Vite /?dev&hud-fixture
// session. Set a real viewport, wait for game.started, then evaluate e.g.
// await import('/tools/v4/hud-controls.mjs').then(m => m.audit('0,62,20,62'))
// Close the fixture when done. This changes actors in memory and turns off
// saves. The separate iOS driver checks trusted events on the Simulator.
// Reference cases [width,height,top/right/bottom/left]. Each call checks
// both hands with and without a tracked quest.
export const viewports = [
  [874,292,'0,62,20,62'], [402,874,'62,0,34,0'], [874,402,'0,62,20,62'],
  [375,667,'20,0,0,0'], [667,375,'0,0,0,0'], [402,714,'0,0,0,0'],
  [320,568,'20,0,0,0'],
];

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function audit(safe = '0,0,0,0') {
  const g = window.game, args = new URLSearchParams(location.search);
  if (!args.has('dev') || !args.has('hud-fixture') || !g?.started || g.travelling || g.panels.titleOpen) {
    throw Error('Use a disposable /?dev&hud-fixture session after boot');
  }
  const insets = safe.split(',').map(Number);
  if (insets.length !== 4 || !insets.every(n => Number.isFinite(n) && n >= 0)) throw Error('Expected top,right,bottom,left');
  if (!window.HM) await import('../hud-matrix/check.js');
  const { state, hud, input, combat } = g;
  state.save = () => {};
  g.panels.close(true);
  ['--sat','--sar','--sab','--sal'].forEach((k,i) => document.documentElement.style.setProperty(k,insets[i]+'px'));
  input.isTouch = true;
  state.d.level = 12;
  state.giveWeapon('rivet_rifle'); state.equip('rivet_rifle',0); state.d.active = 0;
  Object.assign(state.d.settings, { adsMode: 'tap', rangedLayout: 'orbit' });
  for (const id of ['kit','move','swap','ranged','skills','quest','dodge','fight','night']) state.d.flags['tip_'+id] = 1;

  const cases = [];
  for (const tracked of [false,true]) for (const left of [false,true]) {
    g.player.teleport(-121,g.terrain.h(-121,24),24,0);
    g.cameraRig.snap(0,.2);
    state.d.quests = tracked ? { q_welcome: {state:'active',prog:[1,1]} } : {};
    state.d.track = tracked ? 'q_welcome' : '';
    state.d.flags.shift_trail = tracked ? 1 : 0;
    state.d.settings.lefty = left;
    state.d.hp = Math.round(state.maxHp*.25);
    state.addItem('kit',1,true); combat.potionCd = 0;
    const gun = combat.shooter;
    gun.ads = false; gun.fireCd = 0; gun.mag = 4;
    hud.notices.clear(); hud.setMirror(left); g.resize(); hud.applyLayout(true);
    await pause(560);

    const issues = [], targets = {};
    const check = stage => {
      for (const issue of JSON.parse(window.HM.check()).issues) issues.push({ stage,...issue });
    };
    const verify = (what, ok) => { if (!ok) issues.push({kind:'input',what}); };
    const touch = (id, kind, dy = 0) => {
      const move = id === 'move', e = move ? document.getElementById('c') : id === 'focus' ? document.querySelector('.m-focus') : hud.acts[id].root;
      const r = e.getBoundingClientRect();
      const x = move ? hud.stickRest.x : r.x+r.width/2, y = move ? hud.stickRest.y : r.y+r.height/2;
      if (kind === 'down') {
        const hit = e.contains(document.elementFromPoint(x,y));
        const size = Math.min(r.width,r.height);
        targets[id] = { x,y,hit,...(move ? {} : {size}) };
        verify(id+' hit test',hit); if (!move) verify(id+' target at least 44px', size>=44);
      }
      e.dispatchEvent(new PointerEvent('pointer'+kind,{
        pointerType:'touch', pointerId:move ? 201 : 202, clientX:x, clientY:y+dy, bubbles:true, cancelable:true,
      }));
    };
    check('rest');
    const slot = hud.ctxNow, view = state.d.settings.view;
    touch('focus','down'); touch('focus','up');
    verify('one tap recenters without changing perspective', !!g.cameraRig.recovery && state.d.settings.view === view);
    if (slot) {
      touch(slot,'down'); await pause(350); touch(slot,'up'); await pause(340);
      const items = [...document.querySelectorAll('.qw.on .qw-i')];
      verify('holding context opens a wheel with every action', items.length > 0 && items.length === hud.wheelItems().length);
      for (const item of items) {
        const r = item.getBoundingClientRect();
        verify('wheel item '+item.textContent+' is reachable', Math.min(r.width,r.height) >= 44 && item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
      }
      check('wheel');
      hud.wheel.close();
      for (const item of items) {
        const r = item.getBoundingClientRect();
        verify('closed wheel yields '+item.textContent+' immediately', !item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
      }
    } else verify('context seat available', false);
    const kit = hud.acts.kit.root, fixed = kit.getBoundingClientRect();
    const healCheck = stage => {
      const r = kit.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
      verify(stage+' fixed kit', Math.abs(r.x-fixed.x)<1 && Math.abs(r.y-fixed.y)<1 && Math.min(r.width,r.height)>=44);
      const count = kit.querySelector('.cnt');
      verify(stage+' visible kit stock', count.offsetWidth > 0 && +count.textContent === state.count('kit'));
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        verify(stage+' kit edge '+dx+','+dy, kit.contains(document.elementFromPoint(x+dx*(r.width/2-3),y+dy*(r.height/2-3))));
      }
    };
    healCheck('hurt');
    touch('move','down'); touch('move','move',-27);
    touch('aim','down'); await pause(180); touch('aim','up');
    verify('moving while aimed',input.holdingMove && gun.ads);
    check('aimed');
    healCheck('aimed');
    const loaded = gun.mag;
    touch('fire','down'); await pause(200);
    verify('moving while firing',input.holdingMove && input.down('attack') && gun.mag<loaded);
    touch('fire','up');
    const kits = state.count('kit'), hp = state.d.hp;
    touch('kit','down'); await pause(370);
    verify('holding kit never calls a wheel', !hud.acts.kit.hold && !document.querySelector('.qw.on'));
    touch('kit','up'); await pause(110);
    verify('moving while healing',input.holdingMove && state.count('kit')===kits-1 && state.d.hp>hp+90);
    healCheck('cooldown');
    touch('move','cancel'); await pause(80);
    verify('neutral after cancellation',!input.holdingMove && !input.stick.active && Object.values(hud.acts).every(a => a.ptr===-1));
    cases.push({ tracked,left,targets,issues });
  }
  return { size:[innerWidth,innerHeight], insets, passed:cases.every(c=>!c.issues.length), cases };
}

// Run separately at rest, before the rifle checks change the stance.
export function auditInspection() {
  const g = window.game, args = new URLSearchParams(location.search);
  if (!args.has('dev') || !args.has('hud-fixture') || !g?.started || g.travelling || g.player.dead || g.panels.titleOpen) {
    throw Error('Use a disposable /?dev&hud-fixture session after boot');
  }
  const h = g.hud, l = g.living, a = l.advs.list[0], cv = g.renderer.canvas;
  const original = { x:a.x, y:a.y, z:a.z, dist:a.dist, lod:a.lod };
  const ctx = h.ctx, touch = g.input.isTouch, since = g.combat.sinceHurt, fights = g.mobs.inCombat;
  const zone = g.input.stickZone, mirror = g.input.mirror;
  const issues = [], checks = [];
  const verify = (what, ok) => { checks.push(what); if (!ok) issues.push(what); };
  const open = () => l.card.classList.contains('on') && !l.card.hidden;
  const click = type => {
    const spot = {};
    h.project({ x:a.x, y:a.y+1.5, z:a.z }, spot);
    for (const kind of ['pointerdown','pointerup']) cv.dispatchEvent(new PointerEvent(kind, {
      pointerType:type, pointerId:307, button:0, clientX:spot.x, clientY:spot.y, bubbles:true, cancelable:true,
    }));
  };
  try {
    g.state.save = () => {};
    g.panels.close(true);
    g.combat.sinceHurt = 100; g.mobs.inCombat = 0; h.ctx = 'explore';
    const p = g.player.pos;
    Object.assign(a, { x:p.x, y:p.y, z:p.z, dist:1, lod:0 });
    click('mouse');
    verify('unlocked click inspects without attack', open() && !g.input.down('attack'));
    for (const kind of ['keydown','keyup']) window.dispatchEvent(new KeyboardEvent(kind, { code:'Escape', key:'Escape', bubbles:true, cancelable:true }));
    g.panels.update(0);
    verify('Escape dismisses inspection before settings', !open() && !g.panels.isOpen);
    const taps = g.input.taps.length;
    click('touch');
    verify('quiet tap can inspect', open());
    verify('inspection does not select a target behind the card', g.input.taps.length === taps);
    g.player.dead = true; l.tick();
    verify('defeat dismisses inspection', !open());
    click('touch');
    verify('no inspection while down', !open());
    g.player.dead = false;
    l.inspect(a); g.mobs.inCombat = 1; l.tick();
    verify('aggro dismisses inspection', !open());
    click('touch');
    verify('no inspection during combat', !open());
    g.mobs.inCombat = 0;
    l.inspect(a); g.panels.open('menu');
    verify('opening a panel dismisses inspection', !open() && g.panels.current==='menu');
    g.panels.close(true);
    g.input.stickZone = { x:.5, y:.5 };
    for (const left of [false,true]) {
      g.input.mirror = left;
      // The original phone report was at 82,430 in a 390 × 844 viewport.
      const x = (left ? 308 : 82) / 390 * innerWidth, y = 430 / 844 * innerHeight;
      const aim = p.clone().set(x/h.w*2-1,1-y/(g.renderer.height || h.h)*2,.9).unproject(g.camera);
      Object.assign(a, { x:aim.x, y:aim.y-1.5, z:aim.z });
      click('touch');
      verify('quiet stick tap inspects '+left, open() && !g.input.stick.active);
      l.inspect(null);
      const pointer = (kind, dx) => cv.dispatchEvent(new PointerEvent(kind, {
        pointerType:'touch', pointerId:308, button:0, clientX:x+dx, clientY:y, bubbles:true, cancelable:true,
      }));
      pointer('pointerdown',0); pointer('pointermove',21);
      verify('drag moves the stick '+left, g.input.stick.active && g.input.stick.x > .2);
      pointer('pointermove',0); pointer('pointerup',0);
      verify('returning drag never inspects '+left, !open() && !g.input.stick.active);
    }
  } finally {
    g.panels.close(true); l.inspect(null);
    g.player.dead = false; h.ctx = ctx; g.input.isTouch = touch;
    g.combat.sinceHurt = since; g.mobs.inCombat = fights;
    g.input.stickZone = zone; g.input.mirror = mirror;
    Object.assign(a, original);
  }
  return { checked:checks.length, issues };
}

// Run in a fresh outdoor fixture. Use the real keyboard listeners including
// capture, the panel loop, chat and the crane's stop at Pallet Docks.
export async function auditPanelKeys() {
  const g=window.game, args=new URLSearchParams(location.search);
  if (!args.has('dev') || !args.has('hud-fixture') || !g?.started || g.interior || g.travelling || g.panels.titleOpen) {
    throw Error('Use a disposable outdoor /?dev&hud-fixture session after boot');
  }
  const { panels, hud, state, input }=g, d=state.d, issues=[];
  let checked=0;
  const check=(ok,name)=>{ checked++; if (!ok) issues.push({ name, panel:panels.current, paused:g.paused }); };
  const frames=async()=>{ for(let i=0;i<4;i++) await new Promise(requestAnimationFrame); };
  const press=(key,code='',repeat=false)=>{
    for (const type of ['keydown','keyup']) document.body.dispatchEvent(new KeyboardEvent(type,{
      key,code,repeat:type==='keydown' && repeat,bubbles:true,cancelable:true,
    }));
  };
  const idle=()=>!panels.current && !g.paused && !input.uiCapture;
  state.save=()=>{};
  panels.close(true);
  await frames();
  hud.chatApi.open();
  check(document.querySelector('.lz-chat.on'),'chat opened');
  press('Escape','Unidentified'); await frames();
  check(idle() && !document.querySelector('.lz-chat.on'),'Escape dismisses chat alone');
  const keys=[['b','','bag'],['I','','bag'],['J','Unidentified','quests'],['l','','quests'],
    ['m','','map'],['P','','char'],['k','','tally'],['m','KeyI','bag']];
  for (const [key,code,id] of keys) {
    panels.open('menu');
    press(key,code,true);
    check(panels.current==='menu','repeat does not switch to '+id);
    press(key,code); await frames();
    check(panels.current===id,'one paused shortcut opens '+id);
    press(key,code); await frames();
    check(idle(),'second shortcut closes '+id);
  }
  panels.open('menu');
  const cancelled=panels.confirm('Close test sheet?');
  press('Escape');
  if (document.querySelector('.pn-modal.on')) throw Error('Code-less Escape left a modal open');
  check(!await cancelled && panels.current==='menu','only the modal closes');
  const accepted=panels.confirm('Close test sheet?');
  press('Enter','Unidentified');
  if (document.querySelector('.pn-modal.on')) throw Error('Code-less Enter left a modal open');
  check(await accepted && panels.current==='menu','code-less Enter accepts modal');
  press('Escape'); press('B'); await frames();
  check(panels.current==='bag','fresh press in the resume frame survives');
  panels.close(true);
  panels.talk('quest1');
  press('e');
  check(!input.pressed('interact'),'advancing the conversation consumes E');
  press('1','Unidentified');
  check(!input.pressed('skill1') && panels.body.querySelector('.sc-ch .pn-ch')?.innerText.includes('CONTINUE'),
    'choice 1 opens Odell’s first quest without using a skill');
  panels.close(true);
  d.level=3; d.hp=state.maxHp;
  Object.assign(d.flags,{gate_g12:1,haul_fault:0,haul_next:0});
  const brake=g.interact.list.find(i=>i.id==='berth_brake').pos, z=brake.z-1;
  g.player.teleport(brake.x,g.groundY(brake.x,z,1000)+.05,z,0);
  g.cameraRig.snap(Math.PI,.18); await frames();
  check(g.interact.current?.id==='berth_brake','at the dock crane');
  hud.chatApi.open(); press('e'); await frames();
  check(panels.current==='berth' && g.paused,'code-less E opens the crane from chat');
  press(' ','Unidentified'); press('Escape');
  check(idle() && !input.pressed('menu') && !input.pressed('jump'),'Escape and Space stay inside the crane');
  await frames();
  check(idle() && !g.cameraRig.cine && !g.player.dead,'no delayed menu or re-entry');
  return { checked, issues };
}
