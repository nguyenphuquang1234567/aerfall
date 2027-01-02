import { NodeIO } from '@gltf-transform/core'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
const path = (file) => fileURLToPath(new URL(file, import.meta.url))
const io = new NodeIO()
const doc = await io.read(path('Chu-Tuoc-T2.5-N1.glb'))
const root = doc.getRoot()
const [node] = root.listNodes()
const [mesh] = root.listMeshes()
const [p] = mesh.listPrimitives()
assert.equal(p.getIndices().getCount(), 16676 * 3)
// Meshy faces -X. Rotate the unbroken N1 islands to socket +Y, centre
// between the palm and the first knuckle. The cutting edge faces local -X.
const pos = p.getAttribute('POSITION'),
  norm = p.getAttribute('NORMAL')
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t))
for (let i = 0; i < pos.getCount(); i++) {
  const [u, v, w] = pos.getElement(i, [])
  const y = (0.365 - u) * 1.54
  let x = (v + 0.0117) * 1.86,
    z = (w + 0.0038) * 1.54
  const r = Math.hypot(x, z)
  if (r > 1e-5) {
    const taper = lerp(1, 0, (Math.abs(y) - 0.072) / 0.032)
    const k = lerp(1, 0.0152 / r, taper)
    x *= k
    z *= k
  }
  pos.setElement(i, [x, y, z])
  const [a, b, c] = norm.getElement(i, [])
  const len = Math.hypot(b / 1.86, a / 1.54, c / 1.54) || 1
  norm.setElement(i, [b / 1.86 / len, -a / 1.54 / len, c / 1.54 / len])
}
const color = p
  .getMaterial()
  .setName('Red lacquer • N1')
  .setMetallicFactor(0.53)
  .setRoughnessFactor(0.29)
  .getBaseColorTexture()
assert.deepEqual(color.getSize(), [2048, 2048])
color
  .setImage(await sharp(color.getImage()).jpeg({ quality: 97, chromaSubsampling: '4:4:4' }).toBuffer())
  .setMimeType('image/jpeg')
mesh.setName('Suzaku')
node
  .setName('Suzaku')
  .setExtras({
    task: '01a2d43b-081c-7167-96e1-31244f3f6acd',
    geometry: 'meshy-t2.5',
    texture: 'meshy-n1',
  })
console.log('Socket extents (m)', pos.getMin([]), pos.getMax([]))
await io.write(path('../../../public/assets/suzaku.glb'), doc)
