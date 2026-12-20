// Optional close-up of all three voice profiles in the real district.
// The test controls the camera, character positions and alarm timing.
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
export async function reel(page) {
  const clip = await page.evaluate(async () => {
    const ctx = port.audio.ctx
    const mix = ctx.createMediaStreamDestination()
    port.audio.output.connect(mix)
    const canvas = port.pipe.renderer.domElement
    const stream = canvas.captureStream(30)
    stream.addTrack(mix.stream.getAudioTracks()[0])
    const chunks = []
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9,opus',
      videoBitsPerSecond: 6000000,
      audioBitsPerSecond: 192000,
    })
    recorder.ondataavailable = (event) => chunks.push(event.data)
    const done = new Promise((resolve) => {
      recorder.onstop = () => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob(chunks))
      }
    })
    const c = port.city
    const cues = [
      [0.63, 0, 'run'],
      [2.92, 1, 'wall'],
      [5.06, 2, 'loss'],
      [7.32, 0, 'return'],
    ]
    const start = ctx.currentTime
    let now = 0,
      index = 0,
      last = 0
    const before = c.time
    recorder.start()
    const audio = []
    while (now < 10.46) {
      await new Promise(requestAnimationFrame)
      now = ctx.currentTime - start
      if (now - last < 1 / 45) continue
      last = now
      c.time = before + now
      if (index < cues.length && now >= cues[index][0]) {
        const [, actor, why] = cues[index++]
        const p = castMembers[actor]
        c.residents.voice(p, why)
        if (p.speech) audio.push(c.residents.said.at(-1))
      }
      castMembers.forEach((p, i) => {
        const age = now - cues[i][0]
        p.fear = age >= 0 && now < 6.64 + i * 0.12 ? 5 : 0
        p.pause = Math.max(0, 0.54 - age) * (p.fear ? 1 : 0)
        p.phase = i + 0.9 * now
        p.yaw = (1 - i) * 0.21 + 0.045 * Math.sin(i + now * 1.4)
      })
      port.draw(1 / 30)
      const follow = 0.14 * Math.cos(1.28 * now - 1.55)
      port.camera.position.set(0.13 * Math.sin(now * 0.61), 2.14, 19.95 + 0.036 * Math.sin(now))
      port.camera.lookAt(-follow, 2.02, 18)
      port.camera.updateMatrixWorld()
      port.pipe.draw(c, port.magic, false)
    }
    recorder.stop()
    return { data: await done, audio }
  })
  assert.deepEqual(clip.audio, ['nana0', 'atsushi1', 'fuuka1', 'nana3'])
  const tmp = 'work/record/port/voices.webm'
  writeFileSync(tmp, Buffer.from(clip.data, 'base64'))
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    tmp,
    '-vf',
    'fps=30,format=yuv420p',
    '-c:v',
    'libx264',
    '-crf',
    '17',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    'qa/vesperport/Voices.mp4',
  ])
}
