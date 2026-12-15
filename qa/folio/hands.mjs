// Isolate each finger chain on the game rig. Assert that the skinned
// fingertips follow their own knuckles while adjacent fingertips stay put.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import fs from 'node:fs'
const out = 'work/record/nemi/quad/'
fs.mkdirSync(out, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await b.newPage({ viewport: { width: 540, height: 340 } })
  await page.goto('http://127.0.0.1:5177/?mode=nemi')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const rows = await page.evaluate(() => {
    qa.freeze()
    const { scene, g, frame, camera, pipe } = qa
    const boss = scene.getObjectByName('Nemi'),
      mesh = boss.getObjectByProperty('isSkinnedMesh', true)
    const { position, skinWeight, skinIndex } = mesh.geometry.attributes
    const fingers = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']
    const rows = []
    const v = mesh.position.clone()
    mesh.skeleton.pose()
    boss.updateMatrixWorld(true)
    const skinned = (id) => mesh.applyBoneTransform(id, v.fromBufferAttribute(position, id)).clone()
    for (const side of ['Left', 'Right']) {
      const chains = fingers.map((f) => [1, 2, 3].map((i) => boss.getObjectByName(side + 'Hand' + f + i)))
      const tips = chains.map((chain) => {
        const id = mesh.skeleton.bones.indexOf(chain[2])
        const samples = []
        for (let i = 0; i < position.count; i++)
          for (let k = 0; k < 4; k++)
            if (skinIndex.getComponent(i, k) === id && skinWeight.getComponent(i, k) > 0.51)
              samples.push([i, skinned(i)])
        return samples
      })
      for (const [j, chain] of chains.entries()) {
        const original = chain.map((n) => n.quaternion.clone())
        chain.forEach((n) => n.rotateX(0.45))
        boss.updateMatrixWorld(true)
        const movement = tips.map((group) =>
          Math.max(0, ...group.map(([i, pt]) => pt.distanceTo(skinned(i)) * 1000)),
        )
        rows.push([
          side,
          fingers[j],
          tips[j].length,
          movement[j],
          Math.max(...movement.filter((_, l) => l !== j)),
        ])
        chain.forEach((n, i) => n.quaternion.copy(original[i]))
        boss.updateMatrixWorld(true)
      }
    }
    qa.state.reset()
    g.field.begin(g)
    g.field.idle = 50
    frame(0.016, false)
    g.field.conduct(g, 'quill')
    window.hand = (side) => {
      const wrist = boss.getObjectByName(side + 'Hand')
      const q = wrist.getWorldQuaternion(wrist.bind.clone()).multiply(wrist.bind.clone().invert())
      const at = boss.getObjectByName(side + 'HandMiddle1').getWorldPosition(v)
      camera.position.set(0, 0.71, 0.41).applyQuaternion(q).add(at)
      camera.up.set(0, 0, -1).applyQuaternion(q)
      camera.lookAt(at)
      camera.fov = 14
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      boss.getObjectByName('Lapin • the self-writing book').visible = false
      qa.effects.visible = false
      pipe.draw(0, g)
      camera.up.set(0, 1, 0)
      return document.querySelector('#game').toDataURL().split(',')[1]
    }
    return rows
  })
  console.table(rows)
  const pics = []
  for (let j = 0; j < 3; j++) {
    await page.evaluate(() => {
      for (let i = 0; i < 24; i++) qa.frame(1 / 60, false)
    })
    for (const side of ['Left', 'Right']) {
      const data = await page.evaluate((side) => window.hand(side), side)
      pics.push({ input: Buffer.from(data, 'base64'), left: side === 'Left' ? 0 : 540, top: 340 * j })
    }
  }
  await sharp({ create: { width: 1080, height: 1020, channels: 3, background: '#101820' } })
    .composite(pics)
    .png()
    .toFile(out + 'hands.png')
  for (const [side, f, count, travel, leak] of rows) assert.ok(count > 0 && travel > 3 && leak < 2, side + f)
} finally {
  await b.close()
}
