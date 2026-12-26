/** Place a burst of damage labels without forcing DOM layout on each hit.
 * Occupied labels use centre X/Y and half-extents. Plate Y is the bottom of
 * the overhead plate. HUD exclusions are ordinary LTRB rectangles. */
export function reserveFloat(
  x: number, y: number, hw: number, hh: number,
  width: number, height: number, occupied: number[], plates: number[], keep: number[],
  previous = -1,
): number {
  for (let j = previous < 0 ? 0 : -1; j < 19; j++) {
    if (j === previous) continue;
    const slot = j < 0 ? previous : j;
    const i = slot%3, level = Math.floor(slot/3);
    const px = x + (i===0 ? 0 : i===1 ? -1 : 1)*Math.max(40,hw*2.07);
    const py = y + (level===0 ? 0 : (level%2 ? -1 : 1)*Math.ceil(level/2))*Math.max(30,hh*2.1);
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
    occupied.push(px,py,hw,hh);
    return slot;
  }
  return -1;
}
