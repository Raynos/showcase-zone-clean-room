import type { ModelMaterial } from '../../gfx/models';

/** Cast grain, exposed primer and iron oxide, measured in bind-pose metres so
 * the surface rides a turning part. The bake still supplies the joints and AO. */
export function foundryFinish(mat: ModelMaterial, metres: number) {
  const compile = mat.onBeforeCompile;
  const baseKey = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => baseKey + '|foundry-iron';
  mat.onBeforeCompile = (shader, renderer) => {
    compile.call(mat, shader, renderer);
    shader.uniforms.uCastingScale = { value: 1 / metres };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uCastingScale; varying vec2 vCasting;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCasting = vec2(position.x + position.z*.47, position.y + position.z*.58) * uCastingScale;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vCasting;
        float flake, pitting, foundryMetal, castRelief;`)
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
        vec4 deposit = texture2D(uNoise,vCasting*.74);
        vec4 grain = texture2D(uNoise,vCasting*2.31+vec2(.24,.61));
        float paint = smoothstep(.12,.29,vMR.x)*(1.0-smoothstep(.60,.81,vMR.x));
        foundryMetal = smoothstep(.1,.27,vMR.x)*(1.0-smoothstep(.02,.3,vEmit));
        float edge = smoothstep(4.,18.,length(fwidth(normalize(vNormal)))/max(length(fwidth(vViewPosition)),.001));
        flake = smoothstep(.598,.69,deposit.r*.58+grain.g*.22+grain.a*.20+edge*.065)*paint;
        pitting = smoothstep(.56,.72,deposit.g*.45+grain.r*.35+grain.a*.20)*foundryMetal;
        diffuseColor.rgb *= 1.0+foundryMetal*(.39*(deposit.r-.5)+.23*(grain.a-.5));
        vec3 oxide = mix(vec3(.082,.055,.035),vec3(.21,.17,.122),grain.r);
        diffuseColor.rgb = mix(diffuseColor.rgb,oxide,flake*.84);
        diffuseColor.rgb = mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.63,.48,.37),pitting*.56);
        castRelief = foundryMetal*(grain.r*.0018+grain.a*.0006-flake*.0015);`)
      .replace('float roughnessFactor = roughness * gTA.a * mix(1.0, 0.5, uWet);',
        'float roughnessFactor = mix(roughness * gTA.a, .81, max(flake,pitting)*.7) * mix(1.0,.5,uWet);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 castX = dFdx(-vViewPosition), castY = dFdy(-vViewPosition);
        vec3 castS = cross(castY,normal), castT = cross(normal,castX);
        float castDet = dot(castX,castS);
        normal = normalize(max(abs(castDet),1e-9)*normal -
          sign(castDet)*(dFdx(castRelief)*castS + dFdy(castRelief)*castT));`);
  };
}
