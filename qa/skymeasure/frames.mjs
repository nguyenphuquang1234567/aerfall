import { chromium } from 'playwright'
import fs from 'node:fs'
import sharp from 'sharp'
const {
  TAKE = 'frames',
  BARE,
  QUIET,
  MOBILE,
  NOHUD,
  BASE = 'http://127.0.0.1:5297/',
  NOBLOOM,
} = process.env
const out = 'work/record/skymeasure/' + TAKE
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
  await p.goto(BASE + '?style=skymeasure&qa' + (BARE ? '&noFX' : ''))
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 12000 })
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
    attack: [6, 12, 31, 38, 58, 65, 76],
    q: [7, 14, 23, 30, 36, 44, 53, 62, 72],
    e: [12, 18, 35, 44, 61, 67, 74, 82, 89],
    f: [10, 20, 35, 45, 54, 66, 76, 86, 100],
    r: [
      16, 26, 39, 43, 62, 78, 91, 108, 119, 147, 165, 182, 190, 206, 220, 231, 237, 248, 254, 260, 266,
      281, 294, 311,
    ],
  }
  if (process.env.LINK) frames.e = [12, 18, 26, 32, 36, 40, 44, 49, 57, 61, 68, 74, 82, 86, 89]
  for (const [id, times] of Object.entries(frames)) {
    if (process.argv[2] && !process.argv.includes(id)) continue
    await p.evaluate(
      ([id, link]) => {
        qa.input.release()
        qa.state.reset()
        qa.frame(1 / 60)
        if (link && id === 'e') {
          qa.g.press('q')
          while (qa.g.action?.t < 1.1) qa.frame(1 / 120, false)
        }
        if (id === 'attack') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))
        else if (id !== 'idle') qa.g.press(id)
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
          const v = hero.spear.tip.clone()
          hero.nodes.Hips.getWorldPosition(v).project(camera)
          return [g.action?.id, v.x, v.y, qa.pipe.stats.fx, g.total, hero.spear.tip.y]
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
