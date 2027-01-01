// Film the actual renderer on a fixed 60 Hz clock. For real-time telemetry
// and MediaRecorder capture, use live.mjs. No motion interpolation.
import { chromium } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const {
  BASE = 'http://127.0.0.1:5367/',
  BARE,
  SOLO,
  COUNTER,
  PAIR,
  NORMAL,
  PROFILE,
  TAKE = NORMAL
    ? 'normal'
    : PAIR
      ? 'pair'
      : COUNTER
        ? 'counter'
        : SOLO
          ? 'sea-only'
          : BARE
            ? 'study'
            : 'reel',
} = process.env
const expectedHits = NORMAL ? 6 : PAIR || COUNTER ? 10 : SOLO ? 3 : 29
// Match previous solo takes through the two seconds after control returns.
const recoveryFrames = NORMAL || COUNTER || PAIR ? 30 : SOLO ? 120 : 60
const out = 'work/record/zephyr/' + TAKE
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
const ff = spawn(
  process.env.FFMPEG || 'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    '60',
    '-vcodec',
    'mjpeg',
    '-i',
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '5',
    '-crf',
    '16',
    '-preset',
    'veryfast',
    '-vf',
    'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    out + '/visual.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
const completion = once(ff, 'close')
const events = [],
  errors = []
let frame = 0
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text().slice(0, 220))
  })
  await p.goto(BASE + '?style=zephyr&qa' + (BARE ? '&noFX' : ''))
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate(async (profile) => {
    const { sfx, state, frame } = qa
    qa.freeze()
    await sfx.ready
    state.reset()
    if (profile) {
      // The near take starts inside the draw's reach. Keep the camera
      // broadside to the lunge to read the weight transfer between boots.
      Object.assign(qa.g, { x: 0, z: 1.5, yaw: Math.PI })
      qa.cam.orbit(-250, -5)
      qa.cam.zoom(-192)
    }
    const canvas = document.querySelector('#game')
    const rate = 48000
    const ctx = new OfflineAudioContext(2, rate * 18, rate)
    const mix = ctx.createGain(),
      limiter = ctx.createDynamicsCompressor(),
      room = ctx.createGain()
    mix.gain.value = sfx.mix.gain.value
    for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release'])
      limiter[key].value = sfx.output[key].value
    mix.connect(limiter).connect(ctx.destination)
    room.connect(mix)
    // Schedule the existing Sound.play graph, including its configured gain,
    // pitch and pan automation, at the exact frame that called it.
    let sec = 0
    Object.assign(sfx, {
      mix,
      room,
      output: limiter,
      ctx: {
        get currentTime() {
          return sec
        },
        createGain: () => ctx.createGain(),
        createStereoPanner: () => {
          const p = ctx.createStereoPanner()
          const ramp = p.pan.linearRampToValueAtTime.bind(p.pan)
          p.pan.linearRampToValueAtTime = (value, end) => {
            p.pan.setValueAtTime(p.pan.value, sec)
            return ramp(value, end)
          }
          return p
        },
        createBufferSource: () => {
          const src = ctx.createBufferSource(),
            go = src.start.bind(src)
          src.start = (_, offset) => go(sec, offset)
          return src
        },
      },
    })
    const events = []
    const original = sfx.play.bind(sfx)
    sfx.play = (k, ...args) => {
      const cue = original(k, ...args)
      if (!cue) throw Error('Missing sound ' + k)
      events.push([sec, k])
      return cue
    }
    sfx.play(sfx.bedName, 0.21, 1, 0, true)
    state.lock = true
    for (let n = 0; n < 35; n++) frame(1 / 60, false)
    // The combo HUD resets after a three-second pause. R has a long windup.
    // Count the actual contact events over the entire take.
    let contacts = 0
    const emit = qa.g.emit
    qa.g.emit = (type, value) => {
      if (type === 'hit') contacts++
      return emit(type, value)
    }
    window.film = (i, press) => {
      sec = i / 60
      const g = qa.g
      if (press) g.press(press)
      frame(1 / 60, true)
      if (g.bare && qa.pipe.stats.fx) throw Error('Unexpected attack effects')
      const a = g.action
      return [
        canvas.toDataURL('image/jpeg', 0.97).split(',')[1],
        a?.id || null,
        (a?.t ?? 0) * 60,
        g.total,
        contacts,
      ]
    }
    window.soundtrack = async (frames) => {
      const buf = await ctx.startRendering(),
        l = buf.getChannelData(0),
        r = buf.getChannelData(1)
      const pcm = new Int16Array(((frames * rate) / 60) * 2)
      const sample = (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)
      for (let i = 0; i < pcm.length / 2; i++) {
        pcm[2 * i] = sample(l[i])
        pcm[2 * i + 1] = sample(r[i])
      }
      const bytes = new Uint8Array(pcm.buffer)
      let s = ''
      for (let i = 0; i < bytes.length; i += 16384)
        s += String.fromCharCode(...bytes.subarray(i, i + 16384))
      return { events, audio: btoa(s) }
    }
  }, !!PROFILE)
  let prev, total, hits, key
  for (; frame < 1030; frame++) {
    let id, at, jpg
    ;[jpg, id, at, total, hits] = await p.evaluate(([i, k]) => window.film(i, k), [frame, key])
    if (!ff.stdin.write(Buffer.from(jpg, 'base64'))) await once(ff.stdin, 'drain')
    if (id !== prev) {
      events.push([id, frame, total, hits])
      console.log(TAKE, ...events.at(-1))
    }
    prev = id
    if (PAIR) key = frame === 13 ? 'q' : id === 'q' && at >= 66 ? 'e' : null
    else
      key = COUNTER
        ? frame === 13
          ? 'f'
          : null
        : frame === 32
          ? SOLO
            ? 'r'
            : 'attack'
          : (id === 'a' && at >= 26) || (id === 'b' && at >= 38)
            ? 'attack'
            : !NORMAL && id === 'c' && at >= 56
              ? 'q'
              : id === 'q' && at >= 58
                ? 'e'
                : id === 'e' && at >= 121
                  ? 'f'
                  : id === 'f' && at >= 254
                    ? 'r'
                    : null
    if (!id && hits === expectedHits && frame + 1 >= events.at(-1)[1] + recoveryFrames) {
      frame++
      break
    }
  }
  assert.deepEqual(
    events.map((e) => e[0]),
    NORMAL
      ? [null, 'a', 'b', 'c', null]
      : PAIR
        ? [null, 'q', 'e', null]
        : COUNTER
          ? [null, 'f', null]
          : SOLO
            ? [null, 'r', null]
            : [null, 'a', 'b', 'c', 'q', 'e', 'f', 'r', null],
  )
  assert.equal(hits, expectedHits)
  assert.equal(total, NORMAL ? 2907 : PAIR ? 7123 : COUNTER ? 3177 : SOLO ? 13237 : 27170)
  assert.deepEqual(errors, [])
  const { events: sounds, audio } = await p.evaluate((n) => window.soundtrack(n), frame)
  writeFileSync(out + '/game.pcm', Buffer.from(audio, 'base64'))
  writeFileSync(
    out + '/report.json',
    JSON.stringify({ frame, events, sounds, total, hits, errors }, null, 2),
  )
} finally {
  ff.stdin.end()
  await browser.close()
  assert.equal((await completion)[0], 0)
}
execFileSync(process.env.FFMPEG || 'ffmpeg', [
  '-y',
  '-loglevel',
  'error',
  '-i',
  out + '/visual.mp4',
  '-f',
  's16le',
  '-ac',
  '2',
  '-ar',
  '48000',
  '-i',
  out + '/game.pcm',
  '-c:v',
  'copy',
  '-c:a',
  'aac',
  '-b:a',
  '256k',
  '-movflags',
  '+faststart',
  out + '/combo.mp4',
])
