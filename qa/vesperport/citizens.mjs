// Controlled positions and camera in the real district, with the regular
// morph targets, locomotion, spell timing, physics steps and material pass.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const dir = 'work/record/port/citizens/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
const errors = []
page.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(-250))
})
const snap = (name) => page.screenshot({ path: dir + name + '.jpg', quality: 95 })
try {
  await page.goto(process.env.PORTURL || 'http://127.0.0.1:5189/?mode=sandbox&qa')
  await page.waitForFunction(() => window.port?.city.time > 0.33)
  await page.mouse.click(20, 20, { button: 'right' })
  await page.waitForFunction(() => port.audio.ctx.state === 'running')
  const info = await page.evaluate(() => {
    port.freeze(true)
    document.querySelector('.port').style.display = 'none'
    const { city: c, people, camera, pipe, magic } = port
    c.warp(c.feet.clone().set(0, 0, 24))
    // Keep the foreground of this staged lineup clear of market traffic.
    for (const p of c.locals.slice(9)) {
      if (Math.abs(p.pos.x) > 4 || p.pos.z < 13.5 || p.pos.z > 21.6) continue
      p.pos.z += 12
      const chest = p.pos.clone().setY(p.chest)
      p.body.setTranslation(chest, true)
      p.body.setNextKinematicTranslation(chest)
    }
    window.actors = c.locals.slice(0, 9)
    actors.forEach((p, i) => {
      p.pos.set((i - 4) * 0.88, 0, 16 + Math.cos(0.8 * i) * 0.13)
      p.body.setTranslation(p.pos.clone().setY(p.chest), true)
      p.body.setNextKinematicTranslation(p.pos.clone().setY(p.chest))
      p.floorY = Math.abs(p.pos.x) < 2 ? 0.11 : 0
      p.yaw = 0.05 * (4 - i)
      p.pause = p.speed = 0
      p.dirNow.setScalar(0)
    })
    window.film = (x = 0, y = 1.24, z = 21.55, tx = 0, ty = 1.16, tz = 16) => {
      camera.position.set(x, y, z)
      camera.lookAt(tx, ty, tz)
      camera.updateMatrixWorld()
      people.update(0)
      port.blood.update(c.time)
      port.art.draw(camera, 0, 0)
      port.pipe.draw(c, magic, false)
    }
    window.advance = (n) => {
      for (let i = 0; i < n; i++) {
        magic.update(1 / 60, 0)
        c.step()
        port.blood.update(c.time)
      }
    }
    port.draw(0)
    film()
    return {
      stats: people.stats,
      sizes: c.locals.every(
        (p) => Math.abs(2 * (p.col.halfHeight() + p.col.radius()) - people.rigs[p.id].height) < 1e-5,
      ),
      lod: people.rigs.every(
        (rig) =>
          !!rig.distant &&
          (!rig.shown ||
            rig.meshes.filter((m) => m.visible).length === (rig.low ? 1 : rig.meshes.length - 1)),
      ),
      cast: actors.map((p) => {
        const rig = people.rigs[p.id]
        return [p.id, p.model, p.actor, rig.channels.size, rig.shown, rig.height, rig.springs.length]
      }),
    }
  })
  console.log(info)
  assert.ok(info.sizes && info.lod && info.stats.distant > 0)
  assert.equal(info.stats.models, 9)
  assert.equal(info.stats.avatars, 108)
  assert.ok(
    info.cast.every(
      ([id, model, voice, n, shown, height]) =>
        id === model &&
        n >= 16 &&
        shown &&
        height > 1.8 &&
        height < 2.68 &&
        (voice === 'atsushi') === [1, 5].includes(model),
    ),
  )
  await snap('cast')
  await page.evaluate(() => {
    const { city: c } = port
    c.residents.panic(c.feet.clone().set(0, 1, 22), 9, 'wall')
    advance(7)
    film()
  })
  await snap('flinch')
  const response = await page.evaluate(() => {
    const poses = actors.map((p) => {
      const rig = port.people.rigs[p.id]
      const [a, b] = rig.channels.get('Fcl_BRW_Sorrow')[0]
      return [rig.pose, p.panicMode, p.fear, a[b]]
    })
    film(-2.52, 1.79, 18.1, -2.52, 1.7, 16)
    return poses
  })
  console.log(response)
  await snap('reaction')
  assert.ok(response.every((v) => v[2] > 0 && v[3] > 0.5))
  assert.equal(new Set(response.map((a) => a[1])).size, 3)
  await page.evaluate(() => {
    advance(60)
    film(1, 1.54, 8.3, 0, 1.22, 13)
  })
  await snap('escape')
  const cast = await page.evaluate(() => {
    const { city: c, magic } = port
    const p = actors[4]
    const hit = p.pos.clone().setY(0.95)
    magic.trigger(0, hit, hit.clone().sub(c.feet).normalize())
    advance(39)
    film(3, 2.45, 16, hit.x, 1.25, hit.z - 1.5)
    return { losses: c.residents.losses, dead: p.dead, links: p.fallen?.list.length }
  })
  console.log(cast)
  await snap('impact')
  assert.ok(cast.dead && cast.links === 8)
  const down = await page.evaluate(() => {
    advance(116)
    const p = actors[4]
    const { x, y, z } = p.pos
    film(x + 1.4, y + 2.25, z + 2.6, x, y, z)
    const [a, b] = port.people.rigs[p.id].channels.get('Fcl_EYE_Close')[0]
    return { pose: port.people.rigs[p.id].pose, closed: a[b], cause: p.cause, position: p.pos.toArray() }
  })
  console.log(down)
  await snap('fallen')
  assert.equal(down.pose, 'fallen')
  assert.equal(down.closed, 1)
  const restored = await page.evaluate(() => {
    const p = actors[4]
    const at = p.start.clone().setY(0.4)
    port.magic.trigger(2, at, at.clone().sub(port.city.feet).normalize())
    advance(63)
    film(at.x + 0.8, 1.22, at.z + 3.8, at.x, 1, at.z)
    return {
      restored: port.city.residents.restored,
      living: !p.dead,
      links: !!p.fallen,
      pose: port.people.rigs[p.id].pose,
    }
  })
  await snap('recall')
  console.log(restored, errors)
  assert.ok(restored.living && !restored.links && restored.pose === 'recover')
  assert.deepEqual(errors, [])
  fs.writeFileSync(
    dir + 'check.json',
    JSON.stringify({ info, response, cast, down, restored, errors }, null, 2) + '\n',
  )
} finally {
  await browser.close()
}
