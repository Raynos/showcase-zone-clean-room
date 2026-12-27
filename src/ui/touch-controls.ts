import { stickStrength, type Input } from '../core/input';

/** Steering starts outside the chosen guard disc. Consume only the disc, even
 * when the browser delivers a whole swipe in a single event. After
 * crossing, small reverse movements must work for fine aim. */
export function steerTouch(
  press: { sx: number; sy: number; lx: number; ly: number; aim: boolean },
  x: number, y: number, input: { dragLook(dx: number, dy: number): void }, guard = 8,
) {
  if (!press.aim) {
    const dx = x - press.sx, dy = y - press.sy, distance = Math.hypot(dx, dy);
    if (distance <= guard) return;
    press.lx = press.sx + dx * guard / distance;
    press.ly = press.sy + dy * guard / distance;
    press.aim = true;
  }
  if (x !== press.lx || y !== press.ly) input.dragLook(x - press.lx, y - press.ly);
  press.lx = x; press.ly = y;
}

/** Both thumbs can rehearse together. Share the live curves, but send
 * the deltas to the dials only, even on a hybrid with a mouse attached. */
export function bindThumbTrial(root: HTMLElement, input: Pick<Input, 'stickTravel' | 'buttonGuard'>) {
  for (const pad of root.querySelectorAll<HTMLElement>('[data-trial]')) {
    const move = pad.dataset.trial === 'move', nub = pad.querySelector('span')!;
    const label = pad.querySelector('b')!, idle = label.textContent;
    const press = { sx: 0, sy: 0, lx: 0, ly: 0, aim: false };
    let owner: number | null = null, x = 0, y = 0;
    const trial = { dragLook(dx: number, dy: number) { x += dx; y += dy; } };
    pad.addEventListener('pointerdown', e => {
      if (owner !== null || e.button !== 0) return;
      try { pad.setPointerCapture(e.pointerId); } catch { return; }
      owner = e.pointerId;
      press.sx = e.clientX; press.sy = e.clientY; press.aim = false;
      x = y = 0;
      pad.classList.add('drag');
      label.textContent = move ? '0%' : 'Steady';
    });
    pad.addEventListener('pointermove', e => {
      if (e.pointerId !== owner) return;
      let travel: number;
      if (move) {
        x = e.clientX - press.sx; y = e.clientY - press.sy;
        travel = stickStrength(Math.hypot(x, y), input.stickTravel);
        label.textContent = Math.round(travel * 100) + '%';
      } else {
        steerTouch(press, e.clientX, e.clientY, trial, input.buttonGuard);
        travel = Math.min(1, Math.hypot(x, y) / 32);
        if (press.aim) label.textContent = 'Turning';
      }
      const k = 19 * travel / (Math.hypot(x, y) || 1);
      nub.style.transform = `translate(${x * k}px,${y * k}px)`;
      pad.classList.toggle('lit', move ? travel >= 1 : press.aim);
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== owner) return;
      owner = null; pad.classList.remove('drag', 'lit');
      nub.style.transform = ''; label.textContent = idle;
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
    pad.addEventListener('lostpointercapture', end);
  }
}
