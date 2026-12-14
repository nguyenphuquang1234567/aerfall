import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 1152, height: 648 }, deviceScaleFactor: 1 })
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 1700))
  })
  page.on('pageerror', (e) => console.log(e.message, e.stack?.slice(0, 400)))
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => window.qa !== undefined, null, { timeout: 18000 })
  await page.waitForTimeout(500)
  for (const item of process.argv.slice(2)) {
    const [id, t] = item.split('-')
    console.log(item, await page.evaluate(([id, t]) => qa.sample(id, +t), [id, t]))
    await page.waitForTimeout(110)
    await page.screenshot({ path: 'qa/' + item + '.jpg', quality: 92 })
  }
} finally {
  await b.close()
}
