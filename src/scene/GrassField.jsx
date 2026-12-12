import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, pathX, pathDist, fbm, smoothstep, isMobile, reducedMotion, START_Z, END_Z } from '../world'
import { journey, env } from '../state'

const TRAIL = 15, FN = 96, FSIZE = 48, TEXEL = FSIZE / FN
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

// A tuft = 5 thin, curved, tapered blades with baked normals (round shading across each blade).
function tuftGeometry() {
  const pos = [], nrm = [], idx = [], bl = [], r = rng(3)
  const pn = (x, y, z) => { const l = Math.hypot(x, y, z); nrm.push(x / l, y / l, z / l) }
  for (let b = 0; b < 6; b++) {
    const th = r() * 6.28, rad = .02 + r() * .13, phi = r() * 6.28
    const ox = Math.cos(phi) * rad, oz = Math.sin(phi) * rad
    const ax = Math.cos(th), az = Math.sin(th), lx = -az, lz = ax, lean = .12 + r() * .45, hm = .65 + r() * .45
    const base = pos.length / 3
    for (let i = 0; i < 3; i++) {
      const h = i / 3, w = .03 * Math.pow(1 - h, .7) + .004, q = h * h * lean
      for (const sd of [-1, 1]) {
        pos.push(ox + ax * w * sd + lx * q, h, oz + az * w * sd + lz * q); bl.push(hm)
        pn(lx + ax * sd * .55, .3 + h * lean * 2.2, lz + az * sd * .55)
      }
    }
    pos.push(ox + lx * lean, 1, oz + lz * lean); bl.push(hm); pn(lx, .9, lz)
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2, base + 2, base + 3, base + 4, base + 3, base + 5, base + 4, base + 4, base + 5, base + 6)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3))
  g.setAttribute('aBlade', new THREE.Float32BufferAttribute(bl, 1))
  g.setIndex(idx); return g
}

const vert = /* glsl */`
attribute vec3 aOffset; attribute vec4 aRand; attribute float aBlade;
uniform float uTime, uWind, uFlowSize; uniform sampler2D uFlow; uniform vec2 uFlowOrigin;
varying vec3 vCol, vN, vWP; varying float vH, vDist;
void main(){
  float h = position.y;
  float dc = distance(aOffset.xz, cameraPosition.xz);
  float vis = 1. - smoothstep(65., 100., dc);
  float height = mix(.32, .95, aRand.x) * aBlade * vis;
  float ang = aRand.w * 6.2831, ca = cos(ang), sa = sin(ang);
  vec2 xz = position.xz * mix(.8, 1.3, aRand.y) * (.6 + .4 * height);
  vec3 rel = vec3(xz.x * ca - xz.y * sa, h * height, xz.x * sa + xz.y * ca);
  vec3 nn = vec3(normal.x*ca - normal.z*sa, normal.y, normal.x*sa + normal.z*ca);
  float t = uTime;
  float w = sin(t*1.7 + aOffset.x*.35 + aOffset.z*.25 + aRand.z*6.)*.6 + sin(t*.9 + aOffset.x*.08 - aOffset.z*.11)*.8 + sin(t*3.1 + aOffset.z*.9)*.15;
  // wind + cursor/camera push become a TILT of the blade about its base (rotation, not translation), so blades bend and never stretch
  vec3 fl = texture2D(uFlow, (aOffset.xz - uFlowOrigin) / uFlowSize).rgb;
  float k = .65 + .35 * fract(aRand.z * 7.3);
  vec2 T = vec2(w*.16, w*.07) * uWind + fl.xy * k * 1.1;
  float tl = length(T);
  if (tl > 1e-4) {
    vec2 dir = T / tl; vec3 axis = vec3(dir.y, 0., -dir.x);
    float th = min(tl, 1.3) * pow(h, 1.1), c = cos(th), s = sin(th);
    rel = rel*c + cross(axis, rel)*s + axis*dot(axis, rel)*(1.-c);
    nn  = nn*c  + cross(axis, nn)*s  + axis*dot(axis, nn)*(1.-c);
  }
  vec3 wp = rel + aOffset;
  float pt = .5 + .5 * sin(aOffset.x*.045 + sin(aOffset.z*.07)*2.) * sin(aOffset.z*.05 + 1.3);
  vec3 baseC = mix(vec3(.02,.033,.01), vec3(.045,.04,.015), aRand.y);
  vec3 tipC  = mix(vec3(.07,.15,.03), vec3(.12,.17,.045), aRand.z);
  tipC = mix(tipC, vec3(.2,.18,.06), pt * .7);
  float dry = clamp(smoothstep(.78, 1., fract(aRand.w*17.3)) + pt * .18, 0., 1.);
  tipC = mix(tipC, vec3(.33,.27,.1), dry * .75);
  vCol = mix(baseC, tipC, pow(h, .9));
  vN = nn; vWP = wp; vH = h; vDist = length(wp - cameraPosition);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`
const frag = /* glsl */`
uniform vec3 uSunDir, uSunRGB, uMoonDir, uMoonRGB, uAmb, uFogColor; uniform float uFogDensity;
varying vec3 vCol, vN, vWP; varying float vH, vDist;
void main(){
  vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
  vec3 V = normalize(cameraPosition - vWP);
  float ao = mix(.2, 1., pow(vH, .7));
  float ds = clamp(dot(n,uSunDir)*.5+.5, 0., 1.), dm = clamp(dot(n,uMoonDir)*.5+.5, 0., 1.);
  vec3 lit = uAmb*ao*1.1 + uSunRGB*ds*ds*.5*ao + uMoonRGB*dm*dm*.55*ao;
  float trans = pow(clamp(-dot(V,uSunDir)*.5+.5, 0., 1.), 4.) * vH;
  vec3 col = vCol*lit + vCol*vec3(1.,.85,.4)*uSunRGB*trans*.35;
  float f = 1. - exp(-uFogDensity*uFogDensity*vDist*vDist);
  gl_FragColor = vec4(mix(col, uFogColor, f), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const sm_ = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const toHalf = THREE.DataUtils.toHalfFloat

export default function GrassField() {
  const { camera } = useThree()
  const grp = useRef()
  const count = isMobile() ? 45000 : 120000
  const S = useMemo(() => ({ idx: 0, last: new THREE.Vector2(1e9, 1e9), cur: new THREE.Vector3(), ray: new THREE.Raycaster(), curS: 0,
    trail: Array.from({ length: TRAIL }, () => ({ x: 0, z: 0, s: 0 })), acc: new Float32Array(FN * FN * 3), act: [] }), [])
  const { chunks, mat, flowTex, flowData } = useMemo(() => {
    const base = tuftGeometry(), r = rng(11), off = new Float32Array(count * 3), rd = new Float32Array(count * 4)
    let n = 0, tries = 0
    while (n < count && tries++ < count * 6) {
      const z = START_Z + 6 - r() * (START_Z - END_Z + 4), x = pathX(z) + (r() < .5 ? -1 : 1) * Math.pow(r(), 1.9) * 55
      const d = pathDist(x, z); if (d < 1.5) continue
      if (r() > (d - 1.5) / 1.5 && d < 3) continue
      if (r() < smoothstep(14, 50, d) * .7) continue
      if (fbm(x * .08, z * .08, 2) < .2 && r() < .35) continue
      const y = heightAt(x, z), gx = heightAt(x + .6, z) - y, gz = heightAt(x, z + .6) - y
      if (Math.hypot(gx, gz) / .6 > .8) continue
      off.set([x, y - .02, z], n * 3); rd.set([r(), r(), r(), r()], n * 4); n++
    }
    // split into 24 m strips along the trail so off-screen / far strips are frustum- and distance-culled
    const CH = 24, z0 = START_Z + 6, nCh = Math.ceil((z0 - (END_Z - 8)) / CH) + 1, cnt = new Uint32Array(nCh), ci = new Uint16Array(n)
    for (let i = 0; i < n; i++) { const c = Math.min(nCh - 1, Math.max(0, Math.floor((z0 - off[i * 3 + 2]) / CH))); ci[i] = c; cnt[c]++ }
    const bufs = Array.from({ length: nCh }, (_, c) => ({ o: new Float32Array(cnt[c] * 3), r: new Float32Array(cnt[c] * 4), k: 0, mn: new THREE.Vector3(1e9, 1e9, 1e9), mx: new THREE.Vector3(-1e9, -1e9, -1e9) }))
    for (let i = 0; i < n; i++) { const b = bufs[ci[i]]; b.o.set(off.subarray(i * 3, i * 3 + 3), b.k * 3); b.r.set(rd.subarray(i * 4, i * 4 + 4), b.k * 4); b.k++
      b.mn.min(new THREE.Vector3(off[i * 3], off[i * 3 + 1], off[i * 3 + 2])); b.mx.max(new THREE.Vector3(off[i * 3], off[i * 3 + 1], off[i * 3 + 2])) }
    const chunks = bufs.filter(b => b.k > 0).map(b => {
      const g = new THREE.InstancedBufferGeometry(); g.index = base.index
      g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.setAttribute('aBlade', base.attributes.aBlade)
      g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(b.o, 3)); g.setAttribute('aRand', new THREE.InstancedBufferAttribute(b.r, 4)); g.instanceCount = b.k
      const c = b.mn.clone().add(b.mx).multiplyScalar(.5)
      g.boundingSphere = new THREE.Sphere(c, b.mn.distanceTo(b.mx) / 2 + 3)
      return { geo: g, cz: c.z, half: (b.mx.z - b.mn.z) / 2 }
    })
    const flowData = new Uint16Array(FN * FN * 4)
    const flowTex = new THREE.DataTexture(flowData, FN, FN, THREE.RGBAFormat, THREE.HalfFloatType)
    flowTex.minFilter = flowTex.magFilter = THREE.LinearFilter; flowTex.wrapS = flowTex.wrapT = THREE.ClampToEdgeWrapping; flowTex.needsUpdate = true
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, uniforms: {
      uTime: { value: 0 }, uWind: { value: reducedMotion() ? .25 : 1 }, uFlow: { value: flowTex }, uFlowOrigin: { value: new THREE.Vector2() }, uFlowSize: { value: FSIZE },
      uSunDir: { value: env.sunDir }, uSunRGB: { value: env.sunRGB }, uMoonDir: { value: env.moonLightDir }, uMoonRGB: { value: env.moonRGB }, uAmb: { value: env.amb },
      uFogColor: { value: env.fog }, uFogDensity: { value: env.fogDensity } } })
    return { chunks, mat, flowTex, flowData }
  }, [count])
  useEffect(() => () => { chunks.forEach(c => c.geo.dispose()); mat.dispose(); flowTex.dispose() }, [chunks, mat, flowTex])

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, .05), t = clock.elapsedTime, P = journey.pointer, u = mat.uniforms, cp = camera.position
    u.uTime.value = t; u.uFogDensity.value = env.fogDensity
    const k = Math.exp(-dt * 1.6); for (const p of S.trail) p.s *= k            // slow spring-back
    let hit = false
    if (P.moved) {                                                              // cursor -> ground: march the pointer ray over the heightfield
      S.ray.setFromCamera({ x: P.x, y: P.y }, camera)
      const o = S.ray.ray.origin, d = S.ray.ray.direction
      for (let q = .5; q < 90; q += q < 20 ? .5 : 1.5) {
        const px = o.x + d.x * q, py = o.y + d.y * q, pz = o.z + d.z * q
        if (py < heightAt(px, pz)) { const a = Math.min(1, dt * 14); if (!S.curS) { S.cur.x = px; S.cur.z = pz } S.cur.x += (px - S.cur.x) * a; S.cur.z += (pz - S.cur.z) * a; hit = true; break }
      }
    }
    S.curS += ((hit ? 1 : 0) - S.curS) * Math.min(1, dt * 6)
    if (hit && Math.hypot(S.cur.x - S.last.x, S.cur.z - S.last.y) > .25) { const p = S.trail[S.idx]; p.x = S.cur.x; p.z = S.cur.z; p.s = 1; S.idx = (S.idx + 1) % TRAIL; S.last.set(S.cur.x, S.cur.z) }
    // bake influences (trail ripples, held cursor, camera) into the flow texture around the camera
    const ox = Math.floor((cp.x - FSIZE / 2) / TEXEL) * TEXEL, oz = Math.floor((cp.z - FSIZE / 2) / TEXEL) * TEXEL, acc = S.acc, act = S.act
    act.length = 0
    for (const p of S.trail) if (p.s > .02) act.push(p.x, p.z, p.s, 2.6 + (1 - p.s) * 2)
    if (S.curS > .02) act.push(S.cur.x, S.cur.z, S.curS, 2.6)
    act.push(cp.x, cp.z, .9, 2.4)
    acc.fill(0)
    for (let a = 0; a < act.length; a += 4) {
      const ax = act[a], az = act[a + 1], as = act[a + 2], ar = act[a + 3]
      const i0 = Math.max(0, Math.floor((ax - ar - ox) / TEXEL)), i1 = Math.min(FN - 1, Math.ceil((ax + ar - ox) / TEXEL))
      const j0 = Math.max(0, Math.floor((az - ar - oz) / TEXEL)), j1 = Math.min(FN - 1, Math.ceil((az + ar - oz) / TEXEL))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = ox + (i + .5) * TEXEL - ax, dz = oz + (j + .5) * TEXEL - az, dist = Math.hypot(dx, dz)
        if (dist >= ar) continue
        const f = as * sm_(ar, 0, dist), q = (j * FN + i) * 3, nrm = f / (dist + 1e-4)
        acc[q] += dx * nrm; acc[q + 1] += dz * nrm; acc[q + 2] += f
      }
    }
    for (let q = 0, m = FN * FN; q < m; q++) { flowData[q * 4] = toHalf(acc[q * 3]); flowData[q * 4 + 1] = toHalf(acc[q * 3 + 1]); flowData[q * 4 + 2] = toHalf(acc[q * 3 + 2]) }
    flowTex.needsUpdate = true; u.uFlowOrigin.value.set(ox, oz)
    grp.current.children.forEach((m, i) => { const c = chunks[i]; m.visible = Math.abs(c.cz - cp.z) < c.half + 105 })
  })
  return <group ref={grp}>{chunks.map((c, i) => <mesh key={i} geometry={c.geo} material={mat} />)}</group>
}
