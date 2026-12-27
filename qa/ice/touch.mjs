import { create, out } from './setup.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { p, b, errors } = await create(true)
try {
  await p.tap('#enter-rift')
  await p.evaluate(() => qa.frame(1 / 60))
  await p.tap('#skip-rift')
  const rows = await p.evaluate(async () => {
    const { pipe, cam, g } = qa,
      f = g.field,
      names = ['needles', 'maw', 'bloom', 'calve', 'ballet', 'wyrm'],
      rows = {}
    cam.reduce(true)
    pipe.reduce(true)
    pipe.bloom.value = 0
    f.idle = 90
    qa.play()
    for (const name of names) {
      f.life = 18640
      f.idle = 90
      f.conduct(g, name)
      const times = []
      let last = performance.now(),
        calls = 0,
        fx = 0,
        total = 0
      await new Promise((resolve) => {
        function watch(t) {
          if (!f.cast) {
            resolve()
            return
          }
          if (t > last) {
            times.push(t - last)
            total += t - last
          }
          last = t
          calls = Math.max(calls, pipe.stats.calls)
          fx = Math.max(fx, pipe.stats.fx)
          requestAnimationFrame(watch)
        }
        requestAnimationFrame(watch)
      })
      times.sort((a, b) => a - b)
      rows[name] = {
        frames: times.length,
        fps: (1000 * times.length) / total,
        p95: times[Math.floor(times.length * 0.95)],
        calls,
        fx,
        life: f.life,
      }
    }
    return rows
  })
  console.log(rows)
  assert.deepEqual(errors, [])
  writeFileSync(out + 'touch-motion.json', JSON.stringify({ rows, errors }, null, 2))
} finally {
  await b.close()
}
