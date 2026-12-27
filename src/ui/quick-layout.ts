/** Keep a press anchored to the same control, even if a browser bar
 * leaves too little height for the normal fan. All coordinates are CSS px. */
export interface WheelInsets { t: number; r: number; b: number; l: number }
export type WheelSide = -1 | 0 | 1;
type Point = { x: number; y: number };

/** The dead zone travels with the finger that opened the wheel, even
 * on a long prompt. A ring may have several choices on the same ray. */
export function wheelChoice(points: Point[], ring: boolean, start: Point, x: number, y: number) {
  const dx = x - start.x, dy = y - start.y;
  if (Math.hypot(dx, dy) <= 26) return -1;
  let hot = -1, best = 30;
  points.forEach((p, i) => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < best) { best = d; hot = i; }
  });
  if (ring || hot >= 0) return hot;
  const a = Math.atan2(dy, dx);
  best = .42;
  points.forEach((p, i) => {
    const b = Math.atan2(p.y - start.y, p.x - start.x);
    const d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    if (d < best) { best = d; hot = i; }
  });
  return hot;
}
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const arc = .72 * Math.PI;

export function wheelLayout(n: number, ox: number, oy: number, dir: number, top: number, w: number, h: number, safe: WheelInsets) {
  const left = safe.l, right = w - safe.r, bottom = h - safe.b;
  const width = right - left, height = bottom - safe.t;
  // Adjacent centres stay 54px apart as the fan grows.
  const radius = n < 2 ? 102 : Math.max(102, 27 / Math.sin(arc / (2 * (n - 1))));
  const reach = Math.sin(arc / 2) * radius + 34;
  const points: { x: number; y: number; side: WheelSide }[] = [];
  const side = dir < 0 ? -1 : 1;
  if (reach * 2 <= bottom - Math.max(top, safe.t) || width < 430) {
    // Slide the arc as a whole, including space for long weapon names.
    const label = Math.min(112, Math.floor(width - radius * (1 - Math.cos(arc / 2)) - 80));
    const edge = n === 1 ? radius : Math.cos(arc / 2) * radius;
    const cx = side < 0 ? clamp(ox, left + radius + label + 40, right + edge - 34)
      : clamp(ox, left - edge + 34, right - radius - label - 40);
    const cy = clamp(oy, Math.max(top, safe.t) + reach, bottom - reach);
    for (let i = 0; i < n; i++) {
      const a = n === 1 ? 0 : (i / (n - 1) - .5) * arc;
      points.push({ x: cx + side * Math.cos(a) * radius, y: cy + Math.sin(a) * radius, side });
    }
    return { cx, cy, radius, label, ring: false, points };
  }

  // On a short landscape screen wrap the second half of the fan back
  // around the thumb. Names sit outside the ring on their own side.
  const r = n <= 6 ? 93 : n <= 8 ? 103 : 116;
  const label = Math.min(98, Math.floor(width / 2 - r - 40));
  const edge = r + label + 40;
  const cx = clamp(ox, left + edge, right - edge);
  const cy = safe.t + height / 2;
  const count = n === 11 ? 10 : n, first = Math.ceil(count / 2);
  for (let i = 0; i < count; i++) {
    const inward = i < first, k = inward ? i : count - i - 1, size = inward ? first : count - first;
    const reach = Math.min(height / 2 - 31, r * (size === 2 ? .7 : size === 3 ? .84 : .92));
    const dy = size < 2 ? 0 : reach * (2 * k / (size - 1) - 1);
    const sign = (inward ? side : -side) as WheelSide;
    points.push({ x: cx + sign * Math.sqrt(r * r - dy * dy), y: cy + dy, side: sign });
  }
  // Reserve the centre for the final action if both sides are full.
  if (n > count) points.push({ x: cx, y: cy, side: 0 });
  return { cx, cy, radius: r, label, ring: true, points };
}
