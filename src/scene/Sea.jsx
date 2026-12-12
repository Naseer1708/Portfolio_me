import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { env, journey } from '../state'
import { SEA_Y } from '../world'
import { NOISE, AURORA_LITE } from './glsl'

const vert = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`
const frag = /* glsl */`
uniform vec3 uHorizon, uZenith, uFog, uMoonDir, uMoonCol; uniform float uTime, uNight, uFogD; uniform vec4 uRip[4];
varying vec3 vW;
${NOISE}
${AURORA_LITE}
vec2 waveGrad(vec2 p, float t, float dist){
  vec2 g = vec2(0.);
  for(int i=0;i<6;i++){
    float fi = float(i);
    vec2 dir = vec2(cos(fi*2.39996+.4), sin(fi*2.39996+.4));      // golden-angle directions: no grid pattern
    float k = .22*pow(1.5,fi), w = sqrt(9.8*k)*.45;
    float s = .05*pow(.76,fi)*exp(-dist*k*.004);          // fine waves fade with distance (no moire)
    g += dir*s*cos(k*dot(dir,p) - w*t + fi*1.7);
  }
  g += (vec2(vn(vec3(p*.5,t*.15)), vn(vec3(p*.5+13.,t*.15))) - .5)*.04*exp(-dist*.004);
  return g;
}
void main(){
  vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
  vec2 p = vW.xz;
  vec2 g = waveGrad(p, uTime, dist);
  for(int i=0;i<4;i++){                                     // ripples spawned by the cursor
    vec4 r = uRip[i]; float age = uTime - r.z;
    if(r.w > 0. && age > 0. && age < 7.){
      vec2 dv = p - r.xy; float rr = length(dv), sc = 1. + dist*.02, front = age*5.*sc;
      float ring = sin((rr-front)/(sc*.9)*2.2) * exp(-age*.6) * exp(-abs(rr-front)/(3.*sc));
      g += normalize(dv+1e-4)*ring*.14;
    }
  }
  vec3 n = normalize(vec3(-g.x, 1., -g.y));
  float F = .02 + .98*pow(1. - max(dot(n,V),0.), 5.);
  vec3 R = reflect(-V, n); R.y = abs(R.y);
  vec3 sky = mix(uHorizon, uZenith, pow(min(R.y,1.), .45));
  sky += auroraLite(R, uTime)*smoothstep(.55,.95,uNight)*.4;
  float m = max(dot(R, uMoonDir), 0.), moonV = smoothstep(.2,.6,uNight);
  float swell = .8 + .2*sin(uTime*.35 + vW.x*.02 + vW.z*.015);         // slow swell, no flicker
  vec3 glit = uMoonCol*(pow(m,420.)*9. + pow(m,70.)*.9 + pow(m,9.)*.08)*swell*moonV;
  vec3 deep = vec3(.012,.03,.06) + uHorizon*.03;
  vec3 col = mix(deep, sky, F) + glit*clamp(F*1.5,0.,1.);
  float f = 1. - exp(-pow(uFogD*mix(1., .4, smoothstep(.3,.8,uNight))*dist, 2.));
  col = mix(col, uFog, f);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// Moving, shimmering sea far below the cliff. Mouse over it and it ripples.
export default function Sea() {
  const u = useMemo(() => ({
    uHorizon: { value: env.horizon }, uZenith: { value: env.zenith }, uFog: { value: env.fog }, uMoonDir: { value: env.moonDir }, uMoonCol: { value: env.moonColor },
    uTime: { value: 0 }, uNight: { value: 0 }, uFogD: { value: env.fogDensity }, uRip: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) } }), [])
  const st = useMemo(() => ({ i: 0, last: new THREE.Vector2(1e9, 1e9), lastT: 0, v: new THREE.Vector3() }), [])
  const mesh = useMemo(() => ({ ref: null }), [])
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime
    u.uTime.value = t; u.uNight.value = journey.night; u.uFogD.value = env.fogDensity
    if (mesh.ref) mesh.ref.position.set(camera.position.x, SEA_Y, camera.position.z)
    const P = journey.pointer
    if (journey.ps > .85 && P.moved && t - st.lastT > .12) {
      st.v.set(P.x, P.y, .5).unproject(camera).sub(camera.position).normalize()
      if (st.v.y < -.01) {
        const k = (SEA_Y - camera.position.y) / st.v.y
        if (k < 900) {
          const x = camera.position.x + st.v.x * k, z = camera.position.z + st.v.z * k
          if (Math.hypot(x - st.last.x, z - st.last.y) > 10) { u.uRip.value[st.i].set(x, z, t, 1); st.i = (st.i + 1) % 4; st.last.set(x, z); st.lastT = t }
        }
      }
    }
  })
  return (
    <mesh ref={m => (mesh.ref = m)} rotation-x={-Math.PI / 2} position={[0, SEA_Y, -400]} frustumCulled={false}>
      <planeGeometry args={[5000, 5000]} />
      <shaderMaterial uniforms={u} vertexShader={vert} fragmentShader={frag} fog={false} />
    </mesh>
  )
}
