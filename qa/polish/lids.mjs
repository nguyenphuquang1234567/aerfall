// Fixed-step closeups with the live animation and a camera attached to the
// moving head. Record the blink, the defeat pose, and both three-quarter views.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'

const dir = 'work/record/polish/lids/'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const quick = process.argv.includes('--quick')
const errors = [],
  pics = []
let total = 0
try {
  const pg = await browser.newPage({ viewport: { width: 960, height: 540 } })
  pg.on('pageerror', (e) => errors.push(e.message))
  pg.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  for (const mode of ['sayo', 'nemi']) {
    await pg.goto('http://127.0.0.1:5177/?mode=' + mode)
    await pg.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await pg.evaluate((mode) => {
      qa.freeze()
      qa.state.reset()
      const { scene, camera, pipe, frame, g } = qa
      const sayo = mode === 'sayo',
        boss = scene.getObjectByName(sayo ? 'Sayo' : 'Nemi')
      const head = boss.getObjectByName('Head'),
        skin = boss.getObjectByProperty('isSkinnedMesh', true)
      const pos = skin.geometry.attributes.position,
        point = boss.position.clone()
      const samples = []
      for (let i = 0; i < pos.count; i++) {
        if (
          Math.abs(pos.getX(i)) < 0.1 &&
          Math.abs(pos.getY(i) - (sayo ? 1.741 : 1.621)) < 0.035 &&
          pos.getZ(i) > 0.03
        )
          samples.push(i)
      }
      const bindInverse = head.bind.clone().invert(),
        eye = point.clone(),
        check = point.clone()
      const h = head.getWorldPosition(point.clone()),
        q = head.quaternion.clone()
      g.field.begin(g)
      // Start near the natural blink. Hide only the prop that intersects this QA camera.
      if (sayo) g.field.clock = 2.8
      frame(0, false)
      qa.effects.visible = false
      let peak = 0,
        j = -1
      window.shot = (target) => {
        while (j < target) {
          j++
          if (j === 84) g.field.end(g, true)
          frame(1 / 60, false)
        }
        head.getWorldPosition(h)
        head.getWorldQuaternion(q).multiply(bindInverse)
        // Validate skinning in world space against the rigid bind-to-head transform.
        for (let k = 0; k < samples.length; k++) {
          const id = samples[k]
          point.fromBufferAttribute(pos, id)
          check
            .copy(point)
            .applyMatrix4(skin.skeleton.boneInverses[skin.skeleton.bones.indexOf(head)])
            .applyMatrix4(head.matrixWorld)
          skin.applyBoneTransform(id, point).applyMatrix4(skin.matrixWorld)
          peak = Math.max(peak, check.distanceTo(point))
        }
        eye
          .set(-0.003, sayo ? 0.088 : 0.089, sayo ? 0.091 : 0.098)
          .applyQuaternion(q)
          .add(h)
        const az = 0.63 * Math.sin(((j - 30) * Math.PI) / 88)
        camera.position
          .set(Math.sin(az), 0.04, Math.cos(az))
          .multiplyScalar(sayo ? 0.62 : 0.84)
          .applyQuaternion(q)
          .add(eye)
        camera.up.set(0, 1, 0).applyQuaternion(q)
        camera.lookAt(eye)
        camera.fov = 16
        camera.updateProjectionMatrix()
        camera.updateMatrixWorld()
        if (!sayo) boss.getObjectByName('Lapin • the self-writing book').visible = false
        pipe.draw(0, g)
        camera.up.set(0, 1, 0)
        return {
          data: document.querySelector('#game').toDataURL('image/jpeg', 0.975).split(',')[1],
          peak,
          count: samples.length,
        }
      }
    }, mode)
    const keys = [0, 30, 39, 99, 104, 108, 111, 120, 154, 195]
    for (let i = 0; i < 210; i++) {
      if (quick && !keys.includes(i)) continue
      const { data, peak, count } = await pg.evaluate((i) => window.shot(i), i)
      assert.deepEqual(errors, [])
      assert.ok(count > 500 && peak < 0.00001, mode + ' eye deformation ' + peak)
      const img = Buffer.from(data, 'base64')
      if (!quick) fs.writeFileSync(dir + total++ + '.jpg', img)
      if (keys.includes(i)) {
        fs.writeFileSync(dir + mode + i + '.jpg', img)
        const input = await sharp(img).resize(320, 180).png().toBuffer()
        pics.push({ input, left: (pics.length % 5) * 320, top: Math.floor(pics.length / 5) * 180 })
        if (i === 195) console.log(mode, { count, peak })
      }
    }
  }
} finally {
  await browser.close()
}
await sharp({ create: { width: 1600, height: 720, channels: 3, background: '#000' } })
  .composite(pics)
  .png()
  .toFile(dir + 'check.png')
if (!quick)
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-framerate',
    '60',
    '-i',
    dir + '%d.jpg',
    '-frames:v',
    String(total),
    '-an',
    '-vf',
    'format=yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '15',
    '-preset',
    'veryfast',
    '-movflags',
    '+faststart',
    'qa/polish/Boss-Faces.mp4',
  ])
