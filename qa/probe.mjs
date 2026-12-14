import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 960, height: 540 } })
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  console.log(
    await page.evaluate(() => {
      const mesh = qa.hero.obj.getObjectByProperty('isSkinnedMesh', true),
        attr = mesh.geometry.attributes.position,
        p = mesh.position.clone()
      let L = [],
        R = [],
        lo = Infinity,
        hi = -Infinity
      for (let i = 0; i < attr.count; i++) {
        p.fromBufferAttribute(attr, i)
        lo = Math.min(lo, p.y)
        hi = Math.max(hi, p.y)
      }
      for (let i = 0; i < attr.count; i++) {
        p.fromBufferAttribute(attr, i)
        if (p.y < lo + (hi - lo) * 0.052) (p.x > 0 ? L : R).push(i)
      }
      function sample() {
        return [L, R]
          .map((ids) => {
            let low = 5
            for (let i of ids) {
              mesh.getVertexPosition(i, p)
              p.applyMatrix4(mesh.matrixWorld)
              low = Math.min(low, p.y)
            }
            return Math.round(low * 1000)
          })
          .join('/')
      }
      let info = { lo, hi, left: L.length }
      for (let id of ['', 'a', 'b', 'c', 'q', 'e', 'f', 'r']) {
        qa.sample('', 0)
        if (id) qa.g.press(id)
        let log = []
        for (let i = 0; i < 86; i++) {
          qa.frame(0.05, false)
          log.push(sample())
          if (!qa.g.action) break
        }
        info[id || 'idle'] = log.join(' ')
      }
      return info
    }),
  )
} finally {
  await b.close()
}
