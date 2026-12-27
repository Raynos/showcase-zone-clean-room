/** Place a burst of damage labels without forcing DOM layout on each hit.
 * Occupied labels use centre X/Y and half-extents. Plate Y is the bottom of
 * the overhead plate. HUD exclusions are ordinary LTRB rectangles. */
export function reserveFloat(
  x: number, y: number, hw: number, hh: number,
  width: number, height: number, occupied: number[], plates: number[], keep: number[],
  previous = -1,
): number {
  if (2*hw + 4 > width || 2*hh + 4 > height) return -1;
  // Prefer three columns over the impact. For a wide caption by the edge,
  // keep its end on screen. A crowded burst can also spill to either side.
  const centre = Math.min(width-hw-2, Math.max(hw+2, x));
  const stride = Math.max(40,hw*2.07);
  let anchorX = centre, anchorY = y;
  let bestX = 0, bestY = 0, best = -1, distance = Infinity;
  for (let j = previous < 0 ? 0 : -1; j < 31; j++) {
    if (j === previous) continue;
    const slot = j < 0 ? previous : j;
    const outer = slot >= 21;
    const i = outer ? (slot%2 ? -2 : 2) : (slot%3===0 ? 0 : slot%3===1 ? -1 : 1);
    const level = outer ? Math.floor((slot-21)/2) : Math.floor(slot/3);
    const px = centre + i*stride;
    const py = y + (level===0 ? 0 : (level%2 ? -1 : 1)*Math.ceil(level/2))*Math.max(30,hh*2.1);
    if (j < 0) { anchorX = px; anchorY = py; }
    if (px < hw+2 || px>width-hw-2 || py<hh+2 || py>height-hh-2) continue;
    let hit = false;
    for (let k=0; k<occupied.length; k+=4) {
      if (Math.abs(occupied[k]-px)<occupied[k+2]+hw+1 && Math.abs(occupied[k+1]-py)<occupied[k+3]+hh+1) { hit=true; break; }
    }
    for (let k=0; !hit && k<plates.length; k+=4) {
      if (Math.abs(plates[k]-px)<plates[k+2]/2+hw && py-hh<plates[k+1] && py+hh>plates[k+1]-plates[k+3]) hit=true;
    }
    for (let k=0; !hit && k<keep.length; k+=4) {
      if (px+hw>keep[k] && px-hw<keep[k+2] && py+hh>keep[k+1] && py-hh<keep[k+3]) hit=true;
    }
    if (hit) continue;
    // When a moving bar forces a label out of its place, move to the
    // closest free space instead of snapping back across the fighter.
    const d = (px-anchorX)**2 + (py-anchorY)**2;
    if (d < distance) {
      bestX = px; bestY = py; best = slot; distance = d;
      if (j < 0 || previous < 0) break;
    }
  }
  if (best >= 0) occupied.push(bestX,bestY,hw,hh);
  return best;
}
