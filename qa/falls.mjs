import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export const takes = [
  ['briarhog', 0, 107, 3, 112],
  ['iceclaw', -105, 13, 3.67, 87],
  ['cinderfin', 108, 22, 3.84, 78],
  ['puffcap', 0, 107, 3.1, -89],
  ['warden', -73, -90, 5, 72],
  ['hydra', -105, 13, 5, 94],
  ['tempest', 48, -89, 11, 87],
]
export function arrange([type, x, z, d, pan]) {
  const { g, cam } = qa,
    f = g.field
  f.nextBoss = f.nextEvent = Infinity
  f.life = 18640
  f.down = 0
  f.boss = f.fallenBoss = null
  f.hazards = []
  f.events = []
  f.enemies = []
  f.sparks = []
  f.lastWound = -20
  g.action = g.next = null
  f.travel(g, { x, z })
  cam.orbit(pan, type === 'tempest' ? -5 : 34)
  const e = (window.subject = f.spawn(type, x, z - d))
  e.yaw = 0
  e.ready = Infinity
  e.aggro = true
  if (e.boss) {
    e.expires = Infinity
    f.boss = e
  }
  qa.frame(0)
}
export async function recordFalls(page) {
  const wait = (ms) => page.waitForTimeout(ms)
  const run = async (f) => page.evaluate(f)
  await page.mouse.move(580, 354)
  await page.keyboard.down('w')
  await wait(400)
  await page.keyboard.up('w')
  await wait(270)
  await page.mouse.move(868, 325, { steps: 51 })
  await page.mouse.move(581, 341, { steps: 48 })
  await wait(170)
  // Trigger a real lethal charge, then show the automatic return.
  await page.evaluate(arrange, ['briarhog', 48, -97, 5.2, 305])
  await run(() => {
    const f = qa.g.field
    f.life = 900
    f.attack(subject)
  })
  await page.waitForFunction(() => qa.g.field.down > 0)
  await page.waitForFunction(() => !qa.g.field.down)
  await wait(330)
  // Stage a side view of each full stride on the stone court. Use the
  // field's own movement, then release the actor back to its regular AI.
  for (const type of ['briarhog', 'iceclaw']) {
    await page.evaluate(arrange, [type, 48, -96, 2.7, 4])
    await run(() => {
      const f = qa.g.field,
        e = subject,
        crab = e.type === 'iceclaw'
      const start = f.clock
      qa.cam.zoom(-500)
      qa.cam.orbit(0, -32)
      e.x = 45.9
      e.yaw = crab ? 0 : Math.PI / 2
      // Start a fresh pose after moving the actor to the first mark.
      const fresh = f.spawn(e.type, e.x, e.z)
      fresh.yaw = e.yaw
      fresh.ready = Infinity
      fresh.aggro = true
      f.enemies = [fresh]
      window.subject = fresh
      f.ai = (actor, dt) => {
        const age = f.clock - start
        actor.pace = 0
        if (age < 2.36)
          f.walk(actor, 50.92, actor.z, dt, age < 1.1 ? 1.38 : crab ? 2.38 : 3.4, crab ? 0 : null)
        else actor.yaw = Math.atan2(f.x - actor.x, f.z - actor.z)
      }
    })
    await wait(3070)
    await run(() => {
      const f = qa.g.field
      delete f.ai
      f.attack(subject)
      subject.ready = Infinity
    })
    await wait(type === 'briarhog' ? 1830 : 2210)
  }
  for (const row of takes) {
    if (row[0] === 'tempest') {
      await page.evaluate(arrange, ['tempest', 48, -83, 20, 31])
      await wait(2450)
    }
    await page.evaluate(arrange, row)
    await wait(370)
    if (row[0] === 'tempest') {
      for (let i = 0; i < 3; i++) {
        await run(() => {
          const f = qa.g.field
          f.life = 18640
          f.attack(subject)
          subject.ready = Infinity
        })
        await wait([2950, 3670, 2920][i])
      }
      await wait(170)
      await run(() => qa.cam.orbit(-45, 14))
    }
    // A live attack supplies the hit frame, hit stop, reaction and audio.
    await run(() => {
      const { g } = qa,
        f = g.field
      subject.hp = 1
      subject.phase = 3
      g.cd.q = 0
      g.press('q')
    })
    await page.waitForFunction(() => subject.hp === 0, null, { timeout: 3400 })
    console.log(
      await run(() => ({
        name: subject.type,
        at: Date.now() / 1000 - begin,
        fall: subject.fallDuration,
      })),
    )
    await page.waitForFunction(() => qa.g.time > subject.defeatedAt + subject.fallDuration + 0.15)
    await page.waitForFunction(() => !qa.g.action)
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
  const errors = []
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.on('pageerror', (e) => {
      console.error(e.stack)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 440))
    })
    const dir = 'work/record/fall/'
    mkdirSync(dir, { recursive: true })
    await page.goto('http://127.0.0.1:5177/?mode=expeditions')
    await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await page.evaluate(async () => {
      window.floorAt = (await import('/src/expedition/atlas.js')).height
      qa.freeze()
      qa.input.release()
    })
    const recovery = await page.evaluate(() => {
      const { g, hero } = qa,
        f = g.field,
        report = []
      f.enemies = []
      f.hazards = []
      f.events = []
      f.nextEvent = f.nextBoss = Infinity
      const items = {
        nightbloom: hero.blade.sword,
        tideglass: hero.tide.focus,
        viridia: hero.viridia.focus,
        vesper: hero.vesper.focus,
      }
      for (let k = 0; k < 5; k++) {
        f.travel(g, { x: 48, z: -96 })
        const item = items[g.kit]
        for (let j = 0; j < 27; j++) qa.frame(1 / 60, false)
        g.press('e')
        for (let j = 0; j < 12; j++) qa.frame(1 / 60, false)
        if (!g.action) throw Error('Missing skill')
        g.press('swap')
        f.strike(g, {
          owner: { hp: 1, x: 48 + (k % 2 ? -3 : 3), z: -102 },
          r: 4,
          x: f.x,
          z: f.z,
          inner: 0,
          damage: 2e4,
        })
        let head,
          low = 100
        const skin = hero.obj.getObjectByProperty('isSkinnedMesh', true),
          tmp = skin.position.clone()
        for (let j = 1; j <= 174; j++) {
          qa.frame(1 / 60, false)
          if (!Object.values(hero.nodes).every((b) => b.matrixWorld.elements.every(Number.isFinite)))
            throw Error('Invalid transform')
          if (j === 107) {
            if (!f.down || f.life || g.action || item?.visible) throw Error('Interruption ' + g.kit)
            head = hero.nodes.Head.matrixWorld.elements[13] - f.elevation
            for (const n of ['Hips', 'Spine02', 'Head', 'LeftFoot', 'RightFoot']) {
              if (hero.nodes[n].matrixWorld.elements[13] - f.elevation > 0.23)
                throw Error('Not lying down ' + n)
            }
            for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
              skin.getVertexPosition(i, tmp).applyMatrix4(skin.matrixWorld)
              low = Math.min(low, tmp.y - f.elevation)
            }
          }
        }
        if (
          f.down ||
          f.life !== 18640 ||
          g.action ||
          g.pendingSwap ||
          (item && (!item.visible || item.scale.length() < 0.001))
        )
          throw Error('Recovery ' + g.kit)
        report.push([g.kit, head, low, hero.nodes.Head.matrixWorld.elements[13] - f.elevation])
        g.press('swap')
      }
      return report
    })
    console.log(recovery)
    assert.equal(new Set(recovery.map((d) => d[0])).size, 5)
    for (const [, head, low, up] of recovery) assert.ok(head < 0.22 && up > 1.3 && Math.abs(low) < 0.045)
    for (const row of takes) {
      const [type] = row
      await page.evaluate(arrange, row)
      const times = await page.evaluate(() => {
        const { g } = qa,
          f = g.field
        f.attack(subject)
        for (let j = 0; j < 28; j++) qa.frame(1 / 60, false)
        qa.frame(0)
        f.injure(g, subject, 2e6)
        const { landing, fallDuration } = subject
        return [
          0,
          0.15,
          landing * 0.81,
          landing + 0.12,
          fallDuration - (subject.boss ? 1.2 : 0.65),
          fallDuration - 0.308,
          fallDuration + 0.08,
        ]
      })
      let last = 0,
        low = 10,
        high = -10
      for (const [i, t] of times.entries()) {
        const info = await page.evaluate(
          (frames) => {
            const { g } = qa,
              f = g.field
            for (let j = 0; j < frames; j++) qa.frame(1 / 60, false)
            qa.frame(0)
            const obj = qa.scene.getObjectByName('Wild.' + subject.type)
            const skin = obj.getObjectByProperty('isSkinnedMesh', true),
              tmp = skin.position.clone()
            const paws = [1e4, 1e4, 1e4, 1e4]
            let min = 1e4,
              max = -1e4,
              base = 1e4
            for (let j = 0; j < skin.geometry.attributes.position.count; j++) {
              skin.getVertexPosition(j, tmp).applyMatrix4(skin.matrixWorld)
              base = Math.min(base, tmp.y + f.oy - obj.position.y)
              const gap = tmp.y + f.oy - floorAt(tmp.x + f.ox, tmp.z + f.oz)
              min = Math.min(min, gap)
              if (subject.boss) {
                const name = skin.skeleton.bones[skin.geometry.attributes.skinIndex.getX(j)].name
                if (name.startsWith('Paw')) paws[+name[3]] = Math.min(paws[+name[3]], gap)
              }
              max = Math.max(max, tmp.y + f.oy - obj.position.y)
            }
            return {
              visible: obj.visible,
              paws,
              min,
              span: max - base,
              scale: obj.scale.x,
              stats: qa.pipe.stats,
            }
          },
          Math.round(t * 60) - Math.round(last * 60),
        )
        last = t
        if (i < times.length - 1) {
          assert.ok(info.visible && info.span > 0 && info.scale === 1, type + JSON.stringify(info))
          if (i === 3 || i === 4) {
            if (type === 'tempest')
              assert.ok(
                info.paws.every((n) => Math.abs(n) < 0.05),
                JSON.stringify(info.paws),
              )
            low = Math.min(low, info.min)
            high = Math.max(high, info.min)
          }
          await page.screenshot({ path: dir + type + i + '.jpg', quality: 93 })
        } else assert.equal(info.visible, false)
      }
      console.log({ type, low, high })
      assert.ok(low > -0.06 && high < 0.06, type + ' ground contact')
    }
  } finally {
    await browser.close()
    console.log({ errors })
    assert.deepEqual(errors, [])
  }
}
