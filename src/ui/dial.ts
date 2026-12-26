/** The visible chart follows Rook until an edge enters view. There it
 * pans inland, keeping the chevron clear of the rim even in a corner. */
export function dialCentre(x:number, z:number, half:number, radius:number) {
  const extent=half-radius;
  const dx=Math.max(-extent, Math.min(extent,x))-x;
  const dz=Math.max(-extent, Math.min(extent,z))-z;
  const shift=Math.min(1,radius*.62/(Math.hypot(dx,dz)||1));
  return { x:x+dx*shift, z:z+dz*shift };
}

/** Last point on a ray within a round dial. All arguments relative to the
 * dial centre. When the player is offset a radial clamp misdirects them. */
export function dialReach(ax:number, ay:number, bx:number, by:number, radius:number) {
  if (bx*bx+by*by<=radius*radius) return 1;
  const dx=bx-ax, dy=by-ay, a=dx*dx+dy*dy;
  if (!a) return 0;
  const h=dx*ax+dy*ay;
  return Math.max(0,(-h+Math.sqrt(Math.max(0,h*h+a*(radius*radius-ax*ax-ay*ay))))/a);
}
