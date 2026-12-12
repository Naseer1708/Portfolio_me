import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { heightAt, pathX, pathDist, pathH, isMobile, SEA_Y, START_Z, END_Z } from '../world'

// Pines: stacked cones + trunk, scattered on hillsides and on the far shores/islands across the sea.
function pineGeometry() {
  const parts = [], col = (g, r, gr, b, k) => { const p = g.attributes.position, c = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, p.getY(i) / 6)); c.set([r * (.55 + .6 * t) * k, gr * (.55 + .6 * t) * k, b * (.55 + .6 * t) * k], i * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g }
  const trunk = new THREE.CylinderGeometry(.12, .2, 1.2, 5); trunk.translate(0, .6, 0); parts.push(col(trunk, .2, .13, .08, 1))
  for (let i = 0; i < 5; i++) { const r = 1.5 * (1 - i * .17), h = 1.7; const c = new THREE.ConeGeometry(r, h, 7, 1); c.translate(0, 1.1 + i * 1.05 + h / 2, 0); parts.push(col(c.toNonIndexed(), .1, .21, .1, 1).toNonIndexed ? col(c, .1, .21, .1, 1) : c) }
  return mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g))
}
export default function Trees() {
  const ref = useRef()
  const { geo, items } = useMemo(() => {
    const g = pineGeometry(), items = [], N = isMobile() ? 120 : 320, o = new THREE.Object3D()
    let tries = 0
    while (items.length < N && tries++ < N * 60) {
      const far = items.length > N * .55
      const z = far ? END_Z - 20 - Math.random() * 190 : START_Z - Math.random() * (START_Z - END_Z), x = far ? (Math.random() - .5) * 560 : pathX(z) + (Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 110)
      if (!far && pathDist(x, z) < 14) continue
      const y = heightAt(x, z), gx = heightAt(x + 1, z) - y, gz = heightAt(x, z + 1) - y
      if (Math.hypot(gx, gz) > .6 || y < SEA_Y + 4 || (!far && y - pathH(z) > 85) || (far && y > 30)) continue
      const s = .8 + Math.random() * 1.5
      o.position.set(x, y - .2, z); o.rotation.set((Math.random() - .5) * .12, Math.random() * 6.28, (Math.random() - .5) * .12); o.scale.set(s * (.8 + Math.random() * .4), s * (.9 + Math.random() * .5), s * (.8 + Math.random() * .4)); o.updateMatrix()
      items.push({ m: o.matrix.clone(), k: .75 + Math.random() * .5 })
    }
    return { geo: g, items }
  }, [])
  useLayoutEffect(() => { const c = new THREE.Color(); items.forEach((it, i) => { ref.current.setMatrixAt(i, it.m); ref.current.setColorAt(i, c.setScalar(it.k)) }); ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor.needsUpdate = true }, [items])
  return (
    <instancedMesh ref={ref} args={[geo, undefined, items.length]} frustumCulled={false}>
      <meshStandardMaterial vertexColors roughness={.9} flatShading emissive="#0a1424" emissiveIntensity={.8} />
    </instancedMesh>
  )
}
