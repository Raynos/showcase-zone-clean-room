/** Screen coordinates of an actor's projected crown and the dimensions of
 * its caption at scale 1. A marked quest can also be typeset on one line. */
interface PlateSize {
  x: number; y: number; w: number; h: number; sc: number;
  marked: boolean; compact: boolean; canShift: boolean;
}

/** Claim one box (centre x, bottom, width, height), shared with damage
 * numbers. The anchor must stay under its own caption, even at the rim.
 * Returns 1 for a column, 2 for a compact line, 0 for no readable place. */
export function reservePlate(
  p: PlateSize, left: number, top: number, right: number, bottom: number,
  keep: number[], boxes: number[],
): 0 | 1 | 2 {
  if (p.x < left || p.x > right || p.y < top || p.y > bottom) return 0;
  // First try the two centred layouts. Only then shift sideways around a
  // HUD panel. Quiet background names may stack, but never drift sideways.
  for (let pass = 0; pass < (p.canShift ? 2 : 1); pass++) {
    for (let row = 0; row <= +p.marked; row++) {
      const w = (p.w + row * 30) * p.sc + 7;
      // The diamond bobs upwards. A little hysteresis keeps it folded when
      // an idle animation grazes the compass or a second name.
      const h = (row ? 26 : p.h) * p.sc + (p.marked && !row ? p.compact ? 16 : 8 : 4);
      if (w > right-left || p.y-h < top) continue;
      const hw = w/2;
      // The compact diamond sits at the end of a line pointing inward.
      // Keep the badge over the same person as the camera pans.
      const offset = row * (p.x>(left+right)/2 ? -1 : 1) * (p.w+5)*p.sc/2;
      const base = Math.min(right-hw, Math.max(left+hw, p.x+offset));
      const slide = p.canShift ? hw-3 : 0;
      for (let dir = 0; dir < (pass ? 2 : 1); dir++) {
        let x = base, y = p.y;
        const sign = dir ? 1 : -1;
        for (let step = 0; step < 6; step++) {
          if (Math.abs(p.x-x)>slide+.01 || x-hw<left-.01 || x+hw>right+.01 || y-h<top || p.y-y>Math.max(24, h*1.25)) break;
          let hit = false;
          for (let i=0; i<keep.length; i+=4) {
            if (x+hw<=keep[i] || x-hw>=keep[i+2] || y<=keep[i+1] || y-h>=keep[i+3]) continue;
            if (pass) x = (sign<0 ? keep[i] : keep[i+2]) + sign * (hw+1);
            else y = keep[i+1]-1;
            hit = true;
            break;
          }
          if (hit) continue;
          for (let i=0; i<boxes.length; i+=4) {
            if (Math.abs(boxes[i]-x)>=(boxes[i+2]+w)/2 || y<=boxes[i+1]-boxes[i+3] || y-h>=boxes[i+1]) continue;
            // Even a bar moved around the minimap may need to stack.
            const above = boxes[i+1]-boxes[i+3]-1;
            if (pass && (p.y-above>Math.max(24,h*1.25) || above-h<top)) x = boxes[i] + sign * ((boxes[i+2]+w)/2+1);
            else y = above;
            hit = true;
            break;
          }
          if (!hit) {
            boxes.push(x,y,w,h);
            return row ? 2 : 1;
          }
        }
      }
    }
  }
  return 0;
}
