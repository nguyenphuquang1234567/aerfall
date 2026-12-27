import { create, url } from '../setup.mjs'
import { evade } from '../controller.js'
import { cinema } from './cinema.js'
import sharp from 'sharp'
import fs from 'node:fs'
const dir = process.env.TAKE || 'work/record/ice-hard/look'
fs.mkdirSync(dir, { recursive: true })
const { p, b, errors } = await create(
  !!process.env.TOUCH,
  1152,
  648,
  url + '&difficulty=hard&style=nightbloom',
)
try {
  await p.screenshot({ path: dir + '/lobby.jpg' })
  await p.evaluate('window.evade=' + evade.toString())
  await p.evaluate((clip) => {
    qa.pipe.bloom.value = !clip
  }, !!process.env.NO_BLOOM)
  if (process.env.REDUCED)
    await p.evaluate(() => {
      qa.cam.reduce(true)
      qa.pipe.reduce(true)
    })
  if (process.env.RAW)
    await p.evaluate(() => {
      qa.effects.visible = false
      qa.scene.getObjectByName('Mirror Sea').traverse((o) => {
        if (o.isInstancedMesh) o.visible = false
      })
      document.querySelector('#hud').style.display = 'none'
      const sea = qa.scene.getObjectByName('Mirror Sea')
      const draw = qa.pipe.draw.bind(qa.pipe)
      qa.pipe.draw = (dt, g) => {
        for (const obj of sea.children) if (obj.isInstancedMesh) obj.visible = false
        draw(dt, g)
      }
    })
  if (process.env.CINEMA) await p.evaluate(cinema)
  for (const id of (process.env.MOVES || 'palace solstice').split(' ')) {
    const shots = []
    await p.evaluate((id) => {
      qa.state.reset()
      const { g, frame } = qa,
        f = g.field
      f.begin(g)
      f.move(g, 0, 0)
      f.resolve(g)
      f.conduct(g, id)
      frame(0)
    }, id)
    const times = process.env.TIMES
      ? process.env.TIMES.split(',').map(Number)
      : id === 'palace'
        ? [
            0.7, 1.59, 2.88, 3.53, 3.73, 4.25, 5, 5.55, 6.21, 7.6, 8.93, 9.7, 10.2, 11.52, 11.94, 12.28,
            13.55, 14.25,
          ]
        : [
            0.33, 0.92, 1.33, 2.07, 2.83, 3.56, 4.16, 4.91, 5.75, 6.68, 7.44, 8.12, 9.47, 10.21, 11.02,
            11.81, 12.05, 12.54, 13.44, 14.45, 15.23, 16.03, 16.96, 17.36, 17.79, 18.92, 19.39, 20.19,
          ]
    for (const t of times) {
      const data = await p.evaluate(
        ({ t, close }) => {
          const { g, frame, scene, camera } = qa,
            f = g.field,
            a = f.cast
          for (let i = 0; i < 1600 && f.cast && a.t < t; i++) {
            const { x, z, stop } = evade(g),
              d = Math.hypot(x, z)
            g.tick(1 / 60, d > stop ? x / d : 0, d > stop ? z / d : 0)
            qa.cam.update(g, 1 / 60, false, false)
          }
          frame(0)
          const root = scene.getObjectByName('Ice Queen')
          if (close) {
            camera.position.set(0, 1.29 + root.position.y, 4.57)
            camera.lookAt(0, 1.25 + root.position.y, 0)
            camera.fov = 38
            camera.updateProjectionMatrix()
            camera.updateMatrixWorld()
            qa.pipe.draw(0, g)
          }
          const point = (k) => {
            const v = camera.position.clone()
            root.getObjectByName('mixamorig' + k).getWorldPosition(v)
            return v
              .project(camera)
              .toArray()
              .slice(0, 2)
              .map((x) => x.toFixed(2))
              .join('/')
          }
          return [
            a?.t?.toFixed(2),
            f.life,
            point('Head'),
            point('RightHandIndex3'),
            qa.pipe.stats.calls,
            qa.pipe.stats.fx,
            qa.pipe.stats.tris,
          ]
        },
        { t, close: !!process.env.CLOSE },
      )
      console.log(id, t, ...data)
      const buf = await p.screenshot({ path: dir + '/' + id + t + '.jpg', type: 'jpeg', quality: 93 })
      const j = shots.length
      shots.push({
        input: await sharp(buf).resize(384, 216).jpeg().toBuffer(),
        left: (j % 3) * 384,
        top: Math.floor(j / 3) * 216,
      })
    }
    await sharp({
      create: {
        width: 1152,
        height: Math.ceil(shots.length / 3) * 216,
        channels: 3,
        background: '#081332',
      },
    })
      .composite(shots)
      .jpeg({ quality: 92 })
      .toFile(dir + '/' + id + '.jpg')
  }
  console.log('errors', errors.length)
  if (errors.length) process.exitCode = 1
} finally {
  await b.close()
}
