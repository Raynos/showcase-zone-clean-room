import * as THREE from 'three';
import type { Renderer } from './renderer';
import { WorldMaterial } from './material';
import { ModelMaterial } from './models';
import { batchRigidCasters } from './rigid-casters';
import { fieldstoneFor } from './farcull';
import { prepareSharedMaps } from './shared-maps';
import { foundryFinish } from '../entities/robots/finish';
import { hallGlassMaterial } from '../world/titan-windows';

/** Submit the variants missing from a world colour compile. No draws,
 * streaming requests or changes to live meshes. Compile the world last so
 * its light rig is current for materials shared with the equipment preview. */
export function prepareShaders(renderer: Renderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, hero: THREE.Object3D) {
  const gl = renderer.gl;
  const materials = renderer.prepareWorld(scene, camera, () => {
    gl.compile(renderer.frame.water, camera);
    const studio = new THREE.Scene();
    studio.environment = scene.environment;
    studio.add(new THREE.HemisphereLight(), new THREE.DirectionalLight(), new THREE.DirectionalLight());
    gl.compile(hero, camera, studio);
    compileVariants(gl, scene, studio, camera);
  });
  prepareSharedMaps(gl, materials);
}

// CamFade temporarily changes opaque actors to blended draws when they
// cross the lens. Keep the compile hook and cache key of the original.
function faded(src: THREE.MeshStandardMaterial) {
  const key = src.customProgramCacheKey();
  const fade = new THREE.MeshStandardMaterial().copy(src);
  fade.transparent = true;
  fade.customProgramCacheKey = () => key;
  fade.onBeforeCompile = src.onBeforeCompile;
  return fade;
}

function compileVariants(gl: THREE.WebGLRenderer, scene: THREE.Scene, studio: THREE.Scene, camera: THREE.Camera) {
  // Compile-only meshes pin one program per variant in the renderer cache.
  // In particular the courier is disposed before we meet the first live mite.
  const extras = new THREE.Group(), geometry = new THREE.PlaneGeometry();
  // A new save has no fittings to warm. Pim's first keepsake adds a
  // rigid, rim-lit surface both to the studio and to Rook in the world.
  const fitting = new THREE.Mesh(geometry, new WorldMaterial({ rim: true }));
  gl.compile(fitting, camera, studio);
  extras.add(fitting);
  const iron = new ModelMaterial(new THREE.Texture());
  foundryFinish(iron, 1, { value: new THREE.Vector4() });
  extras.add(new THREE.SkinnedMesh(geometry, iron), new THREE.SkinnedMesh(geometry, faded(iron)));
  extras.add(new THREE.InstancedMesh(geometry, hallGlassMaterial(), 0));

  const depth = new THREE.MeshDepthMaterial({ side: THREE.BackSide });
  const casters = new THREE.Group();
  casters.add(new THREE.Mesh(geometry, depth), new THREE.SkinnedMesh(geometry, depth));
  // The loose-prop shadow batches are only attached during culling. Ask the
  // same builder for its full (30-part) layout, using no live geometry.
  const part = new THREE.Mesh(geometry);
  const batch = batchRigidCasters(Array(30).fill(part), () => []);
  if (batch?.customDepthMaterial) {
    batch.customDepthMaterial.side = THREE.BackSide;
    casters.add(new THREE.Mesh(batch.geometry, batch.customDepthMaterial));
  }
  const seen = new Set<THREE.Material>();
  const fades = new Set<string>();
  scene.traverse(o => {
    // FarCull attaches these colour draws only during a frame. Compile the
    // actual batch materials without attaching the batches to the live beds.
    const beds = o.parent === scene && fieldstoneFor(o);
    if (beds) for (const { geometry, material } of beds.meshes) {
      extras.add(new THREE.InstancedMesh(geometry, material, 0));
    }
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const src = mesh.material as THREE.MeshStandardMaterial;
    const custom = mesh.customDepthMaterial;
    const skinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh;
    // Thrown crates are instanced with per-object colours even while the pool is empty.
    if (mesh.castShadow && mesh instanceof THREE.InstancedMesh && mesh.instanceColor) {
      const pool = new THREE.InstancedMesh(mesh.geometry, depth, 0);
      pool.instanceColor = mesh.instanceColor;
      casters.add(pool);
    }
    // Three carries the colour map into the PCF depth program even on
    // opaque instanced fieldstone. Its first shadow can be well outside town.
    const mappedInstances = mesh instanceof THREE.InstancedMesh && !custom;
    if (!custom && !(mesh.castShadow && src.map && (src.alphaTest || mappedInstances))) return;
    if (seen.has(custom ?? src)) return;
    seen.add(custom ?? src);
    if (skinned && mesh.geometry.hasAttribute('aSkinChart')) {
      // The far stand-in is baked. Up close, a worker crossing the camera
      // temporarily blends instead of writing opaque colour.
      extras.add(new THREE.Mesh(mesh.geometry, src));
      const key = src.customProgramCacheKey();
      if (!fades.has(key)) {
        fades.add(key);
        extras.add(new THREE.SkinnedMesh(mesh.geometry, faded(src)));
      }
    }

    // Match the PCF shadow pass, including animated depth and cutout maps.
    const proxy = new THREE.MeshDepthMaterial();
    if (custom instanceof THREE.MeshDepthMaterial) {
      proxy.copy(custom);
      proxy.customProgramCacheKey = () => custom.customProgramCacheKey();
      proxy.onBeforeCompile = custom.onBeforeCompile;
    }
    proxy.map = src.map ?? null;
    proxy.alphaTest = src.alphaTest;
    proxy.side = src.shadowSide ?? (src.side === THREE.DoubleSide ? src.side :
      src.side === THREE.FrontSide ? THREE.BackSide : THREE.FrontSide);
    const Type = skinned ? THREE.SkinnedMesh : THREE.Mesh;
    casters.add(mappedInstances ? new THREE.InstancedMesh(mesh.geometry, proxy, 0) : new Type(mesh.geometry, proxy));
  });
  gl.compile(extras, camera, scene);
  const fog = scene.fog;
  try {
    scene.fog = null;
    gl.compile(casters, camera, scene);
  } finally {
    scene.fog = fog;
  }
}
