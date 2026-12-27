/** Steering starts outside an 8 px disc. Consume only the disc, even
 * when the browser delivers a whole swipe in a single event. After
 * crossing, small reverse movements must work for fine aim. */
export function steerTouch(
  press: { sx: number; sy: number; lx: number; ly: number; aim: boolean },
  x: number, y: number, input: { dragLook(dx: number, dy: number): void },
) {
  if (!press.aim) {
    const dx = x - press.sx, dy = y - press.sy, distance = Math.hypot(dx, dy);
    if (distance <= 8) return;
    press.lx = press.sx + dx * 8 / distance;
    press.ly = press.sy + dy * 8 / distance;
    press.aim = true;
  }
  if (x !== press.lx || y !== press.ly) input.dragLook(x - press.lx, y - press.ly);
  press.lx = x; press.ly = y;
}
