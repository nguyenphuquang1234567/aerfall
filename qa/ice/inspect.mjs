import { create } from './setup.mjs'
const { b, p, errors, capture } = await create(process.argv.includes('touch'), 1280, 720)
try {
  const list = process.argv.slice(2).filter((t) => t !== 'touch')
  for (const part of list) {
    const [id, ...times] = part.split(':')
    if (id === 'ready') {
      await capture(id)
      continue
    }
    await p.evaluate((id) => {
      const { g, frame } = qa
      let f = g.field
      if (f.state !== 'duel') f.begin(g)
      f.move(g, 0, 0)
      g.x = 0
      g.z = 6
      g.yaw = Math.PI
      f.resolve(g)
      f.life = 18640
      f.yaw = 0
      f.cast = null
      f.idle = 300
      qa.cam.reset()
      for (let i = 0; i < 45; i++) frame(1 / 60, false)
      if (id !== 'idle') f.conduct(g, id)
      window.now = 0
    }, id)
    for (const when of times) {
      const data = await p.evaluate((time) => {
        const { g, frame } = qa
        while (now < time - 0.00001) {
          const dt = Math.min(1 / 60, time - now)
          frame(dt, false)
          window.now += dt
        }
        frame(0, true)
        return [qa.pipe.stats, g.field.cast?.t, g.field.life]
      }, Number(when))
      console.log(id, when, JSON.stringify(data))
      await capture(id + '-' + when)
    }
  }
  console.log('errors', errors.length)
} finally {
  await b.close()
}
