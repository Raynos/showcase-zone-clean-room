import { Color } from 'three';
import { smooth } from '../core/util';
import { Geo } from '../gfx/geo';
import { worldMat } from '../gfx/material';
import { ARENA } from './layout';

const amber = new Color(0xe68039), teal = new Color(0x63f4d0), idle = new Color(0x755740);
type Cell = { first: number; end: number; phase: number; side: number; last: number };

/** The borrowed load leaves each carriage only when its new shoe is touching
 * the beam. Independently advancing the two jacks also covers a failed pull. */
export const CONTACT = 1 / 3;
export const jackTravel = (age: number) => 3 * smooth(0, CONTACT, age);
export const carriageTravel = (age: number) => {
  const t = age - CONTACT;
  return t <= 0 ? 0 : .99 * smooth(.04, .51, t) + .074 * Math.sin(t * 25) * Math.exp(-t * 5);
};

/** Inlaid ceramics carry the pressure reading down both uprights, then to
 * the handwheel. A short chase uses the six seconds already on the bell.
 * Everything is on one mesh, including the floor-height witness marks. */
export function hallSignals(foot: number, depth: number, ventX: number, ventZ: number) {
  const geo = new Geo(), cells: Cell[] = [];
  function mark(side: number, phase: number, draw: () => void) {
    const first = geo.vertexCount;
    draw();
    cells.push({ first, end: geo.vertexCount, side, phase, last: -1 });
  }
  const inlay = { color: 0x755740 };
  for (const side of [0, 1]) {
    const x = (side ? 1 : -1) * foot, z = depth + 1.41;
    // Paired chevrons descend to the collar around the foot of the brace.
    for (let j = 0; j <= 14; j++) {
      const y = 10.96 - j * .706;
      mark(side, .46 * j/14, () => {
        for (const s of [-1,1]) geo.box(.62, .168, .138, {
          at:[x + s * .29, y, z], rot:[0, 0, s * .37], ...inlay,
        });
      });
    }
    // Distinct from the circular damage tells. Stops at the iron plinth.
    const dx = ventX - x, dz = ventZ - z, angle = Math.atan2(dx,dz);
    for (let j = 0; j < 14; j++) {
      const k = (j + 1.4) / 16.8;
      mark(side, .52 + .46*j/13, () => {
        geo.at(x + dx*k, .047, z + dz*k, angle, () => {
          for (const s of [-1,1]) geo.box(.313, .024, .118, { at:[s*.132,0,0],rot:[0,s*.56,0],...inlay });
        });
      });
    }
  }
  mark(-1, 1, () => {
    for (const y of [.49,.644,.798]) geo.cyl(.263,.263,.069,10,{at:[ventX,y,ventZ],...inlay});
  });
  const mesh = geo.mesh(worldMat(), false);
  mesh.name = 'Relief • pressure gauges';
  mesh.position.set(ARENA.x, ARENA.y, ARENA.z);
  const { color, aEmit } = mesh.geometry.attributes;
  let lastProgress = -1, lastSides = -1;
  function update(sides: number, progress: number, flashes: number) {
    if (progress === lastProgress && sides === lastSides) return;
    lastProgress = progress;
    lastSides = sides;
    for (const cell of cells) {
      const accepted = cell.side === -1 ? progress >= 1 : !!(sides & (1 << cell.side));
      const upright = cell.phase < .5;
      const reached = accepted && (upright || progress >= cell.phase);
      const c = reached ? teal : upright ? amber : idle;
      const wave = progress === 0 || progress === 1 ? 0 : Math.max(0, 1 - Math.abs(progress - cell.phase) / .092);
      const intensity = reached ? .67 + 2.13 * flashes * wave * wave : upright ? .42 : .03;
      if (intensity === cell.last) continue;
      cell.last = intensity;
      for (let i = cell.first; i < cell.end; i++) {
        color.setXYZ(i, c.r, c.g, c.b);
        aEmit.setX(i, intensity);
      }
    }
    color.needsUpdate = aEmit.needsUpdate = true;
  }
  update(0,0,0);
  return { mesh, update };
}
