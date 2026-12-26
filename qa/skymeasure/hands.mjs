import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const {
  TAKE = 'new',
  VIEWER = 'work/skymeasure-viewer/Skymeasure-Anim-Viewer.html',
  MIRROR,
  HIDE,
  FIXED,
} = process.env
const out = 'work/record/skymeasure/arms/' + TAKE
fs.mkdirSync(out, { recursive: true })
const picks =
  process.argv.length > 2
    ? process.argv.slice(2)
    : 'a5 a12 a16 b10 b12 b14 c10 c29 c33 q14 q40 q62 e34 e44 e70 f76 f76L r264'.split(' ')
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 864, height: 540 } })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-200))
  })
  await page.goto(pathToFileURL(VIEWER).href + '?qa')
  await page.waitForFunction(() => window.__SKY_VIEWER__?.skin)
  const shots = []
  for (const key of picks) {
    const data = await page.evaluate(
      ([key, mirror, hide, fixed]) => {
        const { selectMove, seek, nodes, renderer, scene, camera, obj, spear, palm } = __SKY_VIEWER__
        const [, id, num, side] = key.match(/^([a-z]+)(\d+)(L?)$/)
        selectMove(id)
        seek(Number(num) / 60)
        obj.updateMatrixWorld(true)
        const point = (n) => nodes[(side ? 'Left' : 'Right') + n].getWorldPosition(obj.position.clone())
        const a = point('Arm'),
          b = point('ForeArm'),
          c = point('Hand'),
          d = point('HandMiddle1')
        const angle = (b.clone().sub(c).angleTo(c.clone().sub(d)) * 180) / Math.PI
        const delta = palm.getWorldPosition(obj.position.clone()).distanceTo(spear.grip)
        const mid = c.clone().lerp(a, 0.36).lerp(b, 0.17)
        const v = c.clone().sub(a).cross(b.clone().sub(a))
        // Choose the exterior side of the arm, then frame shoulder through knuckles.
        if (v.length() < 0.005) v.set(0, 0, 1)
        if (v.dot(mid.clone().sub(nodes.Spine.getWorldPosition(obj.position.clone()))) < 0) v.negate()
        v.normalize().multiplyScalar(mirror ? -1 : 1)
        const outer = mid.clone().sub(nodes.Spine.getWorldPosition(obj.position.clone())).normalize()
        if (!mirror) v.addScaledVector(outer, 0.41)
        v.normalize()
        if (Math.abs(v.y) > 0.93) v.z += 0.33
        if (fixed) {
          const q = nodes.Spine.getWorldQuaternion(obj.quaternion.clone()).multiply(
            nodes.Spine.rest.clone().invert(),
          )
          const [x, y, z] = fixed.split(',').map(Number)
          v.set(x, y, z).applyQuaternion(q)
          mid.copy(c).lerp(a, 0.34).lerp(b, 0.18)
        }
        camera.position.copy(mid).addScaledVector(v.normalize(), 0.83)
        camera.lookAt(mid)
        camera.updateMatrixWorld()
        if (hide) spear.root.visible = false
        renderer.render(scene, camera)
        return {
          img: renderer.domElement.toDataURL('image/jpeg', 0.96).split(',')[1],
          delta,
          angle,
          hold: spear.hold,
        }
      },
      [key, MIRROR, HIDE, FIXED],
    )
    if (data.hold > 0.999) assert.ok(data.delta < 0.001, key + ' socket missed by ' + data.delta)
    const img = Buffer.from(data.img, 'base64')
    fs.writeFileSync(out + '/' + key + '.jpg', img)
    console.log(key, data.angle.toFixed(2))
    const i = shots.length
    const label = Buffer.from(
      '<svg width="332" height="208"><rect x="4" y="4" width="90" height="20" fill="#091222" fill-opacity=".9"/><text x="10" y="19" fill="#fff" font-family="Arial" font-size="13">' +
        key +
        '  ' +
        Math.round(data.angle) +
        '°</text></svg>',
    )
    shots.push({
      input: await sharp(img)
        .resize(332, 208, { fit: 'fill' })
        .composite([{ input: label }])
        .jpeg({ quality: 92 })
        .toBuffer(),
      top: Math.floor(i / 3) * 208,
      left: (i % 3) * 332,
    })
  }
  await sharp({
    create: { width: 996, height: Math.ceil(picks.length / 3) * 208, channels: 3, background: '#080e19' },
  })
    .composite(shots)
    .jpeg({ quality: 94 })
    .toFile(out + '/sheet.jpg')
  assert.deepEqual(errors, [])
  console.log('OK', out, picks.length)
} finally {
  await browser.close()
}
