import * as T from 'three'
import { smooth } from '../combat'
import { ribbons, foil } from './wake.js'
import { foldingFan, gate, panels } from './panels.js'
import { cranes } from './cranes.js'

export function kasaneFX(scene, pipe, hero, glow) {
  const root = new T.Group()
  root.name = 'Kasane'
  scene.add(root)
  const pair = hero.twin
  const ink = ribbons(root, pipe, pair),
    leaf = foil(root, pipe, pair),
    fan = foldingFan(root, pipe, pair)
  const blades = gate(root, pipe, pair),
    screen = panels(root, pipe, pair),
    flight = cranes(root, pipe, pair)
  const parts = [ink.brush, leaf.foil, fan.paper, blades.jaws, screen.mural, flight.birds]
  function reset() {
    root.visible = false
    ink.reset()
    for (const p of parts) p.begin()
  }
  reset()
  return {
    reset,
    warm() {
      root.visible = true
      for (const p of parts) p.obj.visible = true
    },
    dispose() {
      for (const p of parts) p.dispose()
      root.removeFromParent()
    },
    update(g, dt) {
      if (!g.twin || g.field?.down) {
        if (root.visible) reset()
        return
      }
      root.visible = true
      const a = g.action,
        id = a?.id,
        t = a?.t || 0,
        ult = id === 'r'
      for (const p of parts) p.begin()
      ink.update(g, dt)
      leaf.update(g)
      if (!a) return
      if (ult || id === 'q') flight.update(g, ult)
      if (ult) screen.update(g, pipe.reduced)
      if (ult || id === 'f') blades.update(g, ult)
      if (id === 'e') fan.update(g)
      if (id !== 'dash') {
        glow.position.lerpVectors(pair.left.heel, pair.right.heel, 0.5)
        glow.color.set(0xffb653)
        glow.intensity =
          2.4 * smooth(0, 0.073, t) * (1 - smooth(g.moves[id].hit.at(-1), g.moves[id].length, t))
      }
    },
  }
}
