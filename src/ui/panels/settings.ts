import { autoTier, clearAutoTier } from '../../core/autotier';
import { FP_FOV } from '../../core/camera';
import { QUALITY } from '../../gfx/renderer';
import { setView } from '../../systems/view';
import { icon } from '../icons';
import { rangedFor } from '../layout';
import { bindThumbTrial } from '../touch-controls';
import { controlHelp } from '../control-help';
import '../control-help.css';
import { applyComfort, btn, cap, playTime, type PanelSpec } from './common';

const QN = ['auto', 'low', 'medium', 'high', 'ultra'];
const QL: Record<string, string> = { auto: 'Auto', low: 'Low', medium: 'Med', high: 'High', ultra: 'Ultra' };
const QD: Record<string, string> = {
  auto: '<b>Auto</b> picks Medium on phones and High on computers.',
  low: '<b>Low</b> for older phones: shorter view distance, lighter grass and shadows, no light shafts.',
  medium: '<b>Medium</b> is tuned for current phones: full effects at a lower resolution.',
  high: '<b>High</b> for laptops and desktops: sharper image, longer shadows, denser grass.',
  ultra: '<b>Ultra</b> for strong desktop graphics cards: the sharpest shadows and the densest grass.',
};

type Tab = 'controls' | 'camera' | 'aiming' | 'display' | 'sound' | 'comfort' | 'game';
/** Seven groups. The first is named for the hand in use (Touch or Keys): short enough for seven tabs under a thumb. */
const TABS: Array<{ id: Tab; label: string }> = [{ id: 'controls', label: 'Controls' }, { id: 'camera', label: 'Camera' }, { id: 'aiming', label: 'Aiming' }, { id: 'display', label: 'Display' }, { id: 'sound', label: 'Sound' }, { id: 'comfort', label: 'Comfort' }, { id: 'game', label: 'Game' }];
/** the eyes take this much of the stride when `bob` is unset (systems/view.ts FP_BOB) */
const BOB_DEFAULT = 0.6;

/**
 * Settings: seven groups, one per tab (a bar under the thumb on a phone, a rail in a window), each short
 * enough to need little or no scrolling. `open('menu', { tab })` lands on a group.
 */
export const settingsPanel: PanelSpec = {
  title: 'Settings', icon: 'gear', pause: true,
  make(host, arg) {
    const g = host.game, st = g.state, s = st.d.settings;
    const mix = s;
    let tab: Tab = TABS.some((t) => t.id === arg?.tab) ? arg.tab : 'controls';
    let fpsEl: HTMLElement | null = null, fpsT = 0;
    let townWhy: string | null = null;
    let gyroNote: string | null = null;
    const pct = (v: number) => Math.round(v * 100) + '%';
    const frameSummary = () => {
      const r = g.renderer;
      const target = r.autoRes ? ' · ' + r.pacing.rate + ' fps goal' : '';
      return Math.round(g.fps) + ' fps · ' + cap(r.quality.name) + ' · ' + pct(r.resScale) + ' scale' + target;
    };
    const vol = () => g.audio?.setVolumes?.({ master: (mix.master ?? 1) * 0.9, sfx: s.sfx, music: s.music, ambience: mix.ambience ?? 0.6, voice: mix.voice ?? 1 });
    const sliders: Record<string, { min: number; max: number; get: () => number; set: (v: number) => void; fmt: (v: number) => string }> = {
      master: { min: 0, max: 1, get: () => mix.master ?? 1, set: (v) => { mix.master = v; vol(); }, fmt: pct },
      music: { min: 0, max: 1, get: () => s.music, set: (v) => { s.music = v; vol(); }, fmt: pct },
      sfx: { min: 0, max: 1, get: () => s.sfx, set: (v) => { s.sfx = v; vol(); }, fmt: pct },
      ambience: { min: 0, max: 1, get: () => mix.ambience ?? 0.6, set: (v) => { mix.ambience = v; vol(); }, fmt: pct },
      voice: { min: 0, max: 1, get: () => mix.voice ?? 1, set: (v) => { mix.voice = v; vol(); }, fmt: pct },
      sens: { min: 0.4, max: 2, get: () => s.sens, set: (v) => { s.sens = v; }, fmt: (v) => v.toFixed(2) + '×' },
      shake: { min: 0, max: 1.5, get: () => s.shake, set: (v) => { s.shake = v; }, fmt: pct },
      flash: { min: 0, max: 1, get: () => s.flash ?? 1, set: (v) => { s.flash = v; }, fmt: pct },
      // first person: degrees on top of the default for the way the phone is held; each shows the field of view it gives
      fpFov: { min: -10, max: 15, get: () => s.fpFov ?? 0, set: (v) => { s.fpFov = Math.round(v); }, fmt: (v) => Math.round(FP_FOV.portrait + v) + '°' },
      fpFovWide: { min: -10, max: 15, get: () => s.fpFovWide ?? s.fpFov ?? 0, set: (v) => { s.fpFovWide = Math.round(v); }, fmt: (v) => Math.round(FP_FOV.landscape + v) + '°' },
      bob: { min: 0, max: 1, get: () => s.bob ?? BOB_DEFAULT, set: (v) => { s.bob = v; }, fmt: pct },
      // shooter stance (systems/shooter.ts): look speed while aimed; aim assist's slow-down and pull; gyroscope
      adsSens: { min: 0.3, max: 1.5, get: () => s.adsSens ?? 0.8, set: (v) => { s.adsSens = v; }, fmt: (v) => v.toFixed(2) + '×' },
      assistSlow: { min: 0, max: 1, get: () => s.assistSlow ?? 0.6, set: (v) => { s.assistSlow = v; }, fmt: pct },
      assistPull: { min: 0, max: 1, get: () => s.assistPull ?? 0.5, set: (v) => { s.assistPull = v; }, fmt: pct },
      gyroSens: { min: 0.3, max: 2.5, get: () => s.gyroSens ?? 1, set: (v) => { s.gyroSens = v; }, fmt: (v) => v.toFixed(2) + '×' },
    };
    const slider = (id: string, label: string, ic: string, sub = '') => {
      const d = sliders[id], f = (d.get() - d.min) / (d.max - d.min);
      return `<div class="pn-set"><label>${icon(ic, 16)}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label><div class="pn-slider" data-s="${id}" role="slider" aria-label="${label}"><div class="tr"><i style="width:${f * 100}%"></i><b style="left:${f * 100}%"></b></div></div><em>${d.fmt(d.get())}</em></div>`;
    };
    const toggle = (id: string, label: string, ic: string, on: boolean, sub = '') => `<div class="pn-set tg" data-a="toggle" data-v="${id}" role="switch" aria-checked="${on}"><label>${icon(ic, 18)}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span></label><div class="pn-switch${on ? ' on' : ''}"><i></i></div></div>`;
    const seg = (act: string, name: string, cur: string, opts: Array<[string, string]>) => `<div class="pn-seg" role="radiogroup" aria-label="${name}">${opts.map(([v, l]) => `<div class="${cur === v ? 'on' : ''}" data-a="${act}" data-v="${v}" role="radio" aria-checked="${cur === v}">${l}</div>`).join('')}</div>`;
    const group = (inner: string, pad = false) => `<div class="pn-group bev${pad ? ' pad' : ''}">${inner}</div>`;
    const sec = (t: string) => `<div class="pn-sec">${t}</div>`;
    const applyQuality = () => {
      const q = QUALITY[s.quality === 'auto' ? autoTier() : s.quality] ?? QUALITY.high;
      if (g.renderer.quality !== q) { g.renderer.setQuality(q); g.env.setShadowQuality?.(q.shadowSize, q.shadowDist); }
    };
    const pages: Record<Tab, () => string> = {
      controls: () => {
        const touch = g.hud.touchUi;
        let h = touch ? sec('Touch') + group(toggle('lefty', 'Left-handed controls', 'swap', s.lefty, 'Stick on the right, buttons on the left')
          + toggle('haptics', 'Vibration', 'blast', s.haptics, g.haptics.mode === 'none' ? 'This browser cannot vibrate, so this does nothing here' : 'A buzz on hits and button presses')) : '';
        if (touch) {
          const i = g.input;
          h += sec('Thumb controls <em>This device</em>') + group(
            `<div class="thumb-options${s.lefty ? ' lefty' : ''}">
              <div><b>Stick travel</b>${seg('travel', 'Stick travel', i.travel, [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']])}
                <div class="pn-note">Slide ${i.stickTravel} px for full speed. Return to your starting point to stop.</div></div>
              <div><b>Button drag</b>${seg('guard', 'Button drag', i.guard, [['quick', 'Quick'], ['normal', 'Normal'], ['steady', 'Steady']])}
                <div class="pn-note">Drag past ${i.buttonGuard} px on Attack, Fire or Aim to turn the camera.</div></div>
            </div>
            <div class="thumb-trial${s.lefty ? ' lefty' : ''}">
              <div data-trial="move"><b>Try moving</b><i><span></span></i></div>
              <div data-trial="turn"><b>Try turning</b><i><span>${icon('target', 20)}</span></i></div>
            </div>`, true);
        }
        // the shooter stance's two layouts (ui/layout.ts): the orbit layout is a phone's default
        const ranged = rangedFor(g.hud.layout.form, s.rangedLayout), orbit = ranged === 'orbit';
        h += sec('Ranged layout') + group(seg('rangedLayout', 'Ranged layout', ranged, [['orbit', 'Orbit'], ['classic', 'Classic']]), true)
          + `<div class="pn-note">${orbit ? (touch ? 'Skills surround Fire. Find Jump and magazine reloads in the wheel.' : 'Fire sits between your skills.') : (touch ? 'Aim beside Fire. Hold the skill button for more skills.' : 'Fire and Aim lead the hotbar.')}</div>`;
        return h + sec('How to play') + `<div class="pn-group bev pad pn-ctl">${controlHelp(g, orbit)}</div>`;
      },
      camera: () => {
        const travel = !s.autoFollow ? 'manual' : s.followRun ? 'follow' : 'steady';
        const detail = travel === 'steady' ? 'Keep your view on foot. Turn with your ride.'
          : travel === 'follow' ? 'Ease behind your run and turn with your ride.'
          : 'Steer the view yourself on foot and on rides.';
        return sec('View') + group(seg('view', 'View', s.view, [['third', 'Third person'], ['first', 'First person']]) + slider('sens', 'Look speed', 'target') + toggle('invertY', 'Invert vertical look', 'swap', s.invertY)
          + toggle('combatFollow', 'Frame melee fights', 'target', s.combatFollow ?? s.autoFollow, 'Turn toward your opponent when you stop looking around'), true)
          + sec('Travel camera') + group(seg('travelView', 'Travel camera', travel, [['steady', 'Steady'], ['follow', 'Follow'], ['manual', 'Manual']])
          + `<div class="pn-note">${detail}</div>`, true)
          + sec('First person') + group(slider('fpFov', 'Field of view', 'eye', 'Phone upright') + slider('fpFovWide', 'Field of view', 'eye', g.input.isTouch ? 'Phone on its side' : 'On this screen')
          + toggle('fpAssist', 'Tilt toward a close target', 'target', s.fpAssist === true, 'Melee: the view eases to the robot you have locked')
          + toggle('fpWideClose', 'Wider view beside big robots', 'eye', s.fpWideClose !== false, 'So an elite at arm\'s length still fits the screen'));
      },
      aiming: () => {
        const adsMode = s.adsMode ?? 'tap', assist = s.aimAssist !== false, touch = g.input.isTouch;
        return '<div class="pn-note top">Bows, crossbows and rifles aim through a crosshair.</div>'
          + sec('Aim button') + group(seg('adsMode', 'Aim button', adsMode, [['tap', touch ? 'Tap: stays aimed' : 'Click: stays aimed'], ['hold', 'Hold to aim']]) + slider('adsSens', 'Look speed when aimed', 'target'), true)
          + sec('Aim assist') + group(toggle('aimAssist', 'Aim assist', 'target', assist, 'Touch only. The view slows over a robot and, aimed, eases toward a weak point. It never snaps')
          + (assist ? slider('assistSlow', 'Slow-down', 'dash') + slider('assistPull', 'Pull to weak points', 'target') : ''))
          + sec('Gyroscope') + group(toggle('gyro', 'Gyro aiming', 'swap', s.gyro === true, gyroNote ?? 'Turn the phone to fine-tune your aim') + (s.gyro ? slider('gyroSens', 'Gyro speed', 'swap') : ''));
      },
      display: () => sec('Quality') + group(seg('quality', 'Quality', s.quality, QN.map((q) => [q, QL[q]] as [string, string]))
          + `<div class="pn-qd">${QD[s.quality] ?? ''}</div><div class="pn-note fps"><b class="fpsv">${frameSummary()}</b></div>`, true)
          + group(toggle('adaptive', 'Adaptive resolution', 'eye', s.adaptive !== false, 'Ease the graphics load in busy scenes. Turn off to keep the picture sharp at the cost of speed.'))
          + sec('On screen') + group(toggle('fps', 'Frame-rate counter', 'charge', s.fps !== false, 'Select the counter beside the minimap for details') + toggle('dmgNumbers', 'Damage numbers', 'exclaim', s.dmgNumbers, 'Numbers over robots as you hit them')),
      sound: () => sec('Volume') + group(slider('master', 'Everything', 'sound') + slider('music', 'Music', 'star') + slider('sfx', 'Effects', 'bolt', 'Weapons, robots, the menus') + slider('ambience', 'Ambience', 'cloud', 'Wind, rain, the town, machines') + slider('voice', 'Voices', 'chat', 'People talking')),
      comfort: () => {
        const os = matchMedia('(prefers-reduced-motion: reduce)').matches, less = os || s.reduceMotion === true, bobOn = s.headBob !== false && !os;
        return sec('Motion') + group(toggle('reduceMotion', 'Reduce motion', 'eye', less, os ? 'On: your device asks for it' : 'Menus and conversations cut in, and the screen does not shake')
          + (less ? '' : slider('shake', 'Screen shake', 'blast', 'Hits, slams and landings'))
          + toggle('headBob', 'Head bob', 'jump', bobOn, os ? 'Off: your device asks for reduced motion' : 'First person: the view rises and falls with your stride')
          + (bobOn ? slider('bob', 'Bob amount', 'jump') : ''))
          + sec('Light') + group(slider('flash', 'Flashes', 'bolt', 'How bright a blast or a heavy hit may light the screen'));
      },
      game: () => {
        const why = g.returnBlocked();
        townWhy = why;
        const uwhy = g.unstuckBlocked();
        return sec('Stuck or lost') + `<div class="pn-acts wide">${btn('Unstuck', 'unstuck', '', uwhy ? 'off' : '')}</div><div class="pn-note">${uwhy ?? 'Caught in the scenery? Puts you on open ground close by. Press it again to go back to the last safe place.'}</div>`
          + `<div class="pn-acts wide">${btn('Return to Brasswick', 'town', '', why ? 'off' : '')}</div><div class="pn-note">${why ?? 'Takes you back to the town square from anywhere.'}</div>`
          + sec('Save') + `<div class="pn-note top">Level ${st.d.level} · ${playTime(st.d.playTime)} played. Progress saves by itself on this device.</div><div class="pn-acts wide">${btn('Save now', 'save', '', '')}</div>`
          + sec('Start over') + `<div class="pn-acts wide">${btn('Reset progress', 'reset', '', 'danger')}</div><div class="pn-note">Erases your level, gear, quests and records on this device.</div>`
          + '<div class="pn-note c">CRATEFALL · The Proving Yard</div>';
      },
    };
    let touchHelp = g.hud.touchUi, form = g.hud.layout.form;
    const render = () => {
      touchHelp = g.hud.touchUi; form = g.hud.layout.form;
      host.setTabs(TABS.map((t) => t.id === 'controls' ? { ...t, label: g.hud.touchUi ? 'Touch' : 'Keys' } : t), tab);
      const top = host.body.scrollTop;
      host.body.innerHTML = `<div class="pn-setp" data-tab="${tab}">${pages[tab]()}</div>`;
      host.body.scrollTop = top;
      fpsEl = host.body.querySelector('.fpsv');
      if (tab === 'controls' && touchHelp) bindThumbTrial(host.body, g.input);
      // sliders are dragged directly
      host.body.querySelectorAll<HTMLElement>('.pn-slider').forEach((el) => {
        const d = sliders[el.dataset.s!], fill = el.querySelector('i') as HTMLElement, nub = el.querySelector('b') as HTMLElement, out = el.parentElement!.querySelector('em') as HTMLElement;
        const set = (e: PointerEvent) => {
          const r = el.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left - 11) / (r.width - 22)));
          const v = d.min + (d.max - d.min) * Math.round(f * 40) / 40;
          d.set(v); st.touch();
          const ff = (v - d.min) / (d.max - d.min) * 100;
          fill.style.width = ff + '%'; nub.style.left = ff + '%'; out.textContent = d.fmt(v);
        };
        el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer has */ } el.classList.add('drag'); set(e); });
        el.addEventListener('pointermove', (e) => { if (el.classList.contains('drag')) set(e); });
        const end = () => { if (el.classList.contains('drag')) { el.classList.remove('drag'); g.sfx('ui_click'); } };
        el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      });
    };
    return {
      render,
      update(dt) {
        // A first touch can also be a slider drag or tab press. Let that finish
        // before replacing its DOM with the new device's help.
        if ((touchHelp !== g.hud.touchUi || form !== g.hud.layout.form)
            && !host.body.closest('.pn')?.querySelector('.press, .drag')) render();
        fpsT -= dt;
        if (fpsT > 0) return;
        fpsT = 0.5;
        if (fpsEl) fpsEl.textContent = frameSummary();
        if (tab === 'game' && g.returnBlocked() !== townWhy) render();   // the cooldown counts down while the sheet is open
      },
      dispose() { st.save(); },
      act(a, v) {
        if (a === 'tab') { tab = v as Tab; host.body.scrollTop = 0; render(); }
        else if (a === 'view') { setView(g, v === 'first' ? 'first' : 'third'); g.sfx('ui_click'); render(); }
        else if (a === 'quality') { s.quality = v; if (v === 'auto') clearAutoTier(); st.touch(); g.sfx('ui_click'); applyQuality(); render(); }
        else if (a === 'toggle' && v === 'adaptive') {
          s.adaptive = s.adaptive === false;
          g.renderer.setAdaptive(s.adaptive);
          st.touch(); g.sfx('ui_click'); render();
        }
        else if (a === 'travel' || a === 'guard') {
          g.input.setTouchOption(a, v);
          g.sfx('ui_click'); g.hud.applyLayout(); render();
        }
        else if (a === 'rangedLayout') { s.rangedLayout = v === 'classic' ? 'classic' : 'orbit'; st.touch(); g.sfx('ui_click'); g.hud.applyLayout(); render(); }
        else if (a === 'adsMode') { s.adsMode = v === 'hold' ? 'hold' : 'tap'; st.touch(); g.sfx('ui_click'); render(); }
        else if (a === 'toggle' && v === 'reduceMotion') {
          // the device's own preference cannot be argued with from here
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) { g.sfx('ui_deny'); return; }
          s.reduceMotion = !s.reduceMotion; applyComfort(g); st.touch(); g.sfx('ui_click'); render();
        }
        else if (a === 'toggle' && v === 'fpWideClose') { s.fpWideClose = s.fpWideClose === false; st.touch(); g.sfx('ui_click'); render(); }
        else if (a === 'travelView') {
          // Existing saves had one preference. Freeze its old melee
          // value before the first change to movement follow.
          s.combatFollow ??= s.autoFollow;
          s.autoFollow = v !== 'manual';
          s.followRun = v === 'follow';
          st.touch(); g.sfx('ui_click'); render();
        }
        else if (a === 'toggle' && v === 'combatFollow') { s.combatFollow = !(s.combatFollow ?? s.autoFollow); st.touch(); g.sfx('ui_click'); render(); }
        else if (a === 'toggle' && v === 'aimAssist') { s.aimAssist = s.aimAssist === false; st.touch(); g.sfx('ui_click'); render(); }
        else if (a === 'toggle' && v === 'gyro') {
          g.sfx('ui_click');
          if (s.gyro) { s.gyro = false; st.touch(); render(); return; }
          // iOS asks for motion access, and only from a tap: this one
          void g.combat.shooter.gyro.request().then((ok) => {
            s.gyro = ok; st.touch();
            gyroNote = ok ? null : 'This device did not allow motion access, or has no gyroscope';
            render();
          });
        }
        else if (a === 'toggle') { (s as any)[v] = !(s as any)[v]; st.touch(); g.sfx('ui_click'); if (v === 'haptics' && s.haptics) { g.haptics.enabled = true; g.haptics.heavy(); } render(); }
        else if (a === 'save') { g.savePos(); g.sfx('ui_click'); g.hud.toast('Game saved', 'good'); }
        else if (a === 'unstuck') {
          if (g.unstuckBlocked()) { g.sfx('ui_deny'); return; }
          g.sfx('ui_click'); host.close(true); g.unstuck();
        }
        else if (a === 'town') {
          host.confirm('Return to Brasswick?<small>You will be taken to the town square. Anything you are in the middle of out there is abandoned.</small>', 'Return', 'Stay')
            .then((ok) => { if (ok && !g.returnBlocked()) { host.close(true); void g.returnToTown(); } });
        }
        else if (a === 'reset') {
          host.confirm('Reset all progress?<small>Your level, gear, quests and records on this device will be erased. This cannot be undone.</small>', 'Erase everything', 'Keep playing', true)
            .then((ok) => { if (ok) { st.reset(); location.reload(); } });
        }
      },
    };
  },
};
