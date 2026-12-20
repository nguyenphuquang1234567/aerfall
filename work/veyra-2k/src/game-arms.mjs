// Keep the game's lighter rig. Only copy the arms, shaded hair and their UV padding.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))

// Fringe previews keep the installed game's contact shading and rig.
const fringe = process.argv.includes('--stage-fringe')
const folder = fringe ? 'bake/soft-fringe/staged' : 'output'
const path = fringe ? folder + '/veyra.glb' : '../../public/assets/veyra.glb'
const glb = fs.readFileSync(path)
const end = 20 + glb.readUInt32LE(12)
const model = JSON.parse(glb.subarray(20, end))
const bin = glb.subarray(end + 8, end + 8 + model.buffers[0].byteLength)
const image = model.images[0]
const view = model.bufferViews[image.bufferView]
assert.equal(image.name, 'Veyra-BaseColor-2K')
assert.equal(image.mimeType, 'image/png')
const start = view.byteOffset
const next = Math.ceil((start + view.byteLength) / 4) * 4
const raw = { width: 2048, height: 2048, channels: 3 }
const rgb = (src) => sharp(src).removeAlpha().raw().toBuffer()
const current = await rgb(bin.subarray(start, start + view.byteLength))
const fixed = await rgb(folder + '/Veyra-BaseColor-2K.png')
const mask = fs.readFileSync(fringe ? 'bake/fringe.mask' : 'bake/arms.mask')
const hairMask = fringe ? Buffer.alloc(mask.length) : fs.readFileSync('bake/hair-shade.mask')
assert.equal(hairMask.length, mask.length)
assert.equal(model.materials[0].alphaMode ?? 'OPAQUE', 'OPAQUE')
assert.equal(mask.length, raw.width * raw.height)
assert.equal(current.length, mask.length * 3)
assert.equal(fixed.length, current.length)
const changed = fringe ? [0, 0, 0] : [0, 0, 0, 0, 0, 0]
// The opaque map's spare alpha carries contact shading strength. Keep it
// nonzero so image decoders retain the RGB under the hat.
const contact = Buffer.alloc(mask.length, 255)
for (let i = 0; i < mask.length; i++) {
  const part = hairMask[i] ? 5 : mask[i]
  if (!part) continue
  contact[i] = 255 - Math.round(hairMask[i] * 0.75)
  const j = 3 * i
  if (current.readUIntLE(j, 3) !== fixed.readUIntLE(j, 3)) {
    current.writeUIntLE(fixed.readUIntLE(j, 3), j, 3)
    changed[part]++
  }
}
console.log(fringe ? 'Fringe changes (other, front, padding)' : 'Game changes (other, hands, shoulders, sleeves, padding, hair)', changed)
const alpha = await sharp(bin.subarray(start, start + view.byteLength))
  .ensureAlpha()
  .extractChannel(3)
  .raw()
  .toBuffer()
if (fringe) alpha.copy(contact)
if (changed.some(Boolean) || !alpha.equals(contact)) {
  const png = await sharp(current, { raw })
    .joinChannel(contact, { raw: { ...raw, channels: 1 } })
    .png({ adaptiveFiltering: true, compressionLevel: 9 })
    .toBuffer()
  const pad = (n) => Buffer.alloc((4 - (n % 4)) % 4)
  const data = Buffer.concat([bin.subarray(0, start), png, pad(png.length), bin.subarray(next)])
  view.byteLength = png.length
  const delta = data.length - bin.length
  for (const v of model.bufferViews) {
    if (v === view) continue
    if (v.byteOffset >= next) v.byteOffset += delta
    else assert((v.byteOffset || 0) + v.byteLength <= start)
  }
  model.buffers[0].byteLength = data.length
  const desc = Buffer.from(JSON.stringify(model))
  const json = Buffer.concat([desc, pad(desc.length).fill(32)])
  const header = Buffer.from(glb.subarray(0, 20))
  const chunk = Buffer.from(glb.subarray(end, end + 8))
  header.writeUInt32LE(28 + json.length + data.length, 8)
  header.writeUInt32LE(json.length, 12)
  chunk.writeUInt32LE(data.length, 0)
  fs.writeFileSync(path, Buffer.concat([header, json, chunk, data]))
}
