// A local Playwright WebKit smoke. No simulator, persistent profile or shared server.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { audit, previewHandler } from './ios.mjs';

export async function smoke(webkit, dir, mobile = true, tier = 'medium', bootOnly = false) {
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
  const { webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core');
  await smoke(webkit, dir, form === 'portrait', tier, process.argv[5] === '--boot-only');
}
