// The trailer's title card, in the page (after trailer/capture.js): the
// game's name over a slow camera move the adapter stages
// (adapter.trailer.cardScene). The logo is page markup, so the card is
// recorded as screenshots, one per frame: its CSS animations are paused and
// set by hand every frame, so the motion stays at 30 fps at any speed.
// Styled as the game's own title screen: its logo markup (src/ui/panels/title.ts)
// and panels.css classes, with the words from adapter.trailer.card.
//
//   CARD.setup()   stage the scene and the logo; CARD.status: running, ready, error
//                  (a promise, resolved when it is ready or failed)
//   CARD.step(i)   advance to frame i (two 60 Hz steps a frame) and pose the
//                  logo; CARD.status: stepping, ready (a promise of it)
(() => {
  const H = window.__media, M = window.MEDIA, A = window.MEDIA_ADAPTER, T = window.TRAILER;
  // a variant (jobs.mjs `card<v>`) reads adapter.trailer.card<v> and cardScene<v>, and falls back to the plain card
  const V = window.CARD_VARIANT || '';
  const W = (A.trailer && (A.trailer['card' + V] || A.trailer.card)) || { title: 'THE GAME', sub: '', end: '' };
  const SCENE = (A.trailer && (A.trailer['cardScene' + V] || A.trailer.cardScene));
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const C = (window.CARD = {
    status: 'idle', error: '', frame: 0, anims: [],
    /** resolves when the card is ready (or failed); CARD.status says which */
    async setup() {
      C.status = 'running';
      try {
        await T.boot({ card: true });
        if (A.trailer.hud) A.trailer.hud(false);
        await SCENE.call(A.trailer, M, A);
        const css = document.createElement('style');
        css.textContent = '.tcard{position:fixed;inset:0;z-index:99999;pointer-events:none;font-family:var(--font)}'
          // in on the beat: a white hit, the logo punching in, then a slow push
          // W.flash: false drops the white hit (a full white frame is a flat frame in a polished cut)
          + (W.flash === false ? ' .tcard .tc-flash{display:none}' : ' .tcard .tc-flash{position:absolute;inset:0;background:#fff;animation:tc-flash .5s ease-out both}')
          + ' @keyframes tc-flash{0%{opacity:1}100%{opacity:0}}'
          + ' .tcard .tt-logo{animation:tc-in .5s cubic-bezier(.2,1.4,.4,1) both}'
          + ' @keyframes tc-in{0%{transform:scale(1.35);opacity:0}35%{opacity:1}100%{transform:scale(1);opacity:1}}'
          + ' .tcard .pn-title{animation:tc-push 6s linear both}'
          + ' @keyframes tc-push{0%{transform:scale(1)}100%{transform:scale(1.04)}}'
          + ' .tcard .pn-title{justify-content:center;gap:4vh} .tcard .tt-end{position:relative;margin-top:2.2vh;font-size:clamp(12px,1.9vw,17px);font-weight:800;letter-spacing:.3em;text-indent:.3em;text-transform:uppercase;max-width:85vw;text-align:center;line-height:1.65;color:#e5d8bc;text-shadow:0 1px 4px #171610}'
          + (innerWidth > innerHeight ? ' .tcard .tt-word{font-size:112px} .tcard .tt-sub{font-size:22px}' : '');
        document.head.appendChild(css);
        const root = document.createElement('div'); root.className = 'tcard';
        root.innerHTML = '<div class="pn-title"><div class="tt-top"></div><div class="tt-bot"></div><div class="tt-logo">'
          + `<div class="tt-word" data-w="${esc(W.title)}">${esc(W.title)}</div><div class="tt-rule"><i></i></div><div class="tt-sub">${esc(W.sub)}</div>`
          + `<div class="tt-end">${esc(W.end)}</div></div><div class="tc-flash"></div></div>`;
        document.body.appendChild(root);
        await M.secs(0.5);
        root.firstChild.classList.add('on');
        await new Promise((r) => setTimeout(r, 100));
        H.freeze();
        C.anims = document.getAnimations().filter((a) => root.contains(a.effect && a.effect.target));
        for (const a of C.anims) a.pause();
        C.frame = 0; C.pose(0);
        C.status = 'ready';
      } catch (e) { C.status = 'error'; C.error = String((e && e.stack) || e); }
    },
    /** every logo animation at time t (ms) */
    pose(f) { const t = (f / 30) * 1000; for (const a of C.anims) a.currentTime = t; },
    /** resolves when frame i is posed (CARD.status back to ready) */
    step(i) {
      C.status = 'stepping';
      const target = H.frame + 2 * Math.max(0, i - C.frame);
      C.frame = i;
      return new Promise((resolve) => {
        // requestAnimationFrame is the frozen pump here: wait for the style change on a timer
        const done = () => { C.pose(i); setTimeout(() => { C.status = 'ready'; resolve(i); }, 40); };
        if (H.frame >= target) { done(); return; }
        H.post = ((post) => (f) => { post(f); if (H.frame >= target) { H.freeze(); H.post = post; done(); } })(H.post);
        H.thaw();
      });
    },
  });
})();
