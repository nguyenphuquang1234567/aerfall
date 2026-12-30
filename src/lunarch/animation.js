// work/lunarch/studio.py exports each evaluated frame from Blender.
// [39 pose channels for retargeting, hips in cm, local XYZW snorm16 ...]
import { Quaternion, Vector3 } from 'three'
import data from './rushClips.json' with { type: 'json' }
import { lerp, smooth } from '../combat.js'

export function sampleRush(a, p) {
  const clip = data.clips[a.id]
  if (!clip) return false
  const frame = Math.min(clip.length - 1, a.t * 60)
  const i = Math.floor(frame),
    from = clip[i],
    to = clip[i + 1] || from
  for (let k = 0; k < Math.min(39, p.length); k++) p[k] = lerp(from[k], to[k], frame - i)
  return true
}

// Keep one inertial transition for the entire skeleton. Do not crossfade
// the weapons independently of the hands, including on an early cancel.
export function rushPlayer(nodes, skin) {
  const sole = []
  const pos = skin?.geometry.attributes.position
  if (pos) for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.012) sole.push(i)
  const limit = data.bones.map(
    (n) => ((n.endsWith('ForeArm') ? 850 : n.endsWith('Leg') ? 1420 : Infinity) * Math.PI) / 180,
  )
  const bones = data.bones.map((n) => nodes[n])
  const prior = bones.map(() => new Quaternion()),
    snapshot = bones.map(() => new Quaternion())
  const hip = nodes.Hips.position,
    lastHip = new Vector3(),
    origin = new Vector3()
  const tmp = new Quaternion(),
    end = new Vector3()
  let last,
    fade = 0,
    duration = 0
  return function play(a, dt, reset) {
    const clip = data.clips[a?.id]
    if (reset) fade = 0
    else if (a !== last && (clip || data.clips[last?.id])) {
      duration = a?.id === 'bloodstep' ? 0.063 : 0.085
      // Let the latched E wheel separate before changing the supporting wrist.
      fade = duration + (last?.id === 'e' ? Math.min(dt, 1 / 60) : 0)
      for (let i = 0; i < bones.length; i++) snapshot[i].copy(prior[i])
      origin.copy(lastHip)
    }
    if (clip) {
      const frame = Math.min(clip.length - 1, 60 * a.t),
        k = Math.floor(frame)
      const from = clip[k],
        to = clip[k + 1] || from,
        w = frame - k
      hip.fromArray(from, 39).lerp(end.fromArray(to, 39), w)
      for (let i = 0; i < bones.length; i++) {
        const j = 42 + 4 * i
        bones[i].quaternion.fromArray(from, j).normalize().slerp(tmp.fromArray(to, j).normalize(), w)
      }
    }
    if (fade > 0) {
      fade = Math.max(0, fade - dt)
      const w = smooth(0, duration, fade)
      hip.lerp(origin, w)
      for (let i = 0; i < bones.length; i++) bones[i].quaternion.slerp(snapshot[i], w)
    }
    if (clip || fade || data.clips[last?.id]) {
      // Limit discontinuities when splicing a deflection or reversal at speed.
      if (!reset)
        for (let i = 0; i < bones.length; i++) {
          if (!Number.isFinite(limit[i])) continue
          const q = bones[i].quaternion
          tmp.copy(prior[i]).rotateTowards(q, limit[i] * dt)
          q.copy(tmp)
        }
      // The interpolated knees can extend slightly past either contact pose.
      nodes.RightFoot.updateWorldMatrix(true, true)
      nodes.LeftFoot.updateWorldMatrix(true, true)
      let low = 0
      for (const i of sole)
        low = Math.min(low, skin.getVertexPosition(i, end).applyMatrix4(skin.matrixWorld).y)
      hip.y -= low * 100
    }
    last = a
    lastHip.copy(hip)
    for (let i = 0; i < bones.length; i++) prior[i].copy(bones[i].quaternion)
  }
}
