// Deterministic joint, depth, cue and interruption checks. For unpaused play see live-funeral.mjs.
import { create } from '../athy/setup.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
const touch = !!process.env.TOUCH
const reduced = !!process.env.QUIET
const dir = 'work/record/funeral/' + (process.argv[2] || 'desktop')
fs.mkdirSync(dir, { recursive: true })
const { p, b, errors } = await create(
  touch,
  1280,
  720,
  'http://127.0.0.1:5189/?mode=kurome&style=nightbloom&difficulty=hard',
)
try {
  const idle = await p.evaluate(
    async ([quiet, bloom]) => {
      const { g, frame, cam, pipe, sfx } = qa,
        f = g.field
      await sfx.ready
      cam.reduce(quiet)
      pipe.reduce(quiet)
      if (!bloom) pipe.bloom.value = 0
      f.enter(g)
      f.begin(g)
      f.idle = 1
      frame(1 / 60)
      const play = sfx.play.bind(sfx)
      window.cues = []
      sfx.play = (name, ...args) => {
        const a = f.cast
        if (name.startsWith('kn_fw_')) window.cues.push([a?.id, a?.t, name])
        return play(name, ...args)
      }
      return { ...pipe.stats, bloom: pipe.bloom.value }
    },
    [reduced, !process.env.NOBLOOM],
  )
  const report = { idle }
  for (const id of ['tailor', 'trace']) {
    await p.evaluate(
      ([id, angle, r, serial]) => {
        const { g, frame } = qa,
          f = g.field
        f.cast = null
        f.idle = 2
        f.open = 0
        f.life = 18640
        f.poise = 10300
        f.serial = serial
        g.stop = 0
        f.move(g, 0, 0)
        g.x = f.x = r * Math.sin(angle)
        g.z = f.z = r * Math.cos(angle)
        f.yaw = angle
        for (let i = 0; i < 40; i++) frame(1 / 60, false)
        frame(1 / 60)
        f.conduct(g, id)
      },
      [
        id,
        Number(process.env.ANGLE || 0),
        Number(process.env.RANGE || 6),
        Number(process.env.SERIAL || 0),
      ],
    )
    const tiles = [],
      results = []
    for (const t of id === 'tailor'
      ? [0.26, 0.6, 1.04, 1.295, 1.35, 1.49, 1.92, 2.235, 2.79, 3.013, 3.69, 3.985, 4.07, 4.235, 4.76]
      : [
          0.32, 0.64, 1.06, 1.397, 1.465, 1.69, 2.11, 2.438, 2.92, 3.284, 3.79, 4.077, 4.15, 4.338, 4.86,
        ]) {
      const data = await p.evaluate((t) => {
        const { g, frame, pipe, scene, effects } = qa,
          f = g.field
        while (f.cast && f.cast.t < t - 1 / 60) frame(1 / 60, false)
        frame(Math.max(0, t - f.cast.t))
        const solid = scene.getObjectByName('Funeral puppets')
        let extra = 0
        solid.traverseVisible((m) => {
          if (!m.isInstancedMesh) return
          if (m.count > m.instanceMatrix.count || !m.instanceMatrix.array.every(Number.isFinite))
            throw Error(m.name + ' invalid')
          extra++
        })
        const ribbons = effects.getObjectByName('Funeral ink')
        const read = () =>
          solid.children.map((m) => [m.count, ...m.instanceMatrix.array.slice(0, m.count * 16)])
        const before = read()
        frame(0)
        const after = read()
        if (JSON.stringify(before) !== JSON.stringify(after)) throw Error('nonrepeatable pose at ' + t)
        const gl = document.querySelector('#game').getContext('webgl2')
        return {
          ...pipe.stats,
          t: f.cast.t,
          extra,
          fxVisible: ribbons.visible,
          gl: gl.getError(),
          n: f.cast.fired,
          hp: f.life,
        }
      }, t)
      assert.equal(data.gl, 0)
      assert.ok(data.depth && data.fxVisible)
      assert.ok(data.extra + data.fx <= (touch ? 20 : 45))
      results.push(data)
      const file = dir + '/' + id + '-' + t + '.jpg'
      const shot = await p.screenshot({ path: file, type: 'jpeg', quality: 94 })
      const tile = await sharp(shot).resize(480, 270, { fit: 'contain' }).toBuffer()
      const noise = (await sharp(tile).stats()).channels[1].stdev
      assert.ok(noise > 10)
      tiles.push({ input: tile, top: Math.floor(tiles.length / 3) * 270, left: (tiles.length % 3) * 480 })
    }
    await sharp({ create: { width: 1440, height: 1350, channels: 3, background: '#18111c' } })
      .composite(tiles)
      .jpeg({ quality: 93 })
      .toFile(dir + '/' + id + '.jpg')
    const clear = await p.evaluate(() => {
      const { g, frame, scene, effects } = qa,
        f = g.field
      const a = f.cast
      const cues = window.cues.filter((c) => c[0] === a.id)
      const deltas = a.orders.map(
        ([time, , , , name]) => cues.find((c) => c[1] >= time && c[2] === 'kn_' + name)?.[1] - time,
      )
      f.poise = 0
      frame(1 / 60)
      const clean =
        !f.cast &&
        !effects.getObjectByName('Funeral ink').visible &&
        !scene.getObjectByName('Funeral puppets').visible
      return { cues, deltas, clean }
    })
    assert.ok(clear.clean)
    assert.equal(clear.deltas.length, 4)
    assert.ok(
      clear.deltas.every((x) => x >= 0 && x <= 1 / 60 + 0.00001),
      JSON.stringify(clear),
    )
    report[id] = { ...clear, results }
    console.log(
      id,
      idle,
      Object.fromEntries(
        ['calls', 'extra', 'fx', 'tris', 'geo', 'textures'].map((k) => [
          k,
          Math.max(...results.map((q) => q[k])),
        ]),
      ),
      clear.deltas,
    )
  }
  await p.evaluate(() => {
    const { g, frame } = qa,
      f = g.field
    f.open = 0
    f.poise = 10300
    f.life = 18640
    f.conduct(g, 'ball')
    for (let i = 0; i < 360; i++) frame(1 / 60, i === 359)
  })
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + '/stats.json', JSON.stringify(report, null, 2))
} finally {
  await b.close()
}
