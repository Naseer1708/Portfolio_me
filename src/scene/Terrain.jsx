import { useMemo } from 'react'
import * as THREE from 'three'
import { SEA_Y, heightAt, pathH, pathDist, fbm, ridged, smoothstep, makeDetailTexture, isMobile, EDGE_Z } from '../world'

export default function Terrain() {
  const { geo, tex } = useMemo(() => {
    const seg = isMobile() ? 260 : 400
    const g = new THREE.PlaneGeometry(700, 700, seg, seg)
    g.rotateX(-Math.PI / 2); g.translate(0, 0, -290)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)))
    g.computeVertexNormals()
    const nrm = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color()
    const gA = new THREE.Color(.045, .075, .02), gB = new THREE.Color(.1, .115, .04), brown = new THREE.Color(.17, .12, .07), wet = new THREE.Color(.03, .035, .045), snowC = new THREE.Color(.62, .68, .8)
    const rock = new THREE.Color(.22, .21, .2), rockD = new THREE.Color(.13, .115, .105), dirt = new THREE.Color(.3, .21, .13), gravel = new THREE.Color(.4, .36, .3)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), slope = 1 - nrm.getY(i)
      c.copy(gA).lerp(gB, fbm(x * .05, z * .05, 3))
      c.lerp(brown, smoothstep(.55, .75, fbm(x * .1 + 9, z * .1, 3)) * .8)
      let rm = smoothstep(.22, .42, slope + (fbm(x * .08, z * .08, 3) - .5) * .2)
      rm = Math.max(rm, smoothstep(45, 90, y - pathH(z)) * .8, smoothstep(-410, -422, z))
      c.lerp(rock, rm)
      c.lerp(rockD, rm * (.5 + .5 * Math.sin(y * .9 + fbm(x * .02, z * .02, 2) * 6)) * .55)   // strata
      const pm = 1 - smoothstep(1.3, 2.8, pathDist(x, z))
      c.lerp(dirt, pm).lerp(gravel, smoothstep(.55, .7, fbm(x * .9, z * .9, 3)) * pm * .7)
      c.lerp(wet, smoothstep(SEA_Y + 8, SEA_Y - 6, y) * .85)
      c.multiplyScalar(1.25)
      col.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    const t = makeDetailTexture(THREE); t.repeat.set(160, 160)
    return { geo: g, tex: t }
  }, [])
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors map={tex} bumpMap={tex} bumpScale={2} roughness={.96} metalness={0} />
    </mesh>
  )
}
