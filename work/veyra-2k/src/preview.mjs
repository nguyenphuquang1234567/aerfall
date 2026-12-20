import { chromium } from 'playwright'
import fs from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const path = 'output/playwright'
fs.mkdirSync(path, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1216, height: 944 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
page.on('console', (e) => {
  if (e.type() === 'error' || e.type() === 'warning') console.log(e.type(), e.text().slice(0, 180))
  if (e.type() === 'error') errors.push(e.text())
})
async function open() {
  await page.goto(pathToFileURL(process.cwd() + '/output/Veyra.html').href)
  await page.waitForSelector('body[data-loaded=true]', { timeout: 18000 })
}
const click = async (label) => {
  await page.getByRole('button', { name: label, exact: true }).click()
  await page.waitForTimeout(75)
}
const shot = async (name) => {
  await page.screenshot({ path: path + '/' + name + '.png' })
}
async function frame(name) {
  const b = Buffer.from(
    await page.locator('canvas').evaluate((c) => c.toDataURL('image/png').split(',')[1]),
    'base64',
  )
  const img = sharp(b),
    { width, height } = await img.metadata()
  const flat = img.flatten({ background: '#ffffff' })
  await flat.png().toFile('qa/' + name + '.png')
  console.log(name, width, height)
}
try {
  await open()
  await shot('desktop')
  await click('Cận mặt')
  await shot('portrait')
  await click('Đặt lại')
  await click('Sau')
  await shot('rear')
  await click('Trước')
  await page.setViewportSize({ width: 2048, height: 2048 })
  await page.addStyleTag({
    content: 'header,footer{display:none!important} body{display:block}main{width:100vw;height:100vh}',
  })
  await page.waitForTimeout(200)
  await frame('Violet-Front')
  await page.mouse.move(1024, 1024)
  await page.mouse.down()
  await page.mouse.move(800, 1024, { steps: 5 })
  await page.mouse.up()
  await page.waitForTimeout(150)
  await frame('Violet-Angle')
  await page.setViewportSize({ width: 1216, height: 944 })
  await open()
  for (const [name, label] of [
    ['old', '4K cũ'],
    ['new', '2K · UV gốc'],
    ['gray', 'Không màu'],
    ['original', 'Ảnh gốc'],
    ['lined', '2K · Lót tím'],
  ]) {
    await click(label)
    await shot(name)
  }
  const selector = page.locator('#motion')
  const clips = await selector.locator('option').allTextContents()
  assert.equal(clips.length, 13)
  for (let i = 0; i < clips.length - 1; i++) {
    await selector.selectOption(String(i))
    await page.waitForTimeout(260)
    if (i === 1 || i === 4 || i === 7) {
      await shot('motion-' + i)
      await click('Tạm dừng')
      await click('Phát tiếp')
    }
  }
  await click('Đặt lại')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(250)
  await shot('mobile')
  assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false)
  console.log('Clips selected:', clips, 'errors', errors.length)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
