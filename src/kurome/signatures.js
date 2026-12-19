import { salvo } from './salvo'
import { windows } from './roseWindows'
import * as T from 'three'
import { filigree } from './filigree'
import { lycoris } from './lycoris'

export function signatures(silk, pipe, grain, boss) {
  const root = new T.Group()
  root.name = 'Kurome · signatures'
  silk.add(root)
  const touch = matchMedia('(pointer: coarse)').matches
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
  const panes = { value: Array.from({ length: 3 }, () => new T.Vector4()) }
  const tips = Array.from({ length: 3 }, () => new T.Vector3())
  const shrine = windows(root, u, touch, panes)
  const strikes = salvo(root, u, pen, boss, pipe, tips, panes, touch)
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
    shrine(a)
    strikes(f, reduced)
    pen.finish()
  }
  return { panes, tips, update }
}
