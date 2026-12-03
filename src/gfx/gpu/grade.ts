import * as THREE from 'three/webgpu';
import { Fn, uniform, vec2, vec3, vec4, float, max, min, clamp, dot, mix, pow, smoothstep, screenUV, sRGBTransferOETF } from 'three/tsl';
import type { PostState } from '../renderer';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;

/**
 * The game's final pass (gfx/renderer.ts), minus what is not ported yet: exposure, the tone map on
 * the brightest channel, vibrance, saturation, contrast pivoted on grey, shadow and highlight tints,
 * the vignette, the display encode and the coloured toe. Not here: obscurance, bloom, god rays,
 * sharpening, speed blur, chromatic fringe, hurt, flash, fade, letterbox and dither.
 */
export class Grade {
  readonly u = {
    exposure: uniform(1), sat: uniform(1), contrast: uniform(1), vig: uniform(0.4), vib: uniform(0), desat: uniform(0), aspect: uniform(1),
    tint: uniform(new THREE.Color(1, 1, 1)), shadowTint: uniform(new THREE.Color(1, 1, 1)), highTint: uniform(new THREE.Color(1, 1, 1)),
    lift: uniform(new THREE.Vector4()),
  };

  /** The graded, display-encoded picture of a linear HDR input. */
  node(input: N): N {
    const u: N = this.u;
    const aces = (x: N): N => clamp(x.mul(x.mul(2.51).add(0.03)).div(x.mul(x.mul(2.43).add(0.59)).add(0.14)), 0, 1);
    return Fn(() => {
      const cc: N = screenUV.sub(0.5);
      let col: N = input.rgb.mul(u.exposure);
      // tone map on the brightest channel so a strong warm light keeps its hue, eased toward the per-channel curve
      const m: N = max(col.r, max(col.g, col.b));
      col = mix(col.mul(aces(vec3(m)).r.div(max(m, 1e-4))), aces(col), smoothstep(2.5, 6, m).mul(0.45).add(0.4));
      const l: N = dot(col, vec3(0.2126, 0.7152, 0.0722));
      const mx: N = max(col.r, max(col.g, col.b)), mn: N = min(col.r, min(col.g, col.b));
      const vib: N = u.vib.mul(float(1).sub(mx.sub(mn).div(max(mx, 1e-3)))).mul(smoothstep(0.02, 0.3, l));
      col = mix(vec3(l), col, u.sat.add(vib).mul(float(1).sub(u.desat.mul(0.75))));
      // contrast pivoted on diffuse grey
      const grey = 0.18;
      const value: N = clamp(l, 1e-5, 1 - 1e-5);
      const odds: N = pow(value.mul(1 - grey).div(float(1).sub(value).mul(grey)), u.contrast);
      const graded: N = odds.mul(grey).div(odds.mul(grey).add(1 - grey));
      col = col.mul(graded.div(value));
      col = col.mul(mix(u.shadowTint, u.highTint, smoothstep(0, 0.8, l))).mul(u.tint);
      const a: N = vec2(1, float(1).div(max(u.aspect, 0.6)));
      const r2: N = dot(cc.mul(a), cc.mul(a));
      col = col.mul(mix(1, smoothstep(0.75, 0.12, r2.mul(1.9)), u.vig));
      col = sRGBTransferOETF(max(col, 0));
      // the toe: the darkest values sit on a coloured floor
      const lg: N = clamp(dot(col, vec3(0.2126, 0.7152, 0.0722)), 0, 1);
      const k: N = float(1).sub(lg).pow(2);
      col = col.add(u.lift.xyz.mul(u.lift.w.mul(k).mul(k)));
      return vec4(col, 1);
    })();
  }

  sync(p: PostState, aspect: number) {
    const u = this.u;
    u.exposure.value = p.exposure; u.sat.value = p.saturation; u.contrast.value = p.contrast; u.vig.value = p.vignette;
    u.vib.value = p.vibrance; u.desat.value = p.desat; u.aspect.value = aspect;
    (u.tint.value as THREE.Color).copy(p.tint); (u.shadowTint.value as THREE.Color).copy(p.shadowTint); (u.highTint.value as THREE.Color).copy(p.highTint);
    (u.lift.value as THREE.Vector4).copy(p.lift);
  }
}
