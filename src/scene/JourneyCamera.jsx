import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { journey, sm } from '../state'
import { camY, pathX, START_Z, END_Z } from '../world'

// The camera is a pure function of (damped) journey progress along a pre-smoothed path: height and heading never depend on
// frame-to-frame filtering, so fast scrolling can't make it wobble, lag behind or oversteer.
export default function JourneyCamera() {
  const s = useMemo(() => ({ px: 0, py: 0 }), [])
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, .05), u = journey.ps, z = START_Z + (END_Z - START_Z) * u, x = pathX(z)
    const walk = 1 - sm(.012, .04, Math.abs(journey.vel.v))               // footstep bob only at a walking pace
    const y = camY(z) + Math.sin(u * (START_Z - END_Z) * 4.2) * .022 * walk
    const cliff = sm(.8, .95, u), ahead = THREE.MathUtils.lerp(10, 30, sm(.8, 1, u))
    const zl = z - ahead, xl = pathX(zl), yl = THREE.MathUtils.lerp(camY(zl) - .1, camY(z) + 4, cliff)
    const P = journey.pointer, k = 1 - Math.exp(-dt * 4)
    s.px += (P.x - s.px) * k; s.py += (P.y - s.py) * k                     // gentle pointer parallax
    camera.position.set(x, y, z); camera.lookAt(xl + s.px * 2.5, yl + s.py * 1.2, zl)
    const fov = THREE.MathUtils.lerp(62, 68, sm(.82, 1, u)); if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix() }
    if (typeof window !== 'undefined') window.__cam = camera
  })
  return null
}
