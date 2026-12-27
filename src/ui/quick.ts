import { icon } from './icons';
import { wheelChoice, wheelLayout, type WheelInsets } from './quick-layout';

/**
 * The quick wheel (docs/HUD.md): the things a player does less than once a minute, behind one
 * chip. It opens as a fan on the inward side of the chip, under the thumb that is holding it:
 * slide to an item and let go, or let go first and tap one. A tap anywhere else closes it. Items
 * can open a second fan in place (emotes).
 */
export interface QuickItem {
  id: string; icon: string; label: string;
  /** printed on the item (kits left) */
  count?: number;
  /** cannot be used now: drawn dim, refuses with a shake */
  off?: boolean;
  /** return items to stay open with them as a second fan */
  run: () => QuickItem[] | void;
}

export class QuickWheel {
  readonly root: HTMLElement;
  private name: HTMLElement;
  private items: QuickItem[] = []; private els: HTMLElement[] = [];
  private dir = -1; private hot = -1; private top = 0; private ring = false;
  private points: { x: number; y: number }[] = [];
  private start = { x: 0, y: 0 };
  private denied = 0;
  isOpen = false;
  /** a sound and a tick for the HUD to play: 'open', 'close', 'hot', 'pick', 'deny' */
  onFx: (kind: string) => void = () => {};

  constructor(parent: HTMLElement, private safe: WheelInsets) {
    this.root = document.createElement('div');
    this.root.className = 'qw';
    this.root.inert = true;
    this.root.innerHTML = '<i class="qw-arc"></i><b class="qw-name"></b>';
    this.name = this.root.querySelector('.qw-name')!;
    // tap mode: an item picks, anywhere else closes
    this.root.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      const b = (e.target as Element).closest('.qw-i') as HTMLElement | null;
      if (b) this.pick(this.els.indexOf(b)); else this.close();
    });
    for (const k of ['pointerup', 'pointermove', 'touchstart', 'touchmove'] as const) this.root.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
    parent.appendChild(this.root);
  }

  /** Open at a point; `dir` is -1 when the fan opens leftward (the chip is on the right edge), 1 rightward. */
  open(cx: number, cy: number, dir: number, items: QuickItem[], top = 0) {
    this.start.x = cx; this.start.y = cy;
    this.dir = dir; this.top = top;
    this.fill(items);
    if (!this.isOpen) { this.isOpen = true; this.onFx('open'); }
    this.root.inert = false;
    this.root.classList.add('on');
  }
  private fill(items: QuickItem[]) {
    this.items = items; this.hot = -1;
    for (const e of this.els) e.remove();
    this.els = [];
    const st = this.root.style;
    const p = wheelLayout(items.length, this.start.x, this.start.y, this.dir, this.top, innerWidth, innerHeight, this.safe);
    this.ring = p.ring; this.points = p.points;
    st.setProperty('--qx', p.cx + 'px'); st.setProperty('--qy', p.cy + 'px'); st.setProperty('--qr', p.radius + 'px');
    st.setProperty('--ql', p.label + 'px');
    this.root.dataset.dir = p.ring ? 'ring' : this.dir < 0 ? 'l' : 'r';
    items.forEach((it, i) => {
      const { x, y, side } = p.points[i];
      const b = document.createElement('button');
      b.className = 'qw-i' + (it.off ? ' off' : '');
      b.dataset.side = side < 0 ? 'l' : side > 0 ? 'r' : 'c';
      b.innerHTML = `<span>${icon(it.icon, 22, 2.1)}</span>${it.count !== undefined ? `<b>${it.count}</b>` : ''}<small>${it.label}</small>`;
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.transitionDelay = i * 14 + 'ms';
      this.root.appendChild(b); this.els.push(b);
    });
    this.name.textContent = '';
    // let the first frame lay them at the centre, then fan them out
    this.root.classList.remove('fan'); void this.root.offsetWidth; this.root.classList.add('fan');
  }
  /** The finger that opened the wheel moved (held mode): light the item it points at. */
  move(x: number, y: number) {
    if (!this.isOpen) return;
    const hot = wheelChoice(this.points, this.ring, this.start, x, y);
    if (hot === this.hot) return;
    this.hot = hot;
    this.els.forEach((e, i) => e.classList.toggle('hot', i === hot));
    this.name.textContent = hot >= 0 ? this.items[hot].label : '';
    if (hot >= 0) this.onFx('hot');
  }
  /** The finger that opened the wheel lifted: pick what it points at, or stay open for a tap. */
  endHold(e: PointerEvent) {
    if (e.type !== 'pointerup') { this.close(); return; }
    this.move(e.clientX, e.clientY);
    this.release();
  }
  release() {
    if (!this.isOpen || this.hot < 0) return;
    const off = this.items[this.hot]?.off;
    this.pick(this.hot);
    // an item that cannot be used refuses, and the wheel does not hang open over the fight
    if (off) this.denied = window.setTimeout(() => this.close(), 240);
  }
  private pick(i: number) {
    const it = this.items[i], e = this.els[i];
    if (!it) return;
    if (it.off) { e.classList.remove('deny'); void e.offsetWidth; e.classList.add('deny'); this.onFx('deny'); return; }
    this.onFx('pick');
    const next = it.run();
    if (next && next.length) this.fill(next); else this.close();
  }
  close() {
    if (!this.isOpen) return;
    clearTimeout(this.denied);
    this.isOpen = false; this.hot = -1;
    // Yield input immediately, including during the closing animation.
    // An invisible wheel choice could otherwise steal a kit or dodge tap.
    this.root.inert = true;
    this.root.classList.remove('on', 'fan');
    this.onFx('close');
  }
}
