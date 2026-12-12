// Procedural world definition: heightfield + winding path shared by every system
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export function fbm(x, y, o = 5) { let s = 0, a = .5, n = 0
  for (let i = 0; i < o; i++) { s += a * noise2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5 }
  return s / n }
export function ridged(x, y, o = 4) { let s = 0, a = .5, n = 0
  for (let i = 0; i < o; i++) { const v = 1 - Math.abs(2 * noise2(x, y) - 1); s += a * v * v; n += a; x = x * 2.03 + 5.3; y = y * 2.03 + 1.7; a *= .5 }
  return s / n }

export const SEA_Y = -100
export const START_Z = 8, EDGE_Z = -416
export const pathX = z => (16 * Math.sin(z * .021) + 9 * Math.sin(z * .053 + 1.3)) * (1 - smoothstep(-300, -395, z) * .9)
export const pathH = z => 12 - z * .055 + (fbm(z * .012, 7.3, 3) - .5) * 14
function dPath(x, z) { const s = (pathX(z - 1) - pathX(z + 1)) / 2; return Math.abs(x - pathX(z)) / Math.sqrt(1 + s * s) }
export const pathDist = (x, z) => dPath(x, z) + (fbm(x * .35, z * .35, 3) - .5) * 1.8
export const cliffEdge = x => EDGE_Z + (noise2(x * .04, 3.1) - .5) * 10
// the journey ends right on the lip of the cliff (a few metres before the ground starts to fall away)
export const END_Z = (() => { let z = EDGE_Z; for (let i = 0; i < 6; i++) z = cliffEdge(pathX(z)) + 4.5; return z })()

// ---- base terrain (before erosion) ----
function rawHeight(x, z) {
  const d = dPath(x, z), ph = pathH(z)
  const wx = x + (fbm(x * .004 + 11, z * .004, 3) - .5) * 110, wz = z + (fbm(x * .004, z * .004 + 23, 3) - .5) * 110
  let h = ph + (fbm(x * .008 + 3, z * .008, 4) - .35) * 42 * smoothstep(0, 45, d)
    + ridged(wx * .0042 + 1.7, wz * .0042 + 5, 5) * 150 * Math.pow(smoothstep(25, 170, d), 1.5)
    + ridged(wx * .016, wz * .016, 4) * 14 * smoothstep(12, 80, d)
  const ze = cliffEdge(x)
  h -= smoothstep(ze + 3, ze - 14, z) * (ph + 170) * (1 - .7 * smoothstep(120, 240, Math.abs(x - pathX(z))))
  h += ridged(x * .007 + 9, z * .007, 5) * 95 * smoothstep(ze - 10, ze - 120, z)
  return h
}
// ---- baked + hydraulically eroded heightmap (fine detail included) ----
// The heightmap is generated offline by scripts/bake-world.mjs and shipped as public/world.grid, so the page
// loads it instead of simulating erosion on every visit (falls back to computing it if the file is missing).
export const WORLD_VERSION = 7
const GN = 1024, GX0 = -350, GZ0 = -640, CELL = 700 / (GN - 1)
let grid = new Float32Array(GN * GN)
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function erode(h, N, drops) {
  const r = mulberry(1234), inertia = .1, cap = 3, dep = .3, ero = .12, evap = .015, grav = 4, minS = .005
  const add = (i, fx, fy, a) => { h[i] += a * (1 - fx) * (1 - fy); h[i + 1] += a * fx * (1 - fy); h[i + N] += a * (1 - fx) * fy; h[i + N + 1] += a * fx * fy }
  for (let n = 0; n < drops; n++) {
    let px = r() * (N - 4) + 2, py = r() * (N - 4) + 2, dx = 0, dy = 0, sp = 1, w = 1, sed = 0
    for (let s = 0; s < 50; s++) {
      const ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, i = iy * N + ix
      const h00 = h[i], h10 = h[i + 1], h01 = h[i + N], h11 = h[i + N + 1]
      const gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy, gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx
      const hOld = h00 * (1 - fx) * (1 - fy) + h10 * fx * (1 - fy) + h01 * (1 - fx) * fy + h11 * fx * fy
      dx = dx * inertia - gx * (1 - inertia); dy = dy * inertia - gy * (1 - inertia)
      const l = Math.hypot(dx, dy); if (l < 1e-6) break; dx /= l; dy /= l
      const nx = px + dx, ny = py + dy; if (nx < 2 || ny < 2 || nx >= N - 3 || ny >= N - 3) break
      const jx = nx | 0, jy = ny | 0, ux = nx - jx, uy = ny - jy, j = jy * N + jx
      const hNew = h[j] * (1 - ux) * (1 - uy) + h[j + 1] * ux * (1 - uy) + h[j + N] * (1 - ux) * uy + h[j + N + 1] * ux * uy
      const dh = hNew - hOld, c = Math.max(-dh, minS) * sp * w * cap
      if (sed > c || dh > 0) { const a = dh > 0 ? Math.min(dh, sed) : (sed - c) * dep; sed -= a; add(i, fx, fy, a) }
      else { const a = Math.min((c - sed) * ero, -dh); add(i, fx, fy, -a); sed += a }
      sp = Math.sqrt(Math.max(0, sp * sp - dh * grav)); w *= 1 - evap; px = nx; py = ny
    }
  }
}
function fineDetail(x, z) {
  const m = smoothstep(2, 34, dPath(x, z))
  return (fbm(x * .22, z * .22, 3) - .5) * .7 * (.25 + .75 * m) + (fbm(x * 1.1, z * 1.1, 2) - .5) * .14 + (fbm(x * .6, z * .6, 2) - .5) * .25 * (1 - m)
}
export function buildGrid() {
  const raw = new Float32Array(GN * GN)
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) raw[j * GN + i] = rawHeight(GX0 + i * CELL, GZ0 + j * CELL)
  const er = raw.slice(); erode(er, GN, 340000)
  const g = new Float32Array(GN * GN)
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    const x = GX0 + i * CELL, z = GZ0 + j * CELL, k = j * GN + i
    g[k] = raw[k] + (er[k] - raw[k]) * smoothstep(6, 32, dPath(x, z)) + fineDetail(x, z)   // keep the trail itself uneroded
  }
  return g
}
export function packGrid(g) {                       // Int16 centimetres + 8-byte header
  const out = new ArrayBuffer(8 + GN * GN * 2); new DataView(out).setInt32(0, WORLD_VERSION, true)
  const i16 = new Int16Array(out, 8); for (let k = 0; k < g.length; k++) i16[k] = Math.max(-32767, Math.min(32767, Math.round(g[k] * 100)))
  return out
}
export async function loadWorld() {
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    try {
      const r = await fetch(import.meta.env.BASE_URL + 'world.grid')
      if (r.ok) {
        const b = await r.arrayBuffer()
        if (b.byteLength === 8 + GN * GN * 2 && new DataView(b).getInt32(0, true) === WORLD_VERSION) {
          const i16 = new Int16Array(b, 8); for (let k = 0; k < i16.length; k++) grid[k] = i16[k] / 100
          return
        }
      }
    } catch (e) { /* fall through */ }
  }
  grid = buildGrid()
}
function gridAt(x, z) {
  const fx = Math.min(GN - 1.001, Math.max(0, (x - GX0) / CELL)), fz = Math.min(GN - 1.001, Math.max(0, (z - GZ0) / CELL))
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * GN + i
  return grid[k] * (1 - u) * (1 - v) + grid[k + 1] * u * (1 - v) + grid[k + GN] * (1 - u) * v + grid[k + GN + 1] * u * v
}
export const heightAt = gridAt                      // pure bilinear lookup: very cheap

export function makeDetailTexture(THREE) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S
  const g = c.getContext('2d'), img = g.createImageData(S, S)
  const tn = (x, y, p) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = k => ((k % p) + p) % p
    const a = hash(w(ix), w(iy)), b = hash(w(ix + 1), w(iy)), cc = hash(w(ix), w(iy + 1)), d = hash(w(ix + 1), w(iy + 1))
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = .45 * tn(x / 64, y / 64, 8) + .28 * tn(x / 32, y / 32, 16) + .17 * tn(x / 16, y / 16, 32) + .1 * tn(x / 8, y / 8, 64)
    const sp = hash(x * 1.3, y * 1.7); if (sp > .985) v *= .55; else if (sp < .01) v = Math.min(1, v * 1.4)
    const k = (.5 + .5 * v) * 255, i = (y * S + x) * 4
    img.data[i] = img.data[i + 1] = img.data[i + 2] = k; img.data[i + 3] = 255 }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
export const isMobile = () => typeof window !== 'undefined' && window.innerWidth < 800
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- smooth first-person path: heights low-pass filtered along the trail so the camera glides regardless of scroll speed ----
const CY0 = START_Z + 10, CYN = Math.ceil(CY0 - (END_Z - 40)) + 1
let camTab = null
function buildCam() {
  const raw = new Float32Array(CYN)
  for (let i = 0; i < CYN; i++) { const z = Math.max(END_Z, CY0 - i); raw[i] = heightAt(pathX(z), z) + 1.7 }
  let a = raw, b = new Float32Array(CYN)
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < CYN; i++) { let s = 0, n = 0; for (let k = -6; k <= 6; k++) { const j = Math.min(CYN - 1, Math.max(0, i + k)); s += a[j]; n++ } b[i] = s / n }
    ;[a, b] = [b, a]
  }
  camTab = a
}
export function camY(z) {
  if (!camTab) buildCam()
  const f = Math.min(CYN - 1.001, Math.max(0, CY0 - z)), i = f | 0
  return camTab[i] + (camTab[i + 1] - camTab[i]) * (f - i)
}
