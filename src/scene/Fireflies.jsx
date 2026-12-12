import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { journey, sm, smoothDamp } from '../state'
import { groundPoint } from '../pick'
import { heightAt, pathX, pathDist, isMobile, START_Z, END_Z } from '../world'

const vert = /* glsl */`
attribute vec4 aSeed; uniform float uTime, uGlow, uScale, uG; uniform vec3 uTarget; varying float vA;
float ease(float x){ x = clamp(x,0.,1.); return x*x*x*(x*(x*6.-15.)+10.); }
void main(){
  float t = uTime; vec3 h = position;
  // lazy meandering flight (two slow loops each axis)
  vec3 wander = h + vec3(sin(t*.31*(.6+aSeed.x)+aSeed.y*20.)*1.1 + sin(t*.17+aSeed.w*9.)*.6,
                         .55 + .25*sin(t*.5*(.7+aSeed.z)+aSeed.w*30.) + aSeed.x*.5,
                         cos(t*.27*(.6+aSeed.y)+aSeed.z*20.)*1.1 + cos(t*.13+aSeed.x*7.)*.6);
  // swarm: each firefly joins/leaves at its own moment (nearer ones first). uG is a critically damped 0..1 from the CPU, so no jerks.
  float dist = distance(h.xz, uTarget.xz), reach = smoothstep(50., 10., dist);
  float dly = clamp(dist/50., 0., 1.)*.55 + aSeed.w*.35;
  float g = reach * ease((uG - dly*.6) / (1. - dly*.6));
  float a = t*(.5 + aSeed.x*.5) + aSeed.y*6.28, r = .9 + aSeed.z*2. + .3*sin(t*.4 + aSeed.w*9.);
  vec3 orbit = uTarget + vec3(cos(a)*r, .35 + .5*aSeed.w + .35*sin(a*1.3 + aSeed.w*6.), sin(a)*r);
  vec3 p = mix(wander, orbit, g);
  p += normalize(cross(orbit - wander, vec3(0.,1.,0.)) + 1e-4) * sin(3.14159*g) * (.8 + aSeed.z*1.4);    // curved flight path
  vec4 mv = viewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  // real fireflies flash: quick rise, slower fade, dark in between (steadier glow once gathered)
  float per = 2.2 + aSeed.z*2.5, ph = fract(t/per + aSeed.w);
  float flash = smoothstep(0., .1, ph) * (1. - smoothstep(.1, .5, ph));
  float dc = length(mv.xyz);
  vA = (.28 + flash*.9 + .5*g) * uGlow * (1. - smoothstep(28., 68., dc));
  gl_PointSize = clamp(uScale * .16 / max(-mv.z, .1), 10., 64.);
}`
const frag = /* glsl */`
varying float vA;
void main(){
  float d = length(gl_PointCoord - .5)*2.; if (d > 1.) discard;
  float core = exp(-d*d*22.), halo = exp(-d*d*3.)*.5 * (1. - smoothstep(.75, 1., d));
  gl_FragColor = vec4(vec3(.85,1.,.32)*(core*5. + halo*2.2)*vA, (core + halo)*vA);
}`

// Fireflies in the grass: they blink as it gets dark, and a click calls a swarm that glides in smoothly and orbits the spot.
export default function Fireflies() {
  const { camera, size, gl } = useThree()
  const N = isMobile() ? 1200 : 3500
  const S = useMemo(() => ({ id: 0, relAt: 0, gt: 0, g: 0, vel: { v: 0 }, goal: new THREE.Vector3(0, -999, 0), target: new THREE.Vector3(0, -999, 0), tmp: new THREE.Vector3() }), [])
  const { geo, uniforms } = useMemo(() => {
    const pos = new Float32Array(N * 3), seed = new Float32Array(N * 4); let n = 0, tries = 0
    while (n < N && tries++ < N * 20) {
      const z = START_Z - Math.random() * (START_Z - END_Z), x = pathX(z) + (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 15)
      if (pathDist(x, z) < .8) continue
      pos.set([x, heightAt(x, z) + .1, z], n * 3); seed.set([Math.random(), Math.random(), Math.random(), Math.random()], n * 4); n++
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4))
    return { geo: g, uniforms: { uTime: { value: 0 }, uGlow: { value: 0 }, uG: { value: 0 }, uScale: { value: 800 }, uTarget: { value: new THREE.Vector3(0, -999, 0) } } }
  }, [N])
  const grp = useMemo(() => ({ ref: null }), [])
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, .05), now = clock.elapsedTime, u = uniforms, glow = sm(.4, .8, journey.night)
    if (grp.ref) grp.ref.visible = glow > .01
    if (glow <= .01) return
    u.uTime.value = now; u.uGlow.value = glow
    u.uScale.value = size.height * gl.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360))
    const c = journey.click
    if (c && c.id !== S.id) {
      S.id = c.id
      if (!c.handled && groundPoint(camera, c.x, c.y, S.tmp)) { S.goal.set(S.tmp.x, S.tmp.y + .6, S.tmp.z); if (S.target.y < -900) S.target.copy(S.goal); S.gt = 1; S.relAt = now + 7 }
    }
    if (now > S.relAt) S.gt = 0
    S.g = Math.min(1, Math.max(0, smoothDamp(S.g, S.gt, S.vel, S.gt ? 1.5 : 2.0, 10, dt)))   // smooth in AND out
    u.uG.value = S.g
    S.target.lerp(S.goal, 1 - Math.exp(-dt * 3)); u.uTarget.value.copy(S.target)
  })
  return (
    <points ref={r => (grp.ref = r)} geometry={geo} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} vertexShader={vert} fragmentShader={frag} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}
