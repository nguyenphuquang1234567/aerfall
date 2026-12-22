import { build } from 'esbuild'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const from = process.env.PRINCESS_INPUT || path.join(os.homedir(), 'Downloads')
const art = path.join(from, 'Princess with magical.png')
const chart = path.join(from, 'Bảng thiết kế nhân vật Athanasia hoàng gia.png')
const js = (
  await build({
    absWorkingDir: process.cwd(),
    entryPoints: ['viewer.mjs'],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text
const data = {
  model: fs.readFileSync('result/Athanasia-4K-PBR.glb'),
  'ref-body': fs.readFileSync(art),
  'ref-face': await sharp(chart)
    .extract({ left: 1322, top: 19, width: 202, height: 177 })
    .resize(808)
    .png()
    .toBuffer(),
  'ref-back': await sharp(chart).extract({ left: 712, top: 0, width: 386, height: 694 }).png().toBuffer(),
  'ref-bust': await sharp(art).extract({ left: 416, top: 0, width: 480, height: 480 }).png().toBuffer(),
}
const payload = Object.entries(data)
  .map(
    ([k, b]) =>
      '<script type="application/octet-stream" id="' + k + '">' + b.toString('base64') + '</script>',
  )
  .join('')
fs.writeFileSync(
  'result/Athanasia-3D.html',
  fs
    .readFileSync('viewer.html', 'utf8')
    .replace(
      '<!--payload-->',
      () => payload + '<script>' + js.replaceAll('</script', '<\\/script') + '</script>',
    ),
)
