import { Vector3 } from 'three';
import { lerp } from '../core/util';
import type { Raw } from './props';
import { TCELL, type Terrain } from './terrain';

export type Sample = [x: number, z: number, lift: number, shade: number];

/**
 * Drape a convex part of a bed over the actual terrain triangles. A bank
 * can rise several metres in a single cell. Split the plan at each grid
 * edge, then on the NW–SE diagonals (x - z constant). Interpolate lift
 * above ground, so neither a low lip nor a buried edge bridges a gully.
 */
export function skin(raw: Raw, t: Terrain, patch: Sample[], scale: number) {
  const normal = new Vector3(), edge = new Vector3();
  function draw(points: Sample[]) {
    const ring = points.map(([x, z, lift]): [number, number, number] => [x, t.h(x, z) + lift, z]);
    const a = ring[0];
    for (let i = 2; i < ring.length; i++) {
      const b = ring[i - 1], c = ring[i];
      normal.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      edge.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      normal.cross(edge);
      // Runs can face either side of a valley. Wind towards the sky.
      if (Math.abs(normal.y) < 1e-8) continue;
      const flip = normal.y < 0;
      if (flip) normal.negate();
      const vertex = (j: number) => raw.vp(...ring[j], normal.x, normal.y, normal.z, scale, points[j][3]);
      raw.tri(vertex(0), vertex(flip ? i : i - 1), vertex(flip ? i - 1 : i));
    }
  }

  function cut(points: Sample[], axis: number): void {
    if (points.every(p => p[2] < 0)) return;
    if (axis === 3) return draw(points);

    const coord = (p: Sample) => axis === 2 ? p[0] - p[1] : p[axis];
    const values = points.map(coord);
    // First grid line strictly inside the polygon. The low piece then
    // fits this axis, while the high piece can still span several cells.
    const line = TCELL * Math.ceil((Math.min(...values) + 1e-7) / TCELL);
    if (line >= Math.max(...values) - 1e-7) return cut(points, axis + 1);

    const lo: Sample[] = [], hi: Sample[] = [];
    let a = points[points.length - 1];
    for (const b of points) {
      const da = coord(a) - line, db = coord(b) - line;
      if (da * db < 0) {
        const w = da / (da - db);
        const p = a.map((v, i) => lerp(v, b[i], w)) as Sample;
        lo.push(p); hi.push(p);
      }
      if (db <= 0) lo.push(b);
      if (db >= 0) hi.push(b);
      a = b;
    }
    cut(lo, axis + 1);
    cut(hi, axis);
  }
  cut(patch, 0);
}
