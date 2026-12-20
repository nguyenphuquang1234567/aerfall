// A staged camera pass, captured from the offline build. The test picks the
// initial marks, first warning, camera and spell targets. The simulation
// handles every escape route, impact, voice, recall and facial pose.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { writeFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir = 'work/record/port/citizens/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => {
  console.error(e.message)
  errors.push(e.message)
})
try {
  await page.context().setOffline(true)
  await page.goto(pathToFileURL('Vesperport.html').href + '?qa')
  await page.waitForFunction(() => window.port?.city.time > 0.4)
  await page.mouse.click(23, 24, { button: 'right' })
  await page.waitForFunction(() => port.audio.ctx.state === 'running')
  const clip = await page.evaluate(async () => {
    const g = port,
      { city: c, people, pipe, camera, magic, audio } = g
    g.freeze(true)
    const hud = document.querySelector('.port')
    hud.style.display = 'none'
    c.warp(c.feet.clone().set(0, 0.06, 18.9))
    g.pitch = 0.093
    const cast = [0, 1, 2, 5, 6, 7, 8, 3, 4].map((id, i) => {
      const p = c.locals[id]
      const row = Math.floor(i / 3)
      const col = (i % 3) - 1
      p.pos.set(
        col * (1.01 + row * 0.54) + 0.21 * (row % 2),
        0,
        15.75 - row * 1.28 - 0.17 * Math.abs(col),
      )
      p.yaw = -col * 0.13
      p.floorY = Math.abs(p.pos.x) < 2 ? 0.11 : 0
      p.body.setTranslation(p.pos.clone().setY(p.chest + p.floorY), true)
      p.body.setNextKinematicTranslation(p.pos.clone().setY(p.chest + p.floorY))
      p.pause = 0.88
      p.speed = 0
      p.dirNow.setScalar(0)
      return p
    })
    const ctx = audio.ctx,
      mix = ctx.createMediaStreamDestination()
    audio.output.connect(mix)
    const stream = pipe.renderer.domElement.captureStream(30)
    stream.addTrack(mix.stream.getAudioTracks()[0])
    const events = [],
      poses = new Set()
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9,opus',
      videoBitsPerSecond: 10500000,
      audioBitsPerSecond: 192000,
    })
    const chunks = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    const done = new Promise((resolve) => {
      recorder.onstop = () => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob(chunks))
      }
    })
    const begin = c.time
    let previous = performance.now()
    const target = c.feet.clone().set(0, 0.98, 10.5)
    const direction = target.clone().sub(c.feet).setY(-0.4).normalize()
    recorder.start()
    while (c.time - begin < 10.89) {
      await new Promise(requestAnimationFrame)
      const t = c.time - begin,
        now = performance.now()
      const dt = Math.min(0.066, (now - previous) / 1000)
      previous = now
      if (t >= 0.88 && !events.length) {
        c.residents.panic(c.feet.clone().set(0, 1.22, 21.9), 11, 'wall')
        events.push(['alarm', t])
      }
      if (t >= 3.12 && events.length === 1) {
        magic.trigger(0, target, direction)
        events.push(['shear', t])
      }
      if (t >= 6.05 && events.length === 2) {
        magic.trigger(2, target, direction)
        events.push(['recall', t])
      }
      g.frame(dt)
      if (t < 0.88) {
        for (const p of cast) p.yaw = -p.pos.x * 0.19
      }
      if (t < 2.94) {
        if (t < 1.57) {
          camera.position.set(-0.21 + 0.2 * t, 2.09 - 0.06 * t, 17.84 + 0.25 * t)
          camera.lookAt(0, 1.98 - 0.09 * t, 15.77)
        } else {
          const z = Math.min(...cast.map((p) => p.pos.z)) - 3.95
          camera.position.set(-0.34 + 0.17 * t, 1.65, z)
          camera.lookAt(-0.1, 1.32, z + 3.6)
        }
        camera.updateMatrixWorld()
        people.update(0)
        pipe.draw(c, magic, false)
      }
      if (t >= 3.42 && t <= 4.78) {
        camera.position.set(-1.37 - (t - 3.42) * 0.6, 2.24 + (t - 3.42) * 0.45, 14.5)
        camera.lookAt(0.6, 1.28, 8.2)
        camera.updateMatrixWorld()
        people.update(0)
        pipe.draw(c, magic, false)
      }
      for (const p of cast) poses.add(people.rigs[p.id].pose)
    }
    recorder.stop()
    return {
      data: await done,
      report: {
        events,
        poses: [...poses],
        blood: g.blood.stats,
        lost: c.residents.losses,
        saved: c.residents.restored,
        dodges: c.residents.dodges,
        voices: Object.keys(audio.counts).filter((k) => /^(nana|fuuka|atsushi)/.test(k)),
        errors: audio.errors,
      },
    }
  })
  console.log(clip.report)
  assert.deepEqual(errors, [])
  assert.ok(clip.report.lost > 0 && clip.report.saved > 0 && clip.report.voices.length > 0)
  assert.ok(['flee', 'fallen', 'recover'].every((k) => clip.report.poses.includes(k)))
  writeFileSync(dir + 'reel.webm', Buffer.from(clip.data, 'base64'))
  writeFileSync(dir + 'reel.json', JSON.stringify(clip.report, null, 2) + '\n')
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    dir + 'reel.webm',
    '-vf',
    'fps=30,format=yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '16',
    '-preset',
    'veryfast',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    'qa/vesperport/Crowd.mp4',
  ])
} finally {
  await browser.close()
}
