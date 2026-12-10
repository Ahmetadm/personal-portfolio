// Ashima / Stefan Gustavson 3D simplex noise (MIT).
export const simplex3 = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

export const fieldVertex = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aTo;
attribute float aRand;
attribute float aSize;

uniform float uTime;
uniform float uMix;
uniform float uDisperse;
uniform float uMotion;
uniform float uSize;
uniform float uPixelRatio;
uniform float uAccent;
uniform vec3  uMouse;
uniform float uMouseStrength;
uniform float uScrollVel;

varying float vAccent;
varying float vAlpha;
varying float vHeat;

${simplex3}

void main(){
  // staggered per-particle morph so shapes dissolve and re-form organically
  float m = clamp(uMix * 1.45 - aRand * 0.45, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  vec3 p = mix(aFrom, aTo, m);

  float burst = sin(m * 3.14159265) * uDisperse;
  float t = uTime * 0.07;
  vec3 q = p * 0.55;
  vec3 flow = vec3(
    snoise(q + vec3(t, 0.0, 0.0)),
    snoise(q + vec3(31.4, t, 0.0)),
    snoise(q + vec3(0.0, 57.2, t))
  );
  p += flow * (0.08 * uMotion + burst * 1.9 + abs(uScrollVel) * 0.25);

  vec4 world = modelMatrix * vec4(p, 1.0);

  // pointer: soft repulsion bubble with a slight swirl
  vec3 d = world.xyz - uMouse;
  float dist = length(d.xy);
  float f = smoothstep(1.6, 0.0, dist) * uMouseStrength;
  vec2 dir = normalize(d.xy + 1e-4);
  world.xy += (dir * 0.85 + vec2(-dir.y, dir.x) * 0.35) * f;
  world.z  += f * 0.6;

  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;

  float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + aRand * 1.6) + aRand * 40.0);
  gl_PointSize = uSize * aSize * twinkle * uPixelRatio * (1.0 / -mv.z) * (1.0 + burst * 0.6);

  vAccent = step(1.0 - uAccent, fract(aRand * 7.31));
  vHeat = clamp(f * 1.4 + burst * 0.7, 0.0, 1.0);
  vAlpha = smoothstep(20.0, 3.0, -mv.z) * (0.55 + 0.45 * twinkle);
}`;

export const fieldFragment = /* glsl */ `
uniform vec3 uColorBase;
uniform vec3 uColorAccent;
uniform vec3 uColorHot;
uniform float uOpacity;

varying float vAccent;
varying float vAlpha;
varying float vHeat;

void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float glow = pow(core, 1.8) + pow(core, 6.0) * 0.8;
  vec3 col = mix(uColorBase, uColorAccent, vAccent);
  col = mix(col, uColorHot, vHeat * 0.85);
  col += vec3(pow(core, 10.0) * 0.55);
  gl_FragColor = vec4(col, min(1.0, glow * vAlpha * uOpacity * 1.65));
}`;

export const playVertex = /* glsl */ `
attribute float aSpeed;
attribute float aRand;
uniform float uPixelRatio;
uniform float uSize;
uniform float uTime;
varying float vSpeed;
varying float vRand;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.8 + 0.2 * sin(uTime * 2.0 + aRand * 30.0);
  gl_PointSize = uSize * uPixelRatio * tw * (0.7 + aRand * 0.6) * (1.0 + clamp(aSpeed * 0.08, 0.0, 0.9));
  vSpeed = aSpeed; vRand = aRand;
}`;

export const playFragment = /* glsl */ `
uniform vec3 uColorBase;
uniform vec3 uColorAccent;
uniform vec3 uColorHot;
varying float vSpeed;
varying float vRand;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = pow(smoothstep(0.5, 0.0, d), 1.7);
  float heat = clamp(vSpeed * 0.12, 0.0, 1.0);
  vec3 col = mix(uColorBase, uColorAccent, step(0.9, vRand));
  col = mix(col, uColorHot, heat);
  gl_FragColor = vec4(col, a * (0.85 + heat * 0.15));
}`;

// Parallax sparkles: screen-space stars in depth layers. Nearer ones are bigger, brighter
// and travel faster with scroll; each wraps around vertically so the layer never runs out.
export const sparkleVertex = /* glsl */ `
attribute float aDepth;
attribute float aRand;
uniform float uTime;
uniform float uScroll;
uniform float uAspect;
uniform float uPixelRatio;
uniform float uMotion;
varying float vAlpha;
varying float vAccent;
void main(){
  float speed = mix(0.15, 1.1, aDepth);
  float drift = uTime * 0.012 * (0.4 + aRand) * uMotion;
  float y = fract(position.y - uScroll * speed * uMotion - drift) * 2.2 - 1.1;
  float x = position.x + sin(uTime * 0.2 + aRand * 40.0) * 0.006 * uMotion;
  gl_Position = vec4(x, y, 0.0, 1.0);
  float tw = 0.5 + 0.5 * sin(uTime * (0.8 + aRand * 2.2) + aRand * 60.0);
  tw = mix(1.0, pow(tw, 3.0), uMotion);
  gl_PointSize = mix(1.5, 5.5, aDepth) * uPixelRatio * (0.75 + tw * 0.5);
  vAlpha = mix(0.18, 0.85, aDepth) * (0.25 + tw * 0.75);
  vAccent = step(0.82, aRand);
}`;

export const sparkleFragment = /* glsl */ `
uniform vec3 uColorBase;
uniform vec3 uColorAccent;
uniform float uOpacity;
varying float vAlpha;
varying float vAccent;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float a = pow(core, 2.2) + pow(core, 8.0);
  vec3 col = mix(uColorBase, uColorAccent, vAccent * 0.8);
  gl_FragColor = vec4(col, a * vAlpha * uOpacity * 0.7);
}`;
