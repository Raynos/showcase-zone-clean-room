import * as THREE from 'three';
import type { Game } from '../game';
import type { WalkingRoute } from './route';
import { bearing, navigation, routeLook, type Trail } from './navigation';

const COUNT = 6, FIRST = 2.8, SPACING = 3.1;
// Profile of a stamped brass arrow, from the tail toward the point.
const bands = [
  [-.22,-.17,0x332314], [-.17,-.12,0xffc34b], [-.12,-.04,0x392b18],
  [-.04,.12,0xffc34b], [.12,.17,0xfff4b8], [.17,.22,0x392b18],
] as const;
const VERTS = bands.length * 6;

/** Sample only the first few strides. The atlas path can continue across a
 * closed gate or an out-of-reach ledge. Never draw a shortcut across either. */
export function strides(g: Game, walk: Pick<WalkingRoute,'clear'>, path: Trail) {
  const result: { x:number; y:number; z:number; dx:number; dz:number }[] = [];
  let from: Trail['points'][number] = g.player.pos, gap = FIRST;
  for (let i = 1; i < path.points.length && result.length < COUNT; i++) {
    const end = path.points[i];
    const span = Math.hypot(end.x-from.x,end.z-from.z);
    if (span > .01) {
      const dx = (end.x-from.x)/span, dz = (end.z-from.z)/span;
      let last = from;
      while (gap <= span) {
        const x = from.x + dx*gap, z = from.z + dz*gap;
        const y = g.terrain.h(x,z), floor = g.ground.ground(x,y,z);
        if (!floor || floor.ny < .76 || Math.abs(floor.drop) > .42) return result;
        const at = { x,y:y-floor.drop,z,dx,dz };
        if (!walk.clear(last,at) || Math.abs(last.y-at.y) > Math.hypot(last.x-x,last.z-z)*.78+.18)
          return result;
        result.push(at);
        if (result.length === COUNT) return result;
        last = at;
        gap += SPACING;
      }
      if (end.lock || !walk.clear(last,end)) break;
      gap -= span;
    } else if (end.lock) break;
    from = end;
  }
  return result;
}

/** A Route press leaves a short, world-fixed impression on the actual road.
 * No path tracing or physics during the fade. The marks use ordinary depth
 * testing so a wall, passer-by or Rook can hide them. */
export class RouteMarks {
  private xyz = new THREE.BufferAttribute(new Float32Array(COUNT * VERTS * 3),3);
  private rgba = new THREE.BufferAttribute(new Float32Array(COUNT * VERTS * 4),4);
  private mesh: THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  private n = 0;
  private time = 0;
  private still = false;
  private goal = '';
  private source: Trail['goal'] | string | null = null;

  constructor(private g: Game, private walk: Pick<WalkingRoute,'clear'>) {
    const geo = new THREE.BufferGeometry(), faces: number[] = [];
    const tints = bands.map(b => new THREE.Color(b[2]));
    for (let i=0; i<COUNT*VERTS; i+=6) {
      const tint = tints[(i/6)%bands.length];
      for (let k=0; k<6; k++) this.rgba.setXYZW(i+k,tint.r,tint.g,tint.b,0);
      for (const k of [i,i+2]) faces.push(k,k+2,k+3,k,k+3,k+1);
    }
    geo.setIndex(faces);
    geo.setAttribute('position',this.xyz.setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color',this.rgba.setUsage(THREE.DynamicDrawUsage));
    this.mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
      vertexColors:true, transparent:true, depthWrite:false,
    }));
    this.mesh.name = 'Route stamps';
    this.mesh.visible = this.mesh.frustumCulled = false;
    g.scene.add(this.mesh);
  }

  // Show the next few strides at the first changes of direction. Wait
  // for the street to be in view. Only a Route press can turn the camera.
  private shown = new Set<string>();
  introduce(leg: 'chase' | 'report' | 'gallery' | 'seals' | 'home') {
    if (this.shown.has(leg)) return;
    const g = this.g;
    if (!g.started || g.paused || g.hud.away || g.panels?.isOpen || g.mobs.inCombat ||
        g.hooks?.storyScene?.() || navigation(g).pin) return;
    const next = routeLook(g);
    if (!next || Math.abs(bearing(g.player.pos, next, g.cameraRig.yaw)) > .75) return;
    this.shown.add(leg);
    if (!this.n) this.show(!!g.view?.still);
  }

  show(still: boolean) {
    const g=this.g, nav=navigation(g), path=nav.trail;
    const steps = path && routeLook(g) && !g.hud.away ? strides(g,this.walk,path) : [];
    this.n=steps.length;
    this.mesh.visible=!!this.n;
    this.mesh.geometry.setDrawRange(0,this.n * bands.length * 12);
    if (!path || !this.n) return false;
    this.goal=path.goal.label;
    this.source=nav.pin ?? g.quests.tracked;
    this.time=0;
    this.still=still;
    let v=0;
    for (const p of steps) {
      const base = g.terrain.h(p.x,p.z);
      for (const [back,front] of bands) {
        for (const side of [-1,0,1]) {
          for (const off of [back,front]) {
            const f = off + (side ? -.16 : .18), r = side*.51;
            const x=p.x+p.dx*f-p.dz*r, z=p.z+p.dz*f+p.dx*r;
            this.xyz.setXYZ(v++,x,p.y+.095+g.terrain.h(x,z)-base,z);
          }
        }
      }
    }
    this.xyz.needsUpdate=true;
    this.update(0);
    // The surveyed path can bend before the first stamp. In that case
    // reveal it, but do not direct the runner through the inside corner.
    const {pos} = g.player, x = path.next.x - pos.x, z = path.next.z - pos.z;
    const span = Math.hypot(x,z), first = steps[0];
    return span >= FIRST && Math.hypot(first.x-pos.x-FIRST*x/span, first.z-pos.z-FIRST*z/span) < .02;
  }

  update(dt: number) {
    if (!this.n) return;
    const g=this.g, nav=navigation(g);
    const was=this.time;
    this.time+=dt;
    if (this.time>=4 || g.hud.away || (nav.pin ?? g.quests.tracked)!==this.source ||
        nav.trail?.goal.label!==this.goal || !routeLook(g)) {
      this.n=0;
      this.mesh.visible=false;
      return;
    }
    if (this.still ? was > 0 : was > .5 && this.time < 3.4) return;
    for (let i=0; i<this.n; i++) {
      const reveal=Math.max(0,(this.time-.06*i)*6);
      const opacity=this.still ? .92 : .92*Math.min(1,reveal,(4-this.time)*1.7);
      for (let j=i*VERTS; j<(i+1)*VERTS; j++) this.rgba.setW(j,opacity);
    }
    this.rgba.needsUpdate=true;
  }
}
