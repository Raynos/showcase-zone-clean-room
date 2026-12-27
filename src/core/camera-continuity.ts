import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { clamp } from './util';

const inverse = new Quaternion(), desired = new Vector3(), next = new Vector3();
const turn = new Quaternion(), backup = new Vector3(), eye = new Vector3();
const up = new Vector3(0,1,0), offset = new Vector3(), dir = new Vector3();
const detours = [[0,1],[-1,0],[1,0],[-.7,.7],[.7,.7],[0,-1]];
const shifts = [.07,.14,.28,.56];
const sideTurns = [0,.05,-.05,.1,-.1,.18,-.18];
type Reach = (focus: Vector3, direction: Vector3, distance: number) => number;
type Visible = (subject: Vector3, lens: Vector3, view: Quaternion) => boolean;

/**
 * The boom in view space describes Rook's place on screen and distance
 * from the eye. Carry it across changes of shoulder, cover and target.
 * This lets the shot follow a drag or a moving player without lagging
 * behind either. Only displacements within the shot need a speed limit.
 */
export class CameraContinuity {
  static readonly speed = 7; // metres per second along an unobstructed boom
  private readonly boom = new Vector3();

  update(cam: PerspectiveCamera, focus: Vector3, dt: number, resume: boolean, reach: Reach,
    view: Quaternion, step: number, subject: Vector3 | null, visible: Visible, limit: number) {
    inverse.copy(cam.quaternion).invert();
    desired.subVectors(cam.position,focus).applyQuaternion(inverse);
    const from = this.boom.length(), to = desired.length();
    if (resume && from > 1.5 && to > 1.5) {
      // Use the usual 7 m/s extension in both directions, with a faster
      // approach for large deficits. A real obstruction can shorten it now.
      const goal = Math.min(to,limit);
      const speed = CameraContinuity.speed;
      const range = clamp(goal, from - Math.max(speed,(from-goal)*6)*dt, from + speed*dt);
      next.copy(this.boom).divideScalar(from);
      offset.copy(desired).divideScalar(to);
      const gap = next.distanceTo(offset);
      const shift = 1.9*dt;
      const cut = view.angleTo(cam.quaternion) > step+.0001;
      if (cut || gap > shift || range !== to || subject && !visible(subject,cam.position,cam.quaternion)) {
        next.lerp(offset, gap > shift ? shift/gap : 1).normalize();
        turn.copy(view).rotateTowards(cam.quaternion,step);
        let fit = this.fit(cam,focus,range,reach,subject,visible);
        // If even the nearest detour is blocked and the solver wants a
        // hard cut, try a short side shot at the edge of the frame first.
        if (!fit && cut && view.angleTo(cam.quaternion)>.5) {
          for (const margin of sideTurns) {
            turn.setFromAxisAngle(up,margin).multiply(view);
            if (this.fit(cam,focus,Math.min(2.4,to,range),reach,subject,visible,true)) { fit = true; break; }
          }
        }
        if (fit) {
          cam.quaternion.copy(turn);
          return;
        }
      }
    }
    this.boom.copy(desired);
  }

  private fit(cam: PerspectiveCamera, focus: Vector3, range: number, reach: Reach,
    subject: Vector3 | null, visible: Visible, rescue = false) {
    const h = (rescue ? .94 : .89)*Math.tan(cam.fov*Math.PI/360), w = h*cam.aspect;
    // The old line can start grazing a jamb as the player moves. Try
    // small changes of framing before yielding to the hard collision cut.
    let best = Infinity, distance = 0;
    for (let i=-1; i<detours.length*(rescue ? 1 : shifts.length); i++) {
      offset.copy(next);
      if (i>=0) {
        const [x,y] = detours[i%detours.length];
        const d = rescue ? 2 : shifts[Math.floor(i/detours.length)];
        offset.x = clamp(offset.x+x*d,-w*offset.z,w*offset.z);
        offset.y = clamp(offset.y+y*d,-h*offset.z,h*offset.z);
        offset.normalize();
      }
      if (Math.abs(offset.x)>w*offset.z || Math.abs(offset.y)>h*offset.z) continue;
      dir.copy(offset).applyQuaternion(turn);
      const cost = offset.distanceTo(next)*range;
      if (cost>=best) continue;
      const d = reach(focus,dir,range);
      if (d<1.7 || cost+range-d>=best) continue;
      eye.copy(focus).addScaledVector(dir,d);
      // Prefer a small detour to losing an attacker, but don't cross
      // the whole arena to keep a distant or newly selected one in view.
      const score = cost+range-d+(subject && !visible(subject,eye,turn) ? 1.5 : 0);
      if (score<best) { backup.copy(offset); best=score; distance=d; }
      if (best<=.001) break;
    }
    if (distance) {
      this.boom.copy(backup).multiplyScalar(distance);
      cam.position.copy(this.boom).applyQuaternion(turn).add(focus);
    }
    return distance>0;
  }
}
