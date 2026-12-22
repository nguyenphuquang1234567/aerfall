import * as T from 'three'
import { accomplice, paperBird } from './print'
import { byobu } from './byobu'
import { stencilBird } from './pattern'
import { offcuts } from './offcuts'
import { execution, first, second } from './alibi'
import { smooth } from '../combat'

export function inkTheatre(scene, effects, pipe, cloth, light, source) {
  const stage = new T.Group(),
    fx = new T.Group()
  stage.name = 'An Alibi in Ink'
  fx.name = 'An Alibi in Ink · contact'
  const U = {
    nib: { value: new T.Vector3() },
    time: { value: 0 },
    hand: { value: 1 },
    reduced: { value: 0 },
    cloth,
    depthMap: pipe.depth,
    heroView: pipe.heroView,
    size: pipe.size,
  }
  scene.add(stage)
  effects.add(fx)
  const mural = byobu(stage, U, pipe.touch)
  U.picture = { value: mural }
  const stencil = stencilBird(stage, fx, U)
  const scraps = offcuts(fx, U, pipe.touch)
  const shadow = accomplice(stage, source, U)
  const carrier = new T.Group()
  scene.add(carrier)
  const bird = paperBird(carrier)
  const screen = stage.getObjectByName('The witness · plum and gold leaf')
  const update = (f, boss, cam) => {
    const a = f.cast ?? f.lastStroke
    stage.visible = fx.visible = carrier.visible = a?.id === 'alibi' && !cam.reverseAngle
    if (!stage.visible) return
    const t = a.t
    U.time.value = t
    U.hand.value = a.side
    U.reduced.value = +cam.reduced
    screen.visible = t >= 1.24 && t < 12.66
    stage.rotation.y = 0
    stage.updateMatrixWorld(true)
    shadow(f, t)
    stage.rotation.y = fx.rotation.y = a.yaw
    stencil(t)
    bird(boss, t, a.yaw, !a.wounds)
    scraps(t)
    const b = t < 5.71 ? first : t < 8.74 ? second : execution
    const age = t - b
    const kick = Math.exp(-Math.max(0, age) * 6)
    const flare = smooth(-0.12, -0.033, age) * kick
    if (!cam.reduced && flare > 0.006)
      pipe.focusImpact(
        0,
        b === execution ? 3.14 : 0.52,
        0,
        age,
        flare * (b === execution ? 1.3 : 0.69),
        false,
      )
    if (light) {
      const opening = smooth(0.04, 0.46, t) * (1 - smooth(1.28, 1.8, t))
      light.position.copy(boss.palm)
      light.position.y += 0.27
      light.position.z += 0.21
      light.color.setHex(0xff7128)
      light.intensity = (opening * 0.33 + flare * 5.6) * (1 - 0.7 * U.reduced.value)
    }
  }
  update.dispose = () => {
    const shared = source.getObjectByProperty('isSkinnedMesh', true).geometry
    for (const group of [stage, fx, carrier]) {
      group.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose()
        if (o.isInstancedMesh) o.dispose()
        if (o.geometry && o.geometry !== shared) o.geometry.dispose()
        o.material?.dispose()
      })
      group.removeFromParent()
    }
    mural.dispose()
  }
  return update
}
