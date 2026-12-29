import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { dodge } from './dodge.js'
import { spells } from '../../src/veil/duel.js'

const { WIDTH, MOBILE, NB, STILL, OUT, LIVE, RAW, HARD, ALL } = process.env
const dir = OUT || 'work/record/tempest-v3/look',
  width = Number(WIDTH || 960)
fs.mkdirSync(dir, { recursive: true })
const url =
  (process.env.VEYRA_URL || 'http://127.0.0.1:5196/?mode=veyra') +
  '&opening=tempest&style=nightbloom' +
  (HARD ? '&difficulty=hard' : '')
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'],
})
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width, height: Math.round((width * 9) / 16) },
    hasTouch: !!MOBILE,
    isMobile: !!MOBILE,
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(-1700))
    }
  })
  await p.goto(url)
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate('window.dodge=' + dodge.toString())
  const samples = await p.evaluate(
    async ({ live, nb, still, raw }) => {
      const { g, sfx, frame, cam, input, pipe } = qa,
        f = g.field
      if (!live) qa.freeze()
      await sfx.ready
      await sfx.ctx.resume()
      sfx.unlock()
      cam.reduce(still)
      pipe.reduce(still)
      if (cam.reduced !== still || pipe.reduced !== still) throw Error('Reduced motion toggle failed')
      pipe.bloom.value = +!nb
      const idle = { ...pipe.stats }
      const events = (window.events = [])
      const play = sfx.play.bind(sfx)
      sfx.play = (k, ...args) => {
        if (k.startsWith('v_vt_')) {
          if (!sfx.buffers[k]) throw Error('Missing ' + k)
          events.push([k, f.cast.t, sfx.ctx.currentTime, ...args])
        }
        return play(k, ...args)
      }
      if (live) {
        const out = sfx.ctx.createMediaStreamDestination()
        sfx.output.connect(out)
        const chunks = [],
          rec = new MediaRecorder(out.stream, {
            mimeType: 'audio/webm;codecs=opus',
            audioBitsPerSecond: 192000,
          })
        window.finish = () =>
          new Promise((r) => {
            rec.onstop = () => {
              const reader = new FileReader()
              reader.onload = () => r(reader.result.split(',')[1])
              reader.readAsDataURL(new Blob(chunks))
            }
            rec.stop()
          })
        rec.ondataavailable = (e) => chunks.push(e.data)
        rec.start()
        window.begin = Date.now() / 1000
        window.timeline = []
        const sample = () => {
          timeline.push([
            Date.now() / 1000 - begin,
            f.cast?.t ?? -1,
            ...[pipe.stats.calls, pipe.stats.fx, pipe.stats.tris],
            f.life,
          ])
          requestAnimationFrame(sample)
        }
        sample()
      }
      if (!live)
        input.read = () => {
          if (f.cast?.id !== 'vesperal' || f.cueing) return [0, 0]
          if (raw === 'film') {
            // Rehearse the same right-hand route as the live keyboard take.
            const i = f.cast.fired,
              x = [2.73, 0, -2.54, -2.54, -2.54, 4.34, -1.03, 3.47][i] - g.x
            if (f.cast.t < f.cast.tells[i] + 0.12 || !(Math.abs(x) > 0.23)) return [0, 0]
            return [Math.sign(x), 0]
          }
          const [x, z] = window.dodge(f),
            r = Math.hypot(x, z)
          return r > 0.18 ? [x / r, z / r] : [0, 0]
        }
      if (!live) {
        const actor = qa.scene.getObjectByName('Veyra')
        let player = qa.hero.nodes.Hips
        while (player.parent !== qa.scene) player = player.parent
        const dome = qa.scene.children.find(
          (o) => o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius > 100,
        )
        const floor = qa.scene.getObjectsByProperty('name', 'MirrorCourt.Mark')
        function smooth(a, b, t) {
          const k = Math.min(1, Math.max(0, (t - a) / (b - a)))
          return k * k * (3 - 2 * k)
        }
        // Additional cameras for the film only. Nothing here modifies cast,
        // positions, trajectory buffers, material opacity or trigger times.
        function film(t, c) {
          const y = actor.position.y
          const shot = (x, h, z, tx, ty, tz, lens) => {
            c.position.set(x, h, z)
            c.lookAt(tx, ty, tz)
            c.fov = lens
          }
          if (t >= 1.52 && t < 2.21) {
            const k = smooth(1.52, 2.28, t)
            shot(
              0.06 + 1.18 * k,
              y + 0.54,
              3.13 + 0.27 * k,
              actor.position.x - 0.19,
              y + 1.33,
              actor.position.z + 0.03,
              41,
            )
          } else if (t >= 2.21 && t < 3.45) {
            const k = smooth(2.2, 3.39, t)
            shot(6.8 + 1.22 * k, 2.23 - 0.59 * k, 12.81 - 0.32 * k, 0, 2.17, 3.16, 49)
          } else if (t >= 4.49 && t < 5.04) {
            const wide = smooth(3.57, 4.84, t)
            shot(
              actor.position.x - 1.43 - 1.14 * wide,
              y + 0.91 - 1.03 * wide,
              actor.position.z + 2.21 + 2.38 * wide,
              actor.position.x + 0.23 + 1.57 * wide,
              y + 1.27 + 0.34 * wide,
              actor.position.z + 0.11 + 0.56 * wide,
              38 + 11 * wide,
            )
          } else if (t >= 5.04 && t < 6.27) {
            const k = smooth(5.04, 6.21, t)
            const kick = (beat) => (t < beat ? 0 : Math.exp(-13 * (t - beat)))
            const slam = 0.79 * kick(5.26) + 1.13 * kick(5.57) + 1.71 * kick(5.99)
            shot(
              3.99 - 1.06 * k,
              3.51 - 1.41 * k - 0.16 * slam,
              14.83 - 0.93 * k,
              -0.48,
              2.08 - 1.21 * k,
              4.6,
              57 + 2 * slam,
            )
          } else if (t >= 7.97 && t < 9.76) {
            const k = smooth(7.97, 9.66, t)
            const x = actor.position.x
            const burst = smooth(9.45, 9.64, t)
            shot(
              -0.5 + 1.64 * k,
              y - 1.12 + 0.87 * k,
              10.5 + 9.6 * k + 0.92 * burst,
              x - 2.86 - 1.27 * k,
              y + 0.48 - 0.19 * k,
              0.61 + 5.51 * k,
              52 + 3 * burst,
            )
          } else if (t >= 11.39 && t < 13.66) {
            const k = smooth(11.18, 12.96, t)
            const bang = smooth(12.8, 12.94, t) * (1 - smooth(12.97, 13.62, t))
            shot(
              -12.55 - 0.48 * k - bang,
              2.04 - 0.81 * k + 0.41 * bang,
              9.07 + 0.46 * k,
              1.78,
              4.86 - 2.32 * k,
              3.45,
              39 + 4.27 * bang,
            )
          } else if (t >= 14.98 && t < 16.23) {
            // Continue the take through her gesture. Cut to the wide
            // when the leading edge of the wave overtakes the lens.
            if (t < 15.25) {
              const k = smooth(14.98, 15.25, t)
              shot(
                -0.02,
                y + 1.42 + 0.27 * k,
                5.67 + 0.76 * k,
                actor.position.x,
                y + 1.01,
                actor.position.z,
                33 + 3 * k,
              )
            } else {
              const k = smooth(15.25, 16.23, t)
              shot(5.43, 5.86 + 1.19 * k, 15.66 + 3.2 * k, 0, 1.56, 1.36, 43 + 2 * k)
            }
          } else if (t > 16.93) {
            shot(0.28, 1.04, 4.51, actor.position.x, y + 0.98, actor.position.z, 36)
          }
        }
        f.begin(g)
        for (let i = 0; i < 140 && !f.cast; i++) frame(1 / 60, false)
        if (f.cast?.id !== 'vesperal') throw Error('Opening did not trigger')
        let k = 0
        window.step = (frameNo) => {
          while (k < frameNo) {
            k++
            frame(1 / 60, !raw && k === frameNo)
          }
          if (!frameNo) frame(0, true)
          if (raw) {
            const { camera: c, scene, pipe, effects } = qa
            const h = scene.getObjectByName('Veyra').position.y
            const t = frameNo / 60
            const theta = raw === 'rear' ? 2.92 : raw === 'side' ? -1.51 : raw === 'high' ? 0.78 : 0
            const d = raw === 'motion' ? 3.84 : raw === 'high' ? 14 : 10
            player.visible = false
            for (const mark of floor) mark.visible = false
            if (raw === 'film') film(t, c)
            else {
              c.position.set(d * Math.sin(theta), raw === 'high' ? 14 : h + 1.51, d * Math.cos(theta))
              c.lookAt(0, h + 0.98, raw === 'motion' ? 0 : 1.89)
              c.fov = raw === 'motion' ? 39 : 55
            }
            c.updateProjectionMatrix()
            c.updateMatrixWorld()
            dome.position.copy(c.position)
            const fx = effects.getObjectByName('Vesper Tempest')
            if (raw === 'motion' && fx) fx.visible = false
            const path = fx?.getObjectByName('Vesper Tempest · wind corridor')
            if (path) path.visible = false
            pipe.resetPulse()
            if (raw === 'film' && f.cast) {
              const a = f.cast
              for (let i = 0; i < a.beats.length; i++) {
                const d = t - a.beats[i],
                  p = a.marks[i][0]
                if (!p || d < -0.08 || d > 0.5) continue
                pipe.focusImpact(
                  a.invert[i] ? 0 : p.x - f.ox,
                  0.36,
                  a.invert[i] ? 0 : p.z - f.oz,
                  d,
                  a.forces[i],
                  i === 6,
                )
              }
            }
            pipe.draw(0, g)
          }
          const fx = qa.effects.getObjectByName('Vesper Tempest')
          // Probe the uploaded instance transforms, including the independent
          // film camera. Each ice axis must intersect a marked patch. The
          // brightest jet must start at the stone and run back up its path.
          let blades = 0,
            tailError
          if (fx?.visible && f.cast?.id === 'vesperal') {
            const a = f.cast
            const geometry = (key) => fx.getObjectByName('Vesper Tempest · ' + key).geometry
            const swords = geometry('ice swords')
            blades = swords.instanceCount
            if (blades && a.t < a.tells[2]) throw Error('Unwarned ice at ' + a.t)
            for (let j = 0; j < blades; j++) {
              const { at, arc } = swords.attributes
              const reach = -at.getY(j) / arc.getY(j)
              const x = f.ox + at.getX(j) + reach * arc.getX(j)
              const z = f.oz + at.getZ(j) + reach * arc.getZ(j)
              if (
                !a.marks
                  .slice(2, 5)
                  .some(
                    (row, i) =>
                      a.t >= a.tells[i + 2] && row.some((p) => Math.hypot(p.x - x, p.z - z) <= p.w),
                  )
              )
                throw Error('Off-target sword at ' + a.t)
            }
            if (a.t > 10.75 && a.t < a.beats[6] - 0.002) {
              const stone = geometry('molten fault lines')
              const tail = geometry('combustion front')
              if (stone.instanceCount !== 1 || !tail.instanceCount) throw Error('Missing meteor')
              const p = a.marks[6][0]
              const { at } = stone.attributes
              const { at: root, arc } = tail.attributes
              const x = at.getX(0),
                y = at.getY(0),
                z = at.getZ(0)
              const k = (y - 2.12) / arc.getY(0)
              tailError = Math.hypot(x + f.ox - p.x - k * arc.getX(0), z + f.oz - p.z - k * arc.getZ(0))
              if (!(
                tailError < 0.0001 &&
                k > 0 &&
                x === root.getX(0) &&
                y === root.getY(0) &&
                z === root.getZ(0)
              ))
                throw Error('Slipping tail at ' + a.t)
            }
          }
          let draws = 0
          if (fx?.visible)
            fx.traverseVisible((o) => {
              if (o.isSprite || o.isPoints) throw Error('Billboard')
              if (o.isMesh) {
                draws++
                if (o.geometry.instanceCount > o.geometry.attributes.at?.count)
                  throw Error('Overflow ' + o.name)
              }
            })
          return {
            t: f.cast?.t,
            life: f.life,
            k,
            draws,
            blades,
            tailError,
            ...pipe.stats,
            jpeg: document.getElementById('game').toDataURL('image/jpeg', 0.963).split(',')[1],
          }
        }
      }
      return { idle, small: matchMedia('(pointer:coarse)').matches }
    },
    { live: !!LIVE, nb: !!NB, still: !!STILL, raw: RAW },
  )
  if (LIVE) {
    const session = await p.context().newCDPSession(p)
    const frames = []
    session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
      const name = String(frames.length).padStart(4, '0') + '.jpg'
      frames.push([metadata.timestamp, name])
      fs.writeFileSync(dir + '/' + name, Buffer.from(data, 'base64'))
    })
    await session.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 90,
      maxWidth: width,
      maxHeight: Math.round((width * 9) / 16),
      everyNthFrame: 1,
    })
    await p.keyboard.press('Enter')
    await p.waitForFunction(() => qa.g.field.cast?.id === 'vesperal')
    const move = async (at, key, length) => {
      await p.waitForFunction((at) => qa.g.field.cast?.t >= at, at)
      const start = await p.evaluate(() => qa.g.x)
      await p.keyboard.down(key)
      await p.waitForFunction(([start, length]) => Math.abs(qa.g.x - start) > length, [start, length], {
        timeout: 2300,
      })
      await p.keyboard.up(key)
    }
    if (process.env.STAND) {
      await p.waitForFunction(() => qa.g.field.cast?.t >= 9.65)
    } else {
      await move(1.68, 'd', 2.43)
      await move(2.57, 'a', 2.43)
      await move(4.69, 'a', 2.36)
      await move(8.14, 'd', 6.67)
      await move(11.51, 'a', 5.26)
      await move(15.1, 'd', 4.03)
      await p.waitForFunction(() => qa.g.field.cast?.id !== 'vesperal', null, { timeout: 70000 })
      await p.waitForTimeout(540)
    }
    await session.send('Page.stopScreencast')
    const data = await p.evaluate(async () => ({ timeline, begin, events, audio: await finish() }))
    fs.writeFileSync(dir + '/audio.webm', Buffer.from(data.audio, 'base64'))
    delete data.audio
    Object.assign(samples, { frames, ...data })
    const losses = [...new Set(data.timeline.map((row) => row[5]))]
    assert.deepEqual(
      losses,
      process.env.STAND
        ? HARD
          ? [18640, 16924, 14896, 12114, 9137]
          : [18640, 17320, 15760, 13620, 11330]
        : [18640],
    )
    const { wind, beats, hits } = spells.vesperal
    const cues = [...wind, ...beats.map((t, i) => [t, hits[i]])].sort((a, b) => a[0] - b[0])
    const expected = cues.filter(([t]) => !process.env.STAND || t <= 9.65)
    const triggered = data.events.filter(
      ([k, t]) => k !== 'v_vt_grind' && (k !== 'v_vt_music' || t === 0),
    )
    const contact = data.events.filter(([k]) => k === 'v_vt_grind')
    assert.equal(contact.length, process.env.STAND ? 1 : 0)
    if (contact.length) assert.ok(contact[0][1] >= 8.57 && contact[0][1] <= 9.45)
    assert.equal(triggered.length, expected.length)
    expected.forEach(([at, key], i) => {
      const [name, time] = triggered[i]
      assert.equal(name, 'v_' + key)
      assert.ok(time >= at - 1e-6 && time - at <= 0.05001, name + ' at ' + time)
    })
    if (!process.env.STAND) assert.equal(await p.evaluate(() => qa.sfx.story), null)
    console.log(frames.length, samples.idle, data.timeline.at(-1), data.events.length)
  } else {
    const input = process.argv.slice(2).map(Number)
    const frames = ALL
      ? Array.from({ length: RAW ? 1044 : 1068 }, (_, i) => i)
      : input.length
        ? input.map((t) => Math.round(t * 60))
        : Array.from({ length: 70 }, (_, i) => 15 * i)
    const rows = (samples.rows = [])
    for (const k of frames) {
      const { jpeg, ...r } = await p.evaluate((k) => step(k), k)
      fs.writeFileSync(dir + '/' + String(k).padStart(4, '0') + '.jpg', Buffer.from(jpeg, 'base64'))
      rows.push(r)
      assert.equal(r.life, 18640)
      if (errors.length) break
      if (k % 180 === 0) console.log(k, r)
    }
    samples.events = await p.evaluate(() => events)
  }
  fs.writeFileSync(dir + '/run.json', JSON.stringify({ ...samples, errors }))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
