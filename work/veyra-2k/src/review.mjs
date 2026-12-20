import sharp from 'sharp'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const hash = (b) => createHash('sha256').update(b).digest('hex')
const json = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const cameras = json('clay/cameras.json')
assert.equal(cameras.length, 48)
const unique = new Set(),
  sizes = new Set()
for (const a of cameras) {
  const bytes = fs.readFileSync('clay/' + a.file)
  const { width, height, hasAlpha } = await sharp(bytes).metadata()
  assert(width === 2048 && height === 2048 && hasAlpha)
  unique.add(hash(bytes))
  sizes.add([a.azimuth, a.elevation].join())
}
assert.equal(unique.size, 48)
assert.equal(sizes.size, 48)
const requests = []
for (const name of fs.readdirSync('nano').filter((n) => n.endsWith('.json'))) {
  const { modelVersion, output, sha256, files, id } = json('nano/' + name)
  assert.equal(modelVersion, 'gemini-nano-banana-3')
  for (const entry of files) assert.equal(hash(fs.readFileSync(entry.file)), entry.sha256)
  const bytes = fs.readFileSync(output)
  assert.equal(hash(bytes), sha256)
  const { width, height } = await sharp(bytes).metadata()
  assert.equal(width, 2048)
  assert.equal(height, 2048)
  requests.push({ id, output, modelVersion, width, height, sha256 })
}
// The frontal source guides the fitted mesh. The texture uses all views.
const fringe = {
  file: 'reference/Nano-Front-2K.jpg',
  source: '65a88b2:work/veyra-clay-2k/nano/view-00.jpg',
  model: 'gemini-nano-banana-3',
  sha256: 'c92394a1d191f9455b3154a0ef20856a4cdd0fa528128321c34b6507d44ac3f3',
}
assert.equal(hash(fs.readFileSync(fringe.file)), fringe.sha256)
const archive = json('reference/hair48.json')
const rows = (file) =>
  fs
    .readFileSync('bake/hair48/' + file, 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(',').map(Number))
const visibility = rows('visibility.csv')
const usage = rows('usage.csv')
assert.equal(archive.views.length, cameras.length)
assert.equal(visibility.length, cameras.length)
assert.equal(usage.length, cameras.length)
assert.equal(new Set(archive.views.map((view) => view.sha256)).size, cameras.length)
assert.equal(archive.views[0].sha256, fringe.sha256)
const longHair = {
  archive: archive.rev,
  manifest: 'reference/hair48.json',
  offsetSHA256: hash(fs.readFileSync('reference/hair-camera-offsets.bin.gz')),
  method: 'Forward RGB splats, depth tested per camera on the fitted geometry. Includes the fringe.',
  coatSources: ['05', '08', '11'],
  hairTexels: fs.statSync('bake/hair48/colors.bin').size / 8,
  sourceTexels: 0,
  unfilteredTexels: 0,
  views: [],
}
const winners = fs.readFileSync('bake/hair48/winner.bin')
assert.equal(winners.length, 2048 * 2048)
const coverage = new Uint32Array(256)
for (const id of winners) coverage[id]++
assert.equal(winners.length - coverage[0], longHair.hairTexels)
for (const [i, view] of archive.views.entries()) {
  const [camera, visible, accepted, splats] = visibility[i]
  const [index, sourceTexels, unfilteredTexels] = usage[i]
  assert.equal(view.id, String(i).padStart(2, '0'))
  assert.equal(camera, i)
  assert.equal(index, i)
  assert.equal(view.modelVersion, fringe.model)
  assert(splats > 0 && unfilteredTexels > 0 && unfilteredTexels <= sourceTexels)
  assert(sourceTexels <= accepted && accepted <= visible)
  assert.equal(coverage[i + 1], sourceTexels)
  longHair.sourceTexels += sourceTexels
  longHair.unfilteredTexels += unfilteredTexels
  const bytes = fs.readFileSync('bake/hair48/' + view.file)
  assert.equal(hash(bytes), view.sha256)
  const { width, height } = await sharp(bytes).metadata()
  assert.equal(width, 2048)
  assert.equal(height, 2048)
  const { azimuth, elevation } = cameras[i]
  longHair.views.push({
    id: view.id,
    azimuth,
    elevation,
    visible,
    accepted,
    splats,
    sourceTexels,
    unfilteredTexels,
  })
}
longHair.transferredOrFilled = coverage[255]
assert.equal(longHair.sourceTexels + longHair.transferredOrFilled, longHair.hairTexels)
const inputs = [
  '../art/veyra-reference.png',
  'qa/before-00.png',
  'qa/after-00.png',
  'qa/Violet-Front.png',
]
const targets = await Promise.all(
  inputs.map(async (file) => {
    const {
      data,
      info: { width: w, height: h },
    } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    let left = w,
      top = h,
      right = 0,
      bottom = 0
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = 4 * (y * w + x)
        if (data[k + 3] < 128 || Math.min(data[k], data[k + 1], data[k + 2]) > 223) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    console.log(file, left, top, right, bottom)
    return {
      file,
      left,
      top,
      right,
      bottom,
      cx: Math.round((left + right) / 2),
      height: bottom - top + 1,
    }
  }),
)
async function aligned(i) {
  const t = targets[i],
    width = Math.round(t.height * 0.88)
  return sharp(t.file)
    .extract({ left: t.cx - Math.floor(width / 2), top: t.top, width, height: t.height })
    .resize(1144, 1300, { fit: 'fill' })
    .flatten({ background: '#ffffff' })
    .removeAlpha()
    .png()
    .toBuffer()
}
const photos = await Promise.all(targets.map((_, i) => aligned(i)))
const raw = await Promise.all(photos.map((p) => sharp(p).raw().toBuffer()))
const errors = [0, 0, 0]
let shared = 0
for (let k = 0; k < raw[0].length; k += 3) {
  if (raw.some((p) => Math.min(p[k], p[k + 1], p[k + 2]) > 238)) continue
  shared++
  for (let i = 1; i < 4; i++)
    for (let ch = 0; ch < 3; ch++) errors[i - 1] += Math.abs(raw[0][k + ch] - raw[i][k + ch])
}
const mae = errors.map((s) => Number((s / shared / 3).toFixed(3)))
console.log('Shared nonwhite pixels:', shared, 'mean absolute difference per sRGB channel of 255', mae)
const info = {
  clay: { count: cameras.length, unique: unique.size, resolution: [2048, 2048] },
  requests,
  fringe,
  longHair,
  cameraChecks: fs.readFileSync('bake/accuracy.txt', 'utf8').trim().split('\n'),
  alignedFrontalRGB: {
    description:
      'Center each visible bounding box (min RGB <= 223, alpha >= 128), scale to 1300 px height with 0.88 aspect region. Measure arithmetic mean absolute sRGB channel difference from design over common mask (min RGB <=238 in all images). Matches do not measure hidden or side views, nor semantic quality.',
    targets,
    shared,
    old: mae[0],
    uv2K: mae[1],
    violet2K: mae[2],
  },
  outputs: {},
}
for (const name of fs.readdirSync('output').filter((s) => /\.(png|html|glb)$/.test(s)))
  info.outputs[name] = hash(fs.readFileSync('output/' + name))
fs.writeFileSync('qa/verification.json', JSON.stringify(info, null, 2))
const banner = (text, index, w, h = 84) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#f8f6fa"/><text x="50%" y="62%" font-size="31" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="600" fill="${index === 2 ? '#743c89' : '#4a3c50'}">${text}</text></svg>`,
  )
const create = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#fff' } })
async function contact(images, titles, w, h, out) {
  const layers = []
  for (let j = 0; j < images.length; j++) {
    const left = j * w
    layers.push(
      { left, top: 0, input: banner(titles[j], j, w) },
      {
        left,
        top: 110,
        input: await sharp(images[j])
          .resize(w, h, { fit: 'contain', background: '#fff' })
          .png()
          .toBuffer(),
      },
    )
  }
  await create(images.length * w, h + 136)
    .composite(layers)
    .png()
    .toFile(out)
}
await contact(
  [photos[0], photos[1], photos[3]],
  ['PNG gốc', 'Texture cũ · 4K', 'Veyra mới · 2K'],
  1000,
  1136,
  'qa/Compare.png',
)
const flat = async (file, left, top, width, height) =>
  sharp(file).extract({ left, top, width, height }).flatten({ background: '#ffffff' }).png().toBuffer()
const head = await Promise.all([1, 2].map((i) => flat(inputs[i], 645, 47, 758, 637)))
const back = await Promise.all(
  ['before', 'after'].map((k) => flat('qa/' + k + '-08.png', 645, 47, 758, 637)),
)
await contact([...head], ['Trước · 4K', 'Sau · 2K'], 758, 637, 'bake/face.png')
await contact([...back], ['Trước · 4K', 'Sau · 2K'], 758, 637, 'bake/hat.png')
await create(1516, 1546)
  .composite([
    { input: 'bake/face.png', left: 0, top: 0 },
    { input: 'bake/hat.png', left: 0, top: 773 },
  ])
  .png()
  .toFile('qa/Details.png')
for (const [pic, size] of [
  ['Compare', 1434],
  ['Details', 956],
])
  await sharp('qa/' + pic + '.png')
    .resize(size)
    .png()
    .toFile('bake/' + pic + '.png')
