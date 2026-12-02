// Estimate nearby occlusion from the resolved scene depth. The intermediate
// stores both obscurance and eye depth for the edge-aware upsample.
export const obscuranceShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D tDepth;
  uniform vec2 uPixel, uHalfFrustum, uClip;
  float eyeDepth(vec2 uv) {
    float depth = texture2D(tDepth, uv).r;
    return uClip.x * uClip.y / mix(uClip.y, uClip.x, depth);
  }
  vec3 viewPoint(vec2 uv) {
    float z = eyeDepth(uv);
    return vec3((uv*2.0-1.0)*uHalfFrustum*z, -z);
  }
  void main() {
    vec3 p = viewPoint(vUv);
    float z = -p.z;
    if (z > 48.0) { gl_FragColor = vec4(0.0,z,0.,1.); return; }
    // Choose the nearer depth slope on each axis. At a silhouette the other
    // side can be on a distant wall and would turn the normal sideways.
    vec3 left = p-viewPoint(vUv-vec2(uPixel.x,0.));
    vec3 right = viewPoint(vUv+vec2(uPixel.x,0.))-p;
    vec3 down = p-viewPoint(vUv-vec2(0.,uPixel.y));
    vec3 up = viewPoint(vUv+vec2(0.,uPixel.y))-p;
    vec3 n = normalize(cross(abs(left.z)<abs(right.z)?left:right,
                             abs(down.z)<abs(up.z)?down:up));
    // Limit the sample footprint in tight portraits. A small contact at a
    // collar or eyelid should stay small as the lens moves closer.
    float radius = min(.92, max(.065, 70.0*uPixel.y*uHalfFrustum.y*z));
    vec2 projected = .5*radius/(uHalfFrustum*z);
    float rotation = dot(mod(floor(gl_FragCoord.xy),2.0),vec2(1.5708,3.14159));
    float sum = 0.0;
    for (int i=0;i<AO_TAPS;i++) {
      float t = (float(i)+.55)/float(AO_TAPS);
      float a = rotation+float(i)*2.39996;
      vec2 q = vUv+projected*t*vec2(cos(a),sin(a));
      if (min(q.x,q.y)<0.0 || max(q.x,q.y)>1.0) continue;
      vec3 v = viewPoint(q)-p;
      float distance2 = dot(v,v);
      float horizon = max(0., dot(n,v)-radius*.012)*inversesqrt(distance2+.00001);
      float falloff = max(0., 1.0-distance2/(radius*radius));
      sum += horizon*falloff*falloff;
    }
    float obscured = min(.56, sum*(2.1/float(AO_TAPS)))*(1.-smoothstep(30.,48.,z));
    gl_FragColor = vec4(obscured,z,0.,1.);
  }`;

export const resolveObscurance = /* glsl */ `
  uniform sampler2D tObscurance;
  uniform float uObscurance, uFar;
  float readObscurance(vec2 uv) {
    if (uObscurance<=0.) return 0.;
    float z = uNear*uFar/mix(uFar,uNear,texture2D(tDepth,uv).r);
    if (z>48.) return 0.;
    ivec2 size = textureSize(tObscurance,0);
    vec2 at = uv*vec2(size)-.5;
    ivec2 base = ivec2(floor(at));
    vec2 f = fract(at);
    vec2 total = vec2(0.);
    for (int y=0;y<2;y++) for (int x=0;x<2;x++) {
      vec2 tap = texelFetch(tObscurance,clamp(base+ivec2(x,y),ivec2(0),size-1),0).rg;
      float delta = abs(tap.g-z)/(.006+.018*z);
      float weight = (x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)/(1.+delta*delta*delta*delta);
      total += vec2(tap.r,1.)*weight;
    }
    return uObscurance * total.x / max(.09,total.y);
  }`;
