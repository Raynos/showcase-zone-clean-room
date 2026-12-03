import * as THREE from 'three/webgpu';
import { Fn, fog, uniform, positionWorld, cameraPosition, vec4, float, length, max, min, exp, abs, clamp, dot, pow, mix, select } from 'three/tsl';
import { FOGX } from '../material';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/**
 * The yard's height and sun-scatter fog (gfx/material.ts `yardFog`) as the scene's fog node:
 * height falloff integrated along the view ray, a sun-side colour, and aerial perspective toward
 * the colour of deep air. Driven by the same FOGX block and FogExp2 the environment writes.
 */
export class YardFog {
  readonly x = [0, 1, 2, 3].map(() => uniform(new THREE.Vector4()));
  readonly color = uniform(new THREE.Color());
  readonly density = uniform(0.002);
  readonly node: N;

  constructor() {
    const [f0, f1, f2, f3]: N[] = this.x;
    const yf: N = Fn(() => {
      const fv: N = positionWorld.sub(cameraPosition);
      const fd: N = length(fv);
      const fdir: N = fv.div(max(fd, 1e-4));
      const hf: N = f0.w;
      const camH: N = clamp(cameraPosition.y.sub(f2.x), -40, 400);
      const t: N = hf.mul(fdir.y);
      const integ: N = select(abs(t).greaterThan(1e-4), float(1).sub(exp(t.negate().mul(fd))).div(t), fd);
      const od: N = this.density.mul(exp(hf.negate().mul(camH))).mul(integ).add(f2.z.mul(fd));
      const f: N = min(float(1).sub(exp(od.negate())), f2.y);
      const s: N = pow(max(dot(fdir, f0.xyz), 0), f1.w);
      // aerial perspective: the further off a thing is, the more of the sky's own blue lies in front of it
      const air: N = mix(this.color, f3.xyz, float(1).sub(exp(fd.negate().mul(f3.w))));
      return vec4(mix(air, f1.xyz, s), f);
    })();
    this.node = fog(yf.xyz, yf.w);
  }

  sync(src: THREE.FogExp2 | null) {
    for (let i = 0; i < 4; i++) (this.x[i].value as THREE.Vector4).copy(FOGX[i]);
    if (src) { (this.color.value as THREE.Color).copy(src.color); this.density.value = src.density; }
  }
}
