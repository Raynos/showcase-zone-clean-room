import * as THREE from 'three';
import { TAU, rand } from '../core/util';
import { ITEMS, RARITY_COLOR } from '../data/items';
import type { Game } from '../game';
import { WorldMaterial } from '../gfx/material';
import { salvageGeometry } from '../entities/salvage';

interface Orb { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; kind: 'scrip' | 'item'; id: string; n: number; color: number; spin: number; settled: boolean; rest?: THREE.Quaternion; marker?: 'strongbox' }
const MAX = 96;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

const UP = new THREE.Vector3(0, 1, 0), contactNormal = new THREE.Vector3();
const RANK = Object.keys(RARITY_COLOR);

/** Loot that bursts out of kills and chests, bounces, then flies to the player. */
export class Loot {
  private orbs: Orb[] = [];
  private meshes = new Map<string, THREE.InstancedMesh>();
  private material = new WorldMaterial();
  private chime = 0; private chain = 0;
  constructor(private game: Game) {}
  private batch(id: string) {
    let mesh = this.meshes.get(id);
    if (!mesh) {
      mesh = new THREE.InstancedMesh(salvageGeometry(id), this.material, MAX);
      mesh.name = 'salvage-' + id;
      mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.game.scene.add(mesh);
      this.meshes.set(id, mesh);
    }
    return mesh;
  }
  private push(pos: { x: number; y: number; z: number }, kind: 'scrip' | 'item', id: string, n: number, color: number, power: number, marker?: 'strongbox') {
    if (this.orbs.length >= MAX) {
      if (!n) return;
      // too many on the ground: just bank it
      if (kind === 'scrip') this.game.state.addScrip(n); else this.game.state.addItem(id, n);
      return;
    }
    const a = Math.random() * TAU, sp = rand(1.5, 4) * power;
    this.orbs.push({ x: pos.x, y: pos.y + 0.5, z: pos.z, vx: Math.cos(a) * sp, vy: rand(5, 9) * Math.sqrt(power), vz: Math.sin(a) * sp, t: 0, kind, id, n, color, spin: rand(0, TAU), settled: false, marker });
  }
  /** Scatter scrip as several coins. */
  scrip(pos: { x: number; y: number; z: number }, amount: number, power = 1) {
    if (amount <= 0) return;
    const coins = Math.min(8, Math.max(1, Math.round(Math.sqrt(amount) / 1.6)));
    let left = amount;
    for (let i = 0; i < coins; i++) {
      const n = i === coins - 1 ? left : Math.max(1, Math.round(amount / coins));
      left -= n;
      if (n > 0) this.push(pos, 'scrip', '', n, 0xffc83a, power);
    }
  }
  item(pos: { x: number; y: number; z: number }, id: string, n = 1, power = 1, marker?: 'strongbox') {
    const def = ITEMS[id];
    if (!def) return;
    this.push(pos, 'item', id, n, parseInt(RARITY_COLOR[def.rarity].slice(1), 16), power, marker);
  }
  /** The strongbox manifest is already in the save. Show its contents with
   * the same rolling, settling and pickup animation, with no second payout. */
  showDelivery(pos: THREE.Vector3, ids: string[], power: number) {
    for (let i = 0; i < 6; i++) this.push(pos, 'scrip', '', 0, 0xffc83a, power);
    for (const id of ids) this.item(pos, id, 0, power, 'strongbox');
  }
  update(dt: number) {
    const g = this.game, p = g.player.pos;
    this.chime -= dt;
    if (this.chime < -1.2) this.chain = 0;
    for (const mesh of this.meshes.values()) mesh.count = 0;
    let w = 0;
    for (let i = 0; i < this.orbs.length; i++) {
      const o = this.orbs[i];
      o.t += dt;
      const dx = p.x - o.x, dy = p.y + 1 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dy, dz);
      const magnet = o.t > 0.55 && d < 9 && !g.player.dead;
      if (magnet) {
        const sp = Math.min(30, 7 + o.t * 22);
        o.settled = false; o.rest = undefined;
        o.vx = (dx / (d || 1)) * sp; o.vy = (dy / (d || 1)) * sp; o.vz = (dz / (d || 1)) * sp;
      } else if (!o.settled) {
        o.vy -= 24 * dt;
        const gy = g.groundY(o.x, o.z, o.y + 0.5) + this.clearance(o);
        if (o.y < gy) {
          o.y = gy;
          o.vy = Math.abs(o.vy) > 2 ? -o.vy * 0.45 : 0;
          o.vx *= 0.6; o.vz *= 0.6;
          if (o.vy === 0) {
            o.settled = true; o.vx = o.vz = 0;
            this.seat(o);
          }
        }
      }
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      if (magnet && d < 0.9) {
        if (o.kind === 'scrip' && o.n) g.state.addScrip(o.n);
        else if (o.n) {
          o.n -= g.state.addItem(o.id, o.n);
          if (o.n > 0) { o.t = -3; o.vy = 5; this.orbs[w++] = o; continue; }
        }
        _p.set(o.x, o.y, o.z);
        g.fx.pickup(_p, o.color);
        if (this.chime <= 0) { this.chime = 0.05; this.chain = Math.min(10, this.chain + 1); g.sfx(o.kind === 'scrip' ? 'coin' : 'pickup', { pitch: 1 + this.chain * 0.05 }); }
        continue;
      }
      if (o.t > 90) { if (o.kind === 'scrip' && o.n) g.state.addScrip(o.n); continue; }
      if (o.kind === 'item') {
        if (magnet) g.fx.tail(o, o, o.color, 'loot');
        else if (o.settled) {
          const rank = RANK.indexOf(ITEMS[o.id].rarity);
          const close = g.camera.position.distanceToSquared(_p.set(o.x, o.y, o.z)) < 14 * 14;
          if (!close) g.fx.lootMarker(o.x, o.y, o.z, o.color, rank, o.t - .6);
          else if (rank > 0) {
            // Under inspection the salvage model carries the read, with one short glint in its rarity colour.
            // Offset by position so separate pieces catch the light at different moments.
            const phase = o.t + Math.abs(o.x + o.z) * .47;
            if (Math.floor(phase / 2.2) !== Math.floor((phase - dt) / 2.2)) {
              _p.y += .15;
              g.fx.play('loot.mote', _p, undefined, o.color, .22);
            }
          }
        }
      }
      if (!o.settled) o.spin += dt * 4;
      const roll = o.settled ? 0 : o.spin;
      _m.compose(_p.set(o.x, o.y, o.z), o.rest ?? _q.setFromEuler(_e.set(roll, o.spin, 0)), _s.setScalar(1));
      const mesh = this.batch(o.id || 'scrip');
      mesh.setMatrixAt(mesh.count++, _m);
      this.orbs[w++] = o;
    }
    this.orbs.length = w;
    for (const mesh of this.meshes.values()) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
    }
  }
  private seat(o: Orb) {
    const probe = .14, rayY = o.y + .35;
    const h = (dx: number,dz: number) => this.game.groundY(o.x+dx,o.z+dz,rayY);
    const centre = h(0,0);
    // At a ledge, use the face supporting the piece. Ignore the drop past its edge.
    const sample = (dx: number,dz: number) => {
      const y = h(dx,dz);
      return Math.abs(y-centre) < probe ? y : centre;
    };
    contactNormal.set(sample(-probe,0)-sample(probe,0),2*probe,sample(0,-probe)-sample(0,probe)).normalize();
    o.rest = new THREE.Quaternion().setFromUnitVectors(UP,contactNormal)
      .multiply(_q.setFromAxisAngle(UP,o.spin));
    o.y = centre + this.clearance(o)/contactNormal.y;
  }
  private clearance(o: Orb) {
    const bounds = this.batch(o.id || 'scrip').geometry.boundingBox!;
    return 0.012 - bounds.min.y;
  }
}
