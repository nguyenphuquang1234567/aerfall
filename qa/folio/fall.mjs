import fs from 'node:fs'
import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const dir = 'work/record/nemi/finish/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const pg = await browser.newPage({ viewport: { width: 896, height: 608 } })
  const errors = []
  pg.on('pageerror', (e) => errors.push(e.message))
  pg.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 450))
  })
  await pg.goto('http://127.0.0.1:5177/?mode=nemi')
  await pg.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await pg.evaluate(() => {
    qa.freeze()
    qa.state.reset()
    const { scene, g, frame } = qa
    const boss = scene.getObjectByName('Nemi')
    const skin = boss.getObjectByProperty('isSkinnedMesh', true),
      p = skin.geometry.attributes.position,
      v = boss.position.clone()
    const sets = [[], [], [], [], []]
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        left = +(p.getX(i) > 0)
      if (y < 0.305) sets[left].push(i)
      else if (y < 0.71 && y > 0.46) sets[2 + left].push(i)
      else sets[4].push(i)
    }
    window.measure = () => {
      const mins = sets.map((ids) => {
        let y = 10
        for (const id of ids) {
          v.fromBufferAttribute(p, id)
          skin.applyBoneTransform(id, v)
          y = Math.min(y, v.applyMatrix4(skin.matrixWorld).y)
        }
        return +(y * 1000).toFixed(2)
      })
      const knee = ['LeftLeg', 'RightLeg'].map((k) =>
        boss
          .getObjectByName(k)
          .getWorldPosition(v)
          .toArray()
          .map((q) => Math.round(q * 1000)),
      )
      return { mins, knee }
    }
    g.field.begin(g)
    frame(0.016)
    g.field.end(g, true)
    window.step = (j) => {
      for (let i = 0; i < j; i++) frame(1 / 60, false)
      frame(0)
    }
    window.view = (az, head = false) => {
      const { camera: c, pipe } = qa,
        cy = boss.getObjectByName('Head').getWorldPosition(v).y
      const d = head ? 1.241 : 3.48,
        y = head ? cy + 0.032 : cy * 0.5 + 0.12
      c.position.set(d * Math.sin(az), head ? cy - 0.146 : y * 0.71, d * Math.cos(az))
      c.lookAt(0, y, head ? 0.08 : 0)
      c.fov = head ? 22 : 35
      c.updateProjectionMatrix()
      c.updateMatrixWorld()
      pipe.draw(0, g)
      return document.querySelector('#game').toDataURL().split(',')[1]
    }
  })
  const pics = []
  let step = 0,
    settled
  for (const j of [12, 30, 45, 54, 61, 66, 69, 74, 80, 88, 93, 111, 138, 174]) {
    const stats = await pg.evaluate((delta) => {
      window.step(delta)
      return window.measure()
    }, j - step)
    step = j
    console.log(j, stats.mins, ...stats.knee)
    if (j >= 69)
      assert.ok(
        stats.mins.slice(0, 4).every((y) => Math.abs(y) < 3.1),
        'Boot or knee lost contact at frame ' + j,
      )
    if (j === 138) settled = stats
    if (j > 138) assert.deepEqual(stats, settled, 'Kneeling pose drifted')
    if (![30, 45, 54, 66, 80, 138].includes(j)) continue
    for (const a of [0, 1.52, 'close']) {
      const data = await pg.evaluate((a) => window.view(a === 'close' ? 0.26 : a, a === 'close'), a)
      const raw = Buffer.from(data, 'base64')
      fs.writeFileSync(dir + 'view-' + j + '-' + a + '.png', raw)
      const input = await sharp(raw).resize(280, 190).png().toBuffer()
      pics.push({ input, left: (pics.length % 3) * 280, top: Math.floor(pics.length / 3) * 190 })
    }
  }
  await sharp({ create: { width: 840, height: (pics.length / 3) * 190, background: '#333', channels: 3 } })
    .composite(pics)
    .png()
    .toFile(dir + 'views.png')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
