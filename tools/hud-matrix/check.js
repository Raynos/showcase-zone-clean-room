// In-page helpers for tools/hud-matrix.sh, injected after tools/golden/lib.js and states.js.
//   HM.size(w, h, safe, opts)  fake the safe-area insets ("t,r,b,l"), set touch or mouse, re-lay
//                              the HUD, run a few frames, freeze; HM.status turns 'ready'
//   HM.check()                 the overlap, clipping, safe-area, clear-centre, touch-size and
//                              action-budget check (docs/HUD.md), as JSON
(() => {
  const H = window.__golden;
  const HM = (window.HM = {
    status: 'idle',
    size(w, h, safe, o = {}) {
      HM.status = 'running';
      // another agent's half-saved file raises Vite's error overlay over a page that is running fine
      for (const e of document.querySelectorAll('vite-error-overlay')) e.remove();
      const g = window.game, root = document.documentElement.style;
      const s = String(safe || '0,0,0,0').split(',');
      ['--sat', '--sar', '--sab', '--sal'].forEach((k, i) => root.setProperty(k, (+s[i] || 0) + 'px'));
      g.input.isTouch = !o.mouse;
      g.state.d.settings.lefty = !!o.lefty;
      g.hud.setMirror(!!o.lefty);
      g.resize(); g.hud.applyLayout(true);
      // a state that shows something a re-layout puts away (the tray, the wheel) opens it again
      if (window.HM_AFTER) window.HM_AFTER(o);
      H.thaw();
      let n = 0;
      const tick = () => {
        if (++n < 8) { requestAnimationFrame(tick); return; }
        H.freeze();
        for (const e of document.querySelectorAll('vite-error-overlay')) e.remove();
        for (const a of document.getAnimations?.() ?? []) { try { a.pause(); } catch (e) { /* ignore */ } }
        HM.status = 'ready';
      };
      requestAnimationFrame(tick);
      return 'sizing';
    },
    /**
     * Is this control the thing under its own centre? An invisible layer over it (a closed sheet whose
     * body still takes input, a veil that never left) passes every other check and eats every tap. The
     * answer is what `document.elementFromPoint` says, which is what a finger or a mouse gets. Returns
     * the name of what is in the way, or '' when the control is on top (or under `menu`, an open menu
     * that is allowed to lie over it).
     */
    under(e, menu) {
      const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return '';
      // (scrolled out of a list of its own: a scroll brings it back, so it is not covered)
      for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
        if (!/auto|scroll/.test(getComputedStyle(p).overflowY)) continue;
        const b = p.getBoundingClientRect();
        if (y < b.top || y > b.bottom || x < b.left || x > b.right) return '';
      }
      const hit = document.elementFromPoint(x, y);
      if (hit && (hit === e || e.contains(hit) || (menu && hit.closest(menu)))) return '';
      if (!hit) return 'nothing';
      return (hit.id ? '#' + hit.id : '') + (typeof hit.className === 'string' && hit.className ? '.' + hit.className.trim().split(/\s+/).slice(0, 2).join('.') : '') || hit.tagName.toLowerCase();
    },
    /**
     * Every visible HUD box: each slot's content, each action button, the stick's rest ring, the
     * frame-rate digits. Then: pairs that overlap, boxes off screen, boxes in the unsafe bands
     * (notch, home indicator), boxes in the clear centre of a landscape or desktop screen (30 to
     * 70% of the width, 22 to 75% of the height), touch targets under 44 pt (40 for the edge chips
     * and the bare glyphs, which carry a wider hit area), buttons closer than 8 pt, and a
     * thumb over its budget (7 regular actions including the prompt, plus one fixed repair kit).
     */
    check() {
      const W = innerWidth, Hh = innerHeight, hud = window.game.hud, S = hud.safe, form = hud.layout.form;
      const vis = (e) => {
        for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
          const cs = getComputedStyle(x);
          if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
        }
        return true;
      };
      const units = [];
      const add = (name, e, group) => {
        if (!e || !vis(e)) return;
        const r = e.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        units.push({ name, group: group || name, x: r.left, y: r.top, w: r.width, h: r.height, round: /^btn:|^stick$/.test(name) });
      };
      for (const [id, s] of Object.entries(hud.slots)) {
        // the open tray is a menu over the HUD for a moment, not part of its layout
        // (a slot that flows under another, the feed under the quest line, is measured as itself)
        for (const c of s.children) if (!c.classList.contains('tray') && !c.classList.contains('slot')) add(id, c);
      }
      add('buffs', document.querySelector('.s-status .buffs'), 'status');
      add('streak', document.querySelector('.s-status .streak.on'), 'status');
      add('clock', document.querySelector('.s-mini .clock'), 'mini');
      // what other systems draw over the HUD: the tuning offer (a chip, or the open choice) and the waypoint
      // (the crate's channel bar is mounted in the timer slot, so it is measured with the slots)
      const offer = document.querySelector('.gr-tune.on');
      add(offer && offer.classList.contains('open') ? 'offer-open' : 'offer', offer && offer.firstElementChild);
      // (the waypoint on its target is in the world; only its edge arrow is the HUD's to place)
      add('waypoint', document.querySelector('.gmark.on.edge i'));
      for (const b of document.querySelectorAll('.abtn')) {
        const id = b.dataset.act;
        add('btn:' + id, b, b.classList.contains('in-bar') ? 'bar' : 'btn:' + id);
      }
      if (hud.game.input.isTouch) add('stick', document.querySelector('.stick.rest'));
      const box = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      // round buttons and the stick ring are circles: they overlap only when a real edge crosses (by more than 1.5 px)
      const pen = (c, b) => {
        const r = c.w / 2, cx = c.x + r, cy = c.y + c.h / 2;
        if (b.round) return r + b.w / 2 - Math.hypot(cx - b.x - b.w / 2, cy - b.y - b.h / 2);
        const nx = Math.max(b.x, Math.min(cx, b.x + b.w)), ny = Math.max(b.y, Math.min(cy, b.y + b.h));
        return r - Math.hypot(cx - nx, cy - ny);
      };
      const ov = (a, b) => {
        const area = box(a, b);
        if (!area || !(a.round || b.round)) return area;
        return pen(a.round ? a : b, a.round ? b : a) > 1.5 ? area : 0;
      };
      const issues = [];
      // A full-width invisible chip can collapse its answer to a single word
      // per line without moving the outer slot (Titan's Grip and Jack).
      for (const row of document.querySelectorAll('.bossbar.on .tm, .tframe.on .tm')) {
        if (!vis(row)) continue;
        for (const e of row.querySelectorAll('.mc, .ma')) {
          const r = e.getBoundingClientRect();
          if (!vis(e) || r.width < 2 || e.scrollWidth > e.clientWidth + 1)
            issues.push({ kind: 'cut', what: 'Mechanic: ' + e.textContent, at: [r.x, r.y, r.width, r.height].map(Math.round) });
        }
      }
      // the stick's rest ring is a faint hint the thumb lands anywhere near; only buttons on it matter
      const soft = new Set(['stick:log', 'log:stick', 'stick:tip', 'tip:stick']);
      for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) {
        const a = units[i], b = units[j];
        if (a.group === b.group) continue;
        if (soft.has(a.name + ':' + b.name)) continue;
        const area = ov(a, b);
        if (area > 6) {
          const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
          issues.push({ kind: 'overlap', what: a.name + ' × ' + b.name, px: Math.round(area), at: [x, y, Math.min(a.x + a.w, b.x + b.w) - x, Math.min(a.y + a.h, b.y + b.h) - y].map(Math.round) });
        }
      }
      const exempt = new Set(['xp']);
      for (const u of units) {
        if (u.x < -1 || u.y < -1 || u.x + u.w > W + 1 || u.y + u.h > Hh + 1) issues.push({ kind: 'clipped', what: u.name, at: [u.x, u.y, u.w, u.h].map(Math.round) });
        else if (!exempt.has(u.name) && (u.x < S.l - 1 || u.y < S.t - 1 || u.x + u.w > W - S.r + 1 || u.y + u.h > Hh - S.b + 1)) issues.push({ kind: 'unsafe', what: u.name, at: [u.x, u.y, u.w, u.h].map(Math.round) });
      }
      if (form !== 'portrait') {
        // only the interaction prompt and a choice the player opened are allowed there. The notice lane
        // (toasts, headlines, tips) hangs from the top: under a target frame or a boss bar it may reach 28% of the height.
        // (The waypoint is a world marker: on its target it is wherever the target is, and off screen its arrow keeps
        // to hud.freeBand(), beside the HUD's columns. It is checked for overlaps, not for the middle.)
        const mid = { x: W * 0.3, y: Hh * 0.22, w: W * 0.4, h: Hh * 0.53 }, ok = new Set(['prompt', 'offer-open', 'waypoint']);
        const lane = { x: mid.x, y: Hh * 0.28, w: mid.w, h: Hh * 0.47 };
        for (const u of units) { const m = u.name === 'banner' ? lane : mid; if (!ok.has(u.name) && ov(u, m) > 6) issues.push({ kind: 'middle', what: u.name, px: Math.round(ov(u, m)) }); }
      }
      // Every control is the element under its own centre. A control here is anything the HUD grants input to:
      // an element with pointer-events on under a parent that has them off (the HUD's layers pass touches through).
      // While something modal is up (the quick wheel, the open tuning choice, a panel) only what is in it counts.
      const ui = document.getElementById('ui');
      const one = (q) => document.querySelector(q);
      const modal = one('.pn-modal.on') || one('.qw.on') || one('.gr-tune.open') || one('.pn-title:not(.out)') || one('.pn.on');
      let controls = 0;
      for (const e of (modal || ui).querySelectorAll('*')) {
        // (a scrim is there to be tapped around the sheet, not at its own centre)
        if (e.closest('#dev, .perf') || e.matches('.pn-scrim') || (!modal && e.closest('.pn'))) continue;
        const cs = getComputedStyle(e);
        if (cs.pointerEvents === 'none' || !e.parentElement || !e.matches('.qw-i') && getComputedStyle(e.parentElement).pointerEvents !== 'none') continue;
        const r = e.getBoundingClientRect();
        if (r.width < 8 || r.height < 8 || !vis(e)) continue;
        controls++;
        // a control is wholly on the screen and inside the safe area: one cut by an edge is half a control
        // (the menu tray once hung off the left edge of an upright phone with its first entry cut to "ACK")
        const cn = e.dataset.act || String(e.className).split(' ').slice(0, 2).join('.');
        if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > Hh + 1) issues.push({ kind: 'clipped', what: cn + ' is partly off the screen', at: [r.left, r.top, r.width, r.height].map(Math.round) });
        // (a sheet is a surface, not a button: it runs to the screen's edge and pads what is in it; the panel set checks its contents)
        else if (!e.matches('.pn-sheet, .pn-scrim, .pn-modal') && (r.left < S.l - 1 || r.top < S.t - 1 || r.right > W - S.r + 1 || r.bottom > Hh - S.b + 1)) issues.push({ kind: 'unsafe', what: cn + ' is partly outside the safe area', at: [r.left, r.top, r.width, r.height].map(Math.round) });
        // (the open tray is a menu the player asked for: what it lies over for that moment is behind it, not lost)
        const by = HM.under(e, '.tray.on');
        if (by) issues.push({ kind: 'covered', what: (e.dataset.act || String(e.className).split(' ').slice(0, 2).join('.')) + ' is under ' + by, at: [r.left, r.top, r.width, r.height].map(Math.round) });
        if (e.matches('.qw-i')) {
          const label = e.querySelector('small'), rect = label.getBoundingClientRect();
          if (rect.left < S.l - 1 || rect.top < S.t - 1 || rect.right > W - S.r + 1 || rect.bottom > Hh - S.b + 1) issues.push({kind:'unsafe', what:'wheel label '+label.textContent});
        }
      }
      // one system for transient feedback: nothing may draw its own toast, card or meter (docs/HUD.md, "Overlays")
      for (const e of document.querySelectorAll('.toast, .toasts > *, .banner.on, .coach.on, .gr-streak.on')) if (vis(e)) issues.push({ kind: 'stray', what: e.className });
      // a fight's budget for the text column: two feed lines
      if (hud.ctx === 'fight' && form !== 'desktop') {
        const n = [...document.querySelectorAll('.lz-fl')].filter(vis).length;
        if (n > 2) issues.push({ kind: 'feed', what: n + ' feed lines in a fight, the cap is 2' });
      }
      let cluster = 0, chips = 0, touch = 0;
      if (hud.game.input.isTouch) {
        const btns = [];
        for (const e of document.querySelectorAll('.abtn, .tray.on .mbtn, .hbtn, .lz-cb, .ibtn.on, .s-mini .mini, .tframe.on, .tracker')) {
          if (!vis(e)) continue;
          const r = e.getBoundingClientRect(), m = Math.min(r.width, r.height);
          if (m < 2) continue;
          touch++;
          const act = e.classList.contains('abtn'), chip = e.classList.contains('chip'), glyph = e.matches('.hbtn, .lz-cb');
          if (act) { if (chip) chips++; else cluster++; btns.push({ id: e.dataset.act, x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }); }
          const need = act && (!chip || e.dataset.act === 'kit') || e.matches('.hbtn') ? 44 : chip || glyph ? 40 : e.matches('.ibtn, .mbtn') ? 44 : 0;
          if (need && m < need - 0.5) issues.push({ kind: 'small', what: e.dataset.act || e.className.split(' ').slice(0, 2).join('.'), px: Math.round(m) });
        }
        for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) {
          const a = btns[i], b = btns[j], gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
          if (gap < 8) issues.push({ kind: 'tight', what: a.id + ' × ' + b.id, px: Math.round(gap) });
        }
        // the prompt has the context seat's turn while it shows: it counts as a thumb button. The budget is the
        // button thumb's: the other thumb's fire, which comes over the stick while aiming, is not in it
        const ib = document.querySelector('.ibtn.on'), f2 = document.querySelector('.abtn[data-act="fire2"]');
        const thumbs = cluster + chips + (ib && vis(ib) ? 1 : 0) - (f2 && vis(f2) && f2.getBoundingClientRect().width > 2 ? 1 : 0);
        const kit = btns.find(b => b.id === 'kit');
        if (kit) {
          const x = hud.mirror ? S.l + 117 * hud.kActs : W - S.r - 117 * hud.kActs;
          const y = Hh - S.b - 26 * hud.kActs;
          if (Math.hypot(kit.x - x, kit.y - y) > 1 || hud.ctxNow === 'kit') issues.push({kind:'healing', what:'kit moved out of its dedicated position'});
        }
        if (thumbs > (kit ? 8 : 7)) issues.push({ kind: 'budget', what: thumbs + ' thumb buttons, limit 7 regular actions plus the dedicated kit' });
      }
      return JSON.stringify({ layout: hud.layout.id, w: W, h: Hh, safe: S, ms: +hud.lastLayoutMs.toFixed(2), boxes: units.length, cluster, chips, touch, controls, ctx: hud.ctx, issues });
    },
    /**
     * A panel, a conversation, a modal, the open tuning choice or the title: every visible box inside
     * the open surface (docs/HUD.md, "Panels"). Issues: a control that is not the element under its own
     * centre (covered: see `under`), a surface or a control off the screen (clipped),
     * content wider than its scroller (overflow), text cut short (cut), type under 11 px (tiny), touch
     * targets under 44 pt, or 24 px with a mouse (small), a control or text under the notch or the home
     * indicator (unsafe), and more than one primary action in view (primary).
     */
    checkPanel() {
      const W = innerWidth, Hh = innerHeight, hud = window.game.hud, S = hud.safe, touch = hud.game.input.isTouch;
      const vis = (e) => {
        for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
          const cs = getComputedStyle(x);
          if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
        }
        return true;
      };
      const issues = [], seen = new Set();
      const push = (kind, what, r, px) => {
        const key = kind + '|' + what;
        if (seen.has(key)) return;
        seen.add(key);
        if (issues.filter((i) => i.kind === kind).length >= 14) return;
        const i = { kind, what: String(what).slice(0, 70) };
        if (r) i.at = [r.left, r.top, r.width, r.height].map(Math.round);
        if (px !== undefined) i.px = Math.round(px * 10) / 10;
        issues.push(i);
      };
      const name = (e) => (e.dataset.a ? e.dataset.a + (e.dataset.v ? ':' + e.dataset.v : '') : e.dataset.t || e.dataset.m || e.dataset.s || String(e.className).split(' ').slice(0, 2).join('.')) || e.tagName;
      const roots = [...document.querySelectorAll('.pn.on .pn-sheet, .pn-modal.on .pn-mcard, .pn-title, .gr-tune.open .bev, .death.on, .note.head.level.on')].filter((e) => vis(e) && e.getBoundingClientRect().top < Hh - 4);
      let targets = 0, prim = 0, boxes = 0;
      const modalUp = !!document.querySelector('.pn-modal.on');
      for (const root of roots) {
        const rr = root.getBoundingClientRect();
        if (rr.left < -1 || rr.top < -1 || rr.right > W + 1 || rr.bottom > Hh + 1) push('clipped', 'surface ' + name(root), rr);
        for (const sc of root.querySelectorAll('.pn-body, .pn-tabs, .pn-foot')) if (vis(sc) && sc.scrollWidth > sc.clientWidth + 1 && getComputedStyle(sc).overflowX !== 'auto' && getComputedStyle(sc).overflowX !== 'scroll') push('overflow', name(sc) + ' is ' + (sc.scrollWidth - sc.clientWidth) + ' px wider than its box', sc.getBoundingClientRect());
        for (const e of root.querySelectorAll('*')) {
          const r = e.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          // only what is on screen now (the rest of a list is a scroll away), and inside its scroller's window
          if (r.bottom < 2 || r.top > Hh - 2 || r.right < 2 || r.left > W - 2) continue;
          const body = e.closest('.pn-body, .pn-foot, .pn-tabs');
          let rb = r.bottom;   // what shows of it: a scroller cuts its children at its own edge
          if (body && body !== e) { const b = body.getBoundingClientRect(); if (r.top + r.height / 2 < b.top || r.top + r.height / 2 > b.bottom) continue; rb = Math.min(rb, b.bottom); }
          if (!vis(e)) continue;
          boxes++;
          const cs = getComputedStyle(e);
          const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
          // the conversation's whole-screen tap surface (.sc: a tap anywhere finishes the line) is not a button with edges
          const hit = e.matches('[data-a], [data-m], [data-t], .pn-slider, button, a[href], input') && !e.matches('.sc') && cs.pointerEvents !== 'none';
          if (own) {
            // (type inside a drawing is sized in the drawing's units: measure it as it is drawn)
            const svg = e.closest('svg'), vb = svg && svg.viewBox && svg.viewBox.baseVal, k = vb && vb.width ? svg.getBoundingClientRect().width / vb.width : 1;
            const fs = parseFloat(cs.fontSize) * k;
            if (fs < 10.95) push('tiny', name(e) + ' "' + e.textContent.trim().slice(0, 24) + '"', r, fs);
            if (e.scrollWidth > e.clientWidth + 1 && cs.overflowX !== 'visible') push('cut', name(e) + ' "' + e.textContent.trim().slice(0, 28) + '"', r, e.scrollWidth - e.clientWidth);
          }
          if (own || hit) {
            if (r.left < -1 || r.right > W + 1) push('clipped', name(e), r);
            else if (r.left < S.l - 1 || r.right > W - S.r + 1 || rb > Hh - S.b + 1 || r.top < S.t - 1) push('unsafe', name(e), r);
          }
          if (hit) {
            targets++;
            // it is the element under its own centre (a confirmation over the sheet covers the sheet on purpose)
            if (!modalUp || e.closest('.pn-modal')) { const by = HM.under(e); if (by) push('covered', name(e) + ' is under ' + by, r); }
            const m = Math.min(r.width, r.height), need = touch ? 44 : 24;
            if (m < need - 0.5) push('small', name(e), r, m);
            if (e.matches('.pn-btn.pri, .tt-btn.pri') && !e.classList.contains('off')) prim++;
          }
        }
      }
      if (prim > 1) push('primary', prim + ' primary actions in view');
      if (!roots.length) push('clipped', 'no surface is open');
      const g = window.game, id = g.panels.current || (roots[0] ? name(roots[0]) : 'none');
      return JSON.stringify({ layout: hud.layout.id, w: W, h: Hh, safe: S, ms: 0, boxes, cluster: 0, chips: 0, touch: targets, ctx: id, panel: true, issues });
    },
  });
})();
