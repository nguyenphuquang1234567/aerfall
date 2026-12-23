// All asset images here are exports of the GLB or the original drawings.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const out = path.resolve(process.env.TEXTURE_RUN || '../record/athanasia/nb3', 'viewer')
const result = path.resolve('result')
const from = process.env.PRINCESS_INPUT || path.join(os.homedir(), 'Downloads')
const art = path.join(from, 'Princess with magical.png')
const chart = path.join(from, 'Bảng thiết kế nhân vật Athanasia hoàng gia.png')
const render = (n) => path.join(out, 'render-' + n + '-alpha.png')
function text(label, w, h = 76) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="50%" y="61%" text-anchor="middle" font-size="24" font-weight="500" letter-spacing="3" font-family="Arial, sans-serif" fill="#f7d9aa">${label}</text></svg>`,
  )
}
async function montage(name, grid, w, h, bg = '#2f2332') {
  const step = h + 76
  const pieces = []
  for (let j = 0; j < grid.length; j++)
    for (let i = 0; i < grid[j].length; i++) {
      let [file, label, rect] = grid[j][i]
      let im = sharp(file)
      if (!rect && w === 824) rect = [166, 0, 1588, 1920]
      if (!rect && w === 1024) rect = [140, 0, 1640, 1920]
      if (rect) im = im.extract({ left: rect[0], top: rect[1], width: rect[2], height: rect[3] })
      const input = await im
        .resize(w, h, { fit: 'contain', background: bg })
        .flatten({ background: bg })
        .png()
        .toBuffer()
      pieces.push(
        { left: i * w, top: j * step, input },
        { left: i * w, top: j * step + h, input: text(label, w) },
      )
    }
  const file = path.join(result, name + '.png')
  await sharp({
    create: { width: grid[0].length * w, height: grid.length * step, channels: 3, background: '#231b29' },
  })
    .composite(pieces)
    .png()
    .toFile(file)
  return file
}
const face = await montage(
  'Athanasia-Face',
  [
    [
      [chart, 'PNG GỐC', [1322, 19, 202, 177]],
      [render('face'), '3D  /  CHÍNH DIỆN', [321, 491, 1278, 1120]],
    ],
    [
      [render('left'), '3D  /  NGHIÊNG TRÁI'],
      [render('right'), '3D  /  NGHIÊNG PHẢI'],
    ],
  ],
  1084,
  950,
)
await montage(
  'Athanasia-Turnaround',
  [
    [
      [render('front'), '0°'],
      [render('three'), '43°'],
      [render('side'), '90°'],
      [render('rear'), '180°'],
      [render('turn'), '238°'],
    ],
  ],
  824,
  1010,
)
await montage(
  'Athanasia-Comparison',
  [
    [
      [render('clay'), 'MESH GỐC'],
      [art, 'PNG GỐC', [124, 0, 1064, 1199]],
      [render('front'), 'GLB  /  4K'],
    ],
  ],
  1024,
  1199,
  '#ffffff',
)
await montage(
  'Athanasia-Details',
  [
    [
      [render('braid'), 'TÓC SAU'],
      [render('high'), 'GÓC CAO'],
      [render('lit'), 'ÁNH SÁNG 3D'],
    ],
    [
      [render('shoulder'), 'THÂN ÁO'],
      [render('skirt'), 'VIỀN VÁY'],
      [render('feet'), 'GIÀY'],
    ],
  ],
  806,
  806,
)
fs.copyFileSync(render('face'), path.join(result, 'Athanasia-Portrait.png'))

// Matched views of the released model on either side of the hair bake.
const before = (n) => path.resolve(out, '../pre-hair/viewer', 'render-' + n + '-alpha.png')
const game = (n) => path.resolve(out, '../game', n + '.png')
if (fs.existsSync(before('face')) && fs.existsSync(render('mane'))) {
  await montage(
    'Athanasia-Hair',
    ['face', 'mane', 'twist'].map((key, i) => {
      const label = ['TÓC MÁI', 'TÓC SAU', 'THÁI DƯƠNG'][i]
      return [
        [before(key), label + '  /  TRƯỚC'],
        [render(key), label + '  /  SAU'],
      ]
    }),
    968,
    968,
  )
  await montage(
    'Athanasia-Hair-Views',
    [
      [
        ['face', 'CHÍNH DIỆN'],
        ['right', 'PHẢI'],
        ['twist', 'TRÁI'],
      ],
      [
        ['summit', 'ĐỈNH ĐẦU'],
        ['mane', 'PHÍA SAU'],
        ['wave', 'GÓC SAU'],
      ],
      [
        ['tips', 'ĐUÔI TÓC'],
        ['lit', 'ÁNH SÁNG 3D'],
        ['locks', 'TOÀN BỘ TÓC'],
      ],
    ].map((row) => row.map(([key, label]) => [render(key), label])),
    920,
    920,
  )
}
if (fs.existsSync(game('front'))) {
  await montage(
    'Athanasia-Hair-Game',
    [
      [
        [game('front'), 'TRONG GAME  /  MẶT TRƯỚC', [242, 0, 1016, 1080]],
        [game('rear'), 'TRONG GAME  /  MẶT SAU', [242, 0, 1016, 1080]],
      ],
    ],
    1016,
    1080,
  )
  await montage(
    'Athanasia-Hair-Action',
    [
      [
        [game('temple'), 'GÓC NGHIÊNG'],
        [game('top'), 'GÓC CAO'],
        [game('turn'), 'GÓC SAU'],
      ],
      [
        [game('play'), 'SÂN ĐẤU'],
        [game('foil'), 'RÚT KIẾM'],
        [game('swing'), 'RA ĐÒN'],
      ],
    ],
    1090,
    785,
  )
}
