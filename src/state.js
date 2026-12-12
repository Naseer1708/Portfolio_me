import * as THREE from 'three'
export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// shared mutable journey state (no React re-renders)
export const journey = { p: 0, ps: 0, night: 0, cosmic: 0, pointer: { x: 0, y: 0, moved: false }, mouse: { x: -1000, y: -1000 }, vel: { v: 0 }, maxSpeed: .11, click: null, overDandelion: false }
// critically-damped follower with a speed limit: fast scrolling can never whip the camera around
export function smoothDamp(cur, target, vel, smoothTime, maxSpeed, dt) {
  if (!(dt > 1e-5)) return cur
  const om = 2 / smoothTime, x = om * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x)
  const maxCh = maxSpeed * smoothTime
  const ch = Math.min(maxCh, Math.max(-maxCh, cur - target)), t2 = cur - ch
  const tmp = (vel.v + om * ch) * dt; vel.v = (vel.v - om * tmp) * e
  let out = t2 + (ch + tmp) * e
  if ((target - cur > 0) === (out > target)) { out = target; vel.v = 0 }
  return out
}
const C = (r, g, b) => new THREE.Color(r, g, b)
// Sky colour keyframes over the evening: golden hour -> sunset -> afterglow -> twilight -> blue hour -> night
const K = [0, .15, .3, .45, .65, 1]
const HZ = [C(1, .55, .22), C(1, .34, .12), C(.8, .24, .26), C(.3, .14, .3), C(.12, .18, .4), C(.03, .05, .12)]
const MD = [C(.95, .6, .42), C(.9, .38, .32), C(.5, .2, .4), C(.14, .12, .32), C(.07, .11, .3), C(.02, .035, .09)]
const ZN = [C(.25, .38, .62), C(.16, .2, .46), C(.07, .1, .3), C(.03, .06, .2), C(.02, .04, .14), C(.004, .008, .03)]
const pick = (arr, n, out) => { let i = 0; while (i < K.length - 2 && n > K[i + 1]) i++; return out.copy(arr[i]).lerp(arr[i + 1], sm(0, 1, (n - K[i]) / (K[i + 1] - K[i]))) }
export const env = {
  sunDir: new THREE.Vector3(), sunColor: new THREE.Color(), sunI: 0,
  moonDir: new THREE.Vector3(-.2, .42, -.88).normalize(), moonLightDir: null, moonColor: new THREE.Color(), moonI: 0, moonUp: 0,
  hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemiI: 0,
  zenith: new THREE.Color(), mid: new THREE.Color(), horizon: new THREE.Color(), fog: new THREE.Color(),
  sunRGB: new THREE.Vector3(), moonRGB: new THREE.Vector3(), amb: new THREE.Vector3(), light: new THREE.Vector3(), sunTint: new THREE.Vector3(), fogDensity: .0035,
}
env.moonLightDir = env.moonDir      // moonlight comes from the moon itself, as before
const t1 = new THREE.Color()
export function updateEnv() {
  const p = journey.ps, n = Math.min(1, Math.max(0, (p - .02) / .8)), cz = sm(.8, .96, p)
  journey.night = n; journey.cosmic = cz
  env.fogDensity = THREE.MathUtils.lerp(.0035, .0011, sm(.3, .85, n))         // crisp, clear night air
  pick(HZ, n, env.horizon); pick(MD, n, env.mid); pick(ZN, n, env.zenith)
  env.fog.copy(env.horizon).multiplyScalar(.9)
  // the sun visibly sinks to the horizon and below; the moon rises out of it afterwards
  const sy = .2 - .9 * n
  env.sunDir.set(-.25, sy, -.9).normalize()
  env.sunI = 3.4 * sm(-.14, .14, sy)
  env.sunColor.setRGB(1, .68, .36).lerp(t1.setRGB(.98, .4, .2), sm(.12, -.02, sy))
  env.moonUp = 1
  env.moonColor.setRGB(.55, .68, 1).lerp(t1.setRGB(.65, .5, 1), cz)
  env.moonI = .15 + 1.8 * sm(.3, .95, n)
  env.hemiSky.copy(env.zenith).lerp(env.horizon, .4).multiplyScalar(1.4)
  env.hemiSky.r += .05 * n; env.hemiSky.g += .07 * n; env.hemiSky.b += .13 * n      // cool skylight keeps the night landscape readable
  env.hemiGround.setRGB(.12, .1, .07).lerp(t1.setRGB(.02, .025, .05), n)
  env.hemiI = .8 - .25 * n
  const s = env.sunI * .5, m = env.moonI * .45, h = env.hemiI * .9
  env.light.set(env.sunColor.r * s + env.moonColor.r * m + env.hemiSky.r * h + .02, env.sunColor.g * s + env.moonColor.g * m + env.hemiSky.g * h + .02, env.sunColor.b * s + env.moonColor.b * m + env.hemiSky.b * h + .03)
  env.sunRGB.set(env.sunColor.r, env.sunColor.g, env.sunColor.b).multiplyScalar(env.sunI)
  env.moonRGB.set(env.moonColor.r, env.moonColor.g, env.moonColor.b).multiplyScalar(env.moonI)
  env.amb.set(env.hemiSky.r, env.hemiSky.g, env.hemiSky.b).multiplyScalar(env.hemiI)
  env.sunTint.copy(env.sunRGB).multiplyScalar(.35)
}
if (typeof window !== 'undefined') window.__journey = journey
