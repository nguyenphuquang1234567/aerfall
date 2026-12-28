import { dodge } from './dodge.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const dirge = process.argv.includes('--dirge')
const witchfire = process.argv.includes('--witchfire')
const hard = witchfire || dirge || process.argv.includes('--hard') || process.argv.includes('--trio')
const seam = process.argv.includes('--seam')
const eclipse = process.argv.includes('--eclipse')
const trio = process.argv.includes('--trio')
const dir = witchfire
  ? 'work/record/veyra/witchfire/'
  : dirge
    ? 'work/record/veyra/dark-flame/qa/'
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
  await page.goto(
    (process.env.VEYRA_URL || 'http://127.0.0.1:5177/?mode=veyra') + (hard ? '&difficulty=hard' : ''),
  )
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  if (hard) await page.evaluate('window.dodge=' + dodge.toString())
  const result = await page.evaluate(
    async ({ raw, touch, eclipse, hard, seam, trio, dirge, witchfire }) => {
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
      const engine = effects.getObjectByName('Midnight Orrery')
      const breaches = new Set()
      const voidSky = engine.getObjectByName('Sunken firmament')
      const banks = engine.getObjectByName('Split basalt')
      const walls = engine.getObjectByName('Light wells')
      const echo = engine.getObjectByName('Buried eclipse')
      const hours = engine.getObjectByName('Unwound hours')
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
      const storm = effects.getObjectByName('Dark Flame')
      const beams = storm.getObjectByName('Dark Flame · lances')
      const embers = storm.getObjectByName('Dark Flame · embers')
      const hands = ['Left', 'Right'].map((side) => {
        const boss = qa.scene.getObjectByName('Veyra')
        const bone = (name) => boss.getObjectByName(side + 'Hand' + name)
        return { knuckle: bone('Middle1'), wrist: bone('') }
      })
      const from = qa.camera.position.clone(),
        to = from.clone(),
        flame = from.clone()
      let palmsTested = 0,
        furthestFlame = 0
      const city = qa.scene.getObjectByName('Dark Flame · rooftops')
      const struck = new Set()
      let contacts = 0,
        anchorSamples = 0,
        anchorDistance = 0
      const maxBatches = {}
      const ids = witchfire
        ? ['trace']
        : dirge
          ? ['dirge']
          : trio
            ? ['seam', 'orrery', 'witness']
            : seam
              ? ['seam']
              : hard
                ? ['trace', 'orrery']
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
        if (dirge || (id === 'orrery' && !touch)) {
          qa.input.read = () => {
            if (f.cast?.id !== id) return [0, 0]
            const [x, z] = window.dodge(f),
              d = Math.hypot(x, z)
            return d > 0.17 ? [x / d, z / d] : [0, 0]
          }
        }
        f.conduct(g, id)
        const a = f.cast,
          first = a.beats[0],
          last = a.beats.at(-1)
        const capture = dirge
          ? [
              0.88, 1.76, 2.48, 3.76, 4.78, 5.67, 6.68, 7.26, 7.57, 8.42, 8.64, 9.59, 10.91, 11.86, 12.97,
              13.76, 14.33, 15.08, 15.39, 15.83, 16.29, 16.51, 17.22, 18.15,
            ]
          : (seam || trio) && id === 'seam'
            ? [0.78, 1.08, 1.23, 1.39, 1.91, 2.15, 2.36, 2.68]
            : trio && id === 'witness'
              ? [-0.54, -0.074, 0.032, 0.103, 0.176, 0.324, 0.58, 1.25].map((d) => d + first)
              : hard
                ? id === 'trace'
                  ? [0.73, 1.1, 1.57, 1.81, 2.31, 2.63, 2.91, 3.18, 3.47, 3.79, 4.1]
                  : [
                      0.82, 1.53, 2.63, 3.31, 3.74, 4.42, 5.19, 5.84, 6.49, 7.42, 7.87, 8.27, 9.4, 10.17,
                      11.22, 12.45, 13.48, 14.47, 15.33, 15.55, 15.8, 16.04, 16.66, 17.45,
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
            if (!storm.visible || !city.visible || engine.visible) throw Error('unexpected scenery')
            if (a.t > 1.9 && a.t < 6.86) {
              // Reject wrist-bound glows. Measure from the centre of each
              // animated palm and ignore the tiny airborne sparks.
              const points = embers.geometry.attributes.at
              for (const { wrist, knuckle } of hands) {
                wrist.getWorldPosition(from)
                knuckle.getWorldPosition(to)
                to.lerp(from, 0.32)
                let nearest = Infinity
                for (let j = 0; j < embers.geometry.instanceCount; j++) {
                  if (points.getW(j) < 0.21) continue
                  flame.fromBufferAttribute(points, j)
                  nearest = Math.min(nearest, flame.distanceTo(to))
                }
                if (nearest > 0.068) throw Error('fire off palm at ' + a.t + ' by ' + nearest)
                furthestFlame = Math.max(furthestFlame, nearest)
                palmsTested++
              }
            }
            for (const child of storm.children) {
              const geo = child.geometry
              if (!child.visible || !geo.isInstancedBufferGeometry) continue
              if (geo.instanceCount >= geo.attributes.at.count)
                throw Error('saturated ' + child.name + ' at ' + a.t)
              maxBatches[child.name] = Math.max(maxBatches[child.name] || 0, geo.instanceCount)
            }
            for (let i = 0; i < a.beats.length; i++) {
              const dt = a.t - a.beats[i]
              if (dt < -0.56 || dt > 0.064) continue
              const mark = marks.find(
                (m) =>
                  m.visible &&
                  m.material.uniforms.flame.value &&
                  Math.abs(m.material.uniforms.age.value - dt) < 0.0001,
              )
              if (!mark) throw Error('missing floor ' + i + ' at ' + a.t)
              const u = mark.material.uniforms
              if (u.count.value !== a.marks[i].length || u.inverseMark.value !== +!!a.invert[i])
                throw Error('wrong floor')
              for (const [j, p] of a.marks[i].entries()) {
                const m = u.direction.value[j],
                  size = u.box.value[j]
                if (
                  m.x !== p.x ||
                  m.y !== p.z ||
                  m.z !== p.c ||
                  m.w !== p.s ||
                  size.x !== p.w ||
                  size.y !== p.d ||
                  size.z !== 4
                )
                  throw Error('bad footprint')
              }
              if (dt < 0 || struck.has(i)) continue
              struck.add(i)
              const data = beams.geometry.attributes.to
              if (!beams.visible) throw Error('no rays at ' + a.t)
              const p = a.marks[i][0]
              const points =
                i < 6
                  ? a.marks[i]
                  : i === 6
                    ? []
                    : [-1, 0, 1].map((k) => ({ x: p.x + k * p.s * p.d, z: p.z + k * p.c * p.d }))
              for (const q of points) {
                let found = 0
                for (let j = 0; j < beams.geometry.instanceCount; j++) {
                  if (
                    data.getW(j) >= 0.999 &&
                    Math.hypot(data.getX(j) + f.ox - q.x, data.getZ(j) + f.oz - q.z) < 0.00001
                  )
                    found++
                }
                if (found < 2) throw Error('missed beam ' + i)
                contacts++
              }
              if (
                i === 6 &&
                (beams.geometry.instanceCount !== 16 || beams.material.uniforms.scar.value.w !== 1)
              )
                throw Error('broken shelter')
            }
          }
          if (id === 'trace' && f.cast === a) {
            const volley = effects.getObjectByName('Witchfire Volley')
            const count = (name) => volley.getObjectByName('Witchfire · ' + name).geometry.instanceCount
            if (!volley.visible || storm.visible || engine.visible) throw Error('wrong spell visible')
            if (a.t > 1 && a.t < 1.31 && (count('ghost flames') !== 12 || count('palm seals') !== 2))
              throw Error('missing charge')
            if (a.t > 2.04 && a.t < 2.55 && count('comet wakes') !== 12) throw Error('missing projectile')
            const ground = volley.getObjectByName('Witchfire · blast sites').geometry
            const aim = ground.attributes.at
            let slot = 0
            for (let i = 0; i < a.beats.length; i++) {
              if (a.t < a.tells[i] || a.t >= a.beats[i] + 1.08 || a.t >= 4.23) continue
              for (const p of a.marks[i]) {
                if (
                  Math.hypot(
                    aim.getX(slot) + f.ox - p.x,
                    aim.getZ(slot) + f.oz - p.z,
                    aim.getW(slot) - p.w,
                  ) > 0.00001
                )
                  throw Error('blast site and damage disagree')
                slot++
              }
            }
            if (ground.instanceCount !== slot) throw Error('unexpected number of blast sites')
            for (const mesh of volley.children) {
              const geo = mesh.geometry
              if (geo.instanceCount > geo.attributes.at.count) throw Error('overflow ' + mesh.name)
            }
          }
          if (id === 'orrery' && f.cast === a) {
            if (!engine.visible || storm.visible) throw Error('summon visibility')
            const glass = engine.getObjectByName('Four broken meridians')
            const sun = engine.getObjectByName('Dark Meridian')
            const dials = engine.getObjectByName('Milled hour wheels')
            const { span, faultAxis, faultLight, refugeRadius } = floor.material.uniforms
            const dt = a.t - a.beats[a.fired - 1]
            if (dt > 0.098 && dt < 0.175) {
              const lastBeat = a.fired === a.beats.length
              const [p, q = p] = a.marks[a.fired - 1]
              const axis = faultAxis.value
              if (
                axis.x !== (p.x + q.x) / 2 ||
                axis.y !== (p.z + q.z) / 2 ||
                axis.z !== p.s ||
                axis.w !== p.c ||
                span.value.x <= 0 ||
                span.value.z !== (lastBeat ? 0 : p.d) ||
                refugeRadius.value !== (lastBeat ? 0 : p.w) ||
                walls.count !== (lastBeat ? 2 : 4)
              )
                throw Error('misaligned rupture at ' + a.t)
              for (const m of [voidSky, banks, walls]) {
                const u = m.material.uniforms
                if (
                  !m.visible ||
                  u.span !== span ||
                  u.faultAxis !== faultAxis ||
                  u.faultLight !== faultLight
                )
                  throw Error('detached ' + m.name)
              }
              if (marks.some((m) => m.visible && m.material.uniforms.age.value > 0))
                throw Error('stale warning at ' + a.t)
              breaches.add(a.fired)
            }
            if (a.t > last + 0.27 && a.t < last + 0.39) {
              const [p, q] = a.marks.at(-1)
              echo.getWorldPosition(to)
              if (
                !echo.visible ||
                !hours.visible ||
                sun.visible ||
                Math.hypot(to.x + f.ox - (p.x + q.x) / 2, to.z + f.oz - (p.z + q.z) / 2) > 0.001
              )
                throw Error('eclipse missed the breach at ' + a.t)
            }
            if (
              a.t > last + 0.95 &&
              (span.value.x ||
                voidSky.visible ||
                banks.visible ||
                walls.visible ||
                echo.visible ||
                hours.visible)
            )
              throw Error('unclosed floor after final impact')
            for (const m of engine.children) {
              if (!m.visible || !m.isInstancedMesh) continue
              const capacity = m.instanceMatrix.count
              if (!(m.count > 0 && m.count <= capacity)) throw Error('bad count on ' + m.name)
              maxBatches[m.name] = Math.max(m.count, maxBatches[m.name] || 0)
              if (['Afterlight', 'Obsidian wake'].includes(m.name) && m.count >= capacity)
                throw Error('saturated ' + m.name)
            }
            if (a.t > 4.27 && a.t < 4.53 && (!glass.visible || glass.count !== 4 || dials.count !== 5))
              throw Error('missing crystal banks or gears')
            if (a.t > 7.3 && a.t < 7.87) {
              const root = qa.scene.getObjectByName('Veyra')
              root.getObjectByName('RightHandIndex4').getWorldPosition(from)
              root.getObjectByName('RightHandThumb4').getWorldPosition(to)
              from.lerp(to, 0.5)
              anchorSamples++
              anchorDistance = Math.max(anchorDistance, sun.getWorldPosition(to).distanceTo(from))
              if (!sun.visible || anchorDistance > 0.006) throw Error('lost finger anchor at ' + a.t)
            }
            if (a.t > 16.7 && (glass.visible || sun.visible || dials.visible))
              throw Error('active mechanism after landing')
            for (let i = 0; i < a.beats.length; i++) {
              const d = a.t - a.beats[i]
              if (d < -0.59 || d > 0.04) continue
              const mark = marks.find(
                (o) =>
                  o.visible &&
                  o.material.uniforms.orrery.value &&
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
                  s.y !== p.d ||
                  s.z !== p.kind
                )
                  throw Error('misaligned footprint')
              })
              if (d < 0 || struck.has(i)) continue
              struck.add(i)
              if (!glass.visible || glass.count < 2) throw Error('missing strike')
              // The +X tip of each meridian is its physical point of contact.
              for (let j = 0; j < 2; j++) {
                const point = a.marks[i][j] || a.marks[i][0]
                const delta = i === 5 ? 0 : point.d * (j ? 1 : -1)
                const mat = glass.matrix.clone()
                glass.getMatrixAt(glass.count - 2 + j, mat)
                from.set(1, 0, 0).applyMatrix4(mat).applyMatrix4(glass.matrixWorld)
                to.set(point.x + point.c * delta - f.ox, 0.034, point.z - point.s * delta - f.oz)
                if (from.distanceTo(to) > 0.001) throw Error('missed moon shadow ' + i)
                contacts++
              }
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
          if (n > 3900) throw Error('stalled ' + id)
        }
        if (
          (seam || trio) &&
          id === 'seam' &&
          (touch === !!a.reflected ||
            f.life !== (touch ? (hard ? 13466 : 14660) : 18640) ||
            f.poise !== (touch ? 10300 : 6900))
        )
          throw Error('wrong reflection outcome')
        if (dirge) {
          if (struck.size !== 8 || contacts < 14 || f.life !== 18640)
            throw Error('cast failed ' + [struck.size, contacts, f.life])
          if (!palmsTested) throw Error('missed hand charge')
          Object.assign(peak, { contacts, maxBatches, palmsTested, furthestFlame })
        }
        if (id === 'orrery') {
          if (touch ? f.life >= 18640 || !f.life : f.life !== 18640)
            throw Error('wrong outcome ' + f.life)
          if (contacts !== 12 || !anchorSamples) throw Error('missed a contact or closeup')
          if (breaches.size !== a.beats.length) throw Error('missed a rupture')
          Object.assign(peak, {
            anchorSamples,
            anchorDistance,
            contacts,
            breaches: breaches.size,
            maxBatches,
            life: f.life,
          })
        }
        list[id] = { frames: n, samples: times, maxStep: +gap.toFixed(4) }
        if (times.length !== expected || a.fired !== a.beats.length) throw Error('missed beat ' + id)
      }
      if (dirge) {
        state.reset()
        const g = qa.g
        g.field.begin(g)
        g.field.conduct(g, 'dirge')
        while (g.field.cast.t < 8.36) await next()
        if (!storm.visible || !beams.visible) throw Error('interruption setup')
      } else if (witchfire) {
        state.reset()
        const g = qa.g
        g.field.begin(g)
        g.field.conduct(g, 'trace')
        while (g.field.cast.t < 2.65) await next()
        if (!effects.getObjectByName('Witchfire Volley').visible)
          throw Error('missing salvo before reset')
      } else if (hard) {
        state.reset()
        const g = qa.g
        g.field.begin(g)
        g.field.conduct(g, 'orrery')
        const midImpact = !touch && !raw
        const stop = midImpact ? g.field.cast.beats[0] + 0.125 : 1.31
        while (g.field.cast.t < stop) await next()
        if (midImpact && !voidSky.visible) throw Error('missing rupture before reset')
        if (!engine.visible) throw Error('interruption setup')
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
      if (
        marks.some(active) ||
        effects.getObjectByName('Witchfire Volley').visible ||
        engine.visible ||
        storm.visible ||
        city.visible ||
        floor.material.uniforms.span.value.x
      )
        throw Error('stale spell after reset')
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
    { raw, touch, eclipse, hard, seam, trio, dirge, witchfire },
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
    create: {
      width: 1560,
      height: Math.ceil(frames.length / 4) * 220,
      channels: 3,
      background: '#140a1d',
    },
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
