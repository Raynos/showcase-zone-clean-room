import * as THREE from 'three';

/** One sun draw for a small assembly of opaque, single-sided rigid pieces.
 * Only the shadow pass is combined. Each piece keeps its own pose, frustum
 * test and the same CPU-computed model-view transform as a separate draw. */
export function batchRigidCasters(parts: THREE.Mesh[], cascades: () => readonly unknown[], active?: () => number) {
  // Keep a single visibility mask and stay well below WebGL2 uniform limits.
  if (parts.length < 2 || parts.length > 30) return;
  let vertices = 0, count = 0;
  for (const { geometry: g, material: m } of parts) {
    if (Array.isArray(m) || m.side !== THREE.FrontSide || m.transparent || m.alphaTest || m.shadowSide != null) return;
    vertices += g.attributes.position.count;
    count += g.index?.count ?? g.attributes.position.count;
  }
  if (vertices > 65535) return;
  const positions = new Float32Array(vertices * 3), ids = new Uint8Array(vertices);
  const index = new THREE.BufferAttribute(new Uint16Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  let base = 0;
  const ranges = parts.map(({geometry: g}, i) => {
    const p = g.attributes.position;
    positions.set(p.array, base * 3);
    ids.fill(i, base, base + p.count);
    const indices = new Uint16Array(g.index?.count ?? p.count);
    for (let j = 0; j < indices.length; j++) indices[j] = base + (g.index ? g.index.array[j] : j);
    base += p.count;
    return indices;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('part', new THREE.BufferAttribute(ids, 1));
  geo.setIndex(index);
  const matrices = parts.map(() => new THREE.Matrix4());
  const depth = new THREE.MeshDepthMaterial();
  depth.customProgramCacheKey = () => 'rigid-casters-' + parts.length;
  depth.onBeforeCompile = shader => {
    shader.uniforms.partView = {value: matrices};
    shader.vertexShader = `attribute float part; uniform mat4 partView[${parts.length}];\n` +
      shader.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = partView[int(part)] * vec4(transformed, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      `);
  };
  const batch = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  batch.name = 'Rigid casters';
  batch.castShadow = true;
  batch.customDepthMaterial = depth;
  let last = 0;
  batch.intersectsFrustum = f => {
    if (!cascades().includes(f)) return false;
    const enabled = active ? active() : -1;
    let mask = 0;
    for (let i = 0; i < parts.length; i++) {
      if ((enabled & (1 << i)) && parts[i].visible && parts[i].intersectsFrustum(f)) mask |= 1 << i;
    }
    if (!mask) return false;
    if (mask !== last) {
      let n = 0;
      for (let i = 0; i < parts.length; i++) if (mask & (1 << i)) {
        index.array.set(ranges[i], n);
        n += ranges[i].length;
      }
      geo.setDrawRange(0, n);
      index.clearUpdateRanges();
      index.addUpdateRange(0, n);
      index.needsUpdate = true;
      last = mask;
    }
    return true;
  };
  batch.onBeforeShadow = (_renderer, _object, _view, camera) => {
    for (let i = 0; i < parts.length; i++) matrices[i].multiplyMatrices(camera.matrixWorldInverse, parts[i].matrixWorld);
  };
  if (!active) for (const m of parts) m.castShadow = false;
  return batch;
}

/** Standalone, rigid props (crates, bridge sections, moving platforms).
 * Keep the original colour draws. Only borrow the sun pass while the same
 * mesh and vertex data are still live, after the normal distance cuts. */
export function looseCasters(scene: THREE.Scene, material: THREE.Material, cascades: () => readonly unknown[]) {
  const entries = [];
  for (const child of scene.children) {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh ||
        mesh.material !== material || !mesh.castShadow || mesh.customDepthMaterial || mesh.children.length ||
        mesh.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow ||
        mesh.onAfterShadow !== THREE.Object3D.prototype.onAfterShadow) continue;
    const g = mesh.geometry, p = g.attributes.position, index = g.index;
    if (!index || !(p instanceof THREE.BufferAttribute) || !(p.array instanceof Float32Array) ||
        p.itemSize !== 3 || p.count > 2000 || g.morphAttributes.position) continue;
    entries.push({mesh, g, p, index, posVersion: p.version, indexVersion: index.version});
  }
  const batches: {batch: THREE.Mesh; parts: typeof entries; active: {mask: number}}[] = [];
  for (let i = 0; i < entries.length; i += 30) {
    const parts = entries.slice(i, i + 30);
    const active = {mask: 0};
    const batch = batchRigidCasters(parts.map(p => p.mesh), cascades, () => active.mask);
    if (batch) batches.push({batch, parts, active});
  }
  return {
    begin(uncast: THREE.Object3D[]) {
      for (const b of batches) {
        b.active.mask = 0;
        for (let i = 0; i < b.parts.length; i++) {
          const { mesh, g, p, index, posVersion, indexVersion } = b.parts[i];
          if (!mesh.castShadow || !mesh.visible || mesh.parent !== scene || !mesh.frustumCulled ||
              mesh.layers.mask !== 1 || mesh.material !== material || !material.visible || mesh.customDepthMaterial ||
              mesh.geometry !== g || g.attributes.position !== p || p.version !== posVersion || g.index !== index ||
              index.version !== indexVersion || g.drawRange.start || g.drawRange.count < index.count ||
              (mesh.matrixAutoUpdate ? mesh.scale.x * mesh.scale.y * mesh.scale.z : mesh.matrix.determinant()) <= 0) continue;
          mesh.castShadow = false;
          uncast.push(mesh);
          b.active.mask |= 1 << i;
        }
        if (b.active.mask) scene.add(b.batch);
      }
    },
    end() {
      for (const b of batches) if (b.active.mask) scene.remove(b.batch);
    },
  };
}
