import { Vector3 } from 'three'
import { smooth as S, lerp } from '../combat.js'

const { sin, cos, max, min, hypot } = Math

// Translate the entire rig. Actor turns, target crossings and hitstop never
// steer the lens. The same focus survives cancels, including Q into reverse E.
export function spearShot(g, aspect, anchor, eye, target, reduced, yaw, pitch, weight) {
  const a = g.action
  const t = (a?.t || 0) * 60
  const dx = sin(yaw),
    dz = cos(yaw)
  const portrait = aspect < 1.12
  const range = eye.distanceTo(target)
  if (a) a.shot ??= yaw

  let h = 1.23,
    extra = 0,
    k = 0.425
  if (a?.id === 'q') {
    const vault = S(3, 28, t) * (1 - S(41, 65, t))
    h += 0.78 * vault
    extra = 0.85 * vault
  } else if (a?.id === 'e') {
    const twist = S(51, 63, t) * (1 - S(66, 86, t))
    h += 0.29 * twist
    extra = 0.48 * twist
  } else if (a?.id === 'f') {
    const toss = S(10, 30, t) * (1 - S(40, 63, t))
    h += 1.05 * toss
    extra = 1.36 * S(0, 26, t) * (1 - S(49, 80, t))
  } else if (a?.id === 'r') {
    // One continuous take. Lift before the pole extends, give the free
    // spear headroom and start the descent before the fast final plunge.
    const leap = S(155, 191, t)
    const high = S(60, 109, t) * (1 - S(216, 268, t))
    const wide = S(29, 82, t) * (1 - S(239, 307, t))
    if (reduced || portrait) {
      h += wide * (3.26 + 1.03 * leap)
      extra = 9.15 * wide
    } else {
      h += high * (5.87 + 1.82 * leap)
      extra = 2.65 * wide - 4.27 * S(80, 128, t) * (1 - S(145, 190, t))
    }
    k += 0.515 * S(13, 67, t) * (1 - S(261, 317, t))
  }
  const span = hypot(anchor.x, anchor.z)
  const depth = max(0, dx * anchor.x + dz * anchor.z)
  // Keep the near actor large, but leave room for the retreat and for a
  // player who has manually turned the camera parallel to the attack.
  const base = range + (g.field ? 0 : 0.47)
  const width = max(1, min(2.4, 0.99 / aspect))
  const distance = base * width + extra + depth * (1 - k) * 0.82 + max(0, span - 4.45) * 0.65
  target.x = lerp(target.x, anchor.x * k, weight)
  target.y = lerp(target.y, h, weight)
  target.z = lerp(target.z, anchor.z * k, weight)
  const d = lerp(range, distance, weight)
  eye.set(target.x + dx * d * cos(pitch), target.y + d * sin(pitch), target.z + dz * d * cos(pitch))
}

// Keep the lock-on target legible while crossing behind its outstretched
// arms. Only fade pixels between the lens and the fighter's projected torso.
export function trainingSightline(dummy) {
  const fighter = { value: new Vector3() }
  const materials = []
  dummy.traverse((mesh) => {
    if (!mesh.isMesh) return
    const mat = mesh.material
    const paint = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    materials.push(mat)
    mat.forceSinglePass = true
    mat.customProgramCacheKey = () => key + (mat.transparent ? '-sightline' : '')
    mat.onBeforeCompile = (shader, renderer) => {
      paint.call(mat, shader, renderer)
      if (!mat.transparent) return
      shader.uniforms.fighter = fighter
      shader.fragmentShader =
        'uniform vec3 fighter;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `vec2 delta = fighter.xy - vViewPosition.xy * (fighter.z / max(0.001, vViewPosition.z));
         float cover = 1.0 - smoothstep(0.43, 1.0, length(delta * vec2(1.02, 0.74)));
         float closer = smoothstep(0.12, 0.85, fighter.z - vViewPosition.z);
         diffuseColor.a = 1.0 - 0.93 * cover * closer;
         #include <opaque_fragment>`,
        )
    }
  })
  let active = false
  return (spear, hips, camera) => {
    if (active !== spear) {
      active = spear
      for (const mat of materials) {
        mat.transparent = active
        mat.needsUpdate = true
      }
    }
    if (active)
      fighter.value
        .setFromMatrixPosition(hips.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse)
        .negate()
  }
}
