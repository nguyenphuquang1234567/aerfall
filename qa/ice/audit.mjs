import { iceClips } from '../../src/ice/duel.js'
import { create, out, url } from './setup.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const audit = {}
for (const mobile of [false, true]) {
  const { b, p, errors, capture } = await create(mobile, 1280, 720, url)
  const kind = mobile ? 'touch' : 'desktop'
  try {
    const data = (audit[kind] = {})
    data.viewport = await p.evaluate(() => [innerWidth, innerHeight])
    assert.equal(await p.locator('#hard').isVisible(), true)
    assert.equal(await p.locator('[data-weapon]').count(), 12)
    await capture(kind + '-lobby')
    await p.click('[data-weapon=nightbloom]')
    await p.click('#enter-rift')
    await p.evaluate(() => {
      qa.frame(1 / 60)
    })
    await p.click('#skip-rift')
    await p.evaluate(() => {
      qa.frame(1 / 60)
    })
    assert.equal(await p.evaluate(() => qa.g.field.state), 'duel')
    await p.click('#audio')
    assert.equal(await p.evaluate(() => qa.sfx.muted), true)
    await p.click('#audio')
    await p.waitForFunction(() => qa.sfx.ctx.state === 'running')
    data.sound = await p.evaluate(() => ({
      clips: Object.keys(qa.sfx.buffers).filter((k) => k.startsWith('iq_')).length,
      context: qa.sfx.ctx.state,
      muted: qa.sfx.muted,
      bed: qa.sfx.ambience.loop,
    }))
    assert.deepEqual(data.sound, { clips: iceClips.length, context: 'running', muted: false, bed: true })
    data.actor = await p.evaluate(() => {
      const { g, frame, scene, pipe } = qa,
        f = g.field,
        root = scene.getObjectByName('Ice Queen')
      const bones = [],
        previous = []
      root.traverse((o) => {
        if (o.isBone && /mixamorig(Left|Right)(Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase)$/.test(o.name)) {
          bones.push(o)
          previous.push(o.quaternion.clone())
        }
      })
      const len = (b) => {
        const a = b.matrixWorld.elements,
          p = b.parent.matrixWorld.elements
        return Math.hypot(a[12] - p[12], a[13] - p[13], a[14] - p[14])
      }
      const lengths = bones.map(len)
      const joint = (name) => root.getObjectByName('mixamorig' + name).matrixWorld.elements
      const leftKnee = joint('LeftLeg'),
        rightKnee = joint('RightLeg')
      const leftHeel = joint('LeftFoot'),
        rightHeel = joint('RightFoot')
      const lateral = (a, b) => {
        const x = root.matrixWorld.elements
        return (a[12] - b[12]) * x[0] + (a[13] - b[13]) * x[1] + (a[14] - b[14]) * x[2]
      }
      const hover = { ballet: [0.59, 14.66], bloom: [1.4, 6.71], wyrm: [7.94, 20.63] }
      const moves = {}
      f.idle = 100
      f.yaw = 0
      for (const id of ['needles', 'maw', 'bloom', 'calve', 'ballet', 'wyrm']) {
        f.life = 18640
        f.conduct(g, id)
        let error = 0,
          maxKneeGap = 0,
          maxHeelLift = 0,
          delta = 0,
          frames = 0,
          fastest = ''
        while (f.cast && frames < 1400) {
          frame(1 / 60, false)
          frames++
          // Rotation around the lake and one heel trailing the other must
          // not be counted as spreading the legs across the pleated skirt.
          const air = hover[id]
          if (air && f.cast && f.cast.t >= air[0] && f.cast.t <= air[1]) {
            const knees = lateral(leftKnee, rightKnee)
            const heels = lateral(leftHeel, rightHeel)
            const b = root.matrixWorld.elements
            const lift = Math.abs(
              (leftHeel[12] - rightHeel[12]) * b[4] +
                (leftHeel[13] - rightHeel[13]) * b[5] +
                (leftHeel[14] - rightHeel[14]) * b[6],
            )
            maxKneeGap = Math.max(maxKneeGap, knees)
            maxHeelLift = Math.max(maxHeelLift, lift)
            // During the two weight transfers the boots pass side by side.
            // Measure in the tilted body frame, independent of world yaw.
            const t = f.cast.t
            const change = id === 'ballet' && ((t > 5.11 && t < 5.51) || (t > 8.8 && t < 9.15))
            if (id === 'ballet' && t > 0.91 && t < 1.2 && lift < 0.29)
              throw Error('lost the tucked leg during takeoff')
            if (!(knees > 0.11 && knees < 0.16 && heels > 0.06 && heels < (change ? 0.18 : 0.12)))
              throw Error(`${id} at ${f.cast.t} knees ${knees}, heels ${heels}`)
          }
          for (const [i, b] of bones.entries()) {
            const diff = Math.abs(len(b) - lengths[i])
            error = Math.max(error, diff)
            const turn = (b.quaternion.angleTo(previous[i]) * 180) / Math.PI
            if (turn > delta) {
              delta = turn
              fastest = b.name
            }
            previous[i].copy(b.quaternion)
          }
        }
        moves[id] = { frames, maxDriftMM: error * 1000, maxDegreesPerFrame: delta, fastest }
        if (hover[id]) {
          if (maxHeelLift < 0.3) throw Error('missing knee fold in ' + id)
          Object.assign(moves[id], { maxKneeGap, maxHeelLift })
        }
      }
      return { bones: bones.length, moves }
    })
    assert.equal(data.actor.bones, 14)
    for (const name of ['ballet', 'wyrm'])
      assert.ok(Math.abs(data.actor.moves[name].frames - (name === 'wyrm' ? 1344 : 993)) <= 1)
    for (const m of Object.values(data.actor.moves)) {
      assert.ok(m.maxDriftMM < 0.1, JSON.stringify(m))
      assert.ok(m.maxDegreesPerFrame < 6, JSON.stringify(m))
    }
    data.metrics = {}
    for (const [id, time] of [
      ['idle', 0],
      ['needles', 0.86],
      ['needles', 1.53],
      ['maw', 0.84],
      ['maw', 1.1],
      ['maw', 1.64],
      ['maw', 1.81],
      ['maw', 2.51],
      ['bloom', 1.09],
      ['bloom', 1.64],
      ['bloom', 2.58],
      ['bloom', 7.1],
      ['calve', 1.35],
      ['calve', 2.65],
      ['ballet', 1.31],
      ['ballet', 3.64],
      ['ballet', 5.93],
      ['ballet', 6.99],
      ['ballet', 10.91],
      ['ballet', 11.31],
      ['ballet', 12.11],
      ['ballet', 14.23],
      ['ballet', 15.81],
      ['wyrm', 2.04],
      ['wyrm', 4.46],
      ['wyrm', 6.51],
      ['wyrm', 7.16],
      ['wyrm', 9.55],
      ['wyrm', 12.6],
      ['wyrm', 14.18],
      ['wyrm', 17.21],
      ['wyrm', 19.84],
      ['wyrm', 20.37],
      ['wyrm', 21.67],
    ]) {
      const key = id + time
      const m = await p.evaluate(
        ({ id, time }) => {
          const { g, frame, cam, pipe } = qa,
            f = g.field
          f.cast = null
          f.life = 18640
          f.idle = 99
          f.move(g, 0, 0)
          g.x = 0
          g.z = 5
          g.yaw = Math.PI
          f.yaw = 0
          f.resolve(g)
          cam.reset()
          pipe.bloom.value = 1
          frame(1 / 60)
          if (id !== 'idle') f.conduct(g, id)
          for (let i = 0; i < time * 60; i++) frame(1 / 60, false)
          frame(0)
          return { ...pipe.stats }
        },
        { id, time },
      )
      const name = kind + '-' + key
      await p.waitForTimeout(215)
      await capture(name)
      const im = await sharp(out + name + '.jpg')
        .removeAlpha()
        .resize(240, 135)
        .raw()
        .toBuffer()
      let l = 0,
        r = 0,
        white = 0
      for (let i = 0; i < im.length; i += 3) {
        const v = (im[i] + im[i + 1] + im[i + 2]) / 3
        l += v
        r += v * v
        white += v > 249
      }
      const count = im.length / 3
      data.metrics[key] = {
        ...m,
        luma: l / count,
        sigma: Math.sqrt(r / count - (l / count) ** 2),
        whitePixels: white / count,
      }
      assert.ok(data.metrics[key].sigma > 15 && white / count < 0.1)
      if (id === 'maw' || id === 'bloom' || id === 'calve' || id === 'ballet' || id === 'wyrm') {
        await p.evaluate(() => {
          qa.pipe.bloom.value = 0
          qa.frame(0)
        })
        await capture(name + '-nobloom')
      }
    }
    data.reduced = await p.evaluate(() => {
      const { g, frame, cam, pipe } = qa,
        f = g.field
      cam.reduce(true)
      pipe.reduce(true)
      pipe.bloom.value = 1
      f.cast = null
      f.life = 18640
      f.conduct(g, 'ballet')
      for (let i = 0; i < 230; i++) frame(1 / 60, false)
      frame(0)
      return [cam.reduced, pipe.reduced, f.cast.id]
    })
    await capture(kind + '-reduced')
    await p.evaluate(() => {
      const { g, frame } = qa,
        f = g.field
      f.cast = null
      f.life = 1
      f.conduct(g, 'maw')
      for (let i = 0; i < 226; i++) frame(1 / 60, false)
      frame(0)
    })
    assert.equal(await p.evaluate(() => qa.g.field.state), 'lost')
    await p.click('#retry')
    data.reset = await p.evaluate(() => {
      qa.frame(1 / 60)
      const f = qa.g.field
      return {
        state: f.state,
        life: f.life,
        boss: qa.g.hp,
        active: f.cast,
        gl: document.querySelector('#game').getContext('webgl2').getError(),
      }
    })
    assert.deepEqual(data.reset, { state: 'duel', life: 18640, boss: 110000, active: null, gl: 0 })
    data.errors = errors
    console.log(kind, JSON.stringify(data.actor), data.reset, data.errors)
    assert.deepEqual(errors, [])
  } finally {
    writeFileSync(out + 'checks.json', JSON.stringify(audit, null, 2))
    await b.close()
  }
}
