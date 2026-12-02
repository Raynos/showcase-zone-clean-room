import * as THREE from 'three';
import { HALF } from '../world/layout';

// One metre per texel across the zone. Each texel records the height at its
// centre on the highest sky-facing roof triangle, including sloping eaves.
const resolution = 512;
const texelsPerMetre = resolution / (HALF * 2);
const openSky = -256;
const toPixel = (v: number) => (v + HALF) * texelsPerMetre - .5;

export class RainCover {
  private heights = new Float32Array(resolution * resolution).fill(openSky);
  readonly texture = new THREE.DataTexture(this.heights, resolution, resolution, THREE.RedFormat, THREE.FloatType);

  constructor() {
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;
    this.texture.needsUpdate = true;
  }

  triangle(positions: Float32Array, a: number, b: number, c: number) {
    const ax = positions[a], az = positions[a+2], ay = positions[a+1];
    const ux = positions[b]-ax, uz = positions[b+2]-az;
    const vx = positions[c]-ax, vz = positions[c+2]-az;
    const det = ux*vz - uz*vx;
    if (Math.abs(det) < .005) return;
    const x0 = Math.max(0, Math.ceil(toPixel(ax + Math.min(0, ux, vx))));
    const x1 = Math.min(resolution - 1, Math.floor(toPixel(ax + Math.max(0, ux, vx))));
    const z0 = Math.max(0, Math.ceil(toPixel(az + Math.min(0, uz, vz))));
    const z1 = Math.min(resolution - 1, Math.floor(toPixel(az + Math.max(0, uz, vz))));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const dx = (x+.5) / texelsPerMetre - HALF - ax;
      const dz = (z+.5) / texelsPerMetre - HALF - az;
      const u = (dx*vz - dz*vx) / det, v = (ux*dz - uz*dx) / det;
      if (u < 0 || v < 0 || u+v > 1) continue;
      const index = z*resolution+x;
      this.heights[index] = Math.max(this.heights[index], ay + u*(positions[b+1]-ay) + v*(positions[c+1]-ay));
    }
  }

  heightAt(x: number, z: number) {
    const i = Math.floor((x+HALF)*texelsPerMetre), j = Math.floor((z+HALF)*texelsPerMetre);
    return i >= 0 && i < resolution && j >= 0 && j < resolution ? this.heights[j*resolution+i] : openSky;
  }
}
