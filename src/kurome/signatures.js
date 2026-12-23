import { mothFX } from './mothFX'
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
  const moth = mothFX(root, u, pen, pipe, boss, touch)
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
    const live = a?.id === 'heir' || !!a?.moth
    if (!live && !root.visible) return
    root.visible = live
    u.clock.value = a?.t ?? 0
    u.quiet.value = +reduced
    pen.begin(camera)
    bloom(f, camera, reduced)
    moth(f, camera, reduced)
    pen.finish()
  }
  return { update }
}
