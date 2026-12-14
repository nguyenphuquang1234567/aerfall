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
  function wash(x, y, w, h, col) {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const g = c.createRadialGradient(0, 0, 0.46, 0, 0, 1)
    g.addColorStop(0, col)
    g.addColorStop(1, '#ffccbd00')
    dot(0, 0, 1, 1, g)
    c.restore()
  }
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    wash(36, 0, 36, 26, '#ffdfcc')
    wash(33, 0, 32, 21, '#ffe0cf')
    wash(42, 16, 22, 9, '#f07f80ab')
    path('M16 -13 Q33 -26 52 -19 Q34 -23 17 -11Z', '#912d49')
    path('M15 -3 Q31 -23 54 -12 Q32 -20 15 -3', '#ac4561')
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
    Object.assign(shader.uniforms, { openEye, lashes, blink, lift })
    shader.vertexShader =
      'varying vec3 restCoord;uniform float lift;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 restCoord=position;
 float hem=smoothstep(.25,.42,length(position.xz))*(1.-smoothstep(1.08,1.28,position.y))*smoothstep(.8,.99,position.y);
 transformed.y+=hem*lift*(.08+.023*sin(9.*atan(position.z,position.x+.00001)));
 `,
      )
    shader.fragmentShader =
      'varying vec3 restCoord;uniform sampler2D openEye,lashes;uniform float blink;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
 #include <map_fragment>
 vec3 p=restCoord*1000.;
 if(abs(p.x)<68.&&abs(p.y-1737.)<39.&&p.z>61.&&p.z<95.){
   vec2 uv=vec2(.5+p.x/160.,.5+(p.y-1737.)/80.);
   vec4 paint=mix(texture2D(openEye,uv),texture2D(lashes,uv),blink);
   float outside=1.-smoothstep(57.,67.,abs(p.x));
   diffuseColor.rgb=mix(diffuseColor.rgb,paint.rgb,paint.a*outside);
 }
 `,
      )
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
