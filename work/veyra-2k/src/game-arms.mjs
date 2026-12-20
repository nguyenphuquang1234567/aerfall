// Keep the game's lighter rig and artwork. Only replace the covered arm
// texels and their padding with the new material from the 2K baker.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))

const path = '../../public/assets/veyra.glb'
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
const fixed = await rgb('output/Veyra-BaseColor-2K.png')
const mask = fs.readFileSync('bake/arms.mask')
assert.equal(mask.length, raw.width * raw.height)
assert.equal(current.length, mask.length * 3)
assert.equal(fixed.length, current.length)
const changed = [0, 0, 0, 0, 0]
for (const [i, part] of mask.entries()) {
  if (!part) continue
  const j = 3 * i
  if (current.readUIntLE(j, 3) !== fixed.readUIntLE(j, 3)) {
    current.writeUIntLE(fixed.readUIntLE(j, 3), j, 3)
    changed[part]++
  }
}
console.log('Game texels changed (other, hands, shoulders, sleeves, padding)', changed)
if (changed.some(Boolean)) {
  const png = await sharp(current, { raw })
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
