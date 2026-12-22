import { create } from './setup.mjs'
const { b, p, errors, capture } = await create(!!process.env.TOUCH, 1080, 640)
try {
  const shot = (n) => capture((process.env.TOUCH ? 'touch-' : '') + n)
  await shot('ready')
  await p.click('#enter-rift')
  await p.evaluate(() => {
    for (let j = 0; j < 137; j++) qa.frame(1 / 60, false)
    qa.frame(0)
  })
  await p.waitForTimeout(100)
  await shot('intro')
  const list = JSON.parse(
    process.env.TIMES ||
      '{"foil":[0.78,1.06,1.18,1.51,2.46,3.68],"rose":[1.14,3.99],"moth":[1.15,2.45],"well":[1.46,3.12],"palace":[1.2,2.72,5.46,5.71,10.71,10.98,14.76,15.19,15.68],"verdict":[1.3,2.76,5.81,7.09,11.62,15.11,16.63,17.29]}',
  )
  for (const [id, times] of Object.entries(list)) {
    await p.evaluate((id) => {
      const { state, frame } = qa
      state.reset()
      const g = qa.g,
        f = g.field
      f.begin(g)
      f.oz = 0
      g.z = 7
      f.resolve(g)
      f.idle = 100
      frame(0.02)
      f.conduct(g, id)
      f.life = 90000
      qa.pipe.bloom.value = 1
    }, id)
    for (const t of times) {
      const stats = await p.evaluate(
        ({ id, t, detail, dry }) => {
          const { g, frame, camera: c } = qa,
            f = g.field
          for (let i = 0; i < 1600 && f.cast?.t < t - 0.00001; i++) frame(1 / 60, false)
          if (dry) qa.pipe.bloom.value = 0
          frame(0)
          // Hide the inflated QA health counter when comparing the VFX.
          document.querySelector('.points').style.visibility = 'hidden'
          if (detail) {
            const obj = qa.scene.getObjectByName('Princess')
            const r = +detail
            c.position.set(Math.sin(r) * 3, 1.29, Math.cos(r) * 3)
            c.lookAt(0, 1.28, 0)
            c.fov = 39
            c.updateProjectionMatrix()
            c.updateMatrixWorld()
            qa.pipe.draw(0, g)
          }
          return qa.pipe.stats
        },
        { id, t, detail: process.env.DETAIL, dry: process.env.DRY },
      )
      console.log(id, t, stats.tris, stats.calls, stats.fx)
      await shot((process.env.PREFIX || '') + id + t)
    }
  }
  if (errors.length) throw Error(errors[0])
} finally {
  await b.close()
}
