import * as THREE from 'three'
import { heightAt } from './world'
const ray = new THREE.Raycaster()
// march a camera ray over the heightfield; returns true and fills `out` with the ground point
export function groundPoint(camera, nx, ny, out) {
  ray.setFromCamera({ x: nx, y: ny }, camera)
  const o = ray.ray.origin, d = ray.ray.direction
  for (let q = .5; q < 90; q += q < 20 ? .5 : 1.5) {
    const px = o.x + d.x * q, py = o.y + d.y * q, pz = o.z + d.z * q
    if (py < heightAt(px, pz)) { out.set(px, heightAt(px, pz), pz); return true }
  }
  return false
}
