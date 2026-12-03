// Stage 0 spike (docs/REMASTER-MANUAL.md section 4): how does three's WebGPURenderer take this room?
//
// Run it in the running game, from the browser console or a script:
//   const m = await import('/tools/remaster/gpu-spike.js'); await m.run(window.game)
//
// It copies every static world mesh of the live scene (the ones the world material draws) into a
// second scene, gives them one node material (the same texture arrays by layer, vertex colour,
// emission), and draws that scene from the game's camera on canvases laid over the page:
//   webgl     three's WebGLRenderer, a plain standard material: the draw-cost baseline
//   gpu       WebGPURenderer on its WebGPU backend, node material, no effects
//   gpu-fx    the same through a RenderPipeline: GTAO, bloom and TRAA
//   gl2       WebGPURenderer forced to its WebGL2 backend, node material, no effects
// For each it reports draws, triangles and the processor time of a frame's render call.
// The result is on window.__spike. Characters, the sky, water and effects are left out: this
// measures the renderer and the three passes, not a finished port.
import * as GPU from 'three/webgpu';
import { pass, mrt, output, normalView, velocity, texture, attribute, vertexColor, uv, screenUV, builtinAOContext, float } from 'three/tsl';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import * as GL from 'three';

const raf = () => new Promise((r) => requestAnimationFrame(r));

/** `window.__spikeChunks` caps how many of the static world's packed chunk meshes are copied (to find what the renderer chokes on). */
function collect(game, T, make) {
  const scene = new T.Scene();
  let meshes = 0, tris = 0, packed = 0;
  const cap = window.__spikeChunks ?? Infinity;
  game.scene.updateMatrixWorld(true);
  game.scene.traverseVisible((m) => {
    const at = m.geometry?.attributes;
    // (the static world's chunks pack normal + layer into aNL and colour + emission into aCE)
    if (!m.isMesh || m.isSkinnedMesh || !(at?.aLayer || at?.aNL)) return;
    if (at.aNL && ++packed > cap) return;
    const c = m.isInstancedMesh ? new T.InstancedMesh(m.geometry, make(!!at.aNL), m.count) : new T.Mesh(m.geometry, make(!!at.aNL));
    if (m.isInstancedMesh) c.instanceMatrix = m.instanceMatrix;
    c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); c.matrixWorld.copy(m.matrixWorld);
    c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.frustumCulled = m.frustumCulled;
    scene.add(c); meshes++;
    const n = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    tris += n * (m.isInstancedMesh ? m.count : 1);
  });
  const env = game.env, sun = new T.DirectionalLight(env.sun.color.getHex(), env.sun.intensity);
  sun.position.copy(game.player.pos).addScaledVector(env.lightDir, 120); sun.target.position.copy(game.player.pos);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 300; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  const hemi = new T.HemisphereLight(env.hemi.color.getHex(), env.hemi.groundColor.getHex(), env.hemi.intensity);
  scene.add(sun, sun.target, hemi);
  scene.background = new T.Color(env.fog.color.getHex());
  scene.fog = new T.FogExp2(env.fog.color.getHex(), env.fog.density);
  return { scene, meshes, tris };
}

function canvas(i, w, h) {
  const c = document.createElement('canvas');
  c.id = 'spike' + i;
  c.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:${9000 + i}`;
  document.body.appendChild(c);
  return c;
}

async function measure(draw, frames = 90) {
  for (let i = 0; i < 20; i++) { await draw(); await raf(); }
  const t = [];
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) { const a = performance.now(); await draw(); t.push(performance.now() - a); await raf(); }
  const wall = (performance.now() - t0) / frames;
  t.sort((a, b) => a - b);
  return { cpuMedian: +t[frames >> 1].toFixed(2), cpuP90: +t[Math.floor(frames * 0.9)].toFixed(2), frameMs: +wall.toFixed(2) };
}

export async function run(game, only = null, albedo = null) {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2), out = { size: `${w}x${h}@${dpr}`, modes: {} };
  const want = (k) => !only || only.includes(k);
  const camOf = (T) => { const c = new T.PerspectiveCamera(); c.copy(game.camera); c.matrixAutoUpdate = false; c.matrix.copy(game.camera.matrixWorld); c.matrixWorld.copy(game.camera.matrixWorld); c.matrixWorldInverse.copy(game.camera.matrixWorldInverse); return c; };
  const g = game.renderer.gl.info.render;
  out.game = { calls: g.calls, triangles: g.triangles, programs: game.renderer.gl.info.programs.length };
  // the world's albedo array: the world material's own uniform, found on any mesh that wears it
  if (!albedo) game.scene.traverse((m) => { albedo ??= m.material?.userData?.shader?.uniforms?.uTexA?.value ?? null; });

  if (want('webgl')) {
    const r = new GL.WebGLRenderer({ canvas: canvas(0, w, h), antialias: false });
    r.setPixelRatio(dpr); r.setSize(w, h, false); r.shadowMap.enabled = true; r.toneMapping = GL.ACESFilmicToneMapping;
    const mat = new GL.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), grey = new GL.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9 });
    const s = collect(game, GL, (packed) => packed ? grey : mat), cam = camOf(GL);
    const m = await measure(() => r.render(s.scene, cam));
    out.modes.webgl = { ...m, draws: r.info.render.calls, triangles: r.info.render.triangles, meshes: s.meshes };
  }

  const nodeMat = (packed) => {
    const m = new GPU.MeshStandardNodeMaterial();
    let base = packed ? attribute('aCE', 'vec4').rgb : vertexColor().rgb;
    const w = attribute('aNL', 'vec4').w, layer = packed ? w.lessThan(0).select(w.mul(-127).sub(1), w.mul(127)) : attribute('aLayer', 'float');
    if (albedo) base = texture(albedo, uv()).depth(layer.round().toInt()).rgb.mul(base);
    m.colorNode = base; m.roughnessNode = float(0.9); m.metalnessNode = float(0);
    m.emissiveNode = base.mul(packed ? attribute('aCE', 'vec4').a : attribute('aEmit', 'float')).mul(3.2);
    return m;
  };

  for (const [key, force, fx] of [['gpu', false, false], ['gpu-fx', false, true], ['gl2', true, false]]) {
    if (!want(key)) continue;
    try {
      const r = new GPU.WebGPURenderer({ canvas: canvas(key === 'gpu' ? 1 : key === 'gpu-fx' ? 2 : 3, w, h), antialias: false, forceWebGL: force });
      const t0 = performance.now();
      await r.init();
      r.setPixelRatio(dpr); r.setSize(w, h, false); r.shadowMap.enabled = true; r.toneMapping = GPU.ACESFilmicToneMapping;
      const mat = nodeMat(false), chunk = nodeMat(true), s = collect(game, GPU, (packed) => packed ? chunk : mat), cam = camOf(GPU);
      let draw = () => r.render(s.scene, cam);
      if (fx) {
        const rp = new GPU.RenderPipeline(r);
        const pre = pass(s.scene, cam); pre.setMRT(mrt({ output: normalView }));
        const main = pass(s.scene, cam); main.setMRT(mrt({ output, velocity }));
        const aoPass = ao(pre.getTextureNode('depth'), pre.getTextureNode(), cam);
        main.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r);
        const beauty = main.getTextureNode('output');
        rp.outputNode = traa(beauty.add(bloom(beauty, 0.2, 0.4, 1.0)), main.getTextureNode('depth'), main.getTextureNode('velocity'), cam);
        draw = () => rp.render();
      }
      await draw(); await raf();
      const first = performance.now() - t0;
      const m = await measure(draw);
      const info = r.info.render;
      out.modes[key] = { ...m, firstFrameMs: Math.round(first), draws: info.drawCalls ?? info.calls, triangles: info.triangles, meshes: s.meshes, textured: !!albedo, backend: r.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2' };
    } catch (e) { out.modes[key] = { error: String((e && e.stack) || e).slice(0, 500) }; }
  }
  window.__spike = out;
  return out;
}
