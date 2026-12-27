// A local Playwright WebKit smoke. No simulator, persistent profile or shared server.
// Add --input after the tier to walk to Odell, check both hands, open the map and talk.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { audit, previewHandler } from './ios.mjs';
import { exerciseThumbs } from './ios-webkit.mjs';

// Exercise the shipped HUD on the same fresh document. Desktop uses
// Playwright keyboard events. Touch uses synthetic drags and a real WebKit
// tap on the minimap, panel close button and dialogue prompt.
async function play(page, mobile, out, snapshot, log) {
  const result = log.input = { source: mobile ? 'synthetic drags and WebKit taps' : 'WebKit keyboard', turns: [] };
  const shot = label => page.screenshot({ path: join(out, label + '.png'), timeout: 10000 });
  const wait = (test, arg) => page.waitForFunction(test, arg, { timeout: 15000, polling: 50 });
  const settle = () => wait(() => !window.game.input.uiCapture && window.game.player.controllable &&
    !document.querySelector('.shift-film') && window.game.cameraRig.cineAmount < .01);
  await settle();
  const start = await page.evaluate(() => window.game.player.pos.toArray());
  result.start = start;
  // Do the walk before touching any other button, as on an ordinary first visit.
  if (mobile) await page.evaluate(() => {
    const { x, y } = window.game.hud.stickRest;
    const c = document.querySelector('#c');
    if (document.elementFromPoint(x, y) !== c) throw Error('Control covered before first walk');
    for (const dy of [0, 55]) c.dispatchEvent(new PointerEvent(dy ? 'pointermove' : 'pointerdown', {
      bubbles: true, cancelable: true, pointerId: 61, isPrimary: true, pointerType: 'touch',
      buttons: 1, clientX: x, clientY: y - dy,
    }));
  });
  else await page.keyboard.down('w');
  try {
    await wait(([x, , z]) => {
      const p = window.game.player.pos;
      return Math.hypot(p.x - x, p.z - z) > 3;
    }, start);
  } finally {
    if (mobile) await page.evaluate(() => {
      const { x, y } = window.game.hud.stickRest;
      document.querySelector('#c').dispatchEvent(new PointerEvent('pointerup', {
        bubbles: true, cancelable: true, pointerId: 61, isPrimary: true, pointerType: 'touch',
        buttons: 0, clientX: x, clientY: y - 55,
      }));
    });
    else await page.keyboard.up('w');
  }
  await wait(() => document.querySelector('.ibtn.on.talk .il')?.innerText.includes('Odell') &&
    !window.game.input.stick.active);
  result.end = await page.evaluate(() => window.game.player.pos.toArray());
  await shot('approach');
  if (mobile) {
    for (const [width, height, form] of [[402, 874, 'portrait'], [874, 402, 'landscape'], [402, 874, 'portrait']]) {
      const before = await snapshot();
      await page.setViewportSize({ width, height });
      await wait(([w, h, layout, time]) => innerWidth === w && innerHeight === h &&
        window.game.hud.layout.form === layout && window.game.simTime > time + .35, [width, height, form, before.time]);
      const now = await snapshot(), controls = await page.evaluate(exerciseThumbs);
      result.turns.push({ now, controls });
      await shot('turn-' + result.turns.length);
      if (now.lost || now.frame <= before.frame || !now.draws || now.url !== before.url || !now.audioReady ||
          controls.length !== 2 || controls.some(t => !t.look || !t.stickHit || !t.released ||
            (t.actions.attack !== true && t.actions.fire !== true) ||
            Object.values(t.actions).some(value => value !== true && value !== 'absent')))
        throw Error('Thumb or rotation check failed in ' + form);
    }
    await page.locator('.mini canvas').first().tap({ timeout: 5000 });
  } else await page.keyboard.press('m');
  await wait(() => document.querySelector('.pn-mapcv')?.width > 120);
  await shot('atlas');
  if (mobile) await page.locator('.pn-x').tap({ timeout: 5000 });
  else await page.keyboard.press('Escape');
  await settle();
  await wait(() => document.querySelector('.ibtn.on.talk .il')?.innerText.includes('Odell'));
  if (mobile) await page.locator('.ibtn.on.talk').tap({ timeout: 5000 });
  else await page.keyboard.press('e');
  await wait(() => /odell/i.test(document.querySelector('.sc-who b')?.textContent ?? ''));
  result.speaker = await page.locator('.sc-who b').textContent();
  // A visible speaker name can precede the close-up by several frames.
  // Hold the same conversation through rotation and check the rendered eyes.
  await wait(() => window.game.cameraRig.cineAmount > .99 && window.game.npcs?.speaker?.rig);
  const speaker = await page.evaluateHandle(() => ({
    actor: window.game.npcs.speaker, shot: window.game.cameraRig.cine,
  }));
  result.dialogue = [];
  for (const form of mobile ? ['portrait', 'landscape', 'portrait'] : ['desktop']) {
    const before = await snapshot(), sideways = form === 'landscape';
    if (before.layout !== form) {
      await page.setViewportSize(sideways ? { width: 874, height: 402 } : { width: 402, height: 874 });
    }
    await wait(([layout, frame]) => window.game.hud.layout.form === layout &&
      window.game.renderer.gl.info.render.frame >= frame + 3, [form, before.frame]);
    const face = await page.evaluate(({ actor, shot }) => {
      const g = window.game, camera = g.camera;
      const p = actor.rig.eyes(camera.position.clone()).project(camera);
      const x = (1 + p.x) * innerWidth / 2, y = (1 - p.y) * innerHeight / 2;
      const covered = [...document.querySelectorAll('.sc-who, .sc-line, .sc-ch .pn-ch')].some(el => {
        const r = el.getBoundingClientRect();
        return x >= r.left && x < r.right && y >= r.top && y < r.bottom;
      });
      return { layout: g.hud.layout.form, eye: p.toArray(), covered,
        same: actor === g.npcs.speaker && shot === g.cameraRig.cine && g.cameraRig.cineAmount > .99 };
    }, speaker);
    result.dialogue.push(face);
    await shot(result.dialogue.length === 1 ? 'odell' : 'odell-' + form);
    const [x, y, z] = face.eye;
    if (!face.same || face.covered || !(Math.abs(x - (sideways ? -.39 : 0)) < .22 &&
        y > .02 && y < .6 && Math.abs(z) <= 1)) throw Error('Speaker framing failed in ' + form);
  }
  await speaker.dispose();
  const end = await snapshot();
  if (end.entry !== log.before.entry || end.lost || end.url !== log.before.url || !end.audioReady)
    throw Error('Document or render context lost');
}

export async function smoke(webkit, dir, mobile = true, tier = 'medium', bootOnly = false, input = false) {
  if (!['medium', 'low'].includes(tier)) throw Error('Expected medium or low quality');
  if (process.platform === 'darwin' &&
      execFileSync('launchctl', ['managername'], { encoding: 'utf8' }).trim() === 'Background')
    throw Error('No macOS desktop in this launch session. Use a logged-in Aqua terminal or Linux WebKit.');
  const out = mkdtempSync('/tmp/cf4-webkit-smoke-');
  const errors = [], log = { out, mobile, tier, scope: bootOnly ? 'loading only' : 'gameplay', errors, passed: false };
  console.log('Artifacts', out);
  let handle, browser, page;
  const server = createServer((req, res) => {
    handle(req, res).catch(err => {
      errors.push(err.message);
      res.writeHead(500).end();
    });
  });
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const base = origin + '/showcase-zone-clean-room/';
    const prod = audit(dir, { command: 'smoke', origin, base });
    handle = previewHandler(prod, () => {});
    log.build = prod.build;
    browser = await webkit.launch({ headless: true, timeout: 30000 });
    log.browser = browser.version();
    const context = await browser.newContext({
      viewport: mobile ? { width: 402, height: 874 } : { width: 1280, height: 720 },
      isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    });
    page = await context.newPage();
    page.setDefaultTimeout(170000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('crash', () => errors.push('crash'));
    page.on('console', msg => {
      if (['error', 'warning'].includes(msg.type()) || msg.text().startsWith('Boot '))
        console.log(msg.type(), msg.text().slice(0, 360));
    });
    const url = base + '?q=' + tier;
    console.log('WebKit', log.browser, 'loading', url, log.build.version);
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    if (!response?.ok() || page.url() !== url) throw Error('Unexpected navigation');
    if (bootOnly) {
      await page.waitForFunction(() => window.game?.renderer?.gl && document.querySelector('.ld-lore p'),
        null, { timeout: 40000 });
      const lore = page.locator('.ld-lore p');
      log.initial = await lore.innerText();
      if (mobile) await lore.tap();
      else await lore.click();
      log.next = await lore.innerText();
      log.engine = await page.evaluate(() => {
        const gl = window.game.renderer.gl.getContext();
        return { webgl2: gl instanceof WebGL2RenderingContext, lost: gl.isContextLost(),
          stage: document.querySelector('.ld-now')?.innerText, canvas: gl.canvas.id };
      });
      await page.screenshot({ path: join(out, 'loading.png'), timeout: 15000 });
      if (errors.length || !log.engine.webgl2 || log.engine.lost || log.engine.canvas !== 'c' ||
          !log.next || log.initial === log.next) throw Error('Loading interaction incomplete');
      log.passed = true;
      console.log('Loading only', log.engine);
      return log;
    }
    await page.waitForFunction(() => {
      const boot = document.querySelector('#boot');
      if (boot) console.debug('Boot', boot.innerText.slice(-140));
      return !boot && !!document.querySelector('[data-t="go"]');
    }, null, { polling: 5000 });
    const go = page.locator('[data-t="go"]');
    log.title = await go.innerText();
    console.log('Title action', log.title);
    if (mobile) await go.tap();
    else await go.click();
    const skip = page.locator('.shift-film [aria-label="Hold to skip this scene"]');
    if (await skip.isVisible()) await skip.click({ delay: 1000 });
    await page.waitForFunction(() => window.game?.started && !document.querySelector('#boot,.pn-title,.shift-film'),
      null, { polling: 500 });
    const snapshot = () => page.evaluate(() => {
      const g = window.game, renderer = g.renderer.gl, gl = renderer.getContext();
      return {
        url: location.href, entry: document.querySelector('script[type=module][src]')?.getAttribute('src'),
        layout: g.hud.layout.form, time: g.simTime, frame: renderer.info.render.frame,
        draws: renderer.info.render.calls, webgl2: gl instanceof WebGL2RenderingContext,
        lost: gl.isContextLost() || !!g.glLost, buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        quality: g.renderer.quality?.name, zone: g.zoneName, audioReady: g.audio?.ready,
      };
    });
    log.before = await snapshot();
    await page.waitForFunction(t => window.game.simTime > t + 0.3, log.before.time, { polling: 250 });
    log.after = await snapshot();
    console.log('Gameplay', log.after);
    await page.screenshot({ path: join(out, 'game.png') });
    const a = log.after;
    if (errors.length || !a.webgl2 || a.lost || a.quality !== tier || !(a.draws > 0 && a.frame > log.before.frame) ||
        a.url !== url || a.entry !== './' + prod.build.entry || a.layout !== (mobile ? 'portrait' : 'desktop'))
      throw Error('Invalid gameplay evidence');
    if (input) await play(page, mobile, out, snapshot, log);
    if (errors.length) throw Error('WebKit page errors during play');
    log.passed = true;
  } catch (error) {
    log.failure = error.message;
    if (page && !page.isClosed()) {
      log.status = await page.locator('body').innerText({ timeout: 5000 }).then(s => s.slice(0, 500)).catch(() => null);
      await page.screenshot({ path: join(out, 'failure.png'), timeout: 5000 }).catch(() => {});
    }
    throw error;
  } finally {
    writeFileSync(join(out, 'summary.json'), JSON.stringify(log, null, 2));
    try { await browser?.close(); } finally { server.closeAllConnections(); server.close(); }
  }
  return log;
}

if (import.meta.main) {
  const [dir, form = 'portrait', tier] = process.argv.slice(2);
  if (!dir || !['portrait', 'desktop'].includes(form)) throw Error('Use DIRECTORY [portrait|desktop] [medium|low]');
  if (process.argv[5] && !['--input', '--boot-only'].includes(process.argv[5])) throw Error('Use --input or --boot-only');
  const { webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core');
  await smoke(webkit, dir, form === 'portrait', tier, process.argv[5] === '--boot-only', process.argv[5] === '--input');
}
