import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { spearMoves } from '../../src/skymeasure/moves.js'
const path = 'work/record/skymeasure/'
const read = (name) => JSON.parse(readFileSync(path + name + '.json'))
const probe = (file) =>
  JSON.parse(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'stream=codec_name,channels,sample_rate,width,height,duration,nb_frames',
      '-of',
      'json',
      file,
    ]),
  ).streams
const round = (n) => Number(n.toFixed(4))
const capture = {}
for (const take of ['release', 'clean', 'phone', 'duel-rift', 'duel-expeditions', 'rift', 'field']) {
  const r = read(take + '/report')
  assert.equal(r.bad, 0)
  assert.deepEqual(r.errors, [])
  const phase = Object.values(r.phases)
  const result = (capture[take] = {
    touch: r.phone,
    reduced: r.reduced,
    bloom: r.bloom,
    attackEffects: !r.bare,
    actionOrder: r.starts.map((x) => x[0]).join(' '),
    hits: r.hits.map(([id, n]) => id + (n + 1)).join(' '),
    damage: r.final.damage,
    cues: r.cues.length,
    elapsedMs: round(r.duration),
    fps: round(r.fps),
    p95Ms: round(r.p95),
    idleCalls: r.idle.calls,
    peakCalls: Math.max(...phase.map((p) => p.calls)),
    peakEffects: Math.max(...phase.map((p) => p.fx)),
    finalEffects: r.final.fx,
    maxBodyNDC: round(r.maxBody),
    rightHandErrorM: r.gripError,
    latestHitDelayMs: round(1000 * Math.max(...r.hits.map(([id, i, at]) => at - spearMoves[id].hit[i]))),
    errors: r.errors,
  })
  if (!['release', 'clean', 'phone'].includes(take)) continue
  const file =
    take === 'phone'
      ? path + 'phone/live.mp4'
      : 'Aerfall-Thien-Xich' + (take === 'clean' ? '-NoFX' : '') + '.mp4'
  const streams = probe(file)
  const [video, audio] = streams
  assert.equal(streams.length, 2)
  assert.equal(video.codec_name, 'h264')
  assert.equal(audio.channels, 2)
  assert.equal(audio.codec_name, 'aac')
  assert.ok(Math.abs(Number(video.duration) - r.duration / 1000) < 0.16)
  assert.ok(Math.abs(Number(video.duration) - Number(audio.duration)) < 0.08)
  const log = readFileSync(path + take + '/ebu.log', 'utf8')
    .split('Summary:')
    .at(-1)
  const lufs = Number(log.match(/I:\s*([-.0-9]+) LUFS/)[1])
  const peak = Number(log.match(/Peak:\s*([-.0-9]+) dBFS/)[1])
  assert.ok(lufs > -22 && peak < 0)
  result.clip = { file, video, audio, lufs, truePeakDb: peak }
  console.log(
    take,
    r.hits.length,
    result.fps,
    result.peakCalls,
    result.peakEffects,
    result.latestHitDelayMs,
    lufs,
    peak,
  )
}
assert.equal(capture.release.damage, capture.clean.damage)
assert.equal(capture.clean.peakEffects, 0)
const study = read('study/report')
const [video] = probe('Aerfall-Thien-Xich-0.5x.mp4')
assert.equal(Number(video.nb_frames), study.frames)
assert.ok(Math.abs(Number(video.duration) - study.frames / 60) < 0.001)
const results = {
  capture,
  study: { ...study, video },
  arms: read('arms/check'),
  motion: [30, 60, 120].map((hz) => read('bounds-' + hz)),
  camera: read('camera').map(({ shots, ...overview }) => ({
    ...overview,
    maxStepM: Math.max(...Object.values(shots).map((s) => s.step)),
    maxFovChange: Math.max(...Object.values(shots).map((s) => s.fov)),
  })),
  controls: read('controls/report'),
}
writeFileSync('qa/skymeasure/results.json', JSON.stringify(results, null, 2) + '\n')
