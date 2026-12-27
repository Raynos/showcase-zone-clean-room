import type * as THREE from 'three';
import { trackModelPaint } from './paint-upload';

// Only the world-wide maps and the shared sky, faces and effects atlases.
// Equipment, individual actors, rooms and render targets stay demand-loaded.
const slots = ['uAtlas', 'uCastMap', 'uColorMap', 'uSplat', 'uCellH', 'uStory', 'uTrack',
  'uTexA', 'uTexN', 'uNoise', 'uDecal', 'uLeaf', 'uTex'] as const;

/** Queue the shared maps while the world programs link. Otherwise their
 * first uploads interleave with the first shadow and colour draws. Use the
 * compile result so there is no extra scene walk or second onBeforeCompile. */
export function prepareSharedMaps(gl: THREE.WebGLRenderer, materials: Set<THREE.Material>) {
  const maps = new Set<THREE.Texture>();
  for (const material of materials) {
    // Three stores uniforms injected by onBeforeCompile on the renderer.
    // Missing bindings (including an unfinished sky preview) warm on draw.
    const { uniforms } = gl.properties.get(material) as { uniforms?: Record<string, THREE.IUniform> };
    if (!uniforms) continue;
    if (uniforms.uModelMap?.value) trackModelPaint(uniforms.uModelMap.value, gl);
    for (const key of slots) {
      const map = uniforms[key]?.value;
      if (map?.isTexture) maps.add(map);
    }
    // The other yard slots include mutable streaks and the live mirror.
    const lamps = uniforms.uYardLamp?.value?.[0], occlusion = uniforms.uYardMap?.value?.[0];
    if (lamps) maps.add(lamps);
    if (occlusion) maps.add(occlusion);
  }
  for (const map of maps) {
    const image = map.image as { complete?: boolean } | null;
    if (map.version && image && image.complete !== false && !map.isRenderTargetTexture) gl.initTexture(map);
  }
}
