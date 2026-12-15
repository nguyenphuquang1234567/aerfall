import { complexion } from '../rift/complexion'
import * as T from 'three'
import { smooth } from '../combat'

// Project painted irises onto the original curved sockets in bind space.
// The vertical span is deliberately small enough to preserve the fringe and curls.
function enamel(closed) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const c = canvas.getContext('2d')
  c.scale(1024 / 160, 512 / 80)
  c.translate(80, 40)
  function path(d, color) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  function dot(x, y, r, h, col) {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x, y, r, h, 0, 0, Math.PI * 2)
    c.fill()
  }
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    path('M16 -13 Q33 -26 52 -19 Q34 -23 17 -11Z', '#912d49')
    path('M19 -3 Q33 -16 51 -12 Q34 -14.4 19 -3', '#ab595b8a')
    const lid = 'M12 6 Q28 -13 56 -7 Q53 9 33 10 Q19 11 12 6'
    if (!closed) {
      path(lid, '#fff8f1')
      c.save()
      c.clip(new Path2D(lid))
      const g = c.createLinearGradient(0, -9, 0, 10)
      ;['#100b36', '#13275a', '#17749d', '#35d7d3', '#bcffe3'].forEach((k, i) => g.addColorStop(i / 4, k))
      dot(33, 0, 12.9, 13, '#1d1236')
      dot(33, 0, 11.5, 12, g)
      dot(33, -1, 5.6, 8, '#0e1134')
      path('M33 -3 L34.4 .4 37 1 34 2 33 6 32 2 29 1 32 .1Z', '#9efbf1')
      dot(33 - s * 5, -3, 2.89, 2.55, '#fff')
      dot(33 - s * 8, 0.1, 1, 1, '#fffcde')
      dot(33 + s * 6, 5, 1.2, 1.2, '#fff9d1')
      c.restore()
      path('M12 7 Q26 -14 52 -10 L61 -15 58 -10 64 -12 58 -6 62 -6 52 1 54 -6 Q32 -12 12 7', '#310f35')
      path('M41 -9 Q47 -10 50 -15 L48 -10 L55 -16 L53 -9', '#4e123c')
      path('M23 9 Q41 12 54 1 Q46 13 23 9', '#43213e')
    } else path('M12 3 Q37 13 55 -2 L63 -4 L56 1 L60 2 Q34 15 12 3', '#47162d')
    path('M49 10L50.5 13L53 14L50 15L49 18L48 15L45 14L48 13Z', '#ffe9a5')
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function eyes(model, ink) {
  const mesh = model.getObjectByProperty('isSkinnedMesh', true),
    mat = mesh.material,
    base = mat.onBeforeCompile
  const openEye = { value: enamel(false) },
    lashes = { value: enamel(true) },
    blink = { value: 0 },
    lift = { value: 0 }
  mat.customProgramCacheKey = () => 'Mirelle-Porcelain'
  mat.onBeforeCompile = (shader) => {
    base(shader)
    shader.uniforms.lift = lift
    shader.vertexShader =
      'uniform float lift;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>

 float hem=smoothstep(.25,.42,length(position.xz))*(1.-smoothstep(1.08,1.28,position.y))*smoothstep(.8,.99,position.y);
 transformed.y+=hem*lift*(.08+.023*sin(9.*atan(position.z,position.x+.00001)));
 `,
      )
    complexion(shader, true, openEye.value, lashes.value, blink)
  }
  return (f, v) => {
    const t = (f.clock + 1.57) % 3.78
    blink.value =
      f.state === 'won'
        ? smooth(0.22, 0.72, f.result)
        : smooth(0.0, 0.076, t) * (1 - smooth(0.098, 0.186, t))
    ink.rim.value = 0.13 + v * 0.36
    lift.value = v
  }
}
