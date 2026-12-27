import * as T from 'three'
import assert from 'node:assert/strict'
// A short symmetric filter rounds the joins on the fastest joints without
// introducing a phase shift at a foot plant or a strike.
export function polishPose(bones, frames, width, mask = () => true, lag = 0, rotationOnly = false) {
  const N = frames.length
  const radius = Math.ceil(3 * width + lag)
  const weights = Array.from({ length: radius * 2 + 1 }, (_, i) =>
    Math.exp(-0.5 * ((i - radius + lag) / width) ** 2),
  )
  const sum = weights.reduce((a, b) => a + b, 0)
  for (const [j, b] of bones.entries()) {
    if (!mask(b)) continue
    const data = frames.map((row) => row[j])
    for (let i = 0; i < N; i++) {
      const p = new T.Vector3(),
        q = new T.Quaternion(0, 0, 0, 0)
      for (let k = -radius; k <= radius; k++) {
        const a = data[Math.min(N - 1, Math.max(0, i + k))],
          w = weights[k + radius] / sum
        p.addScaledVector(a.p, w)
        const r = a.q.dot(data[i].q) < 0 ? -w : w
        q.set(q.x + a.q.x * r, q.y + a.q.y * r, q.z + a.q.z * r, q.w + a.q.w * r)
      }
      frames[i][j] = { q: q.normalize(), p: rotationOnly ? data[i].p : p }
    }
  }
}

export function addClip(doc, clipName, frames, bones, fps) {
  const N = frames.length
  const root = doc.getRoot()
  const animation = doc.createAnimation(clipName)
  const nodes = new Map(root.listNodes().map((o) => [T.PropertyBinding.sanitizeNodeName(o.getName()), o]))
  const buffer = root.listBuffers()[0]
  const times = doc
    .createAccessor()
    .setType('SCALAR')
    .setBuffer(buffer)
    .setArray(Float32Array.from({ length: N }, (_, j) => j / fps))
  for (const [j, bone] of bones.entries()) {
    const node = nodes.get(bone.name)
    assert.ok(node, bone.name)
    for (const [name, path, size] of [
      ['q', 'rotation', 4],
      ['p', 'translation', 3],
    ]) {
      const out = new Float32Array(N * size)
      for (let i = 0; i < N; i++) {
        const a = frames[i][j][name]
        if (i && name === 'q' && a.dot(frames[i - 1][j].q) < 0) a.set(-a.x, -a.y, -a.z, -a.w)
        a.toArray(out, i * size)
      }
      assert.ok(out.every(Number.isFinite), bone.name)
      if (name === 'p' && !out.some((x, i) => Math.abs(x - out[i % size]) > 1e-5)) continue
      const values = doc
        .createAccessor()
        .setBuffer(buffer)
        .setType('VEC' + size)
        .setArray(out)
      const sampler = doc
        .createAnimationSampler()
        .setInput(times)
        .setOutput(values)
        .setInterpolation('LINEAR')
      animation.addSampler(sampler)
      animation.addChannel(
        doc.createAnimationChannel().setSampler(sampler).setTargetNode(node).setTargetPath(path),
      )
    }
  }

  return animation
}
