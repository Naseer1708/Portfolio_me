import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { heightAt, pathX, pathDist, fbm, ridged, makeDetailTexture, isMobile, START_Z, END_Z } from '../world'

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

export default function Rocks() {
  const small = useRef(), big = useRef()
  const { geo, tex, items } = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize()
      const r = .8 + fbm(v.x * 1.6 + 5, v.y * 1.6 + v.z * 1.1, 3) * .6 + ridged(v.x * 3, v.z * 3, 2) * .15
      p.setXYZ(i, v.x * r, v.y * r * .75, v.z * r)
    }
    g.computeVertexNormals()
    const t = makeDetailTexture(THREE); t.repeat.set(2, 2)
    const r = rng(7), N = isMobile() ? 350 : 700, m = new THREE.Object3D(), items = { small: [], big: [] }
    for (let i = 0; i < N; i++) {
      const k = r(), z = START_Z - r() * (START_Z - END_Z + 10), side = r() < .5 ? -1 : 1
      let s, off
      if (k < .6) { s = .08 + r() * .17; off = .7 + r() * 3 } else if (k < .93) { s = .5 + r() * 1.1; off = 3 + r() * 38 } else { s = 2.5 + r() * 3.5; off = 8 + r() * 42 }
      const x = pathX(z) + side * off
      if (pathDist(x, z) < 1.2 && s > .3) { i--; continue }
      m.position.set(x, heightAt(x, z) - s * .22, z); m.rotation.set(r() * 6, r() * 6, r() * 6)
      m.scale.set(s * (.8 + r() * .5), s * (.6 + r() * .4), s * (.8 + r() * .5)); m.updateMatrix()
      const gr = .35 + r() * .25, c = new THREE.Color(gr * 1.05, gr, gr * .92); if (r() < .3) c.lerp(new THREE.Color(.12, .2, .06), .5)
      items[s > 2 ? 'big' : 'small'].push({ mat: m.matrix.clone(), c })
    }
    return { geo: g, tex: t, items }
  }, [])
  useLayoutEffect(() => {
    for (const [key, ref] of [['small', small], ['big', big]]) {
      const mesh = ref.current; items[key].forEach((it, i) => { mesh.setMatrixAt(i, it.mat); mesh.setColorAt(i, it.c) })
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [items])
  const mat = <meshStandardMaterial map={tex} bumpMap={tex} bumpScale={3} roughness={.92} flatShading />
  return (<>
    <instancedMesh ref={small} args={[geo, undefined, Math.max(1, items.small.length)]} receiveShadow frustumCulled={false}>{mat}</instancedMesh>
    <instancedMesh ref={big} args={[geo, undefined, Math.max(1, items.big.length)]} castShadow receiveShadow frustumCulled={false}>{mat}</instancedMesh>
  </>)
}
