import { loadstats, type Group } from '../core/loadstats';
import { LoadingCadence } from '../core/cadence';
import './loading.css';

/** Loading screen: named stages, zone lore and tips, and a crate stacker to play with. */

const LORE: Array<[string, string]> = [
  ['Zone lore', 'Brasswick was built to test the robots the yard makes. Then the robots started testing Brasswick.'],
  ['Zone lore', 'The clock over Brasswick stopped at twelve past four. Odell swears the freight arrived on time.'],
  ['Zone lore', 'Each band past the blast wall is harder than the last: Crate Fields, Pallet Docks, Plumb Heights, the Slagworks, Rivet Row and Arc Field.'],
  ['Zone lore', 'Brass cogs stamped with the yard crest are hidden on rooftops, under decks and off the beaten track.'],
  ['Zone lore', 'When Storm Hour comes, Ines needs four beacons lit before the yard goes dark.'],
  ['Zone lore', 'Biscuit the horse knows the way home, even when you do not.'],
  ['Tip', 'Roll through a hit, not away from it. The dodge makes you untouchable for a moment.'],
  ['Tip', 'Elites wear a gold ring on the map. They hit harder and drop logic cores.'],
  ['Tip', 'Pim\'s forge tiers sharpen every weapon you own at once.'],
  ['Tip', 'A third skill slot opens at level 6, and Overdrive at level 10.'],
  ['Tip', 'Hold to draw the bow. With a rifle, aim and stand still to steady the shot.'],
  ['Tip', 'The contract board by the plaza pays for robots you were going to scrap anyway.'],
  ['Tip', 'Choose Track in the Quest Log to pin a job to the screen.'],
];
const STAGES: Array<{ id: string; name: string; groups: Group[] }> = [
  { id: 'engine', name: 'Engine', groups: ['engine'] },
  { id: 'models', name: 'Cast and robots', groups: ['models'] },
  { id: 'surfaces', name: 'Painted surfaces', groups: ['surfaces', 'foliage'] },
  { id: 'build', name: 'Building the zone', groups: [] },
];
const CHECK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';

const NAMES = ['Brasswick', 'Rook', 'Titan', 'Slagworks', 'Rivet Row', 'Pallet Docks', 'Crate Fields', 'Plumb Heights', 'Arc Field'];
/** the boot's labels are shouted; say them in sentence case, keeping place names capitalised */
const sentence = (s: string) => NAMES.reduce((t, n) => t.replace(new RegExp(n, 'gi'), n), s.charAt(0) + s.slice(1).toLowerCase());

/** Cast lettering shared with the title. Both screens exist during the dissolve,
 * so each needs its own paint and glyph IDs. */
export function foundryType(prefix: 'bt' | 'tt'): string {
  return `
  <svg class="${prefix}-word" viewBox="0 0 755 113" role="img" aria-label="Cratefall">
    <title>CRATEFALL</title>
    <defs>
      <linearGradient id="${prefix}-cast" x2="0" y2="1">
        <stop stop-color="#fff8d8"/><stop offset=".44" stop-color="#ffeac1"/>
        <stop offset=".57" stop-color="#ecd098"/><stop offset="1" stop-color="#d6a665"/>
      </linearGradient>
      <g id="${prefix}-type" fill-rule="evenodd">
        <path d="M80 5V39H74C70 21 62 13 49 13C32 13 26 31 26 55S33 96 51 96C64 96 73 87 77 74L84 77C80 95 67 106 46 106C19 106 3 86 3 55C3 26 19 4 47 4Q61 4 70 10L75 5Z"/>
        <path d="M90 6H133C155 6 168 15 168 33Q168 52 146 57Q156 60 161 73L169 91Q172 98 178 98V104H148L133 67Q130 60 123 60V91Q123 97 134 98V104H90V98Q101 97 101 91V19Q101 13 90 12ZM123 15V52H129Q145 52 145 33Q145 15 129 15Z"/>
        <path id="${prefix}-a" transform="translate(5)" d="M181 104V98Q188 97 191 88L220 5H233L261 90Q263 97 271 98V104H227V98Q240 97 237 89L232 74H207L202 89Q200 97 212 98V104ZM210 65H229L220 34Z"/>
        <path transform="translate(10)" d="M250 6H330L332 36H326Q321 15 306 15H301V90Q301 97 310 98V104H270V98Q279 97 279 90V15H274Q259 15 254 36H248Z"/>
        <path transform="translate(10)" d="M339 6H412L414 34H408Q403 15 388 15H372V49H381Q391 49 393 36H399V71H393Q391 58 381 58H372V91Q372 95 377 95H389Q405 95 411 72H417L414 104H339V98Q350 97 350 91V19Q350 13 339 12Z"/>
        <path transform="translate(10)" d="M424 6H497L499 35H493Q488 15 473 15H457V51H466Q476 51 478 38H484V73H478Q476 60 466 60H457V91Q457 97 470 98V104H424V98Q435 97 435 91V19Q435 13 424 12Z"/>
        <use href="#${prefix}-a" x="308"/>
        <path id="${prefix}-l" transform="translate(20)" d="M572 6H618V12Q605 13 605 19V90Q605 95 611 95H620Q637 95 643 70H649L646 104H572V98Q583 97 583 91V19Q583 13 572 12Z"/>
        <use href="#${prefix}-l" x="82"/>
      </g>
    </defs>
    <use href="#${prefix}-type" y="4" fill="#6a4026" stroke="#25190f" stroke-width="4"/>
    <use href="#${prefix}-type" y="2" fill="#93613a" stroke="#93613a" stroke-width="2"/>
    <use href="#${prefix}-type" fill="url(#${prefix}-cast)" stroke="#fff0bd" stroke-width="1"/>
  </svg>`;
}

export interface Loading { cadence: LoadingCadence; done(): Promise<void>; fail(msg: string): void }

export function mountLoading(root: HTMLElement): Loading {
  root.className = 'ld';
  root.innerHTML = `<div class="ld-top">${foundryType('bt')}<div class="ld-sub">Highland Foundry</div></div>
    <div class="ld-toy"><div class="ld-score"></div><canvas></canvas></div>
    <div class="ld-lore"><small></small><p></p><div class="ld-dots">${LORE.map(() => '<i></i>').join('')}</div></div>
    <div class="ld-prog"><div class="ld-head"><b class="ld-pct">0%</b><span class="ld-now"></span></div><div class="pn-bar"><i></i></div>
      <div class="ld-stages">${STAGES.map((s) => `<div class="ld-st" data-s="${s.id}"><i class="ld-ic"></i><b>${s.name}</b><span></span><div class="pn-bar"><i></i></div></div>`).join('')}</div>
      <div class="ld-foot"></div></div>`;
  const q = <T extends HTMLElement>(s: string) => root.querySelector(s) as T;
  loadstats.engine();

  // ---- lore and tips: rotate, tap to advance
  let li = Math.floor(Math.random() * LORE.length), loreT = 0;
  const lore = q('.ld-lore'), loreK = lore.querySelector('small')!, loreP = lore.querySelector('p')!, dots = [...lore.querySelectorAll('.ld-dots i')];
  const showLore = () => {
    const [k, t] = LORE[li];
    loreK.textContent = k; loreK.className = k === 'Tip' ? 'tip' : '';
    loreP.textContent = t;
    lore.classList.remove('in'); void lore.offsetWidth; lore.classList.add('in');
    dots.forEach((d, i) => d.classList.toggle('on', i === li));
  };
  lore.addEventListener('pointerup', () => { li = (li + 1) % LORE.length; loreT = 0; showLore(); });
  showLore();

  // ---- progress
  const pct = q('.ld-pct'), now = q('.ld-now'), bar = q('.ld-prog > .pn-bar i'), foot = q('.ld-foot');
  const rows = Object.fromEntries(STAGES.map((s) => [s.id, root.querySelector(`[data-s="${s.id}"]`) as HTMLElement]));
  let shown = 0, target = 0;
  const paint = () => {
    let dlLoaded = 0, dlTotal = 0, files = 0, filesDone = 0, cached = 0, failed = 0;
    for (const s of STAGES) {
      const row = rows[s.id], span = row.querySelector('span')!, fill = row.querySelector('.pn-bar i') as HTMLElement;
      let f: number, text: string, done: boolean;
      if (s.id === 'build') {
        f = loadstats.build; done = loadstats.ready;
        text = done ? 'Ready' : `${Math.round(f * 100)}%`;
      } else {
        const t = s.groups.map((gp) => loadstats.sum(gp)).reduce((a, b) => ({ files: a.files + b.files, done: a.done + b.done, loaded: a.loaded + b.loaded, total: a.total + b.total, known: a.known && b.known, cached: a.cached + b.cached, failed: a.failed + b.failed }));
        dlLoaded += t.loaded; dlTotal += t.total; files += t.files; filesDone += t.done; cached += t.cached; failed += t.failed;
        done = t.files > 0 && t.done === t.files && !t.failed;
        f = t.files ? (t.known && t.total ? t.loaded / t.total : t.done / t.files) : 0;
        text = t.failed ? 'Unavailable' : !t.files ? 'Waiting' : done ? 'Ready' : `${Math.round(100 * f)}%`;
      }
      if (span.textContent !== text) span.textContent = text;
      fill.style.transform = `scaleX(${Math.min(1, f)})`;
      row.classList.toggle('done', done);
      row.classList.toggle('busy', !done && f > 0 && f < 1);
      const ic = row.querySelector('.ld-ic')!;
      if (done && !ic.innerHTML) ic.innerHTML = CHECK; else if (!done && ic.innerHTML) ic.innerHTML = '';
    }
    const dl = files ? (dlTotal ? dlLoaded / dlTotal : filesDone / files) : 0;
    target = loadstats.ready ? 1 : Math.min(0.99, 0.3 * dl + 0.7 * loadstats.build);
    now.textContent = loadstats.ready ? 'Ready' : sentence(loadstats.label);
    foot.textContent = failed ? 'Some resources are unavailable. Check your connection.' : loadstats.offline === 'ready' ? 'Ready for offline play' : cached && cached === files ? 'Loading from this device' : '';
  };
  const unsub = loadstats.subscribe(paint);
  paint();

  // ---- crate stacker
  const toy = new Stacker(q<HTMLCanvasElement>('.ld-toy canvas'), q('.ld-score'));
  q('.ld-toy').addEventListener('pointerdown', (e) => { e.preventDefault(); toy.drop(); });

  const cadence = new LoadingCadence();
  let raf = 0, last = performance.now(), alive = true;
  const frame = (t: number) => {
    if (!alive) return;
    if (!document.hidden) cadence.frame(t);
    const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t;
    shown = target === 1 ? 1 : shown + (target - shown) * Math.min(1, dt * 6);
    bar.style.transform = `scaleX(${shown})`;
    const label = Math.round(shown * 100) + '%';
    if (pct.textContent !== label) pct.textContent = label;
    loreT += dt;
    if (loreT > 7) { loreT = 0; li = (li + 1) % LORE.length; showLore(); }
    toy.step(dt);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    cadence,
    done() {
      paint(); target = 1;
      return new Promise((res) => {
        setTimeout(() => {
          root.classList.add('out');
          setTimeout(() => { alive = false; cancelAnimationFrame(raf); unsub(); root.remove(); res(); }, 200);
        }, 350);
      });
    },
    fail(msg: string) { unsub(); now.textContent = 'Could not start: ' + msg; root.classList.add('failed'); },
  };
}

/** Drop crates from a swinging hook onto a stack. Overhang more than half a crate and it topples. */
class Stacker {
  private ctx: CanvasRenderingContext2D;
  private w = 0; private h = 0; private dpr = 1;
  private stack: number[] = [];
  private t = 0; private hookX = 0;
  private fall: { x: number; y: number; vy: number; tilt: number } | null = null;
  private tumble: { x: number; y: number; vy: number; r: number; vr: number } | null = null;
  private cam = 0; private best = 0; private msg = '';
  private readonly W = 62; private readonly H = 46;
  private readonly release = 50;
  private readonly tap = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window ? 'Tap' : 'Click';
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private tilt = 0;
  constructor(private cv: HTMLCanvasElement, private score: HTMLElement) {
    this.ctx = cv.getContext('2d')!;
    try { this.best = +(localStorage.getItem('cf.stack.best') ?? 0) || 0; } catch { /* private mode */ }
    this.hud();
    this.step(0);
  }
  private fit() {
    // Use centred coordinates in the drawing so a turn of the phone
    // moves the hoist, falling case and its target together.
    const w = this.cv.clientWidth, h = this.cv.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (!w || !h || (this.cv.width === Math.round(w * d) && this.cv.height === Math.round(h * d) && this.w)) return;
    const scale = Math.min(1.5, w / 305, h / 176);
    this.w = w / scale; this.h = h / scale; this.dpr = d * scale;
    this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d);
    this.cam = this.scroll(this.stack.length);
  }
  private hud() {
    const n = this.stack.length;
    const hint = this.msg ? 'Try again' : `${this.tap} to drop a crate`;
    this.score.innerHTML = `<b>${this.msg || `Stack ${n}`}</b><small>${this.best ? `Best ${this.best} · ` : ''}${hint}</small>`;
  }
  private topY(i: number) { return this.h - 20 - (i + 1) * this.H; }
  private scroll(n: number) { return Math.max(0, n * this.H + 146 - this.h); }
  private supported(x: number) {
    const n = this.stack.length;
    return n ? Math.abs(x - this.stack[n - 1]) < this.W * .5 : Math.abs(x) < 70 - this.W * .25;
  }
  drop() {
    if (this.fall || this.tumble || this.w === 0) return;
    this.fall = { x: this.hookX, y: this.release - this.cam, vy: 0, tilt: this.tilt };
    this.msg = ''; this.hud();
  }
  step(dt: number) {
    this.fit();
    if (!this.w) return;
    const n = this.stack.length, speed = 1.3 + Math.min(2.2, n * 0.16);
    this.t += dt * speed;
    this.hookX = Math.sin(this.t) * (this.w / 2 - this.W * 0.7);
    this.tilt = this.still.matches || document.documentElement.dataset.motion === 'reduced' ? 0 : -.09 * Math.sin(this.t);
    // keep the top of the stack in view
    const want = this.scroll(n);
    this.cam += (want - this.cam) * Math.min(1, dt * 4);
    const f = this.fall;
    if (f) {
      f.vy += 1500 * dt; f.y += f.vy * dt;
      const land = this.topY(n);
      if (f.y >= land) {
        if (this.supported(f.x)) {
          this.stack.push(f.x); this.fall = null;
          // Leave headroom for the next case even if it drops immediately.
          this.cam = Math.max(this.cam, this.release + this.H + 4 - land);
          if (this.stack.length > this.best) { this.best = this.stack.length; try { localStorage.setItem('cf.stack.best', String(this.best)); } catch { /* ignore */ } }
          this.hud();
        } else {
          const below = n ? this.stack[n - 1] : 0;
          this.tumble = { x: f.x, y: land, vy: -120, r: 0, vr: (f.x > below ? 1 : -1) * 5 };
          this.fall = null;
          this.msg = `Toppled at ${n}`; this.hud();
        }
      }
    }
    const tb = this.tumble;
    if (tb) {
      tb.vy += 1500 * dt; tb.y += tb.vy * dt; tb.x += tb.vr * 30 * dt; tb.r += tb.vr * dt;
      if (tb.y + this.cam > this.h + 80) { this.tumble = null; this.stack = []; this.cam = 0; this.hud(); }
    }
    this.draw();
  }
  /** Unload the manifest backwards. Only case 412 has a crooked stamp. */
  private crate(x: number, y: number, r = 0, index = this.stack.length) {
    const c = this.ctx;
    c.save(); c.translate(x, y + this.H / 2); c.rotate(r);
    c.fillStyle = '#231917'; c.fillRect(-31, -23, 62, 46);
    c.fillStyle = '#b15b28'; c.fillRect(-29, -21, 58, 42);
    c.fillStyle = '#f5aa4a'; c.fillRect(-29, -21, 58, 38);
    c.fillStyle = '#ffdf8f'; c.fillRect(-29, -21, 58, 3);
    for (const top of [-14, -4, 6]) {
      c.fillStyle = '#984419'; c.fillRect(-27, top, 54, 9);
      c.fillStyle = '#df8133'; c.fillRect(-27, top + 1, 54, 7);
      c.fillStyle = '#ffb351'; c.fillRect(-27, top + 1, 54, 1);
    }
    for (const side of [-1, 1]) {
      const sx = side * 21;
      c.fillStyle = '#70311e'; c.fillRect(sx - 4, -22, 8, 43);
      c.fillStyle = '#ce3925'; c.fillRect(sx - 3, -20, 6, 38);
      c.fillStyle = '#ff9a54'; c.fillRect(sx - 3, -20, 1, 38);
      for (const sy of [-18, 17]) {
        c.fillStyle = '#79431f'; c.fillRect(sx - 5, sy - 3, 10, 7);
        c.fillStyle = '#ffd483'; c.fillRect(sx - 5, sy - 3, 10, 5);
        c.fillStyle = '#593825'; c.fillRect(sx - 1, sy - 2, 2, 2);
      }
    }
    if (index === 0) c.rotate(-.07);
    c.fillStyle = '#20333a'; c.fillRect(-14, -9, 28, 17);
    c.font = 'bold 13px Georgia,serif'; c.fillStyle = '#ffe4ad'; c.textAlign = 'center';
    c.fillText(String(412 - index % 412), 0, 4);
    c.restore();
  }
  private draw() {
    const c = this.ctx, d = this.dpr, w = this.w, h = this.h;
    c.setTransform(d, 0, 0, d, this.cv.width / 2, 0);
    c.clearRect(-w / 2, 0, w, h);
    c.save(); c.translate(0, this.cam);
    const py = h - 20;
    // Brass-edged landing bed and striped buffer.
    c.fillStyle = '#0e1922'; c.fillRect(-70, py, 140, 20);
    c.fillStyle = '#657075'; c.fillRect(-70, py + 2, 140, 3);
    c.fillStyle = '#ffe1a2'; c.fillRect(-70, py, 140, 2);
    c.fillStyle = '#dda24f';
    for (let i = -60; i <= 60; i += 15) {
      c.beginPath(); c.moveTo(i, py + 7); c.lineTo(i + 7, py + 7);
      c.lineTo(i, py + 16); c.lineTo(i - 7, py + 16); c.fill();
    }
    this.stack.forEach((x, i) => {
      if (this.topY(i) + this.cam < h) this.crate(x, this.topY(i), 0, i);
    });
    if (this.fall) this.crate(this.fall.x, this.fall.y, this.fall.tilt * Math.max(0, 1 - this.fall.vy / 200));
    if (this.tumble) this.crate(this.tumble.x, this.tumble.y, this.tumble.r);
    c.restore();

    // The trolley stays on the rail while its two slings take the load.
    c.save(); c.translate(this.hookX, 0);
    c.fillStyle = '#0e1922'; c.fillRect(-17, 0, 34, 9);
    c.fillStyle = '#d29a57'; c.fillRect(-13, 0, 26, 5);
    const loaded = !this.fall && !this.tumble;
    if (loaded) {
      // A plumb line lands on the next supporting surface, even high up
      // a stack. The gold registration mark is the moment to let go.
      const level = this.topY(this.stack.length - 1) + this.cam;
      const aligned = this.supported(this.hookX);
      c.fillStyle = aligned ? '#ffe1a4' : '#e7efe78c';
      for (let y = level - 12; y > this.release + this.H + 4; y -= 8) c.fillRect(-.75, y, 1.5, 3);
      if (aligned) {
        c.beginPath(); c.moveTo(-5, level - 8); c.lineTo(0, level - 2); c.lineTo(5, level - 8); c.fill();
      }
    }
    c.beginPath();
    for (const side of [-1, 1]) {
      c.moveTo(side * 5, 6); c.lineTo(side * 3, 26);
      if (loaded) c.lineTo(side * 21 + this.tilt * this.H / 2, this.release + this.tilt * side * 21);
    }
    c.lineWidth = 3.5; c.strokeStyle = '#172631'; c.stroke();
    c.lineWidth = 1.3; c.strokeStyle = '#f6d797'; c.stroke();
    c.beginPath(); c.arc(0, 26, 6, 0, Math.PI * 2);
    c.fillStyle = '#d59142'; c.fill(); c.strokeStyle = '#332420'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#503f30'; c.fillRect(-2, 24, 4, 4);
    if (loaded) this.crate(0, this.release, this.tilt);
    c.restore();
  }
}
