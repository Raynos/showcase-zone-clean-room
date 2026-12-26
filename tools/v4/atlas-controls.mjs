// Run in a disposable /?dev&hud-fixture after game.started. Call
// audit('62,0,34,0') etc at real viewport sizes. The browser supplies the
// layout and hit tests. These are synthetic pointer events, not device input.
import { navigation, pin } from '../../src/systems/navigation.ts';

const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
export async function audit(safe = '0,0,0,0') {
  const g=window.game, args=new URLSearchParams(location.search);
  if (!args.has('dev') || !args.has('hud-fixture') || !g?.started || g.interior || g.travelling || g.panels.titleOpen) {
    throw Error('Use a disposable /?dev&hud-fixture session outdoors after boot');
  }
  if (!window.HM) await import('../hud-matrix/check.js');
  const nav=navigation(g), issues=[], screens=[], taps=[];
  const query=s=>document.querySelector(s);
  g.state.save=()=>{}; g.panels.close(true); pin(g,null);
  ['--sat','--sar','--sab','--sal'].forEach((k,i)=>document.documentElement.style.setProperty(k,safe.split(',')[i]+'px'));
  g.input.isTouch=innerWidth<960;
  g.resize(); g.hud.applyLayout(true);
  g.panels.open('map');
  await pause(375);

  const inspect=stage=>{
    screens.push(stage);
    for (const fault of JSON.parse(window.HM.checkPanel()).issues) issues.push({stage,...fault});
  };
  const press=(elt,x,y)=>{
    const hit=document.elementFromPoint(x,y);
    if (!hit || !elt.contains(hit)) throw Error('Covered '+elt.outerHTML.slice(0,100)+' by '+hit?.outerHTML.slice(0,95));
    for (const kind of ['down','up']) hit.dispatchEvent(new PointerEvent('pointer'+kind,{
      pointerType:g.input.isTouch?'touch':'mouse',pointerId:316,clientX:x,clientY:y,bubbles:true,cancelable:true,
    }));
  };
  const tap=async(a,v)=>{
    const key=(a==='option'?'.atlas-jumps [data-v="'+v+'"]':'[data-a="'+a+'"]'+(v?'[data-v="'+v+'"]':''));
    const e=query(key);
    if (!e) throw Error('Absent '+key);
    e.scrollIntoView({block:'nearest',inline:'nearest'});
    const r=e.getBoundingClientRect();
    if (r.width<1 || r.height<1) throw Error('Hidden '+key);
    press(e,r.left+r.width/2,r.top+r.height/2);
    taps.push(a+(v?'/'+v:''));
    await new Promise(resolve=>requestAnimationFrame(resolve));
  };
  const district=async name=>{
    if (query('.atlas-index').offsetWidth) await tap('area',name);
    else {
      await tap('index'); await pause(220);
      inspect('districts');
      await tap('option',name);
    }
    await pause(90); inspect('zoom/'+name);
  };
  try {
    inspect('overview');
    await district('b3'); await district('all');
    const cv=query('.pn-mapcv'), r=cv.getBoundingClientRect();
    const scale=Math.min(r.width,r.height-(r.height>=375 && r.width<r.height+165?100:0))*.96/500;
    // A point north and west of the centre. The map card's Route action
    // must survive both orientations and preserve the selected coordinates.
    const x=-144, z=-95;
    press(cv,r.left+r.width/2+x*scale,r.top+r.height/2+z*scale);
    await pause(95); inspect('card'); await tap('pin');
    if (!nav.pin || Math.hypot(nav.pin.x-x,nav.pin.z-z)>3) issues.push({stage:'route',wrong:nav.pin});
    await pause(275); inspect('pinned'); await tap('unpin');
    if (nav.pin) issues.push({stage:'clear',wrong:nav.pin});
    for (const a of ['legend','travel']) {
      await tap(a); await pause(210); inspect(a); await tap(a);
    }
    await tap('me'); inspect('home');
    await tap('tab','world');
    for (const id of ['1','2','0']) {
      await tap('line',id);
      if (!query('.fr-lines [data-v="'+id+'"][aria-pressed=true]')) issues.push({stage:'ledger/'+id});
      inspect('ledger/'+id);
    }
    await tap('trace'); await pause(375); inspect('trace');
    if (!query('.pn-mapcv') || !(nav.trail || nav.pin)) issues.push({stage:'shipment'});
    await tap('nav','menu'); await pause(325);
    for (const tab of ['controls','camera','aiming','display','sound','comfort','game']) {
      await tap('tab',tab); inspect('settings/'+tab);
      if (tab==='display') {
        const before=g.state.d.settings.dmgNumbers;
        await tap('toggle','dmgNumbers');
        if (g.state.d.settings.dmgNumbers===before) issues.push({stage:'setting'});
        await tap('toggle','dmgNumbers');
      }
    }
    await tap('close');
  } catch(error) {
    issues.push({stage:screens.at(-1),message:String(error)});
  } finally {
    g.panels.close(true); pin(g,null);
  }
  return {width:innerWidth,height:innerHeight,safe,issues,screens,taps};
}
