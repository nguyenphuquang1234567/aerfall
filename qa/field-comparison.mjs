import sharp from 'sharp'
import { mkdirSync, copyFileSync } from 'node:fs'
const root = 'work/record/artpass/'
const w = 800,
  h = 450,
  pad = 10,
  head = 58
mkdirSync(root + 'after', { recursive: true })
const title = (text, color) =>
  Buffer.from(
    `<svg width="${w}" height="${head}" xmlns="http://www.w3.org/2000/svg"><text x="400" y="37" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="21" letter-spacing="3" fill="${color}">${text}</text></svg>`,
  )
const out = 'qa/expeditions/'
async function sheet(name, dir, names) {
  const items = []
  for (let col = 0; col < 2; col++) {
    const left = pad + col * (w + pad)
    items.push({ input: title(col ? 'AFTER' : 'BEFORE', col ? '#ffdc95' : '#b4c7dc'), left, top: 0 })
    for (const [row, f] of names.entries()) {
      const path = f + '.jpg'
      if (col) copyFileSync('work/record/' + dir + '/' + path, root + 'after/' + path)
      const input = await sharp(root + (col ? 'after/' : 'before/') + path)
        .resize(w, h)
        .toBuffer()
      items.push({ input, left, top: head + row * (h + pad) })
    }
  }
  await sharp({
    create: {
      width: w * 2 + pad * 3,
      height: head + names.length * (h + pad),
      channels: 3,
      background: '#0f1b2b',
    },
  })
    .composite(items)
    .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
    .toFile(out + name + '-comparison.jpg')
}
await sheet('world', 'field', ['home', 'vale', 'pass', 'rift', 'choir'])
await sheet('combat', 'motion', [
  'briarhog0-1',
  'iceclaw0-1',
  'puffcap2-2',
  'cinderfin0-2',
  'warden0-1',
  'hydra2-2',
  'tempest0-1',
])
