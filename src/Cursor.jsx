import { useEffect, useRef } from 'react'
import { journey } from './state'

// Glowing cursor: precise dot + trailing ring + soft aura that brightens at night; a light burst on click; ring grows over links.
export default function Cursor() {
  const dot = useRef(), ring = useRef(), glow = useRef(), box = useRef()
  useEffect(() => {
    if (!matchMedia('(pointer:fine)').matches) return
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, gx = x, gy = y, raf, hover = false, down = false, shown = false
    const move = e => { x = e.clientX; y = e.clientY; if (!shown) { shown = true; rx = gx = x; ry = gy = y; box.current.style.opacity = 1 }
      hover = !!e.target.closest?.('a,button,.tick') }
    const press = e => {
      down = true
      const b = document.createElement('span'); b.className = 'cur-burst'; b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px'; box.current.appendChild(b); setTimeout(() => b.remove(), 800)
      if (!e.target.closest?.('a,button,.tick')) journey.click = { id: (journey.click?.id || 0) + 1, x: e.clientX / innerWidth * 2 - 1, y: -(e.clientY / innerHeight * 2 - 1) }
    }
    const up = () => { down = false }
    const tick = () => {
      rx += (x - rx) * .2; ry += (y - ry) * .2; gx += (x - gx) * .08; gy += (y - gy) * .08
      dot.current.style.transform = `translate3d(${x}px,${y}px,0) scale(${down ? .6 : 1})`
      ring.current.style.transform = `translate3d(${rx}px,${ry}px,0) scale(${hover || journey.overDandelion ? 1.9 : down ? .8 : 1})`
      glow.current.style.transform = `translate3d(${gx}px,${gy}px,0)`; glow.current.style.opacity = .35 + .65 * journey.night
      raf = requestAnimationFrame(tick)
    }
    addEventListener('pointermove', move); addEventListener('pointerdown', press); addEventListener('pointerup', up); raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerdown', press); removeEventListener('pointerup', up) }
  }, [])
  return <div className="cursor" ref={box}><div className="cur-glow" ref={glow} /><div className="cur-ring" ref={ring} /><div className="cur-dot" ref={dot} /></div>
}
