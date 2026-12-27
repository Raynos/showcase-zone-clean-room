import { Vector3 } from 'three';
import type { CineShot } from '../../core/camera';
import { inputCode } from '../../core/input';
import { LoadTest, type Bench } from '../../systems/load-test';
import { SPAN_HAUL } from '../../systems/span-haul';
import { icon } from '../icons';
import { calm, type Host, type View } from './common';

type Control = 'winch' | 'wedge';

/** A close inspection pushed over the conversation. Ines still owns the
 * shot, so its clock and framing resume as soon as the workbench closes. */
export function workshop(host: Host, bench: Bench): View {
  const g = host.game, camera = g.cameraRig, speaker = camera.cine;
  const eye = new Vector3(), aim = new Vector3();
  const shot: CineShot = { pos: () => eye, look: () => aim, letterbox: false };
  const test = new LoadTest();
  const haul = g.state.flag(SPAN_HAUL);
  let award = 0, warning = '', warnT = 0, paid = false, cue = '';
  let root: HTMLElement, stage: HTMLElement, words: HTMLElement, pay: HTMLElement;
  let forks: HTMLElement, fill: HTMLElement[], scales: HTMLElement[];
  let inputs: Record<Control, HTMLInputElement>;
  let labels: Record<Control, HTMLElement>;
  let width = 0, height = 0;
  let dirty = false;

  function frame() {
    const box = stage.getBoundingClientRect(), full = root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = innerWidth; height = innerHeight;
    const x = (box.left + box.width / 2 - full.left) / full.width - .5;
    const y = (box.top + box.height / 2 - full.top) / full.height - .5;
    const a = full.width / full.height, depth = 2.13;
    const half = Math.max(1.13 * full.height / box.width, .84 * full.height / box.height);
    const dx = -2 * half * x * a, dy = 2 * half * y;
    const at = bench.centre;
    eye.set(at.x + dx, at.y + 1.02 + dy * .25, at.z + depth);
    aim.set(at.x + dx, at.y + .65 + dy, at.z);
    shot.fov = Math.atan2(half, eye.distanceTo(aim)) * 360 / Math.PI;
  }

  function say() {
    if (test.phase === 'held' && haul === 2) return 'A tonne on one wedge. That’s what held when you hauled our tools up the span.';
    if (test.phase === 'held' && haul === 1) return 'The wedge holds. Your tools are safe on the first cleat. One more pull for the crew.';
    if (test.phase === 'held') return 'The wedge holds the whole tonne. That’s how you relieve a machine. Take the weight first.';
    if (test.phase === 'pull') return 'Watch the deck as the forks come out.';
    if (warning) return warning;
    if (test.winch < 1) return test.observed
      ? 'The chain’s helping. Lower the crate all the way.'
      : haul === 2 ? 'The crew got their tools. Lower the crate and watch what the forks were carrying.'
      : 'Lower the crate onto the span. Watch the needle on the left.';
    if (test.wedge === 1) return 'Zero on the forks. Pull them clear and see if the deck holds.';
    if (test.wedge > 0) return 'Push the wedge home. You want that needle right down to zero.';
    return 'A tonne on those forks. Slide Hob’s wedge under the brass shoe.';
  }

  function refresh() {
    dirty = false;
    const pose = test.pose, locked = test.phase !== 'free', done = test.phase === 'held';
    bench.show(pose);
    const line = say();
    if (cue !== line) {
      words.textContent = cue = line;
      root.classList.toggle('warning', !!warning && !done);
    }
    const kg = [pose.chainKg, pose.forkKg, pose.wedgeKg];
    kg.forEach((v,i) => {
      if (scales[i].textContent !== String(v)) {
        scales[i].textContent = String(v);
        fill[i].style.width = v / 10 + '%';
      }
    });
    inputs.winch.disabled = locked;
    inputs.wedge.disabled = locked || !test.observed;
    labels.winch.textContent = test.winch === 1 ? 'Raise crate' : 'Lower crate';
    labels.wedge.textContent = test.wedge === 1 ? 'Free wedge' : 'Seat wedge';
    root.classList.toggle('ready', test.observed);
    root.classList.toggle('held', done);
    forks.classList.toggle('pri', test.winch === 1 && test.wedge === 1);
    if (done) pay.textContent = 'Span holding' + (award ? ' · +' + award + ' XP' : '');
  }

  function warn(text: string) {
    warning = text; warnT = 3; dirty = true;
    g.sfx('ui_error', { vol: .52 });
  }
  function move(c: Control, next: number) {
    if (!test.set(c, next)) {
      if (!test.observed && c === 'wedge') warn('First lower the crate. See how much weight the forks take.');
      return;
    }
    warning = ''; dirty = true;
    const value = next > .97 ? 1 : next < .03 ? 0 : next;
    inputs[c].value = String(Math.round(value * 100));
    if (value === 1 || value === 0) g.sfx(c === 'winch' ? 'lift_start' : 'lever', { vol: .43 });
  }
  function act(a: string) {
    if (a === 'leave') { host.back(); return; }
    dirty = true;
    if (a === 'winch' || a === 'wedge') move(a, inputs[a].valueAsNumber >= 100 ? 0 : 1);
    if (a !== 'pull') return;
    const result = test.pull();
    if (result === 'lower') warn('Lower the crate until the chain carries nothing.');
    if (result === 'catch') {
      warning = 'The catch saved it. Drive the wedge all the way in before you pull.';
      warnT = 3; g.sfx('crate_bump'); g.haptic?.(23);
    }
    if (result === 'pull') { warning = ''; g.sfx('lever'); }
  }
  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const code = inputCode(e);
    const action = code === 'Digit1' ? 'winch' : code === 'Digit2' ? 'wedge' : code === 'Digit3' ? 'pull'
      : code === 'Space' || code === 'Enter' || code === 'NumpadEnter' || code === 'KeyE'
        ? (e.target as HTMLElement)?.closest?.<HTMLElement>('[data-a]')?.dataset.a ??
          (test.phase === 'held' ? 'leave' : test.winch < 1 ? 'winch' : test.wedge < 1 ? 'wedge' : 'pull')
        : '';
    if (!action) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) act(action);
  };
  const range = (c: Control, n: number, label: string) =>
    `<div class="sl-row ${c}"><button type="button" data-a="${c}"><kbd>${n}</kbd><span></span></button>
       <input type="range" aria-label="${label}" min="0" max="100" value="0"></div>`;
  return {
    render() {
      host.body.innerHTML = `<div class="span-lab">
        <header><div><small>${icon('hammer',15)} Ines’s workshop</small><h2>Under Load</h2></div>
          <button type="button" class="pn-rb" data-a="leave" aria-label="Return to Ines">${icon('close',19,2.5)}</button>
          <p aria-live="polite"></p></header>
        <div class="sl-stage" aria-hidden="true"></div>
        <div class="sl-panel bev">
          <div class="sl-readout">${['Chain','Forks','Wedge'].map(name =>
            `<div><small>${name}</small><strong></strong> kg<i><b></b></i></div>`).join('')}</div>
          <div class="sl-adjust">${range('winch',1,'Crate winch')}${range('wedge',2,'Hob’s wedge')}
            <button type="button" class="pn-btn" data-a="pull">Pull the forks out<kbd>3</kbd></button></div>
          <div class="sl-result"><strong role="status"></strong>
            <button type="button" class="pn-btn pri" data-a="leave">Back to Ines<kbd>Enter</kbd></button></div>
        </div></div>`;
      root = host.body.querySelector('.span-lab')!;
      stage = root.querySelector('.sl-stage')!;
      words = root.querySelector('p')!;
      pay = root.querySelector('.sl-result strong')!;
      forks = root.querySelector('[data-a="pull"]')!;
      scales = Array.from(root.querySelectorAll('.sl-readout strong'));
      fill = Array.from(root.querySelectorAll('.sl-readout b'));
      inputs = { winch: root.querySelector('.winch input')!, wedge: root.querySelector('.wedge input')! };
      labels = { winch: root.querySelector('.winch span')!, wedge: root.querySelector('.wedge span')! };
      for (const c of ['winch','wedge'] as const) {
        inputs[c].addEventListener('input', () => move(c, inputs[c].valueAsNumber / 100));
      }
      window.addEventListener('keydown', key, true);
      frame();
      // Reuse the running conversation clock. Restarting it on return
      // would also restart the speaker's turn toward the player.
      camera.cine = shot;
      refresh();
    },
    act,
    update(dt) {
      if (camera.cine !== shot) { host.back(); return; }
      if (document.hidden) return;
      if (width !== innerWidth || height !== innerHeight) frame();
      if (warnT > 0 && (warnT -= dt) <= 0) { warning = ''; dirty = true; }
      const seen = test.observed, wedged = test.wedge === 1;
      const before = test.phase, winch = test.winch, wedge = test.wedge;
      test.advance(calm() ? 1 : Math.min(dt,.05));
      if (!dirty && before === test.phase && (before === 'held' ||
          before === 'free' && winch === test.winch && wedge === test.wedge)) return;
      if (!seen && test.observed) { g.sfx('crate_bump'); g.haptic?.(14); }
      if (!wedged && test.wedge === 1) { g.sfx('hit_wood'); g.haptic?.(12); }
      if (test.phase === 'held' && !paid) {
        paid = true;
        award = test.signOff(g.state);
        g.sfx('quest_progress'); g.haptic?.(16);
      }
      refresh();
    },
    dispose() {
      window.removeEventListener('keydown', key, true);
      if (camera.cine === shot) camera.cine = speaker;
      bench.close();
    },
  };
}
