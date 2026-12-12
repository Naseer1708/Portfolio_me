import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Lighting from './Lighting'
import DynamicSky from './DynamicSky'
import Terrain from './Terrain'
import Rocks from './Rocks'
import GrassField from './GrassField'
import Sea from './Sea'
import Fireflies from './Fireflies'
import Trees from './Trees'
import Dandelions from './Dandelions'
import JourneyCamera from './JourneyCamera'
import { isMobile } from '../world'

// Non-essential scenery mounts a moment after the first frame so the page appears faster.
function Later({ ms, children }) { const [ok, set] = useState(false); useEffect(() => { const id = setTimeout(() => set(true), ms); return () => clearTimeout(id) }, [ms]); return ok ? children : null }

// Keeps the frame rate smooth: lowers the render resolution when frames get slow, raises it again when there is headroom.
function AdaptiveQuality() {
  const setDpr = useThree(s => s.setDpr), st = useRef({ acc: 0, n: 0, dpr: 0 })
  const max = Math.min(window.devicePixelRatio || 1, isMobile() ? 1 : 1.25)
  if (!st.current.dpr) st.current.dpr = max
  useFrame((_, dt) => {
    if (location.search.includes('fixed')) return
    const s = st.current; s.acc += Math.min(dt, .1); s.n++
    if (s.n < 40) return
    const avg = s.acc / s.n; s.acc = 0; s.n = 0
    const d = avg > .026 ? Math.max(.6, s.dpr - .15) : avg < .016 ? Math.min(max, s.dpr + .1) : s.dpr
    if (Math.abs(d - s.dpr) > .01) { s.dpr = d; setDpr(d) }
  })
  return null
}

export default function WorldJourney() {
  const mobile = isMobile()
  return (
    <Canvas dpr={Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.25)} shadows={!mobile} camera={{ fov: 62, near: .1, far: 1600 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.type = THREE.PCFSoftShadowMap }}
      style={{ pointerEvents: 'none' }}>
      <Suspense fallback={null}>
        <Lighting /><DynamicSky /><Terrain /><Rocks /><GrassField />
        <Later ms={500}><Trees /></Later><Later ms={800}><Dandelions /></Later><Later ms={1200}><Fireflies /></Later>
        {!location.search.includes('nosea') && <Sea />}<JourneyCamera /><AdaptiveQuality />
      </Suspense>
    </Canvas>
  )
}
