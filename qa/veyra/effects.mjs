import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const hard = process.argv.includes('--hard') || process.argv.includes('--trio')
const seam = process.argv.includes('--seam')
const eclipse = process.argv.includes('--eclipse')
const trio = process.argv.includes('--trio')
const dir = hard
  ? 'work/record/veyra/oracle/' + (trio ? 'trio/' : 'qa/')
  : seam
    ? 'work/record/veyra/inkveil/qa/'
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
    async ({ raw, touch, eclipse, hard, seam, trio }) => {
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
      const hart = effects.getObjectByName('Hollow Hart')
      const reins = effects.getObjectByName('Hollow Hart · reins')
      const marks = qa.scene.getObjectsByProperty('name', 'MirrorCourt.Mark')
      const active = (m) => m.visible && m.material.uniforms.cutIndex.value > 0
      const court = qa.scene.getObjectByName('Mirror Court')
      const floor = court.children.find((m) => m.geometry?.type === 'CircleGeometry')
      if (!floor || marks.length !== 2 || qa.scene.getObjectByName('MirrorCourt.Sever'))
        throw Error('expected the original court and two ink layers')
      const surface = floor.geometry.attributes.position
      const version = surface.version
      const sun = layers.find((o) => o.name.endsWith('.UMBRA'))
      const fronts = layers.find((o) => o.name.endsWith('.FACET'))
      const vault = layers.find((o) => o.name.endsWith('.VAULT'))
      const count = (key) => layers.find((o) => o.name.endsWith('.' + key))?.count
      const ids = trio
        ? ['seam', 'queen', 'witness']
        : seam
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
        const capture =
          (seam || trio) && id === 'seam'
            ? [0.78, 1.08, 1.23, 1.39, 1.91, 2.15, 2.36, 2.68]
            : trio && id === 'witness'
              ? [-0.54, -0.074, 0.032, 0.103, 0.176, 0.324, 0.58, 1.25].map((d) => d + first)
              : hard
                ? id === 'trace'
                  ? [0.64, 1.67, 2.6, 2.95]
                  : [0.56, 1.38, 2.49, 2.81, 3.52, 4.66, 5.55, 5.99, 6.16, 6.36, 6.58, 7.44]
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
          if ((seam || trio) && id === 'seam' && !touch) {
            const p = a.marks[0][0]
            const r =
              Math.min(2.8, Math.max(0, (a.t - 0.36) * 4.4)) -
              Math.min(3.84, Math.max(0, (a.t - first) * 5.1))
            g.x = p.x + p.c * r - f.ox
            g.z = p.z - p.s * r - f.oz
          }
          if (id === 'trace' && a.t < 1.94) {
            g.x = 4 * Math.sin(2.52 * a.t)
            g.z = 5.94 - 3.37 * a.t
          }
          if (id === 'queen') {
            const u = a.t
            if (!touch) {
              const [p, q] = a.glasses
              const v = Math.min(1, u * 0.79)
              const k = Math.min(1, Math.max(0, (u - 2.87) * 0.47))
              g.x = p.x * v + k * (q.x - p.x)
              g.z = 5.94 + (p.z - 5.94) * v + k * (q.z - p.z)
            }
            if (u > 1 && u < 6 && !hart.visible) throw Error('missing hart')
            if (u > 1 && u < 2.71 && !reins.visible) throw Error('missing reins')
            if (!touch && u > 3.32 && u < 5.44 && reins.count !== reins.instanceMatrix.count / 2)
              throw Error('single chain')
            if (u > 6.6 && (hart.visible || reins.visible)) throw Error('stale summon')
            if (u > 0.28 && u < 5.45) {
              const floor = marks.find((m) => m.visible && m.material.uniforms.mirrorTrap.value)
              const marksNow = a.marks[0]
              if (!floor || floor.material.uniforms.count.value !== marksNow.length)
                throw Error('trap count at ' + u)
              const uniforms = floor.material.uniforms
              marksNow.forEach((p, j) => {
                const m = uniforms.direction.value[j],
                  b = uniforms.box.value[j]
                if (p.spent || m.x !== p.x || m.y !== p.z || b.x !== p.w || b.y !== p.d)
                  throw Error('misaligned mirror')
              })
            }
          }
          prev = a.t
          n++
          sample()
          if (id === 'seam')
            for (let i = 0; i < 2; i++) {
              const d = a.t - a.beats[i]
              if (d > 0.027 && d < 0.158 && count('CRESCENT') !== i + 1)
                throw Error('missing cut at ' + a.t)
              if (d > -0.24 && d < 0.35) {
                const p = a.marks[i][0]
                const mark = marks.find((m) => active(m) && m.material.uniforms.cutIndex.value === i + 1)
                if (
                  !mark ||
                  mark.material.depthWrite ||
                  !mark.material.transparent ||
                  !floor.visible ||
                  floor.geometry.attributes.position !== surface ||
                  surface.version !== version
                )
                  throw Error('expected translucent ink over intact court at ' + a.t)
                const u = mark.material.uniforms,
                  axis = u.direction.value[0]
                const guide = i ? !!a.reflected : !!a.bank && d > 0.06
                if (
                  axis.x !== p.x ||
                  axis.y !== p.z ||
                  axis.z !== p.c ||
                  axis.w !== p.s ||
                  mark.position.x !== -f.ox ||
                  mark.position.z !== -f.oz ||
                  Math.abs(u.age.value - d) > 0.001 ||
                  u.box.value[0].x !== p.w ||
                  u.mirrorLine.value !== +guide ||
                  u.opacity.value <= 0
                )
                  throw Error('misaligned ink or missing guide at ' + a.t)
                if (d > 0.099 && d < 0.22 && count('SPUR') !== (i && a.reflected ? 0 : 10))
                  throw Error('wrong stroke count at ' + a.t)
              }
            }
          if (id !== 'seam' && marks.some(active)) throw Error('ink persisted into ' + id)
          if (id === 'queen' && a.t > first + 0.16 && a.t < first + 0.34) {
            if (
              count('HEART') !== 1 ||
              count('REGENT') !== (touch ? 7 : 0) ||
              count('MOURNING') !== (touch ? 0 : 2) ||
              count('MANTLE') !== (touch ? 8 : 4)
            )
              throw Error('verdict at ' + a.t)
          }
          if (id === 'witness') {
            if (a.t > first + 0.03 && a.t < first + 0.28 && count('HORIZON') !== 1)
              throw Error('missing eclipse tear')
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
          (seam || trio) &&
          id === 'seam' &&
          (touch === !!a.reflected ||
            f.life !== (touch ? (hard ? 13466 : 14660) : 18640) ||
            f.poise !== (touch ? 10300 : 6900))
        )
          throw Error('wrong reflection outcome')
        if (id === 'queen' && (touch === !!a.returned || f.life !== (touch ? 8448 : 18640)))
          throw Error('wrong outcome ' + f.life)
        list[id] = { frames: n, samples: times, maxStep: +gap.toFixed(4) }
        if (times.length !== expected || a.fired !== a.beats.length) throw Error('missed beat ' + id)
      }
      if (hard) {
        state.reset()
        const g = qa.g
        g.field.begin(g)
        g.field.conduct(g, 'queen')
        while (g.field.cast.t < 1.31) await next()
        if (!hart.visible || !reins.visible) throw Error('interruption setup')
      }
      if (seam) {
        // Reset during the overlap of the spreading ink and the next warning.
        state.reset()
        const g = qa.g,
          f = g.field
        f.begin(g)
        f.conduct(g, 'seam')
        const a = f.cast
        while (a.t < a.beats[0] + 0.17 && f.cast === a) await next()
        if (marks.filter(active).length !== 2 || !count('SPUR')) throw Error('interruption setup')
      }
      state.reset()
      await next()
      await next()
      if (marks.some(active) || hart.visible || reins.visible) throw Error('stale spell after reset')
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
    { raw, touch, eclipse, hard, seam, trio },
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
