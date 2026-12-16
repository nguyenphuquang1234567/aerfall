import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const hard = process.argv.includes('--hard')
const seam = process.argv.includes('--seam')
const eclipse = process.argv.includes('--eclipse')
const dir = seam
  ? 'work/record/veyra/seam/qa/'
  : hard
    ? 'work/record/veyra/totality/hard/'
    : eclipse
      ? 'work/record/veyra/eclipse/'
      : 'work/record/veyra/'
fs.mkdirSync(dir, { recursive: true })
const errors = []
const run = async (touch, raw) => {
  const page = await b.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  })
  const key = (touch ? 'touch' : 'desktop') + (raw ? '-raw' : '')
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 140)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.goto('http://127.0.0.1:5177/?mode=veyra' + (hard ? '&difficulty=hard' : ''))
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const result = await page.evaluate(
    async ({ raw, touch, eclipse, hard, seam }) => {
      const { state, pipe, cam, effects } = qa
      pipe.bloom.value = raw ? 0 : 1
      const next = () => new Promise((resolve) => requestAnimationFrame(resolve))
      const layers = []
      effects.traverse((m) => {
        if (m.name.startsWith('RiftFX.Veyra')) layers.push(m)
      })
      const peak = { calls: 0, fx: 0, tris: 0, pool: 0, hero: 0 }
      const sample = () => {
        for (const key of ['calls', 'fx', 'tris']) peak[key] = Math.max(peak[key], pipe.stats[key])
        for (const m of layers)
          if (m.visible) {
            peak.pool = Math.max(peak.pool, m.count / m.instanceMatrix.count)
            if (m.count >= m.instanceMatrix.count) throw Error('saturated batch ' + m.name)
          }
        peak.hero = Math.max(peak.hero, layers.find((o) => o.name.endsWith('Quills'))?.count || 0)
      }
      const list = {},
        snaps = []
      await next()
      const idle = { ...pipe.stats }
      if (cam.reduced !== touch || matchMedia('(pointer:coarse)').matches !== touch)
        throw Error('viewport flags')
      const sun = layers.find((o) => o.name.endsWith('.UMBRA'))
      const fronts = layers.find((o) => o.name.endsWith('.FACET'))
      const vault = layers.find((o) => o.name.endsWith('.VAULT'))
      const ids = seam
        ? ['seam']
        : hard
          ? ['trace', 'queen']
          : eclipse
            ? ['witness']
            : ['hex', 'flockfall', 'seam', 'maw', 'vesperal', 'witness']
      for (const id of ids) {
        state.reset()
        const g = qa.g,
          f = g.field
        if (hard && !g.hard) throw Error('Hard selection lost')
        f.begin(g)
        f.oz = 0
        g.z = touch && ['vesperal', 'witness', 'seam'].includes(id) ? 13.28 : 5.94
        g.x = 0
        f.idle = 50
        f.resolve(g)
        if (touch) cam.orbit(-69, 0)
        await next()
        f.conduct(g, id)
        const a = f.cast,
          first = a.beats[0],
          last = a.beats.at(-1)
        const capture = seam
          ? [0.31, 0.69, 1.39, 2.1, 2.777, 2.94, 3.19, 3.64]
          : hard
            ? id === 'trace'
              ? [0.64, 1.67, 2.6, 2.95]
              : [1.1, 2.78, 5.44, 6.09, 6.4, 6.52, 6.73, 7.44]
            : eclipse
              ? [-0.26, -0.062, 0.026, 0.09, 0.248, 0.41, 0.753, 1.21].map((d) => d + first)
              : [first * 0.56, first + 0.041, last + 0.24, last + 0.62]
        const expected = capture.length
        let n = 0,
          prev = -1,
          gap = 0
        const times = []
        while (f.cast) {
          await next()
          if (prev >= 0) gap = Math.max(gap, a.t - prev)
          if (seam && !touch && !a.fired) {
            const p = a.spindle
            const start = Math.atan2(a.snap.x - p.x, a.snap.z - p.z)
            const h = start - Math.max(0, Math.min(2.34, (a.t - 0.4) * 1.53))
            g.x = p.x + 2.7 * Math.sin(h) - f.ox
            g.z = p.z + 2.7 * Math.cos(h) - f.oz
          }
          if (id === 'trace' && a.t < 1.94) {
            g.x = 4 * Math.sin(2.52 * a.t)
            g.z = 5.94 - 3.37 * a.t
          }
          if (id === 'queen' && !touch) {
            const p = a.glasses[a.trueIndex]
            const k = Math.max(0, Math.min(1, (a.t - 1.8) * 0.73))
            const j = Math.min(1, Math.max(0, (a.t - 3.43) * 0.93))
            g.x = p.x * k * (1 - j)
            g.z = (5.94 + (p.z - 5.94) * k) * (1 - j)
          }
          prev = a.t
          n++
          sample()
          if (id === 'witness') {
            const t = a.t - first
            if (t > 0.07 && t < 1.09 && vault.count !== 3) throw Error('missing floor')
            if (t > 0.04 && t < 0.61 && (sun.count !== 1 || fronts.count !== 3 || a.fired !== 1))
              throw Error('incomplete eclipse at ' + t)
            if ((t < -0.03 || t > 1.34) && (sun.visible || fronts.visible))
              throw Error('eclipse outside the impact window')
          }
          if (capture.length && a.t >= capture[0]) {
            snaps.push(document.querySelector('#game').toDataURL('image/jpeg', 0.93).split(',')[1])
            times.push(+a.t.toFixed(3))
            capture.shift()
          }
          if (n > 1700) throw Error('stalled ' + id)
        }
        if (
          seam &&
          (touch === !!a.spindle.reversed ||
            f.life !== (touch ? (hard ? 14272 : 15280) : 18640) ||
            f.poise !== (touch ? 10300 : 6700))
        )
          throw Error('spindle outcome')
        if (id === 'queen' && (touch === !!a.returned || f.life !== (touch ? 8448 : 18640)))
          throw Error('wrong outcome ' + f.life)
        list[id] = { frames: n, samples: times, maxStep: +gap.toFixed(4) }
        if (times.length !== expected || a.fired !== a.beats.length) throw Error('missed beat ' + id)
      }
      state.reset()
      await next()
      await next()
      if (layers.some((m) => m.visible && m.count) || pipe.stats.fx) throw Error('stale VFX on reset')
      return {
        snaps,
        stats: {
          idle,
          peak,
          list,
          reset: { ...pipe.stats },
          bloom: pipe.bloom.value,
          reduced: cam.reduced,
        },
      }
    },
    { raw, touch, eclipse, hard, seam },
  )
  const frames = []
  for (const [i, src] of result.snaps.entries()) {
    const img = Buffer.from(src, 'base64')
    fs.writeFileSync(dir + key + '-' + i + '.jpg', img)
    const s = await sharp(img).stats()
    assert(s.channels[0].stdev > 8, 'blank frame ' + i)
    frames.push({
      input: await sharp(img).resize(390, 220, { fit: 'contain' }).jpeg({ quality: 94 }).toBuffer(),
      left: (i % 4) * 390,
      top: Math.floor(i / 4) * 220,
    })
  }
  const { idle, peak } = result.stats
  const budget = touch ? 20 : 45
  assert(peak.calls - idle.calls <= budget && peak.fx <= budget && idle.depth && idle.hdr)
  console.log(key, result.stats)
  fs.writeFileSync(dir + key + '.json', JSON.stringify(result.stats, null, 2))
  await sharp({
    create: { width: 1560, height: (frames.length / 4) * 220, channels: 3, background: '#140a1d' },
  })
    .composite(frames)
    .jpeg({ quality: 93 })
    .toFile(dir + key + '-sheet.jpg')
  await page.close()
}
try {
  for (const mode of process.argv.slice(2).filter((k) => !k.startsWith('--')))
    await run(mode.includes('touch'), mode.includes('raw'))
} finally {
  await b.close()
  console.log({ errors })
}
assert.deepEqual(errors, [])
