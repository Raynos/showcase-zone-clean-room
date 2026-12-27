import type { Game, System } from '../game';
import { el } from './hud';
import { keyFor } from './bindings';
import { inputCode, KEYMAP } from '../core/input';
import { icon } from './icons';
import { ZoneMap } from './map';
import './panels.css';
import { bagPanel } from './panels/bag';
import { berthPanel } from './panels/berth';
import { boardPanel, trophiesPanel } from './panels/board';
import { charPanel } from './panels/char';
import { applyComfort, medalRow, type ChoiceOpt, type Host, type PanelSpec, type View } from './panels/common';
import { talkPanel } from './panels/dialog';
import { mapPanel } from './panels/mapPanel';
import { questsPanel } from './panels/quests';
import { settingsPanel } from './panels/settings';
import { shopPanel, tinkerPanel } from './panels/shop';
import { showTitle } from './panels/title';

export type PanelId = 'bag' | 'char' | 'quests' | 'map' | 'tally' | 'menu' | 'talk' | 'shop' | 'tinker' | 'board' | 'trophies';

/** The six screens behind the menu glyph, in the order of the tray: id, icon, name, key. On a wide screen the head carries them as a switcher. */
const NAV: Array<[PanelId, string, string, string]> = [['bag', 'bag', 'Pack', keyFor('bag')], ['char', 'char', 'Character', keyFor('char')], ['quests', 'quests', 'Quests', keyFor('quests')], ['map', 'map', 'Map', keyFor('map')], ['tally', 'book', 'Tally Book', keyFor('tally')], ['menu', 'gear', 'Settings', '']];
// Paused panels bypass the input loop, but accept the same aliases.
const KEYS: Record<string, PanelId> = {};
for (const [code, action] of Object.entries(KEYMAP)) {
  const panel = NAV.find(([id]) => id === action && id !== 'menu');
  if (panel) KEYS[code] = panel[0];
}
/** An icon per tab id: the phone's tab bar sits under the thumb and reads by icon first. */
const TAB_IC: Record<string, string> = { items: 'bag', gear: 'sword', stats: 'char', perks: 'star', records: 'trophy', active: 'quests', avail: 'exclaim', done: 'check', weapons: 'sword', supplies: 'potion', sell: 'coin',
  bounties: 'board', hunts: 'target', wanted: 'skull', controls: 'pad', camera: 'eye', aiming: 'target', display: 'screen', sound: 'sound', comfort: 'shield', game: 'gear' };
const PHONE_SHEET = '(max-width: 699.98px) and (orientation: portrait)';

/**
 * Every menu in the game: one frame. A phone held upright gets a bottom sheet (drag its head down or
 * tap outside to close; tabs along the bottom, under the thumb); a phone on its side and a desktop get
 * a window (tabs as a rail on the left, the detail in a column on the right, the six menu screens as
 * a switcher in the head, with their keys on a desktop). docs/HUD.md, "Panels".
 */
export class Panels implements System, Host {
  current: string | null = null;
  onOpen: (id: string, arg?: any) => void = () => {};
  onClose: (id: string) => void = () => {};
  zoneMap: ZoneMap;
  private specs: Record<string, PanelSpec>;
  private root: HTMLElement; private scrim: HTMLElement; private sheet: HTMLElement;
  private headIcon: HTMLElement; private headTitle: HTMLElement; private headScrip: HTMLElement; private backBtn: HTMLElement; private navEl: HTMLElement;
  private tabsEl: HTMLElement;
  private pager: HTMLElement;
  private nextPageCheck = 0;
  body: HTMLElement; foot: HTMLElement;
  private modal: HTMLElement;
  private finishChoice?: (value: string) => void;
  private view: View | null = null;
  private arg: any = null;
  private stack: Array<{ id: string; arg: any }> = [];
  private raf = 0; private last = 0;
  private scripShown = -1; private pipT = 0;
  private down: { el: HTMLElement; x: number; y: number; id: number } | null = null;
  private pausedByMe = false;
  private titleOpen = false;
  private hideT = 0;

  constructor(public game: Game) {
    this.specs = { bag: bagPanel, berth: berthPanel, char: charPanel, quests: questsPanel, map: mapPanel, menu: settingsPanel, talk: talkPanel, shop: shopPanel, tinker: tinkerPanel, board: boardPanel, trophies: trophiesPanel };
    this.zoneMap = new ZoneMap(game);
    const ui = document.getElementById('ui')!;
    this.root = el('div', 'pn');
    this.root.innerHTML = `<div class="pn-scrim"></div>
      <div class="pn-sheet"><div class="pn-grab"><i></i></div>
        <div class="pn-head"><div class="pn-rb pn-back" data-a="back" aria-label="Back">${icon('dash', 18)}</div><div class="pn-hi"></div><div class="pn-ht"></div><div class="pn-nav"></div><div class="pn-hs"></div><kbd class="pn-kx">${keyFor('menu')}</kbd><div class="pn-rb pn-x" data-a="close" aria-label="Close">${icon('close', 20, 2.4)}</div></div>
        <div class="pn-tabs"></div><div class="pn-body"></div><div class="pn-foot"></div></div>
      <div class="pn-modal"></div>`;
    // sit under the banner and toast slots so purchase / quest toasts stay readable over an open sheet
    // (and over the frame-rate chip, which an open sheet may cover)
    ui.insertBefore(this.root, ui.querySelector(':scope > .s-banner'));
    const q = (s: string) => this.root.querySelector(s) as HTMLElement;
    this.scrim = q('.pn-scrim'); this.sheet = q('.pn-sheet'); this.headIcon = q('.pn-hi'); this.headTitle = q('.pn-ht'); this.headScrip = q('.pn-hs');
    this.backBtn = q('.pn-back'); this.navEl = q('.pn-nav'); this.tabsEl = q('.pn-tabs'); this.body = q('.pn-body'); this.foot = q('.pn-foot'); this.modal = q('.pn-modal');
    this.pager = el('div', 'pn-pager');
    this.pager.innerHTML = [-1, 1].map(n => `<button type="button" data-a="page" data-v="${n}" aria-label="Page ${n < 0 ? 'up' : 'down'}">${icon('chev', 22)}</button>`).join('');
    this.navEl.before(this.pager);
    this.pager.addEventListener('click', e => {
      // Pointer release is handled by bind(). Also accept keyboard activation.
      const button = (e.target as HTMLElement).closest('button');
      if (!e.detail && button && !button.disabled) this.page(+button.dataset.v!);
    });
    this.bind();
    applyComfort(game);
    // (a height kept in px means nothing after a turn of the phone or a resized window)
    window.addEventListener('resize', () => { this.sheetMin = 0; this.sheet.style.minHeight = ''; });
    game.hud.onMenu = (id) => this.toggle(id);
    game.hud.drawMini = this.zoneMap.drawMini;
    game.addSystem(this);
  }

  get isOpen() { return this.current !== null || this.titleOpen; }
  /** Standalone choices (such as a job board) can be visible without a sheet. */
  get modalOpen() { return this.modal.classList.contains('on'); }

  // ------------------------------------------------------------------ input plumbing
  private bind() {
    const r = this.root;
    // nothing inside a panel may reach the 3D view or the window-level look/stick handlers
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'click', 'contextmenu'] as const) {
      r.addEventListener(t, (e) => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }, { passive: t !== 'contextmenu' });
    }
    r.addEventListener('pointerdown', (e) => {
      const t = (e.target as HTMLElement).closest('[data-a]') as HTMLElement | null;
      this.down = t ? { el: t, x: e.clientX, y: e.clientY, id: e.pointerId } : null;
      if (t) t.classList.add('press');
    });
    const clear = () => { this.down?.el.classList.remove('press'); this.down = null; };
    r.addEventListener('pointermove', (e) => { const d = this.down; if (d && d.id === e.pointerId && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) clear(); });
    r.addEventListener('pointercancel', clear);
    r.addEventListener('pointerup', (e) => {
      const d = this.down;
      if (!d || d.id !== e.pointerId) return;
      clear();
      const t = (e.target as HTMLElement).closest('[data-a]');
      if (t !== d.el || d.el.classList.contains('off')) { if (t === d.el) this.game.sfx('ui_deny'); return; }
      this.fire(d.el);
    });
    // only a tap that both starts and ends on the scrim dismisses (a HUD button's mouse-up lands here too)
    let scrimDown = false;
    this.scrim.addEventListener('pointerdown', () => { scrimDown = true; });
    this.scrim.addEventListener('pointerup', () => { if (scrimDown && !this.sheet.classList.contains('dialog')) this.close(true); scrimDown = false; });
    this.bindSwipe();
    // Consume the paused panel's own key before Input sees it. Escape can
    // unpause inside this event, and must not reopen Settings on resume.
    window.addEventListener('keydown', (e) => {
      if (!this.current || !this.game.paused || this.modal.classList.contains('on')) return;
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      const code = inputCode(e);
      if ((code === 'PageUp' || code === 'PageDown') && this.pageable && !this.titleOpen) {
        e.preventDefault(); e.stopImmediatePropagation();
        this.page(code === 'PageUp' ? -1 : 1);
        return;
      }
      if (code !== 'Escape' && (this.titleOpen || !Object.hasOwn(KEYS, code))) return;
      const target = e.target as HTMLElement | null;
      if (code !== 'Escape' && (target?.isContentEditable || target?.matches?.('input,textarea,select'))) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (code === 'Escape') this.close(); else this.toggle(KEYS[code]);
    }, true);
  }
  /** The phone sheet follows a finger dragged down from its head and closes past a third of a thumb's travel, or on a flick. */
  private bindSwipe() {
    const sheet = this.sheet, mq = matchMedia(PHONE_SHEET);
    let d: { id: number; y: number; t: number; dy: number } | null = null;
    const down = (e: PointerEvent) => {
      if (!mq.matches || sheet.classList.contains('dialog') || (e.target as HTMLElement).closest('[data-a]')) return;
      d = { id: e.pointerId, y: e.clientY, t: performance.now(), dy: 0 };
    };
    for (const sel of ['.pn-grab', '.pn-head']) (this.root.querySelector(sel) as HTMLElement).addEventListener('pointerdown', down);
    this.root.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      d.dy = Math.max(0, e.clientY - d.y);
      if (d.dy > 4) { sheet.style.transition = 'none'; sheet.style.transform = `translateY(${d.dy}px)`; }
    });
    const up = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return;
      const go = e.type === 'pointerup' && (d.dy > 96 || (d.dy > 28 && d.dy / Math.max(1, performance.now() - d.t) > 0.45));
      d = null;
      sheet.style.transition = '';
      if (go) { this.close(true); requestAnimationFrame(() => { sheet.style.transform = ''; }); } else sheet.style.transform = '';
    };
    this.root.addEventListener('pointerup', up); this.root.addEventListener('pointercancel', up);
  }
  private fire(t: HTMLElement) {
    const a = t.dataset.a!, v = t.dataset.v ?? '';
    if (a === 'page') { this.page(+v); return; }
    if (a === 'close') { this.close(true); return; }
    if (a === 'nav') { if (v !== this.current) this.open(v); return; }
    if (a === 'back') { this.back(); return; }
    if (a === 'tab') { this.game.sfx('ui_tab'); this.view?.act?.('tab', v, t); return; }
    this.view?.act?.(a, v, t);
  }

  private get pageable() {
    return this.current === 'char' || this.current === 'board' || this.current === 'shop' || this.current === 'tinker';
  }
  private page(dir: number) {
    if (!this.pageable || this.modalOpen) return;
    // Overlap a line and any sticky filter so every entry gets a full view.
    const overlap = this.body.querySelector('.gear-racks')?.clientHeight ?? 0;
    const step = Math.max(48, this.body.clientHeight - Math.max(58, overlap + 20));
    const still = this.game.state.d.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.body.scrollBy({ top: dir * step, behavior: still ? 'auto' : 'smooth' });
    this.nextPageCheck = 0;
  }
  private syncPages(now: number) {
    if (now < this.nextPageCheck || !this.pageable) return;
    this.nextPageCheck = now + 120;
    const height = this.body.clientHeight, max = this.body.scrollHeight - height;
    // Reconstruct the same available width on either side of a resize.
    // The header gap varies by panel and orientation.
    const used = this.pager.offsetWidth;
    const width = this.headTitle.clientWidth + (used ? used + parseFloat(getComputedStyle(this.pager.parentElement!).columnGap) : 0);
    const label = (this.headTitle.firstElementChild as HTMLElement)?.offsetWidth ?? 0;
    const show = max > 2 && width >= label + 112;
    this.pager.classList.toggle('on', show);
    if (!show) return;
    const y = this.body.scrollTop;
    this.pager.firstElementChild!.toggleAttribute('disabled', y <= 1);
    this.pager.lastElementChild!.toggleAttribute('disabled', y >= max - 1);
    const read = Math.max(0, Math.min(100, Math.round(100 * y / max))) + '%';
    if (this.pager.style.getPropertyValue('--read') !== read) this.pager.style.setProperty('--read', read);
  }

  /** Polled from the game loop (not while paused; see the keydown fallback). */
  update(_dt: number) {
    const inp = this.game.input;
    if (this.titleOpen || this.modalOpen) return;
    if (inp.consume('menu') && !this.game.hooks.dismissInspect?.()) {
      if (this.current) this.close();
      else if (!this.game.hud.chatApi?.dismiss()) this.open('menu');
    }
    for (const b of ['bag', 'quests', 'map', 'char', 'tally'] as const) if (inp.consume(b)) this.toggle(b);
    this.pipT -= _dt;
    if (this.pipT <= 0) {
      this.pipT = 0.5;
      const g = this.game, mb = g.hud.menuBtns;
      mb.quests?.classList.toggle('alert', g.quests.active().some((q) => g.quests.status(q.id) === 'ready'));
      // perk points waiting to be spent: a count on Character and on the menu glyph, until they are spent
      g.hud.menuBadge('char', g.state.perksFree);
    }
  }
  private tick = (now: number) => {
    this.raf = 0;
    if (!this.current && !this.titleOpen) return;
    // a frame's timestamp can predate the open that set `last`, so the first step may come out negative
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.view?.update?.(dt);
    this.syncPages(now);
    if (this.spec?.scrip) {
      const s = this.game.state.d.scrip;
      if (s !== this.scripShown) { this.scripShown = s; this.headScrip.innerHTML = `${icon('coin', 15)}<span>${s.toLocaleString('en-US')}</span>`; }
    }
    // The sheet is as tall as what it holds, and while it stays open it only grows: a shorter section, or the next
    // menu screen from the strip, leaves the top edge (and the strip on it) where the thumb last found it.
    if (this.current && this.spec?.cls !== 'dialog') {
      const h = this.sheet.offsetHeight;
      if (h > this.sheetMin + 0.5) {
        this.sheetMin = h;
        // WebKit can report a new size before the home-indicator inset
        // settles. Let the final safe bounds win over that earlier height.
        this.sheet.style.minHeight = `min(${h}px, 100% - var(--sat) - var(--sab) - 12px)`;
      }
    }
    this.raf = requestAnimationFrame(this.tick);
  };
  private sheetMin = 0;
  private get spec(): PanelSpec | null { return this.current ? this.specs[this.current] : null; }

  // ------------------------------------------------------------------ open / close
  toggle(id: string) { if (this.current === id) this.close(true); else this.open(id); }
  open(id: string, arg?: any, push = false) {
    const spec = this.specs[id];
    // Escape and the other shortcuts are still consumed during recovery.
    // Opening a paused sheet here would freeze respawn underneath DOWN.
    if (!spec || this.game.player?.dead || this.titleOpen && id !== 'menu') return;
    const g = this.game;
    g.hooks.dismissInspect?.();
    const was = this.current;
    if (was && push) this.stack.push({ id: was, arg: this.view?.resumeArgs?.() ?? this.arg });
    else if (!push) this.stack.length = 0;
    this.teardown();
    if (!was) { g.sfx('ui_open'); } else g.sfx('ui_tab');
    clearTimeout(this.hideT);
    this.current = id; this.arg = arg;
    g.input.uiCapture = true; g.input.exitPointerLock();
    for (const b of ['attack', 'jump', 'dodge', 'skill1', 'skill2', 'sprint'] as const) g.input.release(b);
    // (the height the sheet has reached is kept from one menu screen to the next, and dropped for anything else)
    const isMenu = (x: string | null) => !!x && NAV.some((n) => n[0] === x);
    const phone = !matchMedia('(min-width: 700px), (orientation: landscape)').matches;   // the bottom sheet, which carries the strip
    if (!(was === id || (phone && isMenu(was) && isMenu(id)))) { this.sheetMin = 0; this.sheet.style.minHeight = ''; }
    this.sheet.className = 'pn-sheet ' + (spec.cls ?? '');
    this.nextPageCheck = 0;
    this.pager.classList.remove('on');
    this.root.classList.toggle('dlg', spec.cls === 'dialog');
    this.setTitle(spec.title, spec.icon);
    this.tabsEl.innerHTML = ''; this.tabsEl.classList.remove('on');
    this.foot.innerHTML = ''; this.foot.classList.remove('on');
    this.body.innerHTML = ''; this.body.scrollTop = 0;
    this.showScrip(!!spec.scrip); this.scripShown = -1;
    this.backBtn.classList.toggle('on', this.stack.length > 0);
    // the six menu screens switch among themselves from the head (a window only: the phone sheet has the tray for it)
    const menu = !this.stack.length && NAV.some((n) => n[0] === id);
    this.navEl.innerHTML = menu ? NAV.map(([nid, ic, name, key]) =>
      `<div class="pn-nb${nid === id ? ' on' : ''}" data-a="nav" data-v="${nid}" aria-label="${name}" title="${name}${key ? ' (' + key + ')' : ''}">${icon(ic, 18)}${key ? '<kbd>'+key+'</kbd>' : ''}</div>`
    ).join('') : '';
    this.sheet.style.transform = ''; this.sheet.style.transition = '';
    if (spec.pause && !g.paused) { g.paused = true; this.pausedByMe = true; }
    this.root.classList.add('show');
    this.view = spec.make(this, arg);
    this.view.render();
    // next frame so the slide-up transition runs
    requestAnimationFrame(() => { this.root.classList.add('on'); });
    for (const k in g.hud.menuBtns) g.hud.menuBtns[k].classList.toggle('on', k === id);
    this.last = performance.now();
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
    this.onOpen(id, arg);
  }
  private teardown() {
    if (!this.current) return;
    const id = this.current;
    this.view?.dispose?.();
    this.view = null;
    if (this.pausedByMe) { this.game.paused = false; this.pausedByMe = false; }
    this.current = null;
    this.onClose(id);
  }
  /** Close the open panel. If it was opened on top of another (shop from a conversation) return there unless `all`. */
  close(all = false) {
    // World choices such as a job board can be open without a parent sheet.
    if (all) this.finishChoice?.('');
    if (!this.current) return;
    if (!all && this.stack.length) { this.back(); return; }
    this.stack.length = 0;
    this.teardown();
    const g = this.game;
    g.sfx('ui_close');
    if (!this.titleOpen) g.input.uiCapture = false;
    this.root.classList.remove('on');
    for (const k in g.hud.menuBtns) g.hud.menuBtns[k].classList.remove('on');
    this.hideT = window.setTimeout(() => { if (!this.current) { if (!this.titleOpen && !this.modal.classList.contains('on')) this.root.classList.remove('show'); this.body.innerHTML = ''; } }, 260);
  }
  back() {
    const prev = this.stack.pop();
    if (!prev) { this.close(true); return; }
    const rest = this.stack.slice();
    this.open(prev.id, prev.arg);
    this.stack = rest;
    this.backBtn.classList.toggle('on', this.stack.length > 0);
  }

  // ------------------------------------------------------------------ host services for panel views
  setTitle(title: string, ic?: string) {
    const label = document.createElement('span');
    label.textContent = title;
    this.headTitle.replaceChildren(label);
    if (ic) this.headIcon.innerHTML = icon(ic, 20);
  }
  showScrip(on: boolean) { this.headScrip.classList.toggle('on', on); }
  setTabs(tabs: Array<{ id: string; label: string; pip?: boolean; ic?: string }>, active: string) {
    this.tabsEl.classList.toggle('on', tabs.length > 0);
    const html = tabs.map((t) => `<div class="pn-tab${t.id === active ? ' on' : ''}" data-a="tab" data-v="${t.id}" role="tab" aria-selected="${t.id === active}">${icon(t.ic ?? TAB_IC[t.id] ?? 'more', 18)}<span>${t.label}</span>${t.pip ? '<i></i>' : ''}</div>`).join('');
    if (this.tabsEl.innerHTML !== html) this.tabsEl.innerHTML = html;
  }
  setFoot(html: string) { this.foot.classList.toggle('on', !!html); if (this.foot.innerHTML !== html) this.foot.innerHTML = html; }

  /**
   * A question over whatever is open. The yes is the sheet's one accent when it commits to something (red when it
   * destroys); `tone: 'quiet'` is for a sheet that only informs or closes, which has no accent at all.
   */
  confirm(text: string, yes = 'Confirm', no = 'Cancel', tone: boolean | 'danger' | 'quiet' = false): Promise<boolean> {
    const cls = tone === 'quiet' ? 'ghost' : tone ? 'danger' : 'pri';
    return this.ask(`<div class="pn-mcard${tone === 'quiet' ? ' quiet' : ''}"><div class="pn-mtext">${text}</div><div class="pn-mrow">${no ? `<div class="pn-btn ghost" data-m="0">${no}</div>` : ''}<div class="pn-btn ${cls}" data-m="1">${yes}</div></div></div>`).then((v) => v === '1');
  }
  /** Ready rows own their action. A stray release or the Close button
   * cannot pay the last row the player happened to touch. */
  pickRow(body: string) {
    return this.ask(`<div class="pn-mcard quiet"><div class="pn-mtext">${body}</div><div class="pn-mrow"><div class="pn-btn ghost" data-m="1">Close</div></div></div>`)
      .then(v => v && v !== '1' ? v : null);
  }
  /**
   * A short choice: a heading, one line, and a button for each answer, stacked. One answer may be the accent (`pri`);
   * what it means sits above the buttons (the day's rule as a named chip with its one line, par times as a medal row,
   * the best so far). Putting it off is a bare word under the buttons, never a slab. Resolves to the id, or null.
   */
  choose(head: string, line: string, list: ChoiceOpt[], cancel = 'Not now'): Promise<string | null> {
    const p = list.find((c) => c.pri);
    let info = '';
    if (p && (p.chip || p.pars || p.best)) {
      info = '<div class="pn-cinfo">';
      if (p.chip) info += `<div class="rule"><div><em>${icon(p.chip.ic ?? 'moon', 12, 2.4)}${p.chip.name}</em>${p.chip.label ? `<i>${p.chip.label}</i>` : ''}</div><span>${p.chip.text}</span></div>`;
      if (p.pars) info += medalRow(p.pars);
      if (p.best) info += `<div class="best">${p.best}</div>`;
      info += '</div>';
    }
    const row = (c: ChoiceOpt) => `<div class="pn-btn pn-opt ${c.pri ? 'pri' : 'ghost'}" data-m="${c.id}"><b>${c.title}</b>${c.sub ? `<small>${c.sub}</small>` : ''}</div>`;
    return this.ask(`<div class="pn-mcard ch"><div class="pn-mtext">${head}<small>${line}</small></div>${info}<div class="pn-opts">${list.map(row).join('')}</div><div class="pn-later" data-m="">${cancel}</div></div>`, p?.id ?? '')
      .then((v) => v || null);
  }
  /** The modal sheet: resolves to the `data-m` of the button tapped ('' for Escape; Enter takes `enter`). */
  private ask(html: string, enter = '1'): Promise<string> {
    if (this.game.player?.dead || this.finishChoice) return Promise.resolve('');
    this.game.hooks.dismissInspect?.();
    return new Promise((res) => {
      const m = this.modal, input = this.game.input;
      const capture = !input.uiCapture;
      if (capture) {
        input.uiCapture = true;
        input.exitPointerLock();
      }
      m.innerHTML = html;
      m.classList.add('on');
      this.root.classList.add('show');
      const done = (v: string) => {
        this.finishChoice = undefined;
        m.classList.remove('on');
        m.onpointerdown = m.onpointermove = m.onpointercancel = m.onpointerup = null;
        window.removeEventListener('keydown', key, true);
        if (!this.isOpen) {
          this.root.classList.remove('show');
          if (capture) input.uiCapture = false;
        }
        this.game.sfx(v && v !== '0' ? 'ui_click' : 'ui_close');
        res(v === '0' ? '' : v);
      };
      const key = (e: KeyboardEvent) => {
        const code = inputCode(e);
        if (e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return;
        const action = code === 'Escape' || code === 'Enter' || code === 'NumpadEnter';
        if (!action && !KEYMAP[code]) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (action && !e.repeat) done(code === 'Escape' ? '' : enter);
      };
      this.finishChoice = done;
      window.addEventListener('keydown', key, true);
      // As on a sheet, a choice needs a press and release on the same
      // control. Touch may retain the original target even during a scroll.
      let press: { row: HTMLElement; id: number; x: number; y: number } | undefined;
      const row = (e: PointerEvent) => (e.target as Element).closest<HTMLElement>('[data-m]');
      const moved = (e: PointerEvent) => press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12;
      m.onpointerdown = e => {
        // A mouse released outside the sheet may start a fresh press here.
        if (press?.id === e.pointerId) press = undefined;
        if (e.button > 0) return;
        const button = row(e);
        if (button && !press) press = { row: button, id: e.pointerId, x: e.clientX, y: e.clientY };
      };
      m.onpointermove = e => { if (press?.id === e.pointerId && moved(e)) press = undefined; };
      m.onpointercancel = e => { if (press?.id === e.pointerId) press = undefined; };
      m.onpointerup = e => {
        if (!press || press.id !== e.pointerId) return;
        const button = press.row, accept = !moved(e) && button === row(e);
        press = undefined;
        if (accept) done(button.dataset.m ?? '');
      };
    });
  }
  notice(text: string, sub = ''): Promise<void> { return this.confirm(text + (sub ? `<small>${sub}</small>` : ''), 'OK', '', 'quiet').then(() => {}); }

  // ------------------------------------------------------------------ shortcuts
  talk(npcId: string) { this.open('talk', { npc: npcId }); }
  shop() { this.open('shop'); }
  tinker() { this.open('tinker'); }
  board() { this.open('board'); }
  trophies() { this.open('trophies'); }
  /** Title screen over the live scene. Resolves when the player starts. */
  title(): Promise<void> {
    const g = this.game;
    this.close(true);
    this.titleOpen = true;
    g.paused = true; g.hideHud = true; g.input.uiCapture = true;
    this.root.classList.add('show');
    return showTitle(this, this.root).then(() => {
      this.titleOpen = false;
      g.paused = false; g.hideHud = false;
      if (!this.current) { g.input.uiCapture = false; this.root.classList.remove('show'); }
    });
  }
}
