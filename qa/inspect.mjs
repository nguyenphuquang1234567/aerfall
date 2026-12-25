import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } })
  await page.goto((process.env.BASE || 'http://127.0.0.1:5177/') + '?style=nightbloom')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const stats = await page.evaluate(() => {
    const { hero, scene } = qa
    const blade = hero.blade,
      skin = hero.obj.getObjectByProperty('isSkinnedMesh', true)
    const p = skin.position.clone(),
      q = p.clone(),
      v = p.clone(),
      r = p.clone()
    const strands = [-1, 1].map((i) => scene.getObjectByName('ScarfTail' + i))
    let maxGap = 0,
      gripDrift = 0,
      frames = 0,
      low = {},
      jerk = {},
      old = p.clone()
    for (const kit of [
      'nightbloom',
      'skyweaver',
      'kasane',
      'lunarch',
      'fulmen',
      'vela',
      'viridia',
      'aporia',
      'cindermaw',
      'vesper',
      'tideglass',
    ]) {
      for (const id of ['a', 'b', 'c', 'q', 'e', 'f', 'r', 'dash']) {
        qa.sample('', 0)
        if (qa.g.kit !== kit) qa.g.press('swap')
        if (qa.g.kit !== kit) throw Error('Expected style ' + kit)
        qa.g.press(id)
        for (let i = 0; i < 850 && qa.g.action; i++) {
          qa.frame(1 / 60, false)
          frames++
          skin.getVertexPosition(23402, p).applyMatrix4(skin.matrixWorld)
          skin.getVertexPosition(23540, q).applyMatrix4(skin.matrixWorld)
          strands.forEach((m, i) => {
            const att = m.geometry.attributes.position
            r.fromBufferAttribute(att, 0).lerp(v.fromBufferAttribute(att, 8), 0.5)
            maxGap = Math.max(maxGap, r.distanceTo(v.lerpVectors(p, q, i ? 0.12 : 0.88)))
          })
          if (!qa.g.sword) continue
          const d = hero.nodes.RightHand.getWorldPosition(p).distanceTo(blade.point)
          gripDrift = Math.max(gripDrift, Math.abs(d - blade.center.length()))
          if (i > 0 && (!jerk[id] || jerk[id][0] < old.distanceTo(blade.tip)))
            jerk[id] = [old.distanceTo(blade.tip), i]
          if (!low[id] || low[id][0] > blade.tip.y) low[id] = [blade.tip.y, i]
          old.copy(blade.tip)
        }
      }
    }
    return { maxGap, gripDrift, frames, low, jerk }
  })
  console.log(stats)
  assert(stats.maxGap < 0.0001 && stats.gripDrift < 0.0001)
  for (const [name, side, y, z] of [
    ['collar', 1.09, 0.12, 0.23],
    ['back', 0.14, 0.096, -1.1],
    ['grip', -0.41, 0.115, 0.88],
  ]) {
    await page.evaluate(
      ([name, side, y, z]) => {
        qa.sample('', 0)
        if (!qa.g.sword) qa.g.press('swap')
        for (let i = 0; i < 40; i++) qa.frame(1 / 60, false)
        const { hero, camera, g } = qa
        const at =
          name === 'grip'
            ? hero.blade.point.clone()
            : hero.nodes.neck.getWorldPosition(hero.obj.position.clone())
        const d = at
          .clone()
          .set(side, y, z)
          .applyAxisAngle(at.clone().set(0, 1, 0), g.yaw)
        if (name === 'grip') at.y -= 0.04
        camera.position.copy(at).add(d)
        camera.lookAt(at)
        camera.updateMatrixWorld()
        qa.pipe.draw(0, g)
        document.querySelector('#hud').style.visibility = 'hidden'
      },
      [name, side, y, z],
    )
    await page.waitForTimeout(155)
    await page.screenshot({ path: (process.env.CAPTURES || 'qa/') + name + '.jpg', quality: 96 })
  }
} finally {
  await browser.close()
}
