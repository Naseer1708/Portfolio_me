import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { env, journey, updateEnv, smoothDamp } from '../state'
import { isMobile, reducedMotion } from '../world'

const UP = new THREE.Vector3(0, 1, 0), tmpR = new THREE.Vector3(), tmpU = new THREE.Vector3(), tmpT = new THREE.Vector3(), tmpF = new THREE.Vector3()
// Also the "director": smooths scroll progress and drives the whole time-of-day state
export default function Lighting() {
  const sun = useRef(), moon = useRef(), fill = useRef(), hemi = useRef(), { scene } = useThree()
  const mobile = isMobile()
  useEffect(() => { scene.fog = new THREE.FogExp2(0xffffff, env.fogDensity); return () => { scene.fog = null } }, [scene])
  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, .05)
    journey.ps = smoothDamp(journey.ps, journey.p, journey.vel, reducedMotion() ? .3 : .6, journey.maxSpeed, dt)
    updateEnv()
    if (scene.fog) { scene.fog.color.copy(env.fog); scene.fog.density = env.fogDensity }
    const cp = camera.position
    // snap the shadow frustum to whole shadow-map texels so shadows don't shimmer while travelling
    const L = env.sunDir, right = tmpR.crossVectors(UP, L).normalize(), upv = tmpU.crossVectors(L, right), texel = 90 / 2048
    const sx = Math.round(cp.dot(right) / texel) * texel, sy = Math.round(cp.dot(upv) / texel) * texel
    tmpT.set(0, 0, 0).addScaledVector(right, sx).addScaledVector(upv, sy).addScaledVector(L, cp.dot(L))
    sun.current.target.position.copy(tmpT); sun.current.target.updateMatrixWorld()
    sun.current.position.copy(tmpT).addScaledVector(L, 120)
    sun.current.color.copy(env.sunColor); sun.current.intensity = env.sunI
    sun.current.castShadow = !mobile && env.sunI > .05
    moon.current.position.copy(cp).addScaledVector(env.moonLightDir, 100)
    moon.current.color.copy(env.moonColor); moon.current.intensity = env.moonI
    fill.current.position.copy(cp).add(tmpF.set(.3, .5, .8).multiplyScalar(100)); fill.current.intensity = .6 * Math.min(1, journey.night * 1.4)
    hemi.current.color.copy(env.hemiSky); hemi.current.groundColor.copy(env.hemiGround); hemi.current.intensity = env.hemiI
  })
  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} castShadow={!mobile} shadow-mapSize={[2048, 2048]} shadow-bias={-.0005} shadow-normalBias={.4}
        shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={45} shadow-camera-bottom={-45} shadow-camera-near={1} shadow-camera-far={320} />
      <primitive object={sun.current?.target ?? new THREE.Object3D()} />
      <directionalLight ref={moon} />
      <directionalLight ref={fill} color="#8aa4e8" />
    </>
  )
}
