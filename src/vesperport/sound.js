import { lunarCues } from '../lunarch/moves.js'
import { resource } from '../files.js'
const names =
  'nana0 nana1 nana2 nana3 atsushi0 atsushi1 atsushi2 atsushi3 fuuka0 fuuka1 fuuka2 fuuka3 powder groan tinkle avalanche tremor group needle undertow ransom masonry memory roost vault moon quay axle remember invert witness v_sever v_fetter v_wings v_gaze v_knell v_mirror v_panes v_flutter v_ruin v_draw v_shard v_toll step stepR'
    .split(' ')
    .concat(lunarCues)
export const portSounds = names.map(
  (name) =>
    (name.startsWith('ln_') || name.startsWith('v_') || name.startsWith('step') ? name : 'vp_' + name) +
    '.wav',
)
// A short, smoothed envelope in audio time, so pauses, delayed cues and
// per-person pitch changes also pause, delay and stretch the jaw motion.
export function speechEnvelope(buffer) {
  const samples = buffer.getChannelData(0)
  const stride = Math.round(buffer.sampleRate / 60)
  const levels = new Float32Array(Math.ceil(samples.length / stride))
  let last = 0
  for (let i = 0; i < levels.length; i++) {
    let power = 0
    for (let j = i * stride; j < Math.min(samples.length, (i + 1) * stride); j++) power += samples[j] ** 2
    const open = Math.max(0, Math.min(1, (Math.sqrt(power / stride) - 0.012) * 5.6))
    last += (open - last) * (open > last ? 0.67 : 0.28)
    levels[i] = last
  }
  return levels
}
export function sound() {
  const ctx = new AudioContext(),
    buf = {},
    live = new Set(),
    errors = [],
    counts = {}
  const master = ctx.createGain(),
    compress = ctx.createDynamicsCompressor(),
    bed = ctx.createGain(),
    voice = ctx.createGain(),
    townsfolk = ctx.createGain(),
    envelopes = {},
    fx = ctx.createGain()
  master.connect(compress).connect(ctx.destination)
  for (const g of [bed, voice, townsfolk, fx]) g.connect(master)
  master.gain.value = 0.77
  compress.threshold.value = -14
  compress.attack.value = 0.003
  compress.knee.value = 12
  compress.ratio.value = 5
  let started = false,
    muted = false,
    paused = false,
    rock = 0,
    chime = 0,
    boom = 0,
    car = 0,
    crack = 0,
    fall = 0,
    voiceUntil = 0,
    clamour = 0,
    cry = 0
  const ready = Promise.all(
    names.map(async (name, i) => {
      const file = portSounds[i]
      try {
        const r = await fetch(resource('./sfx/' + file))
        buf[name] = await ctx.decodeAudioData(await r.arrayBuffer())
        if (/^(nana|atsushi|fuuka)/.test(name)) envelopes[name] = speechEnvelope(buf[name])
      } catch (e) {
        errors.push(file)
        console.warn(file, e)
      }
    }),
  )
  function play(name, volume = 0.7, rate = 1, pan = 0, delay = 0, actor = null) {
    if (!started || !buf[name] || paused) return
    const s = ctx.createBufferSource(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner()
    counts[name] = (counts[name] || 0) + 1
    live.add(s)
    s.onended = () => {
      live.delete(s)
      if (actor && actor.speech?.source === s) actor.speech = null
    }
    s.buffer = buf[name]
    s.playbackRate.value = rate
    g.gain.value = volume
    p.pan.value = Math.max(-1, Math.min(1, pan))
    s.loop = name === 'quay' || name === 'ln_gust'
    const spoken = ['invert', 'witness', 'remember'].includes(name)
    const start = ctx.currentTime + delay
    if (actor) actor.speech = { source: s, levels: envelopes[name], start, rate, gain: g }
    s.connect(g)
      .connect(p)
      .connect(name.startsWith('ln_') ? master : spoken ? voice : actor ? townsfolk : s.loop ? bed : fx)
    if (spoken) {
      const t = ctx.currentTime
      fx.gain.cancelScheduledValues(t)
      fx.gain.setTargetAtTime(0.46, t, 0.035)
      fx.gain.setTargetAtTime(1, t + s.buffer.duration - 0.2, 0.13)
      townsfolk.gain.cancelScheduledValues(t)
      townsfolk.gain.setTargetAtTime(0.25, t, 0.045)
      townsfolk.gain.setTargetAtTime(1, t + s.buffer.duration - 0.09, 0.07)
    }
    s.start(start)
    s.level = g.gain
    return s
  }
  return {
    ctx,
    master,
    output: compress,
    ready,
    errors,
    counts,
    play,
    unlock() {
      if (!paused) ctx.resume()
      if (!started) {
        started = true
        ready.then(() => play('quay', 0.39))
      }
    },
    pause(on) {
      paused = on
      if (on) ctx.suspend()
      else if (started) ctx.resume()
    },
    eclipse(on) {
      for (const channel of [bed, fx, voice, townsfolk]) {
        channel.gain.cancelScheduledValues(ctx.currentTime)
        channel.gain.setTargetAtTime(on ? 0.003 : 1, ctx.currentTime, on ? 0.097 : 0.23)
      }
    },
    mute() {
      muted = !muted
      master.gain.setTargetAtTime(muted ? 0 : 0.77, ctx.currentTime, 0.02)
      return muted
    },
    signal(type, pos, info, city) {
      const d = pos.distanceTo(city.feet),
        v = 1 / (1 + 0.002 * d * d),
        t = city.time,
        pan =
          ((pos.x - city.feet.x) * Math.cos(city.listener || 0) +
            (pos.z - city.feet.z) * Math.sin(city.listener || 0)) /
          16
      if (type === 'voice' && d < 36) {
        const delay = Math.max(info.delay, voiceUntil - ctx.currentTime)
        if (delay > 2.84 || ctx.currentTime + delay < cry) return
        cry = ctx.currentTime + delay + 1.68
        play(
          info.line,
          0.99 / (1 + d * 0.027),
          0.977 + 0.014 * (info.id % 5),
          Math.min(0.82, Math.max(-0.82, pan)),
          delay,
          city.locals[info.id],
        )
      }
      if (type === 'loss' && info.speech) {
        const line = info.speech
        line.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.047)
        line.source.stop(ctx.currentTime + 0.19)
        info.speech = null
      }
      if (type === 'collapse' && t > fall && d < 43) {
        play('avalanche', 0.67 * v, 0.78, pan)
        play('groan', 0.47 * v, 1.14, pan)
        fall = t + 2.37
        if (t > clamour) {
          play('group', 0.19 * v, 1.19, pan, 0.42)
          clamour = t + 7
        }
      }
      if (type === 'wave') play('v_knell', 0.55)
      if (type === 'down') play('tinkle', 0.68, 0.71, pan)
      if (type === 'lock') play('v_draw', 0.34, 1.32, pan)
      if (type === 'wound') play('v_shard', 0.8)
      if (type === 'stasis') play('tremor', 0.71)
      if (type === 'rain') play('ransom', 0.74, 0.68)
      if (type === 'crack' && t > crack && d < 29) {
        play('groan', 0.52 * v, 1.18, pan)
        crack = t + 1.4
      }
      if (type === 'cast') {
        if ([2, 4, 5].includes(info.i))
          voiceUntil = ctx.currentTime + (buf[info.wind]?.duration || 2.1) + 0.03
        play(info.wind, info.i >= 2 && info.i !== 3 ? 1 : 0.64)
        play(info.i === 3 ? 'v_flutter' : 'v_mirror', 0.25, 1.02 + info.i * 0.08)
        bed.gain.setTargetAtTime(0.33, ctx.currentTime, 0.1)
        bed.gain.setTargetAtTime(1, ctx.currentTime + info.length, 0.24)
      }
      if (type === 'hit') {
        play(info.cue, 0.68)
        if (info.power > 0.95) play('v_ruin', 0.52, 0.9)
      }
      if (type === 'boom' && t > boom && d < 37) {
        play('powder', v * 0.69, 0.88, pan)
        play('moon', v * 0.34, 0.94, pan)
        boom = t + 0.35
      }
      if ((type === 'break' || type === 'strike') && t > rock && d < 38) {
        play('masonry', v * 0.33, 0.78 + (info.id % 11) * 0.043, pan)
        rock = t + 0.24
      }
      if (type === 'relic') {
        play('v_toll', 0.56)
        play('v_panes', 0.38)
      }
      if (type === 'glass' && t > chime) {
        play('tinkle', v * 0.36, 1.09, pan)
        chime = t + 0.43
      }
      if (type === 'car' && t > car) {
        play('axle', v * 0.24, 0.83, pan)
        car = t + 4.3
      }
    },
    dispose() {
      for (const s of live) s.stop()
      ctx.close()
    },
  }
}
