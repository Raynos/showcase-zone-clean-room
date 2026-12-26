import type { Game } from '../game';
import { navigation } from '../systems/navigation';
import { dialReach } from './dial';
export { floorInfo, floorPlan, interiorFit } from './floor';
type Project = (v: number) => number;

/** Draw the route through the actual gate sides and swept first corner.
 * Dashes turn red at the first sealed connection, even if a later road is clear. */
export function drawTrail(g: Game, c: CanvasRenderingContext2D, x: Project, z: Project, mini = false, radius = 104) {
  const route = navigation(g).trail;
  if (!route || route.points.length < 2) return;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const pp = route.points;
  const seal = pp.findIndex(p => p.lock);
  for (const pass of [0,1]) {
    c.lineWidth = pass ? (mini ? 3.2 : 2.7) : (mini ? 6 : 5.7);
    c.setLineDash(pass ? (mini ? [6,5] : [6,4]) : []);
    const line = (start: number, end: number, closed: boolean) => {
      if (start >= end) return;
      c.strokeStyle = pass ? closed ? '#ff8e69' : '#ffe48f' : 'rgba(29, 21, 14, .85)';
      c.beginPath();
      for (let i = start; i <= end; i++) {
        const p = i ? pp[i] : g.player.pos;
        if (i === start) c.moveTo(x(p.x), z(p.z)); else c.lineTo(x(p.x), z(p.z));
      }
      c.stroke();
    };
    line(0, seal < 0 ? pp.length-1 : seal, false);
    if (seal >= 0) line(seal, pp.length-1, true);
  }
  c.setLineDash([]);
  const point = pp[1], p = g.player.pos;
  const focus = mini ? route.goal.aim ?? point : point;
  const ax = x(p.x), ay = z(p.z), dx = x(focus.x)-ax, dy = z(focus.z)-ay;
  const distance = Math.hypot(dx,dy);
  const limit = mini ? dialReach(ax-radius,ay-radius,ax+dx-radius,ay+dy-radius,radius-19) : 1;
  // Keep the bearing clear of Rook's 11px chevron as the turn approaches.
  const ratio = mini && distance > .01 ? Math.max(limit, 21 / distance) : limit;
  c.translate(ax + dx*ratio, ay + dy*ratio);
  c.fillStyle = '#ffdc82'; c.strokeStyle = '#3f2516'; c.lineWidth = 2;
  const r = mini ? 7 : 5;
  c.beginPath(); c.moveTo(0,-r); c.lineTo(r,0); c.lineTo(0,r); c.lineTo(-r,0); c.closePath(); c.stroke(); c.fill();
  const up = point.y - p.y;
  if (Math.abs(up) > 1.5) {
    c.lineWidth = 3; c.strokeStyle = '#fff5ce';
    const y = up > 0 ? -1 : 1;
    c.beginPath(); c.moveTo(-5,y*(r+4)); c.lineTo(0,y*(r+9)); c.lineTo(5,y*(r+4)); c.stroke();
  }
  c.restore();
}
