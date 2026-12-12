// Text reveal built on Motion's animate() + stagger() (https://motion.dev/docs/text-animation):
// split into characters / words, then animate only opacity + transform (GPU friendly). Headings use a masked rise.
import { animate, stagger } from 'motion'

const word = (text, mode) => {
  const w = document.createElement('span'); w.setAttribute('aria-hidden', 'true')
  if (mode === 'chars') { w.className = 'w'; for (const ch of text) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c) } }
  else { w.className = 'wd'; w.textContent = text }
  return w
}
export function prepareSplit(root) {
  root.querySelectorAll('[data-split]').forEach(el => {
    const mode = el.dataset.split, label = el.textContent, kids = [...el.childNodes]
    el.setAttribute('aria-label', label); el.textContent = ''
    for (const n of kids) {
      if (n.nodeType === 3) n.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) el.appendChild(document.createTextNode(' ')); else el.appendChild(word(p, mode)) })
      else { n.classList.add('wd'); el.appendChild(n) }
    }
  })
}
export function enter(panel) {
  panel._tok = (panel._tok || 0) + 1; panel._exit?.cancel?.()
  panel.style.visibility = 'visible'; panel.style.pointerEvents = 'auto'
  panel.style.removeProperty('opacity'); panel.style.removeProperty('transform')
  let t = 0
  panel.querySelectorAll('h1,h2').forEach(h => {
    const chars = h.querySelectorAll('.c')
    animate(chars, { y: ['112%', '0%'] }, { duration: .7, delay: stagger(.022, { startDelay: t }), ease: [.16, 1, .3, 1] })
    t += Math.min(.3, chars.length * .012)
  })
  animate(panel.querySelectorAll('.rule'), { scaleX: [0, 1], opacity: [0, 1] }, { duration: .8, delay: .12, ease: [.16, 1, .3, 1] })
  animate(panel.querySelectorAll('.wd'), { opacity: [0, 1], y: [12, 0] }, { duration: .5, delay: stagger(.008, { startDelay: .1 }), ease: [.22, 1, .36, 1] })
}
export function exit(panel) {
  const tok = panel._tok = (panel._tok || 0) + 1
  panel.style.pointerEvents = 'none'
  panel._exit = animate(panel, { opacity: [1, 0], y: [0, -10] }, { duration: .22, ease: 'easeIn' }); panel._exit.then(() => {
    if (panel._tok !== tok) return
    panel.style.visibility = 'hidden'; panel.style.removeProperty('opacity'); panel.style.removeProperty('transform')
    panel.querySelectorAll('.c,.wd,.rule').forEach(e => e.removeAttribute('style'))
  })
}
