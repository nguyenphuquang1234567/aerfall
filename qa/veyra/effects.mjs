import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const dirge = process.argv.includes('--dirge')
const hard = dirge || process.argv.includes('--hard') || process.argv.includes('--trio')
const seam = process.argv.includes('--seam')
const eclipse = process.argv.includes('--eclipse')
const trio = process.argv.includes('--trio')
const dir = dirge
  ? 'work/record/veyra/dirge/qa/'
  : hard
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
    async ({ raw, touch, eclipse, hard, seam, trio, dirge }) => {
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
      const church = effects.getObjectByName('Vespers of Ruin')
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
      const funeral = effects.getObjectByName('Funeral for Two')
      const fire = layers.find((o) => o.name.endsWith('.Pyre'))
      const seenFlowers = new Set()
      const lingering = new Set()
      const roots = new Map()
      let seaTail = 0
      let seaCount = 0
      const ids = dirge
        ? ['dirge']
        : trio
          ? ['seam', 'vespers', 'witness']
          : seam
            ? ['seam']
            : hard
              ? ['trace', 'vespers']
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
        g.z = touch && ['vesperal', 'witness', 'seam', 'dirge'].includes(id) ? 13.28 : 5.94
        g.x = 0
        f.idle = 50
        f.resolve(g)
        if (touch) cam.orbit(-69, 0)
        await next()
        f.conduct(g, id)
        const a = f.cast,
          first = a.beats[0],
          last = a.beats.at(-1)
        const capture = dirge
          ? [
              0.72, 1.38, 1.97, 2.79, 3.07, 3.24, 3.85, 4.38, 4.82, 5.25, 6.45, 7.41, 7.52, 7.77, 8.38,
              8.9, 9.35, 9.74, 10.14, 10.5,
            ]
          : (seam || trio) && id === 'seam'
            ? [0.78, 1.08, 1.23, 1.39, 1.91, 2.15, 2.36, 2.68]
            : trio && id === 'witness'
              ? [-0.54, -0.074, 0.032, 0.103, 0.176, 0.324, 0.58, 1.25].map((d) => d + first)
              : hard
                ? id === 'trace'
                  ? [0.64, 1.67, 2.6, 2.95]
                  : [
                      0.74, 1.41, 2.7, 3.21, 3.36, 4.68, 5.03, 6.74, 7.93, 8.53, 9.42, 10.2, 10.43, 10.62,
                      10.96, 11.47, 12.04, 12.2, 12.81, 13.29,
                    ]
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
          if (dirge && f.cast === a) {
            if (!funeral.visible || church.visible)
              throw Error('unexpected summon at ' + a.t + ' ' + [funeral.visible, church.visible])
            const p = a.marks[0][0]
            if (!touch && a.t > 2.01)
              g.x = p.x + Math.min(4.7, 6.6 * Math.max(0, Math.min(a.t - 2.01, 5.8 - a.t)))
            if (a.t > 0.35 && a.t < last + 1.8 && Math.abs(a.t - 5.04) > 0.07) {
              const floor = marks.find((m) => m.visible)
              if (!floor) throw Error('missing lily at ' + a.t)
              const u = floor.material.uniforms
              const beat = +(a.t >= 5.04)
              const expected = beat ? 2 : 5
              const fx = fire.material.uniforms
              if (
                u.count.value !== expected ||
                fx.activeShelters.value !== expected ||
                u.inverseMark.value !== beat
              )
                throw Error('wrong flower count or polarity')
              for (let i = 0; i < expected; i++) {
                const m = a.marks[beat][i],
                  v = u.direction.value[i],
                  box = u.box.value[i]
                if (
                  v.x !== m.x ||
                  v.y !== m.z ||
                  v.z !== m.c ||
                  v.w !== m.s ||
                  box.x !== m.w ||
                  box.z !== 5 ||
                  !fx.shelters.value[i].equals(v) ||
                  !fx.bounds.value[i].equals(box)
                )
                  throw Error('misaligned pyre')
              }
            }
            if (a.t > 1.6 && a.t < last + 2.15 && !count('Pyre')) throw Error('no fire')
            if (a.t > 1.4 && a.t < first - 0.15) {
              const quills = layers.find((o) => o.name.endsWith('.Quills'))
              const { startA, endD } = quills.geometry.attributes
              for (let j = 0; j < quills.count; j++) {
                if (startA.getY(j) > 2 && endD.getY(j) < 0.5)
                  throw Error('palm-to-floor tether still visible')
              }
            }
            const matrix = fire.instanceMatrix.array
            const plumes = fire.geometry.attributes.flame
            if (fire.material.uniforms.burnTime.value !== a.t) throw Error('fire clock drift')
            for (let j = 0; j < fire.count; j++) {
              const kind = plumes.getW(j)
              if (kind > 0 && a.t > first + 0.15 && a.t < first + 0.21) seenFlowers.add(kind)
              if (kind > 0 && a.t >= 5.04) throw Error('pyre still burning in silver')
              if (kind > 0 && a.t > first + 1.2 && a.t < first + 1.45 && matrix[j * 16 + 5] > 1)
                lingering.add(kind)
              if (!kind) continue
              // After lock the warning must not fold inward like petals.
              // Track by seed, since the batch compacts as jets die.
              const n = j * 16
              if (a.t > 2) {
                const id = plumes.getX(j)
                const x = matrix[n + 12],
                  z = matrix[n + 14]
                const root = roots.get(id)
                if (!root) roots.set(id, { x, z })
                else if (Math.hypot(x - root.x, z - root.z) > 0.001)
                  throw Error('sliding fire root at ' + a.t)
              }
              if (kind < 0 && a.t > last + 2 && a.t < last + 2.25 && matrix[n + 5] > 1) seaTail++
              // Compare both lateral axes against the emissive spine through
              // the whole lifecycle, including the last few fading frames.
              const width = Math.hypot(matrix[n], matrix[n + 1], matrix[n + 2])
              const depth = Math.hypot(matrix[n + 8], matrix[n + 9], matrix[n + 10])
              const height = Math.abs(matrix[n + 5])
              if (!(height > 0 && Math.max(width, depth) <= 0.471 * height))
                throw Error('flattened floor flame at ' + a.t)
              if (kind < 0) seaCount++
            }
          }
          if (id === 'trace' && a.t < 1.94) {
            g.x = 4 * Math.sin(2.52 * a.t)
            g.z = 5.94 - 3.37 * a.t
          }
          if (id === 'vespers' && f.cast === a) {
            if (!church.visible || funeral.visible) throw Error('summon visibility')
            const glass = church.getObjectByName('The broken choir')
            const choir = church.getObjectByName('Choir of the lost')
            const saint = church.getObjectByName('Saint of Silence')
            const glassAge = a.t - a.beats[0]
            const ruinAge = a.t - a.beats[4]
            const bellAge = a.t - a.beats[5]
            if (
              glassAge > 0 &&
              glassAge < 0.24 &&
              (!glass.visible || glass.rotation.y !== a.yaw || glass.count !== a.marks[0].length)
            )
              throw Error('glass lanes out of step')
            if (ruinAge > 0.06 && ruinAge < 1.27 && (!choir.visible || choir.count !== 8))
              throw Error('missing choir on the collapse')
            if (bellAge > 0.1 && bellAge < 1.24 && (!saint.visible || choir.visible))
              throw Error('bell release out of step')
            if (bellAge > 1.62 && (glass.visible || choir.visible || saint.visible))
              throw Error('lingering apparitions')
            if (!touch) {
              const theta = a.yaw + Math.PI / 6 + 0.82 * Math.max(0, Math.min(5.26, a.t - 3.18))
              const r = a.fired === 4 ? 4.3 : a.fired === 5 ? 9.7 : 8
              g.x = r * Math.sin(theta)
              g.z = r * Math.cos(theta)
            }
            for (let i = 0; i < a.beats.length; i++) {
              const d = a.t - a.beats[i]
              if (d < -0.59 || d > 0.04) continue
              const mark = marks.find(
                (o) =>
                  o.visible &&
                  o.material.uniforms.vespers.value &&
                  Math.abs(o.material.uniforms.age.value - d) < 0.0001,
              )
              const u = mark?.material.uniforms
              if (!mark || u.count.value !== a.marks[i].length || u.inverseMark.value !== +!!a.invert[i])
                throw Error('missing telegraph ' + i + ' at ' + a.t)
              a.marks[i].forEach((p, j) => {
                const m = u.direction.value[j],
                  s = u.box.value[j]
                if (
                  m.x !== p.x ||
                  m.y !== p.z ||
                  m.z !== p.c ||
                  m.w !== p.s ||
                  s.x !== p.w ||
                  s.y !== p.d
                )
                  throw Error('misaligned footprint')
                if (i > 0 && i <= 3 && d > -0.16) {
                  const shaft = church.getObjectByName('Pillar ' + (j + 1))
                  if (
                    !shaft.visible ||
                    shaft.position.x !== p.x ||
                    shaft.position.z !== p.z ||
                    shaft.scale.x !== p.w
                  )
                    throw Error('misaligned shaft')
                }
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
        if (
          dirge &&
          (seenFlowers.size !== 5 ||
            lingering.size !== 5 ||
            !seaTail ||
            !seaCount ||
            f.life !== (touch ? 18640 - 4056 - 3 * 598 : 18640))
        )
          throw Error(
            'incomplete fire cast ' + [seenFlowers.size, lingering.size, seaCount, seaTail, f.life],
          )
        if (id === 'vespers' && f.life !== (touch ? 18640 - 1.3 * (1320 + 3 * 1490 + 4520) : 18640))
          throw Error('wrong outcome ' + f.life)
        list[id] = { frames: n, samples: times, maxStep: +gap.toFixed(4) }
        if (times.length !== expected || a.fired !== a.beats.length) throw Error('missed beat ' + id)
      }
      if (dirge) {
        state.reset()
        const g = qa.g
        g.field.begin(g)
        g.field.conduct(g, 'dirge')
        while (g.field.cast.t < 1.47) await next()
        if (!funeral.visible || !count('Pyre')) throw Error('interruption setup')
      } else if (hard) {
        state.reset()
        const g = qa.g
        g.field.begin(g)
        g.field.conduct(g, 'vespers')
        while (g.field.cast.t < 1.31) await next()
        if (!church.visible) throw Error('interruption setup')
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
      if (marks.some(active) || church.visible || funeral.visible) throw Error('stale spell after reset')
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
    { raw, touch, eclipse, hard, seam, trio, dirge },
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
