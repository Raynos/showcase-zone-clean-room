import * as THREE from 'three';
import fit from './spectacle-fit.json';

let surface: THREE.BufferGeometry | undefined;

function lensPair() {
  const positions: number[] = [], indices: number[] = [];
  const segments = 32, rings = 3;
  for (const side of [-1, 1]) {
    const center = positions.length / 3;
    positions.push(side * fit.eyeX, fit.eyeY, fit.eyeZ + fit.crown);
    for (let ring = 1; ring <= rings; ring++) {
      const radius = ring / rings;
      const start = positions.length / 3;
      for (let i = 0; i < segments; i++) {
        const angle = 2 * Math.PI * i / segments;
        const dx = fit.radiusX * radius * Math.cos(angle);
        const dy = fit.radiusY * radius * Math.sin(angle);
        positions.push(side * fit.eyeX + dx, fit.eyeY + dy,
          fit.eyeZ - side * fit.wrap * dx + fit.tilt * dy + fit.crown * (1 - radius * radius));
        const a = start + i, b = start + (i + 1) % segments;
        if (ring === 1) indices.push(center, a, b);
        else indices.push(a - segments, a, b, a - segments, b, b - segments);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** The player's view through the lenses is already in the colour buffer. Blend
 * the reflection of the yard's sky probe over it at an air/glass interface. */
export function spectacleLenses(body: THREE.Material) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff, metalness: 1, roughness: .075, transparent: true, depthWrite: false,
  });
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
      diffuseColor.a *= .043 + .957 * pow(1.0 - facing, 5.0);
      #include <opaque_fragment>`);
  };
  const mesh = new THREE.Mesh(surface ??= lensPair(), mat);
  mesh.name = 'Spectacle lenses';
  mesh.onBeforeRender = () => { mat.opacity = body.opacity; };
  return mesh;
}
