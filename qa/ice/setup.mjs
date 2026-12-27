import { chromium } from 'playwright'
import fs from 'node:fs'
export const out = process.env.ICE_OUT || 'qa/ice/'
fs.mkdirSync(out, { recursive: true })
export const url = 'http://127.0.0.1:5197/?mode=icequeen'
export async function create(touch = false, width = 1280, height = 720, target = url) {
  const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
  const p = await b.newPage({
    viewport: touch ? { width: 844, height: 390 } : { width, height },
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message, e.stack?.slice(0, 510))
  })
  p.on('console', (e) => {
    if (e.type() === 'error' || e.text().includes('GL_INVALID')) {
      errors.push(e.text())
      console.error(e.text().slice(0, 1450))
    }
  })
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.status() + ' ' + r.url())
  })
  await p.goto(target)
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'), null, { timeout: 23000 })
  await p.evaluate(() => {
    qa.freeze()
    qa.frame(0)
  })
  const capture = async (name) => p.screenshot({ path: out + name + '.jpg', type: 'jpeg', quality: 93 })
  return { b, p, errors, capture }
}
