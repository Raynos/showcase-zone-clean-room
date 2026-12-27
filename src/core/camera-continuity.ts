import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { clamp } from './util';

const advance = new Vector3(), ahead = new Vector3(), lead = new Vector3();
const inverse = new Quaternion(), desired = new Vector3(), next = new Vector3();
const turn = new Quaternion(), backup = new Vector3(), eye = new Vector3();
const up = new Vector3(0,1,0), offset = new Vector3(), dir = new Vector3();
const marked = new Vector3(), incoming = new Vector3();
const detours = [[0,1],[-1,0],[1,0],[-.7,.7],[.7,.7],[0,-1]];
const shifts = [.07,.14,.28,.56];
const ledge = [0,.25,-.25,.5,-.5,.75,-.75];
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
  static readonly shortBoom = 3.3;
  private readonly lastFocus = new Vector3();
  private readonly boom = new Vector3();

  update(cam: PerspectiveCamera, focus: Vector3, dt: number, resume: boolean, reach: Reach,
    view: Quaternion, step: number, subject: Vector3 | null, visible: Visible, limit: number,
    selected: Vector3 | null = null, anticipate = false) {
    inverse.copy(cam.quaternion).invert();
    desired.subVectors(cam.position,focus).applyQuaternion(inverse);
    const from = this.boom.length(), to = desired.length();
    advance.subVectors(focus,this.lastFocus);
    this.lastFocus.copy(focus);
    if (resume && from > 1.5 && to > 1.5) {
      // Use the usual 7 m/s extension in both directions, with a faster
      // approach for large deficits. A real obstruction can shorten it now.
      // On a long shot, a roll can clear the near edge of a stack
      // before the camera can follow. Probe 120 ms along the current
      // orbit. This can only bring the lens in. Never anticipate while
      // showing a warning, during a drag or across a teleport.
      if (anticipate && subject && step>0 && dt>0 && from>4 && to>5 && limit===Infinity &&
          advance.lengthSq() > (CameraContinuity.speed*dt)**2 && advance.lengthSq() < (16*dt)**2) {
        const frames = .12/dt;
        ahead.copy(focus).addScaledVector(advance,frames);
        turn.copy(view).rotateTowards(cam.quaternion,step);
        dir.copy(this.boom).applyQuaternion(view);
        lead.copy(this.boom).applyQuaternion(turn).lerp(dir,-frames).normalize();
        if (lead.y>=0 && reach(ahead,lead,from)<from*.65) limit = CameraContinuity.shortBoom;
      }
      const goal = Math.min(to,limit);
      const speed = CameraContinuity.speed;
      const pull = Math.max(speed*dt, (from-goal)*6*dt);
      // Spread a forced contraction over the available approach.
      const catchUp = limit < Infinity ? Math.min(1/3,15*dt)*(from-goal) : 0;
      let range = clamp(goal, from - Math.max(pull,catchUp), from + speed*dt);
      next.copy(this.boom).divideScalar(from);
      offset.copy(desired).divideScalar(to);
      // A turn can lag behind the orbit when the marked fighter and a
      // second attack split across a phone. Solve in the view we can
      // actually reach this frame, then sweep the resulting boom as usual.
      const split = selected && subject && selected.distanceToSquared(subject)>1 && offset.z>.5 && limit===Infinity;
      const lateral = offset.x;
      if (split) {
        turn.copy(view).rotateTowards(cam.quaternion,step);
        range = this.shareWidth(cam,focus,selected,subject,range,Math.min(from+speed*dt,to+2.4));
      }
      const gap = next.distanceTo(offset);
      const shift = 1.9*dt;
      const cut = view.angleTo(cam.quaternion) > step+.0001;
      if (Math.abs(offset.x-lateral)>.0001 || cut || gap > shift || range !== to ||
          subject && !visible(subject,cam.position,cam.quaternion)) {
        next.lerp(offset, gap > shift ? shift/gap : 1).normalize();
        if (!split) turn.copy(view).rotateTowards(cam.quaternion,step);
        let fit = this.fit(cam,focus,range,reach,subject,visible);
        // A passing post can exhaust both ordinary margins together.
        // Spend the last sliver of frame before collapsing the distance.
        if (!fit && subject) fit = this.fit(cam,focus,range,reach,subject,visible,true);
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

  private shareWidth(cam: PerspectiveCamera, focus: Vector3, selected: Vector3, threat: Vector3,
    range: number, reach: number) {
    const width = .86*Math.tan(cam.fov*Math.PI/360)*cam.aspect;
    inverse.copy(turn).invert();
    marked.subVectors(selected,focus).applyQuaternion(inverse);
    incoming.subVectors(threat,focus).applyQuaternion(inverse);
    // At depth z each fighter allows an interval of eye positions,
    // x ± width*(z - fighter.z). Pull back until the intervals touch,
    // allowing .4 m beyond each centre for the attacking limbs.
    const depth = .5*((Math.abs(marked.x-incoming.x)+.8)/width + marked.z + incoming.z);
    range = Math.max(range,Math.min(depth/offset.z,reach));
    const z = range*offset.z, margin = .87*width*z;
    const room = width*Math.max(0,z-marked.z), edge = width*Math.max(0,z-incoming.z);
    // If they still cannot fit, give the wind-up priority, keeping
    // Rook inside the frame throughout the change of shoulder.
    const x = clamp(offset.x*range,marked.x-room,marked.x+room);
    offset.x = clamp(clamp(x,incoming.x-edge,incoming.x+edge),-margin,margin)/range;
    offset.normalize();
    return range;
  }

  private fit(cam: PerspectiveCamera, focus: Vector3, range: number, reach: Reach,
    subject: Vector3 | null, visible: Visible, rescue = false) {
    const h = (rescue ? .94 : .89)*Math.tan(cam.fov*Math.PI/360), w = h*cam.aspect;
    // The old line can start grazing a jamb as the player moves. Try
    // small changes of framing before yielding to the hard collision cut.
    let best = Infinity, distance = 0;
    const count = rescue ? detours.length+ledge.length : detours.length*shifts.length;
    for (let i=-1; i<count; i++) {
      offset.copy(next);
      // Before crossing to the far shoulder, look for clearance over
      // the top at a few points between the left and right corners.
      if (rescue && i>=detours.length) {
        offset.set(w*ledge[i-detours.length],h,1).normalize();
      } else if (i>=0) {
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
