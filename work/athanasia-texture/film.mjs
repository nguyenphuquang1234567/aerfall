import { build } from 'esbuild'
import fs from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const out = path.resolve(process.env.TEXTURE_RUN || '../record/athanasia/nb3')
const bundle = (
  await build({
    absWorkingDir: process.cwd(),
    entryPoints: ['orbit.mjs'],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text
const file = path.join(out, 'render.html')
fs.writeFileSync(
  file,
  '<!doctype html><body><script id="payload" type="application/octet-stream">' +
    fs.readFileSync('result/Athanasia-4K.glb').toString('base64') +
    '</script><script>' +
    bundle.replaceAll('</script', '<\\/script') +
    '</script>',
)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--mute-audio'] })
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
page.on('console', (msg) => console.log(msg.text().slice(0, 140)))
page.on('pageerror', (msg) => console.error(msg))
try {
  await page.goto(pathToFileURL(file).href)
  await page.waitForSelector('body[data-ready="true"]')
  const fps = 30,
    count = 14 * fps
  const proc = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'fast',
      '-threads',
      '4',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      'result/Athanasia-360.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(proc, 'exit')
  for (let i = 0; i < count; i++) {
    const frame = Buffer.from(await page.evaluate((q) => window.nextFrame(q), i / count), 'base64')
    if (!proc.stdin.write(frame)) await once(proc.stdin, 'drain')
    if (i % 35 === 0) console.log('Frame', i)
  }
  proc.stdin.end()
  if ((await done)[0]) throw Error('Video conversion failed')
} finally {
  await browser.close()
  fs.unlinkSync(file)
}
