export const NOISE = /* glsl */`
float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm3(vec3 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.02+11.; a*=.5; } return s; }
`
// Aurora curtains: layered slabs sampled with triangle-wave domain-warped noise (folds + vertical rays),
// green at the base fading to blue/violet and a faint pink fringe, drifting slowly. Only evaluated in its sky sector.
export const AURORA = /* glsl */`
float tri(float x){ return clamp(abs(fract(x)-.5), .01, .49); }
vec2 tri2(vec2 p){ return vec2(tri(p.x+tri(p.y*2.)), tri(p.y+tri(p.x*2.))); }
float triNoise(vec2 p, float spd, float t){
  float z=1.8, z2=2.5, rz=0.;
  p *= mat2(.95534,.29552,-.29552,.95534);
  vec2 bp = p;
  for(int i=0;i<4;i++){
    vec2 dg = tri2(bp*1.85)*.75;
    float a = t*spd; dg = mat2(cos(a),sin(a),-sin(a),cos(a))*dg;
    p -= dg/z2; bp *= 1.3; z2 *= .45; z *= .42;
    p *= 1.21 + (rz-1.)*.02;
    rz += tri(p.x+tri(p.y))*z;
    p *= -mat2(.95534,.29552,-.29552,.95534);
  }
  return clamp(1./pow(rz*29., 1.3), 0., .55);
}
vec3 aurora(vec3 d, float t){
  if (d.y < .035) return vec3(0.);
  float a = atan(d.x, -d.z);
  float win = smoothstep(.1,.45,a) * (1.-smoothstep(.95,1.4,a));
  if (win < .01) return vec3(0.);
  vec3 col = vec3(0.), avg = vec3(0.);
  for(int i=0;i<16;i++){
    float fi = float(i)*3.125;
    float h = (.8 + pow(fi,1.4)*.002) / (d.y + .02);
    float rz = triNoise(d.xz*h*.9 + vec2(t*.07, -t*.035), .14, t);
    rz *= .82 + .18*sin(t*.8 + a*22. + fi*.2);              // rays shimmer along the curtain
    vec3 c2 = (sin(1.-vec3(2.15,-.5,1.2) + fi*.043)*.5+.5) * rz;
    avg = mix(avg, c2, .5);
    col += avg * exp2(-fi*.065 - 2.5) * smoothstep(0., 5., fi);
  }
  float el = smoothstep(.035,.12,d.y) * (1. - smoothstep(.34,.65,d.y));
  return col * win * el * 1.9 * (.85 + .15*sin(t*.45 + a*3.));
}
`
export const AURORA_LITE = /* glsl */`
vec3 auroraLite(vec3 d, float t){
  if (d.y < .035) return vec3(0.);
  float a = atan(d.x, -d.z);
  float win = smoothstep(.1,.45,a) * (1.-smoothstep(.95,1.4,a));
  float band = smoothstep(.035,.14,d.y) * (1.-smoothstep(.2,.5,d.y));
  float n = vn(vec3(a*7.+t*.04, d.y*3., t*.08));
  return vec3(.1,.9,.5) * band * win * (.25 + .75*n) * .22;
}
`
