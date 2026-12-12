import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import WorldJourney from './scene/WorldJourney'
import Cursor from './Cursor'
import { SECTIONS } from './Sections'
import { animate } from 'motion'
import { prepareSplit, enter, exit } from './reveal'
import { journey } from './state'
import { reducedMotion } from './world'
gsap.registerPlugin(ScrollTrigger)

const which = p => { for (let i = SECTIONS.length - 1; i >= 0; i--) if (p >= SECTIONS[i].a) return i; return 0 }

export default function App() {
  const panels = useRef([]), ticks = useRef([]), fill = useRef(), big = useRef()
  useEffect(() => {
    let alive = true, raf, cur = -1, last = 0, shown = -2
    const st = ScrollTrigger.create({ trigger: '#journey', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => { journey.p = s.progress } })
    const mv = e => { journey.pointer.x = e.clientX / innerWidth * 2 - 1; journey.pointer.y = -(e.clientY / innerHeight * 2 - 1); journey.pointer.moved = true }
    addEventListener('pointermove', mv)
    const reduce = reducedMotion()
    const tick = now => {
      if (!alive) return
      const want = which(journey.p)                                 // follows the scroll position directly: no waiting, no gaps
      if (want !== cur && now - last > 60) {
        if (cur >= 0) reduce ? (panels.current[cur].style.visibility = 'hidden') : exit(panels.current[cur])
        reduce ? (panels.current[want].style.cssText += ';visibility:visible;pointer-events:auto') : enter(panels.current[want])
        cur = want; last = now
      }
      if (cur !== shown) {
        ticks.current.forEach((t, i) => t && t.classList.toggle('on', i === cur || (cur === 0 && i === 1)))
        document.body.dataset.side = cur < 0 ? 'none' : SECTIONS[cur].side.includes('right') ? 'right' : 'left'
        const num = SECTIONS[cur]?.num || '', el = big.current; el.textContent = num
        if (num && !reduce) animate(el, { opacity: [0, .92], y: [34, 0] }, { duration: .8, ease: [.16, 1, .3, 1] }); else el.style.opacity = num ? .92 : 0
        shown = cur
      }
      fill.current.style.height = journey.ps * 100 + '%'
      if (journey.maxSpeed > .12 && Math.abs(journey.p - journey.ps) < .004) journey.maxSpeed = .11   // end of a timeline jump
      raf = requestAnimationFrame(tick)
    }
    ;(document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!alive) return
      document.querySelectorAll('.panel').forEach(prepareSplit)
      document.body.classList.add('ready'); raf = requestAnimationFrame(tick)
    })
    return () => { alive = false; st.kill(); cancelAnimationFrame(raf); removeEventListener('pointermove', mv) }
  }, [])
  const jump = p => { journey.maxSpeed = .28; scrollTo({ top: p * (document.documentElement.scrollHeight - innerHeight), behavior: 'auto' }) }
  return (
    <>
      <div className="stage"><WorldJourney /></div>
      <Cursor />
      <div className="scrim left" /><div className="scrim right" /><div className="bignum" ref={big} />
      <div className="hud">
        {SECTIONS.map((s, i) => <section key={s.id} className={'panel ' + s.side} ref={el => (panels.current[i] = el)}>{s.node}</section>)}
      </div>
      <nav className="timeline" aria-label="Portfolio sections">
        <div className="track"><i ref={fill} className="fill" /></div>
        {SECTIONS.map((s, i) => s.tick === false ? null : (
          <button key={s.id} ref={el => (ticks.current[i] = el)} className="tick" style={{ top: s.at * 100 + '%' }} onClick={() => jump(Math.min(.999, s.a + .02))} aria-label={'Go to ' + s.label}>
            <span className="lbl">{s.label}</span><span className="dot" />
          </button>
        ))}
      </nav>
      <div id="journey" style={{ height: '900vh' }} />
    </>
  )
}
