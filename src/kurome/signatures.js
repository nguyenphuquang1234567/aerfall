import { salvo } from './salvo'
import { puppetHands } from './puppetHands'
import * as T from 'three'
import { filigree } from './filigree'
import { lycoris } from './lycoris'

export function signatures(silk, pipe, grain, boss) {
  const root = new T.Group()
  root.name = 'Kurome · signatures'
  silk.add(root)
  const touch = pipe.touch
  const u = {
    depthMap: pipe.depth,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: grain },
    clock: { value: 0 },
    quiet: { value: 0 },
  }
  const pen = filigree(root, u, touch)
  const bloom = lycoris(root, u, pen, pipe, boss, touch)
  const knots = Array.from({ length: 3 }, () => [new T.Vector3(), new T.Vector3(), new T.Vector3()])
  const tips = Array.from({ length: 3 }, () => new T.Vector3())
  const hands = puppetHands(root, u, pen, knots, touch)
  const strikes = salvo(root, u, pen, boss, pipe, tips, touch)
  function dispose() {
    silk.removeEventListener('removed', dispose)
    root.removeFromParent()
    for (const mesh of root.children) {
      if (mesh.isInstancedMesh) mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  silk.addEventListener('removed', dispose)
  function update(f, camera, reduced) {
    const a = f.cast
    const live = a?.id === 'heir' || a?.id === 'retainers'
    if (!live && !root.visible) return
    root.visible = live
    u.clock.value = a?.t ?? 0
    u.quiet.value = +reduced
    pen.begin(camera)
    bloom(f, camera, reduced)
    hands(a, reduced)
    strikes(f, reduced)
    pen.finish()
  }
  return { knots, tips, update }
}
