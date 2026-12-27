import * as THREE from 'three';
import { clamp01, lerp, smooth, TAU } from '../core/util';
import type { Game } from '../game';
import { worldMat } from '../gfx/material';
import type { Npc } from '../systems/npcs';
import { Work } from '../systems/npcs/routines';
import { parcelMark } from './handcart';
import { movingWire, PIVOT, SLOT, wireFrame, wireHeight } from './north-wire-art';
import { spareWedge } from './shift-fixtures';

const hand = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
const START = 2.7, AT_SLOT = 9.25, RELEASE = 10.57, DROP = 10.93;
const OPERATE = 1.87;
const offset = (job: Work) => (job.elapsed + job.period / 2) % job.period;

/** Mounted on the cart and landing, entirely outside the collision world.
 * The porter's clock drives the whole handoff. He can stop for a chat, a
 * passing freighter or a player in his way without the hook leaving early. */
export class NorthWire {
  private mark = new THREE.Vector3();
  private root = new THREE.Group();
  private frame?: THREE.Mesh;
  private rig?: ReturnType<typeof movingWire>;
  private crew = false;
  private previous = -1;
  private greeting = -1;
  private away = true;
  private paint?: THREE.Mesh['material'];

  constructor(private game: Game, private group: THREE.Group, private hob: Npc, private delivery: Work,
    private parcel: THREE.Mesh, private fit: (n: Npc, m: THREE.Mesh) => void) {
    parcelMark(delivery, true, this.mark);
    if (game.state.flag('shift_hob')) this.open();
  }

  private open() {
    const n = this.hob;
    // The town rig may already be baked when the rope reaches Hob. Retire
    // the stable crate and its far copy together. The speaker, interaction
    // and all the camera/visibility handling still belong to the same NPC.
    n.prop?.removeFromParent();
    n.farProp?.removeFromParent();
    n.prop = n.farProp = null;
    n.idle = 'stand';
    n.y = .055;
    n.job = new Work({
      kind: 'wire', seconds: this.delivery.period, at: [-21.04, -11.81, Math.PI - .05],
      tend: (work, n, dt) => this.tend(work, n, dt),
    }, n);
    n.ipos.set(n.x, n.y + .6, n.z);
    this.root.name = 'Hob’s North Wire';
    this.group.add(this.root);
  }

  private tend(job: Work, n: Npc, dt: number) {
    const t = offset(this.delivery);
    if (job.elapsed < DROP && t >= DROP && t - job.elapsed <= .15 && dt) job.completed++;
    job.elapsed = t;
    job.action = null;
    job.t = 0;
    job.pitch = 0;
    job.yaw = n.baseYaw;
    if (n.dist > 17) this.away = true;
    // Take up slack, send the load and recall the empty trolley.
    const pull = t - (t < 4 ? OPERATE : t < 10 ? 4.51 : 11.48);
    if (pull >= 0 && pull < 1.54) {
      job.action = 'interact'; job.t = pull / 1.54; job.pitch = -.21;
      return;
    }
    if (this.away && n.dist < 11 && !this.game.cameraRig.cine) {
      this.greeting = 0;
      this.away = false;
    }
    if (this.greeting >= 0) {
      const p = this.game.player.pos;
      job.yaw = Math.atan2(p.x - n.x, p.z - n.z);
      job.action = 'wave'; job.t = this.greeting / 1.8;
      if ((this.greeting += dt) >= 1.8) this.greeting = -1;
      return;
    }
    // Watch the hook leave the paving and follow the box into the chute.
    job.yaw += 1.28 * (smooth(5.46, 6.65, t) - smooth(10.5, 11.36, t))
      + .88 * (smooth(13, 14, t) - smooth(18, 19, t));
    job.pitch = t < OPERATE ? -.36 : .43 * (1 - smooth(18, 19, t));
    if (t > 7.18 && t < 9.18) { job.action = 'point'; job.t = (t - 7.18) / 2; }
  }

  update(party: boolean, talk: Npc | null) {
    const { game, hob, delivery, parcel } = this, { state } = game;
    if (!hob.job) {
      if (!state.flag('shift_hob')) return;
      this.open();
    }
    const crew = !!state.flag('shift_crew');
    hob.title = party ? 'Off duty' : crew ? 'Relief crew' : 'North Wire rigger';
    // The close-up in the return film has its own performer. Leave the
    // dance floor to that shot, then carry on in the square after a skip.
    if (party && game.hooks.storyScene?.() === 'return') {
      if (hob.rig) hob.rig.root.visible = false;
      if (hob.proxy) hob.proxy.visible = false;
    }
    const p = game.player.pos, d = Math.hypot(p.x + 26.7, p.z + 13.42);
    this.root.visible = d < 49;
    const t = party ? -1 : offset(delivery);
    const claimed = !party && delivery.elapsed >= delivery.period / 2 && delivery.lift === 0;
    if (claimed) {
      // Once it's on the wire, Dobbin's personal camera fade and distance
      // must no longer make the parcel disappear.
      if (!this.paint) { this.paint = parcel.material; parcel.material = worldMat(); }
      parcel.visible = this.root.visible && t < DROP;
    } else if (this.paint) { parcel.material = this.paint; this.paint = undefined; }
    const before = this.previous;
    this.previous = t;
    if (!this.root.visible) return;
    if (!this.frame || this.crew !== crew) {
      this.crew = crew;
      const geometry = wireFrame(this.mark, crew);
      if (this.frame) {
        this.frame.geometry.dispose();
        this.frame.geometry = geometry;
      } else {
        this.frame = new THREE.Mesh(geometry, worldMat());
        this.frame.receiveShadow = true;
        this.root.add(this.frame);
        this.rig = movingWire();
        this.root.add(...Object.values(this.rig));
      }
    }
    if (!hob.prop && hob.rig && state.flag('shift_wedge')) {
      const wedge = spareWedge();
      wedge.castShadow = false;
      this.fit(hob, wedge);
      hob.prop = wedge;
      hob.rig.sockets.handL.add(wedge);
    }
    this.animate(t, claimed);
    if (before < 0 || talk || party || game.cameraRig.cine || t - before > .15) return;
    const crossed = (at: number) => before < at && t >= at;
    if (crossed(START) && hob.dist < 14) game.sfx('rope_creak', { pos: this.mark, vol: .41, pitch: 1.09 });
    if (crossed(DROP) && d < 17) game.sfx('crate_bump', { pos: this.rig!.grab.position, vol: .36, pitch: 1.16 });
  }

  private animate(t: number, claimed: boolean) {
    const { hob, mark, parcel, delivery } = this;
    const { trolley, grab, rope, handle, drum } = this.rig!;
    handle.visible = hob.dist < 22 || !!hob.guest;
    if (handle.visible) {
      hand.set(-20.85, 1.28, -12.26);
      if (hob.rig && hob.lod < 2 && hob.pose.action === 'interact' && !hob.guest) {
        const k = hob.pose.actionT;
        hob.rig.sockets.handR.getWorldPosition(handle.position);
        hand.lerp(handle.position, smooth(.18, .33, k) * (1 - smooth(.53, .77, k)));
      }
      hand.sub(PIVOT);
      handle.position.copy(PIVOT);
      handle.scale.y = hand.length();
      handle.quaternion.setFromUnitVectors(up, hand.normalize());
    }
    const returning = t > AT_SLOT;
    const leg = returning ? clamp01((t - 12.22) / 6.15) : clamp01((t - 5.21) / (AT_SLOT - 5.21));
    const u = returning ? 1 - smooth(0, 1, leg) : smooth(0, 1, leg);
    const x = lerp(mark.x, SLOT.x, u), z = lerp(mark.z, SLOT.z, u);
    const yaw = Math.atan2(SLOT.z - mark.z, mark.x - SLOT.x);
    const rail = wireHeight(u);
    trolley.position.set(x, rail, z);
    trolley.rotation.set(0, yaw, -Math.atan((.34 + 1.4 * u) / (mark.x - SLOT.x)), 'YXZ');
    // The short load lags behind the wheels on the way out and passes
    // beneath them on braking. The hook is still at both contact marks.
    const swing = this.game.fx.calm ? 0 : Math.sin(leg * TAU) * (returning ? -.073 : .135);
    const reach = smooth(.43, 2.47, t) - smooth(START, 5.21, t);
    const lower = smooth(AT_SLOT, 10.44, t) - smooth(10.99, 12.22, t);
    const y = lerp(lerp(rail - 1.38, mark.y, reach), SLOT.y + .07, lower);
    grab.position.set(x + swing * Math.cos(yaw), y + .34, z - swing * Math.sin(yaw));
    const turn = smooth(3.48, 5.21, t) - smooth(17.22, 18.4, t);
    grab.rotation.y = lerp(delivery.yawAlong, yaw + Math.PI, turn);
    rope.position.set(x, rail - .354, z);
    const fall = rope.position.y - grab.position.y - .167;
    rope.rotation.set(0, yaw, Math.atan2(swing, fall), 'YXZ');
    rope.scale.y = Math.hypot(fall, swing);
    drum.rotation.x = (rope.scale.y + u * (mark.x - SLOT.x)) / .168;
    if (claimed && parcel.visible) {
      const free = Math.max(0, t - RELEASE);
      parcel.position.copy(grab.position);
      parcel.position.y -= .34 + 4.905 * free * free;
      parcel.rotation.y = grab.rotation.y;
    }
  }
}
