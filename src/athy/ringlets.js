import * as T from 'three'
import { clamp, smooth } from '../combat'

// Below this height the painted curls separate. Walk the actual triangles,
// welding duplicate UV vertices, so overlapping tips can move independently.
const fork = 0.165
function branches(position, index) {
  const weld = new Map(),
    parents = new Map()
  function root(i) {
    while (parents.get(i) !== i) {
      const next = parents.get(parents.get(i))
      parents.set(i, next)
      i = next
    }
    return i
  }
  for (let i = 0; i < index.length; i += 3) {
    let a
    for (let j = i; j < i + 3; j++) {
      const id = index[j]
      if (position.getY(id) >= fork) continue
      if (!parents.has(id)) {
        const key = [position.getX(id), position.getY(id), position.getZ(id)].join()
        if (!weld.has(key)) weld.set(key, id)
        parents.set(id, weld.get(key))
      }
      if (a === undefined) a = root(id)
      else parents.set(root(id), a)
    }
  }
  const tips = new Map()
  for (const id of parents.keys()) {
    const key = root(id)
    if (!tips.has(key) || position.getY(id) < position.getY(tips.get(key))) tips.set(key, id)
  }
  const group = new T.BufferAttribute(new Uint8Array(position.count), 1)
  const labels = new Map(),
    ids = []
  for (const [key, id] of tips) if (fork - position.getY(id) > 0.03) labels.set(key, ids.push(id))
  for (const id of parents.keys()) group.setX(id, labels.get(root(id)) || 0)
  return { ids, group }
}

// Secondary bending relative to each moving guide. Short curls spring back
// sooner. Inertia is transverse to the lock, never extra strand length.
export function ringlets(position, index, bind, cols, rows, frames, rate) {
  const { ids, group } = branches(position, index)
  const ends = ids.map((id) => {
    const length = fork - position.getY(id)
    const x = (bind.getX(id) + 1) * (cols - 1) * 0.5
    const y = clamp((0.67 - position.getY(id)) / 0.63) * (rows - 1)
    const c = Math.min(Math.floor(x), cols - 2)
    const i = Math.round(y) * cols + c
    const frequency = 24 + 1.1 / length
    return {
      i,
      f: x - c,
      length,
      spring: (frequency / rate) ** 2,
      damping: Math.exp((-0.82 * frequency) / rate),
      anchor: new T.Vector3(),
      velocity: new T.Vector3(),
      speed: new T.Vector3(),
      flex: new T.Vector3(),
    }
  })
  const offset = { value: ends.map(({ length }) => new T.Vector4(0, 0, 0, length)) }
  const stride = ends.length * 3
  const cache = new Float32Array((frames + 1) * stride)
  const axis = new T.Vector3(),
    step = new T.Vector3(),
    point = new T.Vector3()
  function store(frame, grid) {
    for (let j = 0; j < ends.length; j++) {
      const { i, f, length, spring, damping, anchor, velocity, speed, flex } = ends[j]
      point.lerpVectors(grid[i], grid[i + 1], f)
      if (frame) {
        axis
          .lerpVectors(grid[i - 2 * cols], grid[i - 2 * cols + 1], f)
          .sub(point)
          .normalize()
        step.subVectors(point, anchor)
        const floor = 1 - smooth(0.022, 0.082, point.y)
        velocity
          .addScaledVector(speed, 0.74)
          .addScaledVector(step, -0.78)
          .addScaledVector(flex, -spring)
          .multiplyScalar(damping * (1 - 0.36 * floor))
        speed.copy(step)
        flex.add(velocity)
        flex.addScaledVector(axis, -0.82 * flex.dot(axis)).clampLength(0, length * 0.36)
        flex.y = Math.max(0.003 - point.y, flex.y * (1 - 0.5 * floor))
        flex.toArray(cache, frame * stride + j * 3)
      }
      anchor.copy(point)
    }
  }
  function sample(frame, f) {
    for (let j = 0; j < ends.length; j++) {
      const k = frame * stride + j * 3
      point.fromArray(cache, k).lerp(step.fromArray(cache, k + stride), f)
      offset.value[j].set(point.x, point.y, point.z, ends[j].length)
    }
  }
  return { group, offset, store, sample }
}
