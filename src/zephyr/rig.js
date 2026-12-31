import * as T from 'three'
import { bakedPose } from '../undertow/rig.js'
import { s } from './moves.js'
import { asterMaterial } from './aster.js'

// A display step can cross the entire target. Hold the exact contact pose
// on a confirmed cut and absorb the fractional frame in the follow-through.
// Leave the combat clock alone. B has to be back on it by toe-off.
export function cutSampler() {
  let held, at, delay, end
  return (a, stop) => {
    if (!a?.glass || !a.confirmed) return a?.t
    if (stop > 0) {
      const i = 31 - Math.clz32(a.confirmed)
      if (a.id === 'b' || (a.id === 'e' && i === 6) || (a.id === 'f' && i >= 8)) {
        held = a
        at = a.t
        const mark = a.move.hit[i]
        delay = at - mark
        end = mark + (a.id === 'b' ? 3.5 : 7) / 60
      }
    }
    return a === held && a.t < end ? a.t - delay * (1 - s(at, end, a.t)) : a.t
  }
}

export function makeGlass(asset, clips, nodes, twin, skin) {
  const { apply } = bakedPose(clips, nodes, skin)
  const sample = cutSampler()
  const blade = asset.scene.getObjectByName('Aster')
  const charge = { value: 0 },
    opening = { value: 0 }
  const grip = new T.Vector3(),
    tip = grip.clone(),
    gem = grip.clone(),
    hand = grip.clone(),
    face = grip.clone()
  const enamel = blade.material.map
  enamel.anisotropy = 4
  blade.material.dispose()
  blade.material = asterMaterial(charge, opening, enamel)
  blade.frustumCulled = false
  blade.castShadow = true
  twin.right.socket.add(blade)
  return {
    blade,
    enamel,
    charge,
    opening,
    grip,
    tip,
    gem,
    hand,
    face,
    pose(g, dt, run) {
      const on = (blade.visible = g.glass && !g.field?.down && !g.field?.lift)
      apply(g, dt, run, on, sample(g.action, g.stop))
      if (!on) return
      twin.right.socket.visible = true
      const a = g.action,
        f = (a?.t ?? 0) * 60
      const load =
        a?.id === 'r'
          ? s(12, 93, f) - s(242, 284, f)
          : a && a.id !== 'dash'
            ? s(1, 10, f) * (1 - s(a.move.hit.at(-1) * 60, a.move.length * 60, f))
            : 0
      opening.value = load
      charge.value = g.bare ? 0 : load
    },
    update() {
      if (!blade.visible) return
      grip.setFromMatrixPosition(blade.matrixWorld)
      gem.set(0, 0.151, 0).applyMatrix4(blade.matrixWorld)
      tip.set(0, 1.346, 0).applyMatrix4(blade.matrixWorld)
      face.setFromMatrixPosition(nodes.Head.matrixWorld)
      face.y += 0.092
      hand.setFromMatrixPosition(twin.left.socket.matrixWorld)
    },
    dispose() {
      blade.removeFromParent()
      blade.material.dispose()
      enamel.dispose()
      blade.geometry.dispose()
    },
  }
}
