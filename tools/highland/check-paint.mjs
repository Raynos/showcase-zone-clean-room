// Exercise the installed game with an empty HTTP cache, offline, including the full painted maps.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { browserUrl, connect } from '../media/cdp.mjs';

const base = new URL(process.argv[2] || 'http://localhost:5272/');
base.search = 'dev&q=medium';
const session = process.env.MEDIA_SESSION || 'highland-paint-check';
const page = await connect(browserUrl(session));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(js, name) {
  for (let i = 0; i < 180; i++) {
    if (await page.eval(js).catch(() => false)) return;
    await sleep(500);
  }
  throw Error('Timed out waiting for ' + name);
}
function materialPaint() {
  const files = new Map();
  game.scene.traverse(object => {
    for (const m of [object.material].flat().filter(Boolean)) {
      const uniforms = game.renderer.gl.properties.get(m).uniforms;
      for (const tex of [m.map, m.normalMap, m.roughnessMap, m.map2?.value, m.uniforms?.uTuft?.value, m.uniforms?.uAtlas?.value,
        uniforms?.uExposureColor?.value, uniforms?.uExposureNormal?.value]) {
        if (!tex?.image?.src) continue;
        const image = tex.image;
        const path = new URL(image.src).pathname;
        if (/(models|tex)\//.test(path)) files.set(path, image.naturalWidth);
      }
    }
  });
  return Object.fromEntries(files);
}
try {
  await page.viewport(402, 874, 1);
  await page.send('Network.enable');
  await page.open(base.href);
  await until('!!window.game?.started && !!navigator.serviceWorker?.controller', 'installation');
  const snapshot = '(' + materialPaint + ')()';
  const checkFull = `Object.keys(${snapshot}).some(p=>p.endsWith('/models/rook.webp')) && Object.keys(${snapshot}).some(p=>p.endsWith('/tex/highland-range.webp')) && Object.keys(${snapshot}).some(p=>p.endsWith('/world/fieldstone-map.webp')) && Object.keys(${snapshot}).some(p=>p.endsWith('/tex/cumulus.webp')) && Object.keys(${snapshot}).some(p=>p.endsWith('/tex/freight-standard.webp')) && !Object.keys(${snapshot}).some(p=>p.includes('/preview/'))`;
  await until(checkFull, 'full-resolution paint online');
  const online = await page.eval(snapshot);
  const saved = await page.eval(`(async () => {
    const key = (await caches.keys()).find(k=>k.startsWith('cratefall-'));
    return (await (await caches.open(key)).keys()).map(r=>new URL(r.url).pathname);
  })()`);
  for (const scan of ['fieldstone-map','fieldstone-normalMap','fieldstone-roughnessMap','coastal-cliff-map','coastal-cliff-normalMap']) {
    assert(saved.some(p => p.endsWith('/world/'+scan+'.webp')), 'Missing offline scan '+scan);
  }
  assert(saved.some(p => p.endsWith('/tex/meadow-stems.webp')));
  assert(saved.some(p => p.endsWith('/tex/preview/meadow-stems.webp')));
  await page.send('Network.clearBrowserCache');
  await page.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await page.open(base.href);
  await until('!!window.game?.started', 'offline launch');
  await until(checkFull, 'full-resolution paint offline');
  const offline = await page.eval(snapshot);
  for (const suffix of ['/models/rook.webp', '/models/odell.webp', '/tex/highland-range.webp', '/tex/highland-flags.webp', '/tex/cumulus.webp', '/tex/freight-standard.webp',
    '/models/world/fieldstone-map.webp', '/models/world/fieldstone-normalMap.webp', '/models/world/fieldstone-roughnessMap.webp']) {
    const key = Object.keys(online).find(p => p.endsWith(suffix));
    assert(key, 'Missing live material ' + suffix);
    const fullSize = suffix === '/tex/freight-standard.webp' ? online[key] === 384 : online[key] > 384;
    assert(fullSize && offline[key] === online[key], 'Full paint size on ' + suffix);
  }
  // The reflector is requested on the first visit to the yard. This character
  // installed in town and has not previously visited the basin.
  await page.eval('game.player.teleport(-70,.72,80,0); game.cameraRig.snap(Math.PI,.20)');
  await until("game.scene.getObjectByName('Movers Run coolant')?.material.uniforms.uMirrorFade?.value > .5", 'offline coolant reflection');
  console.log(JSON.stringify({ cached: saved.length, coolantReflection: true, modelsAndMaps: offline }, null, 2));
} finally {
  await page.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }).catch(() => {});
  page.close();
  spawnSync('agent-browser', ['close'], { env: { ...process.env, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
}
