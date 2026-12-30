// The Meshy Run clip has a repeated closing pose and its first key is at 1/30s.
// One cycle spans the 19 intervals between the first and last keys, not the lead-in.
export const runSpeed = 5.3
export const cycleDistance = 2.92
// The shared Meshy Run spans 19 intervals at 30 fps. Match the paired-weapon stride.
export const corsairStride = { frames: 38, distance: 3.32, maxRate: Infinity }
const standard = { distance: cycleDistance, maxRate: Infinity }
// The bow run uses a longer step at normal speed. Limit cadence at
// full sprint so the upper body can carry the riser through each step.
export const bowStride = { distance: 3.32, maxRate: 2.04 }
// Match the boot travel of the Run clip and keep the paired swings readable at sprint speed.
export const twinStride = { distance: 3.32, maxRate: 2.2 }
// First sole contact measured on the skinned boots in qa/sole-scan.mjs.
const contacts = [
  { phase: 6.1 / 19, side: 'left' },
  { phase: 15.55 / 19, side: 'right' },
]
// Root correction in centimetres, fitted to the two stance sections of this clip.
// Smooth across the airborne intervals too, so the loop seam has no vertical step.
const clearance = [
  [0, 3.2],
  [0.32, 3.2],
  [0.35, 2.24],
  [0.393, 1.92],
  [0.46, 3.2],
  [0.776, 3.2],
  [0.82, 2.14],
  [0.859, 2.28],
  [0.906, 3.2],
  [1, 3.2],
]
function soleOffset(phase) {
  let k = 1
  while (phase > clearance[k][0]) k++
  const [start, a] = clearance[k - 1],
    [end, b] = clearance[k]
  const u = (phase - start) / (end - start)
  return a + (b - a) * u * u * (3 - 2 * u)
}
export class Gait {
  phase = 0
  speed = 0
  idle = 0
  advance(distance, dt, moving, emit, stride = standard) {
    if (dt <= 0) return
    this.speed = distance / dt
    if (this.speed < 0.12) {
      this.idle += dt
      if (this.idle >= 0.28) this.phase = 0
      return
    }
    this.idle = 0
    const before = this.phase
    const end = before + Math.min(distance / stride.distance, dt * stride.maxRate)
    this.phase = end % 1
    if (!moving || this.speed < 0.55) return
    for (const contact of contacts) {
      const at = contact.phase + (before >= contact.phase ? 1 : 0)
      if (at <= end) emit('step', contact.side)
    }
  }
}

// Sample directly into the current pose. The AnimationMixer can skip writes for
// unchanged keys, but the combat IK also writes these same bones every frame.
export function sampleRun(clip, nodes) {
  const rotations = []
  let hips
  for (const track of clip.tracks) {
    const [name, key] = track.name.split('.')
    if (name === 'Hips' && key === 'position') hips = track
    if (key === 'quaternion' && nodes[name])
      rotations.push({
        bone: nodes[name],
        track: track.createInterpolant(),
        sample: nodes[name].quaternion.clone(),
      })
  }
  const first = hips.times[0],
    period = hips.times[hips.times.length - 1] - first
  const position = hips.createInterpolant()
  return (phase, weight) => {
    const t = first + phase * period
    for (const { bone, track, sample } of rotations) {
      bone.quaternion.slerp(sample.fromArray(track.evaluate(t)).normalize(), weight)
    }
    const p = position.evaluate(t),
      root = nodes.Hips.position
    // This rig uses centimetres. At mid stance the boot soles float 2–3 cm above the tiles.
    const height = soleOffset(phase)
    root.x += (p[0] - root.x) * weight
    root.y += (p[1] - height - root.y) * weight
    root.z += (p[2] - root.z) * weight
  }
}
