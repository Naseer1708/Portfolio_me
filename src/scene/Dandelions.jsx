import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { journey, env } from '../state'
import { heightAt, pathX, pathDist, fbm, isMobile, START_Z, END_Z } from '../world'

// Every flower is a dandelion: yellow blooms and white puffballs. Click one and its seeds / golden petals drift away on the wind;
// it grows back after ~40 s.
const POOL = 1100, BURST = 70
const vert = /* glsl */`
attribute vec3 aOff; attribute vec4 aRand; attribute float aBlow, aPart; uniform float uTime;
varying vec2 vUv; varying float vPart, vPuff, vDist, vType; varying vec3 vWP;
void main(){
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float dc = distance(aOff.xz, cameraPosition.xz), vis = 1. - smoothstep(70., 95., dc);
  float h = (.3 + .28*aRand.x) * vis, sway = sin(uTime*1.3 + aOff.x*.5 + aRand.z*6.28)*.03 + sin(uTime*.7 + aOff.z*.3)*.04;
  vec3 top = aOff + vec3(sway + (aRand.w-.5)*.06, h, sway*.5);
  float age = uTime - aBlow;
  vPuff = aBlow < 0. ? 1. : (age < 40. ? 1. - smoothstep(0., .35, age) : smoothstep(40., 55., age));
  vType = aRand.z < .3 ? 1. : 0.;                                   // 1 = yellow bloom, 0 = white puffball
  float sz = (vType > .5 ? .055 : .075) * (.85 + .4*aRand.y) * vis;
  vec3 wp;
  if (aPart < .5) wp = mix(aOff, top, position.y) + right*position.x*.012;
  else wp = top + (right*position.x + up*position.y) * sz;
  vUv = position.xy; vPart = aPart; vWP = wp; vDist = distance(wp, cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`
const frag = /* glsl */`
uniform vec3 uAmb, uSunRGB, uMoonRGB, uSunDir, uFogColor; uniform float uFogD; varying vec2 vUv; varying float vPart, vPuff, vDist, vType; varying vec3 vWP;
void main(){
  vec3 V = normalize(cameraPosition - vWP);
  vec3 lit = uAmb*1.6 + uSunRGB*.55 + uMoonRGB*1.0 + vec3(.02,.03,.05);
  vec3 col; float a;
  if (vPart < .5) { col = vec3(.04,.09,.02)*lit; a = 1.; }
  else {
    float r = length(vUv); if (r > 1.) discard;
    float ang = atan(vUv.y, vUv.x);
    float core = 1. - smoothstep(.1, .2, r);
    if (vType > .5) {                                                       // yellow bloom: dense ring of petals
      float pet = .6 + .4*sin(ang*26.), body = 1. - smoothstep(.82, 1., r);
      vec3 gold = mix(vec3(.95,.62,.05), vec3(1.,.85,.2), pet*smoothstep(.3,.9,r));
      float bare = core * (.95 - .55*vPuff);
      col = mix(gold*(lit + .12), vec3(.3,.22,.1)*lit, core*.6); a = max(body*vPuff, bare);
    } else {                                                                // white puffball
      float spokes = .5 + .5*sin(ang*42. + sin(ang*9.)*2.), hair = smoothstep(.15, .9, spokes);
      float body = 1. - smoothstep(.62, 1., r), tuft = smoothstep(.72, .9, r)*(1. - smoothstep(.9, 1., r))*hair;
      float puff = (body*(.28 + .5*hair)*smoothstep(.05, .25, r) + tuft*.9) * vPuff, bare = core * (.95 - .55*vPuff);
      float back = pow(clamp(-dot(V, uSunDir)*.5 + .5, 0., 1.), 3.);         // glows when backlit by the low sun
      col = mix(vec3(.96,.95,.9)*(lit + uSunRGB*back*.8), vec3(.3,.22,.1)*lit, core); a = max(puff, bare);
    }
    if (a < .02) discard;
  }
  float f = 1. - exp(-uFogD*uFogD*vDist*vDist);
  gl_FragColor = vec4(mix(col, uFogColor, f), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const seedVert = /* glsl */`
attribute vec4 aP, aV; attribute float aC; uniform float uTime, uScale; varying float vA, vC;
void main(){
  float age = uTime - aP.w; vC = aC;
  if (age < 0. || age > aV.w) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vA = 0.; return; }
  float k = 1.1; vec3 p = aP.xyz + aV.xyz*(1. - exp(-age*k))/k;
  p += vec3(sin(age*1.9 + aP.x*7.)*.18, sin(age*1.4 + aP.z*5.)*.12 + age*.10, cos(age*1.6 + aP.y*9.)*.18);
  vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
  vA = smoothstep(0., .25, age) * (1. - smoothstep(aV.w - 1.8, aV.w, age));
  gl_PointSize = clamp(uScale * .05 / max(-mv.z, .1), 3., 18.);
}`
const seedFrag = /* glsl */`
uniform vec3 uLight; varying float vA, vC;
void main(){
  vec2 q = gl_PointCoord - .5; float r = length(q)*2.; if (r > 1.) discard;
  float spokes = .6 + .4*cos(atan(q.y, q.x)*8.);
  float a = (exp(-r*r*7.) + .5*exp(-r*r*2.)*spokes) * vA;
  vec3 c = mix(vec3(1.,.98,.94), vec3(1.,.8,.2), vC);
  gl_FragColor = vec4(c*uLight*a, a);
}`
export default function Dandelions() {
  const { camera, size, gl } = useThree(), N = isMobile() ? 500 : 1400
  const S = useMemo(() => ({ id: 0, slot: 0, ray: new THREE.Raycaster(), tmp: new THREE.Vector3(), light: new THREE.Vector3() }), [])
  const D = useMemo(() => {
    const off = new Float32Array(N * 3), rd = new Float32Array(N * 4), blow = new Float32Array(N).fill(-1), heads = []; let n = 0, tries = 0
    while (n < N && tries++ < N * 40) {
      const z = START_Z - Math.random() * (START_Z - END_Z), x = pathX(z) + (Math.random() < .5 ? -1 : 1) * (1.6 + Math.pow(Math.random(), 1.4) * 13)
      if (pathDist(x, z) < 1.6 || fbm(x * .12 + 3, z * .12, 2) < .4) continue
      const y = heightAt(x, z), gx = heightAt(x + .6, z) - y, gz = heightAt(x, z + .6) - y; if (Math.hypot(gx, gz) / .6 > .6) continue
      const r = [Math.random(), Math.random(), Math.random(), Math.random()]
      off.set([x, y - .02, z], n * 3); rd.set(r, n * 4); heads.push({ p: new THREE.Vector3(x, y + .3 + .28 * r[0] + .02, z), gold: r[2] < .3 }); n++
    }
    const verts = [], parts = []
    for (let i = 0; i < 4; i++) { verts.push(i % 2 ? 1 : -1, i < 2 ? 0 : 1, 0); parts.push(0) }
    const corner = [-1, -1, 1, -1, -1, 1, 1, 1]; for (let i = 0; i < 4; i++) { verts.push(corner[i * 2], corner[i * 2 + 1], 0); parts.push(1) }
    const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); base.setAttribute('aPart', new THREE.Float32BufferAttribute(parts, 1)); base.setIndex([0, 1, 2, 1, 3, 2, 4, 5, 6, 5, 7, 6])
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('aPart', base.attributes.aPart)
    const bl = new THREE.InstancedBufferAttribute(blow, 1); bl.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); g.setAttribute('aRand', new THREE.InstancedBufferAttribute(rd, 4)); g.setAttribute('aBlow', bl); g.instanceCount = n
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {
      uTime: { value: 0 }, uAmb: { value: env.amb }, uSunRGB: { value: env.sunRGB }, uMoonRGB: { value: env.moonRGB }, uSunDir: { value: env.sunDir }, uFogColor: { value: env.fog }, uFogD: { value: env.fogDensity } } })
    const aP = new Float32Array(POOL * 4).fill(0), aV = new Float32Array(POOL * 4).fill(0), aC = new Float32Array(POOL); for (let i = 0; i < POOL; i++) aP[i * 4 + 3] = -999
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(POOL * 3), 3))
    const apA = new THREE.BufferAttribute(aP, 4), avA = new THREE.BufferAttribute(aV, 4), acA = new THREE.BufferAttribute(aC, 1)
    for (const a of [apA, avA, acA]) a.setUsage(THREE.DynamicDrawUsage)
    sg.setAttribute('aP', apA); sg.setAttribute('aV', avA); sg.setAttribute('aC', acA)
    const smat = new THREE.ShaderMaterial({ vertexShader: seedVert, fragmentShader: seedFrag, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uScale: { value: 800 }, uLight: { value: new THREE.Vector3() } } })
    return { geo: g, mat, heads, blow: bl, sg, smat, apA, avA, acA, n }
  }, [N])
  useEffect(() => () => { D.geo.dispose(); D.mat.dispose(); D.sg.dispose(); D.smat.dispose() }, [D])
  useFrame(({ clock }) => {
    const now = clock.elapsedTime, P = journey.pointer
    D.mat.uniforms.uTime.value = now; D.mat.uniforms.uFogD.value = env.fogDensity
    D.smat.uniforms.uTime.value = now; D.smat.uniforms.uScale.value = size.height * gl.getPixelRatio() / (2 * Math.tan(camera.fov * Math.PI / 360))
    S.light.set(env.amb.x * 1.6 + env.sunRGB.x * .5 + env.moonRGB.x * .9 + .03, env.amb.y * 1.6 + env.sunRGB.y * .5 + env.moonRGB.y * .9 + .04, env.amb.z * 1.6 + env.sunRGB.z * .5 + env.moonRGB.z * .9 + .06); D.smat.uniforms.uLight.value.copy(S.light)
    S.ray.setFromCamera({ x: P.x, y: P.y }, camera)
    const o = S.ray.ray.origin, d = S.ray.ray.direction; let best = -1, bt = 1e9
    const bl = D.blow.array
    for (let i = 0; i < D.n; i++) {
      if (bl[i] >= 0 && now - bl[i] < 40) continue
      S.tmp.copy(D.heads[i].p).sub(o); const t = S.tmp.dot(d); if (t < .5 || t > 45) continue
      if (S.tmp.addScaledVector(d, -t).length() < Math.max(.16, .03 * t) && t < bt) { bt = t; best = i }
    }
    journey.overDandelion = best >= 0 && P.moved
    const c = journey.click
    if (c && c.id !== S.id) {
      S.id = c.id
      if (best >= 0) {
        c.handled = true; bl[best] = now; D.blow.needsUpdate = true
        const h = D.heads[best].p, gold = D.heads[best].gold, aP = D.apA.array, aV = D.avA.array, aC = D.acA.array
        for (let k = 0; k < BURST; k++) {
          const s = S.slot; S.slot = (S.slot + 1) % POOL
          const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), sp = .25 + Math.random() * .6
          aP.set([h.x + Math.sin(ph) * Math.cos(th) * .05, h.y + Math.cos(ph) * .05, h.z + Math.sin(ph) * Math.sin(th) * .05, now + Math.random() * .25], s * 4)
          aV.set([Math.sin(ph) * Math.cos(th) * sp + .9, Math.cos(ph) * sp * .6 + .35, Math.sin(ph) * Math.sin(th) * sp - 1.1, 5 + Math.random() * 4], s * 4); aC[s] = gold ? 1 : 0
        }
        D.apA.needsUpdate = true; D.avA.needsUpdate = true; D.acA.needsUpdate = true
      }
    }
  })
  return (<>
    <mesh geometry={D.geo} material={D.mat} frustumCulled={false} />
    <points geometry={D.sg} material={D.smat} frustumCulled={false} />
  </>)
}
