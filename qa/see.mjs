import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--use-angle=metal'],
})
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 2400))
  })
  page.on('pageerror', (e) => console.log(e.message, e.stack?.slice(0, 400)))
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => window.qa !== undefined, null, { timeout: 15000 })
  await page.waitForTimeout(740)
  console.log(
    await page.evaluate(() => ({
      g: qa.g,
      stats: qa.pipe.stats,
      renderer: (() => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
      })(),
    })),
  )
  await page.screenshot({ path: 'qa/start.jpg', quality: 94 })
  if (process.argv[2]) {
    await page.evaluate(() => qa.cam.orbit(-623, 8))
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'qa/front.jpg', quality: 94 })
  }
} finally {
  await b.close()
}
