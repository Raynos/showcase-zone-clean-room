import { Vector3, Vector4, type Object3D } from 'three';
import type { RobotPose } from './types';

/** Secondary motion only. Combat owns the root impulse, hit stop and stagger. */
export class Impact {
  private damage = -1;
  private age = 1;
  private crush = false;
  private alternate = false;
  private dead = false;
  private strength = 0;
  // Light strikes twist the mechanism open. Heavy blows drive it into its stops.
  snap = 0;
  compress = 0;
  spring = 0;
  side = 1;
  x = 0;
  z = -1;
  private axis = new Vector3();
  readonly wave = { value: new Vector4(0, 0, 0, 0) };

  update(dt: number, p: RobotPose, root: Object3D, mass: number) {
    const dying = p.action === 'death';
    const loss = p.damage - this.damage;
    const hit = this.damage >= 0 && loss > 0 && p.action !== 'spawn' && !this.dead;
    this.damage = p.damage;
    this.age += dt;
    if (p.action === 'spawn') this.age = 1;
    if (hit || (dying && !this.dead)) {
      // Use the actual roll and pitch combat wrote on this hit. During a
      // scripted lean, or on a fixed rig, use the bearing of the attacker.
      const dx = -root.rotation.z, dz = root.rotation.x;
      const force = Math.hypot(dx,dz);
      if (force > .015 && (dying || p.action === 'idle' || p.action === 'move' || p.action === 'stagger')) {
        this.x = dx / force; this.z = dz / force;
      } else {
        this.x = -Math.sin(p.aimYaw); this.z = -Math.cos(p.aimYaw);
      }
      this.alternate = !this.alternate;
      this.side = Math.abs(this.x) > .18 ? Math.sign(this.x) : this.alternate ? 1 : -1;
      this.crush = loss >= .16 || p.action === 'stagger' || p.action === 'broken' || dying;
      this.strength = (this.crush ? 1 : .76) * mass;
      // A burn tick makes the lamp gutter without wrenching a limb.
      if (p.status === 'burn' && !dying && force < .015) this.strength *= .12;
      this.age = 0;
    }
    this.dead = dying;
    const u = Math.min(1, this.age / (this.crush ? .39 : .245));
    const committed = p.action === 'windup' || p.action.startsWith('attack');
    const strength = this.strength * (committed ? .28 : dying ? .56 : 1);
    const shock = strength * Math.min(1,.52 + u*5) * (1-u)**2;
    this.snap = this.crush ? 0 : shock * this.side;
    this.compress = this.crush ? shock : 0;
    this.spring = shock * Math.sin(9*u);
    const flash = Math.min(1,this.age / .155);
    this.wave.value.set(this.x,this.z,flash,this.strength * (1-flash)**2);
  }

  /** Tip a whole mechanism away from the blow without changing the facing of the mob. */
  tip(part: Object3D, angle: number) {
    part.quaternion.setFromAxisAngle(this.axis.set(this.z,0,-this.x),angle);
  }
}
