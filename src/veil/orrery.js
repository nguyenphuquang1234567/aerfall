import { observatory } from './observatory'
import { rupture } from './rupture'
import { skyMap } from './armillary'
import { splinterfall } from './splinterfall'
import { starfall } from './starfall'
import { syzygy } from './syzygy'
import { clockwork } from './clockwork'
import { islands } from './orbitArt'
import * as T from 'three'
import { smooth } from '../combat'

// The witch, her engine and its satellites live in cast space (+Z toward
// Liora at takeoff). Shadows stay in palace space even across a camera cut.
export function midnight(effects, draw, boss, pipe, small, fracture) {
  const group = new T.Group()
  group.name = 'Midnight Orrery'
  effects.add(group)
  const u = {
    ...draw.uniforms,
    age: { value: 0 },
    altitude: { value: 0 },
    release: { value: 0 },
  }
  const parts = [
    islands(group, u, small),
    observatory(group, u, small),
    skyMap(group, u, small),
    clockwork(group, u, small),
    syzygy(group, u, small, boss),
    starfall(group, u, small, boss),
    splinterfall(group, u, small, boss, pipe),
    rupture(group, { ...u, ...fracture }, small),
  ]
  function evaluateAt(f, camera, reduced) {
    const a = f.cast
    group.visible = a?.id === 'orrery'
    if (!group.visible) return
    const t = a.t
    group.rotation.y = a.yaw
    u.age.value = t
    u.altitude.value = boss.root.position.y
    u.release.value = smooth(7.96, 8.05, t) * (1 - smooth(8.08, 8.48, t))
    for (const part of parts) part(a, f, camera, reduced)
    if (reduced) return
    for (let i = 0; i < a.beats.length; i++) {
      const d = t - a.beats[i]
      if (d < -0.096 || d > 0.53) continue
      const p = a.marks[i][0]
      pipe.focusImpact(p.x - f.ox, 0.3, p.z - f.oz, d, a.forces[i], false)
    }
  }
  evaluateAt.dispose = () => {
    effects.remove(group)
    const assets = new Set()
    group.traverse((o) => {
      if (o.geometry) assets.add(o.geometry)
      if (o.material) assets.add(o.material)
      if (o.isInstancedMesh) o.dispose()
    })
    for (const x of assets) x.dispose()
  }
  return evaluateAt
}
