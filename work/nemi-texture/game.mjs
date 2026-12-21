import { chromium } from 'playwright'
import { createServer } from 'vite'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { execFileSync } from 'node:child_process'

const run = path.resolve(process.env.TEXTURE_RUN || 'work/record/nemi/nb3')
const output = path.join(run, 'release'),
  file = path.join(output, 'Nemi.glb')
const video = process.argv.includes('--video')
const server = await createServer({
  optimizeDeps: { entries: ['index.html'] },
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 5196, hmr: false, open: false },
})
await server.listen()
const url = server.resolvedUrls.local[0] + '?mode=nemi'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--mute-audio'] })
const errors = [],
  metrics = {}
try {
  for (const variant of ['before', 'after']) {
    const pg = await b.newPage({ viewport: { width: 1080, height: 810 }, deviceScaleFactor: 1 })
    pg.on('pageerror', (e) => errors.push(e.message))
    pg.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(-500))
    })
    let loaded = 0
    await pg.route('**/assets/nemi-4k.glb', (r) => {
      loaded++
      return r.fulfill({
        path: variant === 'after' ? file : 'public/assets/nemi.glb',
        contentType: 'model/gltf-binary',
      })
    })
    const dir = path.join(run, 'game', variant)
    fs.mkdirSync(dir, { recursive: true })
    await pg.goto(url)
    await pg.waitForFunction(() => window.qa && !document.querySelector('#load'))
    await pg.click('#enter-rift')
    await pg.waitForSelector('[data-play=intro]')
    await pg.click('#skip-rift')
    await pg.waitForSelector('[data-play=duel]')
    await pg.keyboard.press('Tab')
    await pg.waitForTimeout(690)
    await pg.screenshot({ path: path.join(dir, 'duel.png') })
    assert.equal(loaded, 1)
    metrics[variant] = await pg.evaluate(() => {
      qa.freeze()
      qa.state.reset()
      const { scene, g, frame, camera: c, pipe } = qa
      g.field.begin(g)
      g.field.idle = 20
      frame(0.016)
      const boss = scene.getObjectByName('Nemi'),
        mesh = boss.getObjectByProperty('isSkinnedMesh', true)
      const sk = mesh.skeleton,
        j = sk.bones.findIndex((o) => o.name === 'Head')
      const tex = mesh.material.map
      window.capture = ([yaw, d, dt = 0, action = '', jpg = false, pitch = -0.022]) => {
        if (action === 'cast') g.field.conduct(g, 'quill')
        if (action === 'end') g.field.end(g, true)
        c.up.set(0, 1, 0)
        for (let k = 0; k < dt; k++) frame(1 / 60, false)
        frame(0)
        const q = sk.bones[j].matrixWorld.clone().multiply(sk.boneInverses[j]).multiply(mesh.bindMatrix)
        const at = mesh.position.clone().set(0, 1.62, 0.08).applyMatrix4(q)
        const a = (yaw * Math.PI) / 180
        c.position.set(Math.sin(a), pitch, Math.cos(a)).transformDirection(q).multiplyScalar(d).add(at)
        c.up.set(0, 1, 0).transformDirection(q)
        c.lookAt(at)
        c.fov = 21
        c.updateProjectionMatrix()
        c.updateMatrixWorld()
        pipe.draw(0, g)
        return document
          .querySelector('#game')
          .toDataURL(jpg ? 'image/jpeg' : 'image/png', 0.95)
          .split(',')[1]
      }
      return {
        width: tex.image.width,
        height: tex.image.height,
        colorSpace: tex.colorSpace,
        joints: sk.bones.length,
        stats: { ...pipe.stats },
        state: g.field.state,
      }
    })
    const shot = async (name, args) => {
      const bytes = Buffer.from(await pg.evaluate((args) => window.capture(args), args), 'base64')
      fs.writeFileSync(path.join(dir, name), bytes)
    }
    await shot('front.png', [0, 1.04])
    await shot('angled.png', [-34, 1.07])
    await shot('portrait.png', [-12, 1.96])
    await shot('hat.png', [18, 2.37, 0, '', false, 0.156])
    await shot('casting.png', [-6, 1.24, 38, 'cast'])
    await shot('closed.png', [0, 1.05, 40, 'end'])
    if (video && variant === 'after') {
      await pg.evaluate(() => {
        qa.state.reset()
        qa.g.field.begin(qa.g)
        qa.g.field.idle = 20
        qa.frame(0.016)
      })
      for (let i = 0; i < 144; i++) {
        const t = i / 143
        await shot('frame' + String(i).padStart(3, '0') + '.jpg', [
          -(t < 0.5 ? 31 : 10) * Math.sin(2 * t * Math.PI),
          1.38 + 0.34 * Math.cos(2 * t * Math.PI),
          i === 0 ? 0 : 2,
          i === 16 ? 'cast' : i === 119 ? 'end' : '',
          true,
          0.025 + 0.075 * Math.cos(2 * t * Math.PI),
        ])
      }
      execFileSync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-framerate',
        '30',
        '-i',
        path.join(dir, 'frame%03d.jpg'),
        '-frames:v',
        '144',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '16',
        '-movflags',
        '+faststart',
        path.join(output, 'Nemi-motion.mp4'),
      ])
    }
    console.log(variant, metrics[variant])
    await pg.close()
  }
  for (const name of ['front', 'angled', 'portrait', 'hat', 'casting', 'closed']) {
    const frames = ['before', 'after'].map((v, i) => ({
      input: path.join(run, 'game', v, name + '.png'),
      top: 0,
      left: i * 1080,
    }))
    await sharp({ create: { width: 2160, height: 810, channels: 3, background: '#171922' } })
      .composite(frames)
      .png()
      .toFile(path.join(output, 'game-' + name + '.png'))
  }
  fs.copyFileSync(path.join(run, 'game/after/duel.png'), path.join(output, 'gameplay.png'))
  fs.writeFileSync(path.join(run, 'game/validation.json'), JSON.stringify({ metrics, errors }, null, 2))
  assert.deepEqual(errors, [])
  assert.equal(metrics.after.width, 4096)
  assert.equal(metrics.after.height, 4096)
  assert.equal(metrics.after.joints, metrics.before.joints)
  assert.equal(metrics.after.state, 'duel')
  assert.equal(metrics.after.stats.tris, metrics.before.stats.tris)
  assert.equal(metrics.after.stats.calls, metrics.before.stats.calls)
  assert.equal(metrics.after.colorSpace, metrics.before.colorSpace)
} finally {
  await b.close()
  await server.close()
}
