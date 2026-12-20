// Place one casualty in the clear at the intersection. Wait for a real
// volunteer to approach, then interrupt with a warning and verify release.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const dir = 'work/record/port/citizens/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
try {
  await page.context().setOffline(true)
  await page.goto(pathToFileURL('Vesperport.html').href + '?qa')
  await page.waitForFunction(() => window.port?.city.time > 0.3)
  const visit = await page.evaluate(() => {
    const { city: c, camera, people, pipe, magic } = port
    port.freeze(true)
    document.querySelector('.port').style.display = 'none'
    const p = c.locals[5]
    p.pos.set(-0.7, 0, 14)
    p.floorY = 0.11
    p.yaw = 0
    c.residents.fall(p, p.pos.clone().set(0.3, 3.6, -2), 'test')
    for (let i = 0; i < 26 * 60 && !p.helper?.kneel; i++) {
      c.step()
      port.blood.update(c.time)
    }
    if (!p.helper?.kneel) return null
    for (let i = 0; i < 32; i++) c.step()
    const n = p.helper
    const center = n.pos.clone().lerp(p.pos, 0.5)
    center.y = 0.76
    const side = n.pos.clone().sub(p.pos).setY(0).normalize()
    const normal = side.clone().set(-side.z, 0, side.x)
    camera.position.copy(center).addScaledVector(normal, 3.1).addScaledVector(side, -0.72).setY(1.56)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    people.update(0)
    port.art.draw(camera, 0, 0)
    pipe.draw(c, magic, false)
    const rig = people.rigs[n.id]
    const [weight, index] = rig.channels.get('Fcl_EYE_Sorrow')[0]
    return { time: c.time, visitor: n.id, pose: rig.pose, sorrow: weight[index], body: p.id }
  })
  console.log(visit)
  assert.ok(visit?.pose === 'witness' && visit.sorrow > 0.5)
  await page.screenshot({ path: dir + 'witness.jpg', quality: 94 })
  const interruption = await page.evaluate(({ visitor, body }) => {
    const c = port.city,
      n = c.locals[visitor],
      p = c.locals[body]
    c.residents.panic(n.pos.clone(), 1.2, 'wall')
    return { left: !p.helper && !n.checking && !n.kneel, afraid: n.fear > 0 }
  }, visit)
  console.log(interruption)
  assert.ok(interruption.left && interruption.afraid)
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + 'witness.json', JSON.stringify({ visit, interruption, errors }, null, 2) + '\n')
} finally {
  await browser.close()
}
