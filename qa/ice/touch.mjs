import { evade } from './controller.js'
import { create, out, url } from './setup.mjs'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const polar = !!process.env.POLAR
const { p, b, errors } = await create(true, 844, 390, url + (polar ? '&difficulty=hard' : ''))
try {
  await p.tap('#enter-rift')
  await p.evaluate(() => qa.frame(1 / 60))
  await p.tap('#skip-rift')
  if (polar) await p.evaluate('window.evade=' + evade.toString())
  const rows = await p.evaluate(async (polar) => {
    const { pipe, cam, g } = qa,
      f = g.field,
      names = polar ? ['palace', 'solstice'] : ['needles', 'maw', 'bloom', 'calve', 'ballet', 'wyrm'],
      rows = {}
    cam.reduce(true)
    pipe.reduce(true)
    pipe.bloom.value = 0
    f.idle = 90
    if (polar) {
      qa.input.read = () => {
        const { x, z, stop } = window.evade(g),
          d = Math.hypot(x, z)
        return d > stop ? [x / d, z / d, false] : [0, 0, false]
      }
    }
    qa.play()
    for (const name of names) {
      f.life = 18640
      f.idle = 90
      if (polar) {
        f.move(g, 0, 0)
        f.resolve(g)
      }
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
  }, polar)
  if (polar)
    for (const [key, seconds] of [
      ['palace', 15],
      ['solstice', 21],
    ]) {
      assert.equal(rows[key].life, 18640)
      assert.ok(rows[key].frames > seconds * 25)
    }
  console.log(rows)
  assert.deepEqual(errors, [])
  writeFileSync(out + 'touch-motion.json', JSON.stringify({ rows, errors }, null, 2))
} finally {
  await b.close()
}
