// Pre-computes the eroded terrain heightmap into public/world.grid (run automatically before dev/build).
import fs from 'fs'
import { buildGrid, packGrid, WORLD_VERSION } from '../src/world.js'
const out = new URL('../public/world.grid', import.meta.url)
if (process.argv.includes('--if-missing') && fs.existsSync(out)) {
  const h = fs.readFileSync(out); if (h.length > 8 && h.readInt32LE(0) === WORLD_VERSION) process.exit(0)
}
console.time('bake world'); fs.mkdirSync(new URL('../public/', import.meta.url), { recursive: true })
fs.writeFileSync(out, Buffer.from(packGrid(buildGrid()))); console.timeEnd('bake world')
