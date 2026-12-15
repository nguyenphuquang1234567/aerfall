import * as T from 'three'
import { V, mesh, surface } from '../mesh'
const { sin, cos, exp } = Math
export function mantle(root, bones) {
  const spine = bones.Spine02
  const tails = [1, -1].map((sign) => {
    const geo = surface(28, 6, (u, v, i, j) => [
      0,
      0,
      0,
      new T.Color(j === 0 || j === 6 ? 0xfab575 : j === 3 ? 0xb3112c : 0xe62a39),
    ])
    const cloth = mesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), root)
    cloth.frustumCulled = false
    const anchor = spine.worldToLocal(new V(0.105, 1.267, -0.091))
    return { sign, geo, anchor, pos: geo.attributes.position.setUsage(T.DynamicDrawUsage) }
  })
  const a = new V()
  let lag = 0,
    trail = 0
  return (time, air, beat, bank, dt) => {
    lag += (bank - lag) * (1 - exp(-dt * 6))
    trail += (air + 0.5 * beat - trail) * (1 - exp(-dt * 8))
    for (const { sign: s, geo, pos, anchor } of tails) {
      root.worldToLocal(spine.localToWorld(a.copy(anchor)))
      const l = s > 0 ? 1 : 0.78
      for (let i = 0; i <= 28; i++) {
        const u = i / 28,
          phase = 8 * u - 4.1 * time + s,
          twist = 0.76 * sin(phase * 0.66) + s * 0.43
        const x = a.x + l * u * (0.34 + 0.26 * s + 0.14 * sin(phase * 0.76) + 0.64 * lag)
        const y = a.y + l * u * (-0.68 + 0.56 * trail + 0.16 * sin(phase + 0.82))
        const z = a.z - l * u * (0.77 + trail * 0.49 + 0.17 * cos(phase))
        for (let j = 0; j <= 6; j++) {
          const w = (j / 3 - 1) * (0.041 + 0.023 * u) * l
          pos.setXYZ(
            i * 7 + j,
            x + w * cos(twist),
            Math.max(0.018, y + w * sin(twist)),
            z + 0.047 * u ** 12 * Math.abs(j - 3) - w * 0.38,
          )
        }
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
}
