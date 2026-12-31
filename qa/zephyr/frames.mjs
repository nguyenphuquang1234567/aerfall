import { chromium } from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
const {
  TAKE = 'frames',
  BARE,
  QUIET,
  MOBILE,
  NOHUD,
  BASE = 'http://127.0.0.1:5367/',
  NOBLOOM,
} = process.env
const out = 'work/record/zephyr/' + TAKE
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({
    viewport: MOBILE ? { width: 844, height: 390 } : { width: 1120, height: 630 },
    isMobile: !!MOBILE,
    hasTouch: !!MOBILE,
  })
  p.on('pageerror', (e) => console.error(e.message, e.stack))
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('INVALID')) console.error(m.text().slice(0, 2000))
  })
  await p.goto(BASE + '?style=zephyr&qa' + (BARE ? '&noFX' : ''))
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 30000 })
  await p.evaluate(
    ([hide, quiet, off]) => {
      qa.freeze()
      if (hide) document.querySelector('#hud').style.display = 'none'
      if (off) qa.pipe.bloom.value = 0
      if (quiet) {
        qa.cam.reduce(true)
        qa.pipe.reduce(true)
      }
    },
    [NOHUD, QUIET, NOBLOOM],
  )
  const panel = []
  const frames = {
    idle: [0],
    attack: [8, 13, 17, 24, 33, 40, 49, 55, 69, 82, 91, 101, 108, 119],
    q: [10, 18, 22, 28, 34, 40, 45, 56, 66],
    e: [8, 17, 24, 32, 42, 49, 59, 70, 80, 87, 92, 97, 101, 104, 106, 110, 114, 118, 122, 128],
    f: [
      7, 19, 32, 40, 51, 62, 68, 79, 87, 93, 100, 108, 114, 123, 131, 137, 142, 146, 151, 155, 164, 172,
      182, 189, 194, 200, 209, 220, 227, 229, 233, 240, 249, 257, 265,
    ],
    r: [
      9, 13, 26, 40, 44, 60, 71, 82, 95, 112, 116, 126, 138, 151, 160, 164, 176, 191, 200, 202, 207, 209,
      217, 230, 244, 257, 275, 296, 310,
    ],
  }
  for (const [id, times] of Object.entries(frames)) {
    if (process.argv[2] && !process.argv.includes(id)) continue
    await p.evaluate(
      ([id, link]) => {
        qa.input.release()
        qa.state.reset()
        qa.frame(1 / 60)
        if (link && id === 'e') {
          qa.g.press('q')
          while (qa.g.action?.t < 0.87) qa.frame(1 / 120, false)
        }
        if (id === 'attack') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))
        else if (id !== 'idle') {
          qa.g.press(id)
          if (link && id === 'e') {
            for (let n = 0; n < 90 && qa.g.action?.id !== 'e'; n++) qa.frame(1 / 120, false)
            if (qa.g.action?.id !== 'e') throw Error('Missed Q into E')
          }
        }
      },
      [id, process.env.LINK],
    )
    for (const f of times) {
      const data = await p.evaluate(
        ([id, f]) => {
          const { frame, g, hero, camera } = qa
          let guard = 850
          while ((id === 'attack' ? g.time : (g.action?.t ?? g.time)) * 60 < f - 0.015 && --guard)
            frame(1 / 120, false)
          frame(0, true)
          const v = hero.glass.tip.clone()
          hero.nodes.Hips.getWorldPosition(v).project(camera)
          return [g.action?.id, v.x, v.y, qa.pipe.stats.fx, g.total, hero.glass.tip.y]
        },
        [id, f],
      )
      console.log(id, f, ...data.map((x) => (Number.isFinite(x) ? Number(x.toFixed(3)) : x)))
      const b = await p.screenshot({ path: out + '/' + id + f + '.jpg', quality: 94 })
      const i = panel.length
      panel.push({
        input: await sharp(b).resize(368, 207, { fit: 'fill' }).jpeg({ quality: 90 }).toBuffer(),
        left: (i % 3) * 368,
        top: Math.floor(i / 3) * 207,
      })
    }
  }
  await sharp({
    create: { width: 1104, height: Math.ceil(panel.length / 3) * 207, channels: 3, background: 'black' },
  })
    .composite(panel)
    .jpeg({ quality: 91 })
    .toFile(out + '/poses.jpg')
} finally {
  await browser.close()
}
