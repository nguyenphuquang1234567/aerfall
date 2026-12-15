// Run in Chrome. Read the mask before decoration, tone mapping and bloom.
// A top-down orthographic camera gives each pixel a known point on the stage.
import * as T from 'three'
import { warning } from '../../src/rift/hard/ground.js'
import { hardMoves, threat } from '../../src/rift/hard/score.js'
export function probe() {
  const width = 128,
    pixels = new Uint8Array(width * width * 4)
  const renderer = new T.WebGLRenderer(),
    scene = new T.Scene(),
    camera = new T.OrthographicCamera(-14, 14, 14, -14, 0.1, 35)
  const target = new T.WebGLRenderTarget(width, width)
  const mark = warning(scene),
    floor = scene.children[0]
  floor.material.fragmentShader = floor.material.fragmentShader.replace(
    'gl_FragColor=vec4(col,a);',
    'gl_FragColor=vec4(danger,0.,0.,1.);',
  )
  const f = { ox: -1.5, oz: 1.2 }
  camera.position.set(-f.ox, 20, -f.oz)
  camera.rotation.x = -Math.PI / 2
  renderer.setRenderTarget(target)
  let comparisons = 0
  try {
    for (const [id, def] of Object.entries(hardMoves)) {
      const marks = def.beats.map((at, i) => ({ at, x: 1.26, z: -0.67, yaw: 0.543 + 1.39 * i }))
      const a = { id, ...def, marks }
      for (const [i, m] of marks.entries()) {
        for (const chord of id === 'requiem' && i === 2 ? [true, false] : [false]) {
          a.fired = i
          a.t = m.at - 0.35
          a.chord = chord
          mark(f, a)
          renderer.render(scene, camera)
          renderer.readRenderTargetPixels(target, 0, 0, width, width, pixels)
          for (let row = 0; row < width; row++)
            for (let col = 0; col < width; col++) {
              const x = (28 * (col + 0.5)) / width - 14,
                z = 14 - (28 * (row + 0.5)) / width
              if (Math.hypot(x, z) > 13.35) continue
              const d = threat(a, i, x, z)
              if (Math.abs(d) < 0.03) continue
              const red = pixels[(row * width + col) * 4]
              if (red > 127 !== d < 0) throw Error([id, i, x, z, d, red].join(' '))
              comparisons++
            }
        }
      }
    }
  } finally {
    target.dispose()
    floor.geometry.dispose()
    floor.material.dispose()
    renderer.dispose()
  }
  return comparisons
}
