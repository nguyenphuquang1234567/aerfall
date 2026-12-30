// The five strips follow the forged profiles. All other facets sample one
// of the 16 finish chips along the top of the same 1K sheet.
import sharp from 'sharp'

// The dark slots are black oxide and patina. The last three are glass.
const chips = [
  '#20252a',
  '#444f58',
  '#707f88',
  '#bac0c3',
  '#84979e',
  '#d8dbe0',
  '#d1d4d6',
  '#e5e7eb',
  '#856448',
  '#d0a476',
  '#efca91',
  '#f7dcaa',
  '#282729',
  '#07232a',
  '#0e4246',
  '#92b9b1',
]
const gold = 'url(#gold)'
const foam = 'url(#foam)'
const water = 'url(#water)'
const path = (d, fill = gold, line = 'none', w = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`
const at = (x, y, sx, sy, art) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${art}</g>`
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const both = (art) => art + at(0, 0, 1, -1, art)
const star = (x, y, w, h, fill = gold) =>
  at(x, y, w, h, path('M-1 0 Q-.1 -.06 0 -1 Q.1 -.06 1 0 Q.1 .06 0 1 Q-.1 .06 -1 0Z', fill))
const seed = (x, y, w, h, c = gold) => at(x, y, w, h, path('M-1 0L0 -1 1 0 0 1Z', c))
const dots = (n, x, y, dx) => repeat(n, (i) => seed(x + i * dx, y, 2.5, 3, '#fae8ac'))

// Curl the lip back into the hollow of the wave. Secondary cuts leave
// slivers of unpolished steel between the gold and the pearl.
const breaker =
  path(
    'M0 0 C98 5 117 -85 186 -80 C243 -78 210 -10 185 -39 C175 -50 192 -66 200 -53 C183 -58 190 -34 205 -46 C226 -67 178 -94 149 -45 Q125 -1 0 0Z',
  ) +
  path('M58 7 Q144 2 160 -46 C152 -4 185 4 220 -16 Q178 17 155 -13 Q127 17 58 7Z', foam) +
  path('M67 -39 Q92 -37 126 -69 Q96 -26 67 -39Z M109 -62 Q122 -83 153 -86 Q128 -79 109 -62Z', '#c5b085') +
  path('M80 15 Q134 14 152 -4 Q182 22 219 -6', 'none', '#f7c372', 2.5) +
  seed(54, -25, 4, 7) +
  seed(80, -53, 3, 5, '#fff8eb')
const fan =
  path('M0 0 C60 -3 77 -62 164 -68 Q87 -52 113 -23 Q99 -29 98 -42 Q63 -3 0 0Z') +
  path(
    'M52 -4 C117 -13 114 -78 205 -55 Q161 -61 142 -35 Q133 -8 159 -16 C173 -26 153 -42 149 -25 C144 -45 179 -40 164 -15 Q140 4 127 -24 Q102 -6 52 -4Z',
    foam,
  ) +
  path('M161 -43 Q190 -47 221 -23 Q176 -39 161 -43Z')
const eye =
  both(path('M-106 0 Q-55 -5 -24 -31 L0 -61 24 -31 Q55 -5 106 0 Q43 -3 0 -39 Q-43 -3 -106 0Z')) +
  seed(0, 0, 48, 36, '#393f43') +
  star(0, 0, 56, 48, foam) +
  seed(0, 0, 7, 11, '#fffcda')

const sword =
  path('M-10 34 C120 -53 302 54 573 -17 Q721 -59 1038 -32 C655 -105 490 83 -10 -8Z', water) +
  path('M-10 38 C218 -37 281 69 558 -8 Q758 -63 1060 -35 Q745 -53 596 -10 C255 93 195 -9 -10 52Z', foam) +
  path('M54 2 Q190 -58 386 -3 C518 41 604 -55 784 -45 Q648 -59 505 -15 C385 18 216 -93 54 2Z') +
  at(124, 28, 1.08, 0.86, breaker) +
  at(255, 21, 0.9, 0.73, breaker) +
  at(360, 2, 0.87, 0.55, fan) +
  at(642, -16, 1, 0.72, eye) +
  star(800, 7, 44, 24) +
  star(512, 29, 31, 18, '#d9c4a4') +
  star(838, 9, 12, 10, '#c5a378') +
  path('M708 27 Q841 -8 1016 -2 Q876 -4 708 27Z') +
  dots(5, 660, 31, 10)

const arm =
  path('M-4 -73 Q164 99 424 12 T862 -32 Q790 -81 471 -58 Q161 -31 -4 -108Z', water) +
  path('M-5 25 Q215 126 457 31 T960 6 Q725 -119 444 11 Q177 95 -5 25Z', foam) +
  path('M0 78 Q196 110 407 54 T958 9 Q657 -41 412 62 Q210 131 0 78Z') +
  at(92, 38, 1.17, 1.6, breaker) +
  at(273, 39, 1.35, 1.38, breaker) +
  at(510, -14, 0.99, 1.08, breaker) +
  at(767, -2, 1, 1, fan) +
  at(713, -17, 0.92, 1.22, eye) +
  star(418, 54, 42, 37) +
  star(358, 77, 10, 13, '#fffdda') +
  star(520, 64, 26, 15, foam) +
  star(257, -70, 26, 23, foam) +
  dots(6, 575, 39, 10)
const barrel =
  both(
    path(
      'M0 -72 Q144 -120 299 -53 Q399 -8 512 -79 Q625 -8 725 -53 Q880 -120 1024 -72 L1024 -85 Q887 -131 720 -66 Q623 -23 512 -98 Q401 -23 304 -66 Q137 -131 0 -85Z',
    ) +
      at(46, -12, 1.28, 0.77, fan) +
      at(978, -12, -1.28, 0.77, fan) +
      path('M276 -29 Q338 -18 408 -43 Q360 -11 276 -29Z', '#c5af8b'),
  ) +
  at(512, 0, 1.6, 1.36, eye) +
  [0, 1]
    .map((i) =>
      at(
        1024 * i,
        0,
        1 - 2 * i,
        1,
        seed(208, 0, 29, 16) + dots(7, 250, 0, 13) + star(81, 0, 32, 35, foam),
      ),
    )
    .join('')
const shaft =
  both(
    path(
      'M-12 -51 C259 31 363 -61 512 -14 C655 -67 855 41 1038 -53 Q854 53 668 -10 T512 -5 C357 -48 199 43 -12 -51Z',
      water,
    ) +
      path(
        'M-6 -52 Q76 -63 280 -16 T512 -45 Q724 -12 744 -16 Q945 -65 1030 -52 Q958 -72 742 -21 Q684 -10 512 -54 Q367 -9 282 -21 Q78 -70 -6 -52Z',
      ) +
      at(56, 0, 1, 0.57, fan) +
      at(968, 0, -1, 0.57, fan),
  ) +
  at(512, 0, 1.28, 0.86, eye) +
  star(324, 0, 38, 26) +
  star(700, 0, 38, 26) +
  dots(5, 362, 0, 11) +
  dots(5, 618, 0, 11)
const wrap = repeat(13, (i) =>
  at(
    i * 96 - 92,
    0,
    1,
    1,
    path('M0 -64 L64 64 H105 L41 -64Z', '#502f21') +
      path('M0 -64 L64 64 M96 -64 L32 64', 'none', '#8a5833', 3) +
      path('M6 -64 L70 64 M90 -64 L26 64', 'none', '#221612', 6) +
      seed(96, 0, 18, 29, '#45261b') +
      star(96, 0, 10, 18),
  ),
)
const grad = (name, colors, vertical = true) =>
  `<linearGradient id="${name}" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}">` +
  colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('') +
  '</linearGradient>'
const strip = (y, h, art, base = 'url(#steel)') =>
  `<svg y="${y}" width="1024" height="${h}" overflow="hidden"><rect width="1024" height="${h}" fill="${base}"/>` +
  at(0, h / 2, 1, 1, art) +
  '</svg>'
const keyline = (y) => path('M0 ' + y + ' H1024', 'none', '#c8a271', 2.8)
const hatch = repeat(171, (i) => path('M' + (i * 6 - 38) + ' -120l84 240', 'none', '#a99570', 0.9))
const field = (art, height) =>
  keyline(13 - height / 2) + keyline(height / 2 - 13) + '<g opacity=".17">' + hatch + '</g>' + art
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs>` +
  grad('gold', ['#e5c394', '#af865b', '#ddc599', '#aa825b']) +
  grad('foam', ['#b0bdba', '#72878b', '#576468', '#b39b74'], false) +
  grad('water', ['#393e43', '#63645c', '#49585a', '#647376', '#323940'], false) +
  grad('steel', ['#23292e', '#3b494e', '#445358', '#364247', '#252a2f']) +
  '</defs>' +
  chips.map((c, i) => `<rect x="${i * 64}" width="64" height="128" fill="${c}"/>`).join('') +
  strip(128, 128, field(sword, 128)) +
  strip(256, 256, field(arm, 256)) +
  strip(512, 256, field(barrel, 256)) +
  strip(768, 128, field(shaft, 128)) +
  strip(896, 128, wrap, '#301e1a') +
  '</svg>'
// Export a matched metal/roughness map to the GLB. The recesses between
// the engraving catch oxidation. Burnished areas retain sharper reflections.
const base = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer()
const width = 512
const data = Buffer.alloc(width * width * 3)
const roughness = [
  0.55, 0.43, 0.36, 0.29, 0.3, 0.23, 0.24, 0.19, 0.42, 0.32, 0.27, 0.24, 0.44, 0.14, 0.135, 0.15,
]
for (let y = 0; y < width; y++)
  for (let x = 0; x < width; x++) {
    const index = (y * width + x) * 3
    const slot = y < 64 ? Math.floor(x / 32) : -1
    const start = (y * 2048 + x * 2) * 3
    const cut = base[start] > base[start + 2] + 18
    data[index] = 255
    data[index + 1] = Math.round(
      255 * (slot >= 0 ? roughness[slot] : y >= 448 ? 0.67 : cut ? 0.27 : 0.41),
    )
    data[index + 2] = slot >= 12 || slot === 0 || y >= 448 ? 0 : 255
  }
await sharp(base, { raw: { width: 1024, height: 1024, channels: 3 } })
  .png({ compressionLevel: 9 })
  .toFile(process.argv[2])
await sharp(data, { raw: { width, height: width, channels: 3 } })
  .png({ compressionLevel: 9 })
  .toFile(process.argv[3])
