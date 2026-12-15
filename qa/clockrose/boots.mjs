// Close camera on the boots. Reuse the encounter poses, leg solver and
// skinned vertices. Sample separation through takeoff, turns and landing.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs'
const dir = 'work/record/legs'
mkdirSync(dir, { recursive: true })
const tmp = mkdtempSync(dir + '/frames-')
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage({ viewport: { width: 800, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await p.goto('http://127.0.0.1:5177/?mode=clockrose')
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(() => {
    qa.freeze()
    const { state, scene, camera, pipe, frame } = qa
    const boss = scene.getObjectByName('Mirelle')
    const skin = boss.getObjectByProperty('isSkinnedMesh', true)
    const pos = skin.geometry.attributes.position
    const toes = [[], []],
      centers = ['LeftToeBase', 'RightToeBase'].map((n) => boss.getObjectByName(n))
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.115) toes[pos.getX(i) > 0 ? 0 : 1].push(i)
    const pt = boss.position.clone(),
      axis = pt.clone(),
      v = pt.clone()
    qa.effects.visible = false
    window.roll = ({ key, first, angle }) => {
      if (first !== null) {
        state.reset()
        const g = qa.g,
          f = g.field
        if (key === 'intro') f.enter(g)
        else if (key !== 'ready') {
          f.begin(g)
          f.idle = 100
          g.z = 7
          f.oz = 0
          f.resolve(g)
          if (key === 'jump') f.leap(g, 'flock')
          else f.conduct(g, key)
        }
        for (let i = 0; i < first; i++) frame(1 / 60, false)
      }
      frame(1 / 60, false)
      boss.getWorldPosition(pt)
      pt.y += 0.51
      camera.position.set(pt.x + 2.42 * Math.sin(angle), pt.y + 0.07, pt.z + 2.42 * Math.cos(angle))
      camera.fov = 30
      camera.lookAt(pt)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      pipe.draw(0, qa.g)
      centers[0].getWorldPosition(axis).sub(centers[1].getWorldPosition(v)).normalize()
      const gap = toes
        .map((ids, side) => {
          let low = Infinity
          for (const i of ids) {
            skin.getVertexPosition(i, v).applyMatrix4(skin.matrixWorld)
            low = Math.min(low, v.dot(axis) * (side === 0 ? 1 : -1))
          }
          return low
        })
        .reduce((a, b) => a + b)
      return {
        gap,
        height: boss.position.y,
        frame: document.querySelector('#game').toDataURL('image/jpeg', 0.95).split(',')[1],
      }
    }
  })
  let index = 0
  for (const [key, first, n, start, end] of [
    ['ready', 0, 90, -0.58, 0.68],
    ['jump', 0, 72, 0.04, 0.16],
    ['lunge', 20, 102, 3.38, 2.64],
    ['intro', 274, 160, -0.25, 0.23],
    ['briar', 10, 96, 0.57, -0.26],
  ]) {
    let gap = Infinity,
      height = 0
    for (let i = 0; i < n; i++) {
      const angle = start + (end - start) * (0.5 - 0.5 * Math.cos((Math.PI * i) / (n - 1)))
      const result = await p.evaluate((opts) => window.roll(opts), {
        key,
        first: i === 0 ? first : null,
        angle,
      })
      gap = Math.min(gap, result.gap)
      height = Math.max(height, result.height)
      writeFileSync(tmp + '/' + index++ + '.jpg', Buffer.from(result.frame, 'base64'))
      if (errors.length) throw Error(errors[0])
    }
    console.log(key, (gap * 1000).toFixed(1), 'mm min. projected shoe gap')
    if (['jump', 'intro', 'lunge'].includes(key)) assert.ok(height > 0.1, key + ' did not lift off')
    assert.ok(gap > 0.03, key + ' shoe overlap')
  }
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-framerate',
    '60',
    '-i',
    tmp + '/%d.jpg',
    '-vcodec',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '16',
    '-preset',
    'fast',
    '-movflags',
    '+faststart',
    'qa/clockrose/Mirelle-Boots.mp4',
  ])
} finally {
  await browser.close()
  rmSync(tmp, { recursive: true, force: true })
}
