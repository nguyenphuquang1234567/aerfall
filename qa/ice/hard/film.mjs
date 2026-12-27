// Deterministic 60 Hz capture of the two Hard spells for a closer inspection.
// Use SHOWCASE=1 VIDEO=1 with play.mjs for the unmodified real-time camera,
// player controls, HUD and sound output. No frames are shared between takes.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { create, url } from '../setup.mjs'
import { evade } from '../controller.js'
import { cinema } from './cinema.js'
const dir = process.env.TAKE || 'work/record/ice-hard/cinematic'
fs.mkdirSync(dir, { recursive: true })
const { p, b, errors } = await create(false, 1920, 1080, url + '&difficulty=hard&style=nightbloom')
try {
  await p.evaluate('window.evade=' + evade.toString())
  await p.evaluate(cinema)
  await p.evaluate(async () => {
    const { sfx } = qa
    await sfx.ready
    const audio = new OfflineAudioContext(2, 36 * 48000, 48000)
    const comp = audio.createDynamicsCompressor()
    for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release'])
      comp[key].value = sfx.output[key].value
    const mix = audio.createGain()
    mix.gain.value = sfx.mix.gain.value
    mix.gain.setValueAtTime(mix.gain.value, 35.82)
    mix.gain.linearRampToValueAtTime(0, 36)
    mix.connect(comp).connect(audio.destination)
    let time = 0
    window.notes = []
    // Use the same loaded Web Audio buffers, trigger positions and limiter as
    // the fight. Leave the player footsteps out of the Queen-only cut.
    sfx.play = (key, level = 1, rate = 1, pan = 0, loop = false) => {
      if (!key.startsWith('iq_')) return
      const src = audio.createBufferSource(),
        gain = audio.createGain(),
        stereo = audio.createStereoPanner()
      src.buffer = sfx.buffers[key]
      src.playbackRate.value = rate
      src.loop = loop
      gain.gain.value = level
      stereo.pan.value = pan
      src.connect(gain).connect(stereo).connect(mix)
      src.start(time)
      notes.push([time, key])
    }
    sfx.play('iq_field', 0.21, 1, 0, true)
    qa.input.read = () => {
      const { x, z, stop } = evade(qa.g),
        d = Math.hypot(x, z)
      return d > stop ? [x / d, z / d, false] : [0, 0, false]
    }
    window.expose = (index) => {
      time = index / 60
      if (index === 0 || index === 900) {
        qa.state.reset()
        const { g } = qa,
          f = g.field
        f.begin(g)
        f.move(g, 0, 0)
        f.resolve(g)
        f.conduct(g, index === 0 ? 'palace' : 'solstice')
        qa.frame(0)
      } else qa.frame(1 / 60)
      if (!qa.g.field.cast || qa.g.field.life !== 18640)
        throw Error('Unexpected contact or early exit ' + index)
      return document.querySelector('#game').toDataURL('image/jpeg', 0.967).split(',')[1]
    }
    window.saveAudio = async () => {
      const result = await audio.startRendering()
      const data = new Int16Array(2 * result.length)
      for (let j = 0; j < 2; j++) {
        const channel = result.getChannelData(j)
        for (let i = 0; i < channel.length; i++)
          data[2 * i + j] = 32767 * Math.max(-1, Math.min(1, channel[i]))
      }
      const bytes = new Uint8Array(data.buffer)
      let out = ''
      for (let i = 0; i < bytes.length; i += 16384)
        out += String.fromCharCode(...bytes.subarray(i, i + 16384))
      return btoa(out)
    }
  })
  const n = Number(process.env.LIMIT || 2160)
  for (let i = 0; i < n; i++) {
    const image = await p.evaluate((i) => expose(i), i)
    fs.writeFileSync(dir + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(image, 'base64'))
    if (i % 120 === 0) console.log(i, 'frames', new Date().toISOString())
  }
  const notes = await p.evaluate(() => notes)
  fs.writeFileSync(dir + '/notes.json', JSON.stringify(notes, null, 1))
  fs.writeFileSync(dir + '/track.raw', Buffer.from(await p.evaluate(() => saveAudio()), 'base64'))
  console.log(n, 'frames', notes.length, 'cues', errors.length, 'errors')
  assert.deepEqual(errors, [])
  assert.equal(await p.evaluate(() => document.querySelector('#game').getContext('webgl2').getError()), 0)
  if (n === 2160) {
    const result = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-y',
        '-framerate',
        '60',
        '-i',
        dir + '/%04d.jpg',
        '-f',
        's16le',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-i',
        dir + '/track.raw',
        '-vf',
        'format=yuv420p',
        '-c:v',
        'libx264',
        '-threads',
        '5',
        '-preset',
        'veryfast',
        '-crf',
        '15',
        '-maxrate',
        '27M',
        '-bufsize',
        '48M',
        '-c:a',
        'aac',
        '-b:a',
        '224k',
        '-movflags',
        '+faststart',
        '-shortest',
        'Aerfall-Ice-Queen-Hard-Cinematic.mp4',
      ],
      { stdio: 'inherit' },
    )
    assert.equal(result.status, 0)
  }
} finally {
  await b.close()
}
