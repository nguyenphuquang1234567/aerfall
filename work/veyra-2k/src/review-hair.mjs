import { chromium } from 'playwright'
import { build } from 'esbuild'
import { fileURLToPath, pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { createHash } from 'node:crypto'
process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const root = 'bake/hair48/'
const file = 'output/Veyra-Rig-2K.glb'
const template = fs.readFileSync('src/view.html', 'utf8')
// Calibrate the rig in metres to the orthographic 2048 px clay cameras.
// The framing shift follows the head when seen in profile.
const test = `
 model.updateMatrixWorld(true)
 const rscale=1.96/.999512
 const units=rscale*1.075/2048
 const eyeY=.98+(1024-393)*units,eyeZ=(-.0078125)*rscale
 window.capture=async(angle,elevation,pxPerUnit,w,h,dy)=>{
 const a=angle*Math.PI/180, e=elevation*Math.PI/180
 const c=new T.Vector3(0,eyeY-dy*units,eyeZ)
 c.addScaledVector(new T.Vector3(Math.cos(a),0,-Math.sin(a)),Math.sin(a)*units*94)
 const d = new T.Vector3(Math.cos(e)*Math.sin(a), Math.sin(e), Math.cos(e)*Math.cos(a))
 camera.position.copy(c).addScaledVector(d,4)
 camera.lookAt(c)
 camera.zoom=1
 camera.left=-(camera.right=w*.5*units/pxPerUnit)
 camera.bottom=-(camera.top=h*.5*units/pxPerUnit)
 camera.updateProjectionMatrix()
 renderer.setSize(w,h,false)
 renderer.render(scene,camera)
 const part=parts.find(p=>p.load)
 const index=Math.round(angle/22.5)+(elevation===28?16:elevation===-24?32:0)
 if(!part||part.o.userData.nano.requested!==index)throw Error('Projection view mismatch at '+index)
 await part.load(index)
 renderer.render(scene,camera)
 if(part.o.userData.nano.drawn!==index||part.o.userData.nano.weight<.999)throw Error('Projection not active at '+index)
 return canvas.toDataURL("image/png").split(",")[1]
 }
`
const src = fs
  .readFileSync('src/view.js', 'utf8')
  .replace('  let last = performance.now()', test + '\n  let last = performance.now()')
assert(src.includes(test), 'Viewer capture hook missing')
const code = await build({
  stdin: { contents: src, resolveDir: process.cwd() + '/src' },
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
})
const html = template
  .replace('%%MODEL%%', () => fs.readFileSync(file).toString('base64'))
  .replace('%%GAME%%', () => fs.readFileSync('../../public/assets/veyra.glb').toString('base64'))
  .replace('%%OLD%%', () => fs.readFileSync('bake/old.jpg').toString('base64'))
  .replace('%%REF%%', '')
  .replace('%%JS%%', () => code.outputFiles[0].text.replaceAll('</script>', '<\\/script>'))
fs.writeFileSync(root + 'capture.html', html)
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1216, height: 944 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto(pathToFileURL(process.cwd() + '/' + root + 'capture.html').href)
  await page.waitForFunction(() => typeof window.capture === 'function')
  const cameras = JSON.parse(fs.readFileSync('clay/cameras.json', 'utf8'))
  assert.equal(cameras.length, 48)
  const hashes = new Set()
  const grid = []
  const head = (label, w, h, size) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="50%" y="65%" fill="#42374f" text-anchor="middle" font-weight="600" font-size="${size}" font-family="Arial,Helvetica,sans-serif">${label}</text></svg>`,
    )
  for (const { index: i, azimuth, elevation } of cameras) {
    const params = [azimuth, elevation, 0.85, 680, 764, 226]
    const png = Buffer.from(await page.evaluate((args) => window.capture(...args), params), 'base64')
    hashes.add(createHash('sha256').update(png).digest('hex'))
    const full = root + 'rig-' + String(i).padStart(2, '0') + '.png'
    await sharp(png).flatten({ background: '#f7f6f9' }).png().toFile(full)
    const pic = await sharp(full).resize(306, 344).png().toBuffer()
    const left = 10 + (i % 8) * 316,
      top = 52 + 376 * Math.floor(i / 8)
    const title = azimuth + '°   /   ' + (elevation > 0 ? '+' : '') + elevation + '°'
    grid.push({ input: pic, left, top }, { input: head(title, 306, 26, 15), left, top: top + 344 })
  }
  assert.deepEqual(errors, [])
  assert.equal(hashes.size, 48)
  grid.push({
    input: head('Veyra 2K     ·     48 góc trên bản rig sau khi bake lại tóc', 2538, 48, 22),
    left: 0,
    top: 0,
  })
  await sharp({ create: { width: 2538, height: 2312, channels: 3, background: '#f7f5fa' } })
    .composite(grid)
    .png()
    .toFile('qa/LongHair-48.png')
  console.log('Verified 48 distinct captures of', file)
} finally {
  await browser.close()
}
