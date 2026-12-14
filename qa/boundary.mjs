import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 896, height: 504 } })
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  for (let [i, d] of [10.87, 1.3].entries()) {
    await page.evaluate((d) => {
      qa.sample('', 0)
      qa.g.x = 0
      qa.g.z = d
      qa.g.yaw = Math.PI
      qa.frame(0.05, true)
      qa.g.press('r')
    }, d)
    for (let t of [0, 0.15, 0.46, 0.88, 1.55, 2.28, 2.61, 3.49]) {
      await page.evaluate((t) => {
        while (qa.g.action.t < t) qa.frame(1 / 60, false)
        qa.frame(0.01, true)
      }, t)
      await page.waitForTimeout(90)
      await page.screenshot({ path: 'qa/edge-' + i + '-' + t + '.jpg' })
    }
  }
} finally {
  await b.close()
}
