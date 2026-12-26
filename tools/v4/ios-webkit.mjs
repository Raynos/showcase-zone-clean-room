// The headless suite supplies an already running WebKit browser. This module
// never starts a provider or attaches to an existing user's page.
import { target } from './ios.mjs';
import { readings } from './ios-probe.mjs';

// Runs in one page task. Touch delivery below is synthetic even when a real
// touchscreen tap opened the game. Never emit native evidence for these events.
export function exerciseThumbs() {
  const { hud, input } = window.game;
  if (input.uiCapture || !hud.layout.stick || input.stick.active) throw Error('Need an idle gameplay HUD');
  const canvas = document.querySelector('#c');
  const results = [];
  const original = input.mirror;
  function send(el, type, pointerId, x, y) {
    el.dispatchEvent(new PointerEvent('pointer' + type, {
      pointerId, pointerType: 'touch', isPrimary: pointerId === 41,
      clientX: x, clientY: y, bubbles: true, cancelable: true,
      buttons: type === 'up' || type === 'cancel' ? 0 : 1,
    }));
  }
  try {
    for (const mirrored of [false, true]) {
      hud.setMirror(mirrored);
      const { x, y } = hud.stickRest;
      const row = { mirrored, stickHit: document.elementFromPoint(x, y) === canvas, actions: {} };
      results.push(row);
      if (!row.stickHit) continue;
      send(canvas, 'down', 41, x, y);
      try {
        send(canvas, 'move', 41, x, y - 55);
        const moving = () => input.stick.active && input.stick.y < -0.8;
        const lx = Math.round(innerWidth * (mirrored ? 0.35 : 0.65)), ly = Math.round(innerHeight * 0.43);
        if (document.elementFromPoint(lx, ly) === canvas) {
          const before = input.lookX;
          send(canvas, 'down', 42, lx, ly);
          send(canvas, 'move', 42, lx + 30, ly);
          row.look = moving() && input.lookX !== before;
          send(canvas, 'up', 42, lx + 30, ly);
        }
        for (const [seat, key] of Object.entries({ attack: 'attack', aim: 'aim', fire: 'attack', kit: 'potion' })) {
          const el = document.querySelector('.abtn[data-act="' + seat + '"]');
          const box = el?.getBoundingClientRect();
          if (!box?.width) { row.actions[seat] = 'absent'; continue; }
          const bx = box.left + box.width / 2, by = box.top + box.height / 2;
          if (!el.contains(document.elementFromPoint(bx, by))) { row.actions[seat] = 'blocked'; continue; }
          send(el, 'down', 43, bx, by);
          const held = input.down(key);
          send(el, 'up', 43, bx, by);
          // A kit fires on release. Consume its edge so it cannot pass for the other hand too.
          const fired = seat === 'kit' ? input.consume(key) : held;
          row.actions[seat] = moving() && fired && !input.down(key);
        }
      } finally {
        send(canvas, 'cancel', 41, x, y - 55);
        row.released = !input.stick.active;
      }
    }
  } finally { hud.setMirror(original); }
  return results;
}

export async function runWebKit(browser, name = 'baseline') {
  const { previewURL } = target(name);
  if (browser.browserType().name() !== 'webkit') throw Error('Expected a WebKit browser');
  const reports = [];
  for (const mobile of [true, false]) {
    const sizes = mobile ? [[402, 874, 'portrait'], [874, 402, 'landscape'], [402, 874, 'portrait']] :
      [[1920, 1080, 'desktop']];
    const context = await browser.newContext({
      viewport: { width: sizes[0][0], height: sizes[0][1] },
      isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1,
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(60000);
      const errors = [];
      page.on('crash', () => errors.push('crash'));
      page.on('pageerror', e => errors.push(e.message));
      const response = await page.goto(previewURL, { waitUntil: 'domcontentloaded' });
      if (!response.ok() || page.url() !== previewURL) throw Error('Incorrect preview');
      await page.waitForFunction(() => !document.querySelector('#boot') && !!window.cf4Snapshot);
      const go = page.locator('[data-t="go"]');
      if (mobile) await go.tap();
      else await go.click();
      let pageId;
      for (const [width, height, form] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(({ width, height, form }) => innerWidth === width && innerHeight === height &&
          window.game?.started && window.game?.hud?.layout?.form === form &&
          !document.querySelector('.pn-title,#boot,.shift-film'),
          { width, height, form });
        const frame = await page.evaluate(() => window.cf4Snapshot().frames);
        await page.waitForFunction(n => window.cf4Snapshot().frames >= n + 12, frame, { polling: 200 });
        const snapshot = await page.evaluate(() => window.cf4Snapshot());
        const synthetic = mobile ? await page.evaluate(exerciseThumbs) : [];
        const issues = [...snapshot.errors, ...errors];
        if (mobile) issues.push(...(readings([{ ...snapshot, event: 'sample' }])[0]?.targetIssues ?? []));
        pageId ??= snapshot.page;
        if (pageId !== snapshot.page) issues.push('document changed');
        if (snapshot.contextLost || !snapshot.draws) issues.push('no active renderer');
        if (snapshot.over100) issues.push('foreground gap over 100 ms');
        if (snapshot.drops.length) issues.push('quality changed');
        if (!snapshot.audioReady) issues.push('audio not running');
        for (const row of synthetic) {
          if (!row.stickHit || !row.look || !row.released) issues.push('stick / look / cancel');
          if (row.actions.attack !== true && row.actions.fire !== true) issues.push('no primary action');
          for (const [id, value] of Object.entries(row.actions)) {
            if (value !== 'absent' && value !== true) issues.push(id + ' failed');
          }
        }
        reports.push({ snapshot, synthetic, issues });
      }
    } finally { await context.close(); }
  }
  if (new Set(reports.map(r => r.snapshot.build)).size !== 1) throw Error('Mixed builds');
  return reports;
}
