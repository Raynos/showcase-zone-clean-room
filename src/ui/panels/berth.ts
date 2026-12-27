import { Vector3 } from 'three';
import type { CineShot } from '../../core/camera';
import { inputCode } from '../../core/input';
import { BRAKE, craneStop, CraneRun, sendLoad, splitLoad } from '../../systems/crane-order';
import type { RoadCrane } from '../../world/dressing/road-crane';
import { icon } from '../icons';
import { calm, type PanelSpec } from './common';

export const berthPanel: PanelSpec = {
  title: 'Dobbin’s order', icon: 'gear', cls:'dialog', pause:true,
  make(host, rig: RoadCrane) {
    const g=host.game, camera=g.cameraRig, gentle=calm(), run=new CraneRun(g.state,gentle);
    const eye=new Vector3(), aim=new Vector3();
    const shot:CineShot={pos:()=>eye,look:()=>aim,letterbox:false};
    let root:HTMLElement, stage:HTMLElement, line:HTMLElement, note:HTMLElement;
    let button:HTMLButtonElement, caption:HTMLElement, receipt='';
    let w=0, h=0, lock=0, follow=0, baseFov=0, rise=0;
    const done=()=>run.phase==='caught'||run.phase==='split';

    function resize() {
      const box=stage.getBoundingClientRect(), full=root.getBoundingClientRect();
      if (!box.height || !box.width) return;
      w=innerWidth; h=innerHeight;
      // Keep both jaws, both stops and the operator in the clear area,
      // with the rule at the same depth as the painted arrow.
      const half=Math.max(5.53*full.height/box.width, 4.15*full.height/box.height);
      const dy=2*half*((box.top+box.height/2-full.top)/full.height-.5);
      rise=dy;
      baseFov=Math.atan2(half,12.62)*360/Math.PI;
      frame();
    }
    function frame() {
      const at=rig.origin;
      const k=follow*follow*(3-2*follow);
      const up=rig.ruleRise * .62 * (1-k);
      eye.set(at.x-3.8*k,at.y+up+3.36-1.18*k,at.z-16.2+6.36*k);
      aim.set(at.x-4.77*k,at.y+up+3.72+rise-(2.42+.62*rise)*k,at.z-3.58-.81*k);
      shot.fov=baseFov*(1-.32*k);
    }
    function draw() {
      const caught=run.phase==='caught', start=run.phase==='ready';
      const lined=run.aligned && !done();
      root.classList.toggle('bt-lit',lined||caught);
      root.classList.toggle('bt-lost',run.phase==='split');
      line.textContent=done()
        ? caught ? 'Bound for Brasswick' : 'Short of the mark'
        : start ? 'Dobbin needs his cart back.' : lined ? 'Brake now' : 'Line up the arrow';
      note.textContent=done() ? receipt
        : start ? 'Stop the white arrow between the brass jaws. Let it pass as often as you like.'
        : lined ? 'The arrow is inside the jaws.' : run.helper ? 'Egan slows the trolley at the jaws.' : 'Let the arrow come between the jaws.';
      caption.textContent=done() ? 'Step away' : start ? 'Start winch' : 'Brake';
      button.disabled=lock>0;
      button.classList.toggle('off',button.disabled);
    }
    function act(a:string) {
      if (a==='leave') { host.close(); return; }
      if (a!=='brake' || lock>0) return;
      if (done()) { host.close(); return; }
      if (craneStop(g.state)!==BRAKE || run.order!==g.state.flag('haul_sent')) { host.close(); return; }
      if (run.phase==='ready') {
        run.start();
        g.sfx('lift_start'); lock=.42;
      } else {
        const result=run.brake();
        if (result==='caught') {
          const paid=sendLoad(g.state,run.order,true);
          if (!paid) { host.close(); return; }
          receipt='+'+paid.scrip+' scrip'+(paid.xp?' · +'+paid.xp+' XP':'')+(paid.kit?' · +1 repair kit':'')+'. Look for the cart by the north road.';
          g.sfx('lever');
        } else if (result==='split') {
          splitLoad(g.state,run.order);
          receipt='Take the offcuts at the striped post across the road. Dobbin can splice them.';
          g.sfx('crate_bump');
        }
        g.haptic?.(32); lock=.79;
      }
      draw();
    }
    const key=(e:KeyboardEvent)=>{
      if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !['KeyE','Space','Enter','NumpadEnter'].includes(inputCode(e))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat) act((e.target as HTMLElement)?.closest?.<HTMLElement>('[data-a]')?.dataset.a ?? 'brake');
    };
    return {
      render() {
        host.body.innerHTML=`<div class="berth-job">
          <header><div><small>${icon('gear',15)} Pallet Docks · Crane 02</small>
          <h2>Dobbin’s order</h2></div>
          <button type="button" class="pn-rb" data-a="leave" aria-label="Leave crane">${icon('close',18,2.4)}</button></header>
          <div class="bt-window"></div>
          <div class="bt-control bev">
            <div><small>${run.part}${run.helper?' · Egan assisting':''}</small><strong role="status"></strong><p></p></div>
            <button type="button" class="pn-btn pri" data-a="brake"><span></span>${g.input.isTouch?'':'<kbd>Space</kbd>'}</button>
          </div></div>`;
        root=host.body.querySelector('.berth-job')!;
        stage=root.querySelector('.bt-window')!;
        line=root.querySelector('strong')!;
        note=root.querySelector('p')!;
        button=root.querySelector('[data-a=brake]')!;
        caption=button.querySelector('span')!;
        // Catch the jaw on finger contact, even if the finger stays down
        // or drags off the button. Starting and leaving are regular taps.
        button.addEventListener('pointerdown',e=>{
          if (run.phase==='running' && e.button===0) {
            e.stopPropagation(); e.preventDefault();
            act('brake');
          }
        });
        window.addEventListener('keydown',key,true);
        rig.pose(run,0); draw(); resize();
        camera.startCine(shot,true);
      },
      update(dt) {
        if (camera.cine!==shot) { host.close(); return; }
        if (document.hidden) return;
        if (innerWidth!==w || innerHeight!==h) resize();
        const was=run.aligned, stopped=run.resting, busy=lock>0;
        lock=Math.max(0,lock-dt);
        run.advance(dt);
        if (!was && run.aligned) {
          g.sfx('quest_progress',{vol:.48});
          g.haptic?.(15);
        }
        if (!stopped && run.resting && run.phase==='caught') g.sfx('checkpoint');
        if (run.phase==='split' && run.resting && follow<1 && !gentle) {
          follow=Math.min(1,follow+dt*.93);
          frame();
        }
        if (was!==run.aligned || busy!==(lock>0)) draw();
        rig.pose(run,dt);
      },
      act,
      dispose(){
        window.removeEventListener('keydown',key,true);
        if (camera.cine===shot) camera.endCine();
        rig.close();
      }
    };
  },
};
