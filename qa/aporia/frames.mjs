import fs from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const mobile = process.argv.includes('--touch')
const portrait = process.argv.includes('--portrait')
const reduced = process.argv.includes('--reduce')
const dir =
  'work/record/aporia/' + (portrait ? 'portrait' : mobile ? 'touch' : 'desk') + (reduced ? '-steady' : '')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({
    viewport: portrait
      ? { width: 390, height: 844 }
      : mobile
        ? { width: 844, height: 390 }
        : { width: 1280, height: 720 },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) {
      errors.push(m.text())
      console.error(m.text().slice(0, 1800))
    }
  })
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)))
  await page.goto((process.env.BASE || 'http://127.0.0.1:5177/') + '?style=aporia')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'), null, {
    timeout: 15000,
  })
  await page.evaluate(() => {
    qa.freeze()
  })
  const report = {}
  const frames = process.argv.slice(2).filter((x) => !x.startsWith('--'))
  for (const item of frames.length
    ? frames
    : [
        'idle',
        'a.25',
        'b.21',
        'c.42',
        'q.48',
        'q1.1',
        'q1.32',
        'e.66',
        'e1.28',
        'e1.69',
        'e1.9',
        'f.78',
        'f1.49',
        'f1.89',
        'f2.14',
        'r.53',
        'r1.42',
        'r2.09',
        'r2.7',
        'r3.28',
        'r3.81',
        'r4.08',
        'r4.3',
        'r4.71',
        'r5.22',
        'r5.76',
        'r3.28-off',
      ]) {
    const meta = await page.evaluate((item) => {
      const [name, ...flags] = item.split('-')
      const id = name === 'idle' ? null : name[0]
      const q = window.qa
      q.pipe.bloom.value = flags.includes('off') ? 0 : 1
      const time = Number(name.slice(1)) || 0.02
      if (flags.includes('gold')) {
        const move = q.g.moves[id]
        if (!move?.align || time < move.release || time >= move.length) throw Error(item)
        q.sample(id, move.align[0] + 0.07)
        q.g.press(id)
        if (!q.g.action?.aligned) throw Error('Missed alignment for ' + item)
        while (q.g.action && q.g.action.t + 0.00001 < time)
          q.frame(Math.min(1 / 60, time - q.g.action.t), false)
        q.frame(0, true)
      } else q.sample(id, time)
      const { hero, camera, g } = q
      const tip = hero.staff.tip
      const base = tip.clone().set(0, -0.843, 0).applyMatrix4(hero.staff.root.matrixWorld)
      const ndc = tip.clone().project(camera)
      return {
        t: g.action?.t,
        aligned: !!g.action?.aligned,
        tip: tip.toArray(),
        base: base.toArray(),
        ndc: ndc.toArray(),
        stats: q.pipe.stats,
      }
    }, item)
    const jpg = await page.screenshot({ path: dir + '/' + item + '.jpg', quality: 93 })
    const st = await sharp(jpg).stats()
    assert(Math.max(...st.channels.map((c) => c.stdev)) > 12)
    report[item] = meta
    console.log(
      item,
      meta.stats.fx,
      meta.stats.calls,
      meta.stats.tris,
      meta.base[1].toFixed(2),
      meta.ndc
        .slice(0, 2)
        .map((n) => n.toFixed(2))
        .join(','),
    )
  }
  fs.writeFileSync(dir + '/data.json', JSON.stringify({ errors, report }, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
