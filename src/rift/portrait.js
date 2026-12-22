import * as T from 'three'
import { mesh, surface, TAU } from '../mesh'
import { smooth } from '../combat'

// The dimensions here are millimetres in the rest frame of the Meshy armature.
// Recess the old facial shell under the new cheeks. Retain the fringe in front.
export function tailor(model) {
  const skin = model.getObjectByProperty('isSkinnedMesh', true)
  const mat = skin.material,
    base = mat.onBeforeCompile
  mat.customProgramCacheKey = () => 'Ilyra-tailoring'
  mat.onBeforeCompile = (shader) => {
    base(shader)
    shader.vertexShader =
      'varying vec3 bindP;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      bindP=position;`,
      )
    shader.fragmentShader =
      'varying vec3 bindP;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec3 P=1000.*bindP;
    float x=abs(P.x);
    if(x>513.0 && P.y>1480.) discard;
    if(P.y>1610. && P.y<1858.){
      // Detached export sliver, old earrings and face. Hair is a separate dark surface.
      if(P.z>83.&&P.y<1710.&&x<23.)discard;
      if(x>50.&&x<85.&&P.y<1745.&&P.y>1662.&&P.z>8.&&P.z<54.&&diffuseColor.r>.022)discard;
      if(P.y>1687. && P.z>63.-x*.43 && x<82. && (diffuseColor.r>.082 || (x<65. && P.y<1794.&& P.z<108.)))discard;
    }
   `,
      )
  }
}
const { PI, sin, cos, exp, abs } = Math
const profile = [
  // y, half width, sagittal front and temple depth
  [1687, 0.12, 88, 88],
  [1692, 13, 96, 76],
  [1703, 31, 98, 53],
  [1718, 48, 100, 30],
  [1741, 65, 102, 16],
  [1761, 73, 104, 10],
  [1780, 77, 104, 9],
  [1800, 80, 108, 10],
  [1820, 81, 111, 12],
  [1843, 78, 107, 13],
  [1863, 69, 95, 11],
  [1882, 58, 74, 5],
]
function section(y, j) {
  let i = 1
  while (i < profile.length - 1 && y > profile[i][0]) i++
  const l = profile[i - 2] || profile[i - 1],
    a = profile[i - 1],
    b = profile[i],
    r = profile[i + 1] || b
  const d = b[0] - a[0],
    u = (y - a[0]) / d
  return (
    a[j] +
    (b[j] - a[j]) * u * u * (3 - 2 * u) +
    d * u * (1 - u) * (((1 - u) * (b[j] - l[j])) / (b[0] - l[0]) - (u * (r[j] - a[j])) / (r[0] - a[0]))
  )
}
function sculpt(u, v) {
  const y = 1687 + 195 * v,
    a = (u - 0.5) * PI * 1.18,
    x = section(y, 1) * sin(a),
    side = section(y, 3)
  const bell = (x, y) => exp(-x * x - y * y)
  // A shallow anime eye socket and a small defined bridge. Keep the profile round at the jaw.
  const z =
    side +
    (section(y, 2) - side) * (cos(a) + 0.185 * sin(a) ** 2) +
    10 * bell(x / 6.7, (y - 1748) / 6.8) +
    4.2 * bell(x / 7.4, (y - 1760) / 17) +
    2.25 * bell(x / 16, (y - 1724) / 5.5) +
    2.5 * bell(x / 11, (y - 1699) / 6) +
    2.1 * bell((abs(x) - 37) / 21, (y - 1762) / 12) -
    2.1 * bell((abs(x) - 35) / 22, (y - 1786) / 11)
  return [x * 0.001, y * 0.001, z * 0.001]
}
// Ink and rouge are painted once in the sculpt's coordinates. Separate eyelids
// deform over the same UVs at run time, without sliding relative to the cheeks.
function makeup(eyes) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.scale(5.12, 5.12)
  c.translate(100, 0)
  const draw = (d, color) => {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  const glow = (x, y, w, h, color) => {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  const dot = (x, y, w, h, col) => {
    c.fillStyle = col
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, TAU)
    c.fill()
  }
  const linear = (y, Y, ...colors) => {
    const g = c.createLinearGradient(0, y, 0, Y)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  // Y in the drawing increases downwards from 1880. Model centreline is x=0.
  if (!eyes) {
    c.fillStyle = linear(25, 193, '#bc7373', '#ffdfcf', '#ffebda', '#ffe3d7', '#f6b7ac')
    c.fillRect(-100, 0, 200, 200)
    glow(0, 146, 51, 50, '#fff1e0fa')
    glow(0, 76, 40, 50, '#fff4dd9f')
    glow(0, 138, 9, 4, '#ac434992')
    glow(0, 129, 9, 8, '#ef8a808c')
    glow(-1.5, 129, 3, 3, '#fffcddfd')
    draw('M -3 134 Q -1 136.2 2.3 135 L -.8 137 Z', '#b96158')
    glow(0, 157, 23, 7, '#e75b7288')
    draw(
      'M-17 154 Q-12 157 -6 155 Q-3 154 0 155.3 Q3 154 6 155 Q13 157 17 153 Q9 160 0 161 Q-11 159 -17 154',
      linear(154, 161, '#b54258', '#e87279', '#ffb0ab'),
    )
    draw(
      'M-17.2 153.7 Q-11 156.3 -6 155.7 L0 156.2 Q11 156.8 17.6 153 Q14 156 9 156.6 Q-7 159 -17.2 153.7',
      '#661e32',
    )
    glow(-2.1, 159.7, 5.8, 1.16, '#fffadbd8')
    glow(0, 165, 10, 3, '#c8626244')
    dot(49, 117, 1.13, 1.1, '#712836')
    draw('M0 54 Q1 60 4.1 61 Q.9 63 0 68 Q-1 63 -4.1 61 Q-1 60 0 54', '#c44c34')
    dot(0, 61, 1.05, 1.9, '#ffda76')
  }
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    if (!eyes) {
      glow(49, 119, 28, 15, '#f27f86a9')
      glow(39, 115, 23, 9, '#ffbcaaa3')
      glow(51, 114, 6, 1.65, '#fff7dda5')
      glow(38, 97, 31, 18, '#e9877991')
      glow(53, 94, 17, 12, '#bd435b69')
      draw(
        'M12 80 Q33 65 53 71 L67 75 Q50 71 38 73 Q23 76 15 81Z',
        linear(69, 82, '#431e2c', '#251624', '#99404b'),
      )
      draw('M18 99 Q32 115 57 99 Q38 121 18 99', '#291526')
      draw('M47 106 Q54 106 63 99 L56 105 L61 104 L52 108', '#401727')
    } else {
      // Almond, outer vermilion corner and a layered garnet iris with a sunburst.
      const lid = 'M13 103 C22 88 40 84 58.5 92 C55 107 37 119 17 106 Z'
      draw('M12 103 Q30 77 57 89 L70 82 L64 94 Q57 95 55 99Z', '#b72b3c')
      draw(lid, linear(90, 110, '#b38da9', '#ffedeb', '#fff8f5'))
      c.save()
      c.clip(new Path2D(lid))
      dot(34.6, 98.8, 12.62, 14.46, '#35152b')
      dot(
        34.6,
        98.8,
        11.25,
        13.36,
        linear(88, 111, '#170c21', '#631335', '#c42939', '#ff8640', '#ffd575'),
      )
      for (let i = 0; i < 26; i++) {
        const t = (i * TAU) / 26
        c.save()
        c.translate(34.6, 99)
        c.rotate(t)
        draw('M -.31 6 L.37 6.5 L.1 11.3Z', '#fff2a277')
        c.restore()
      }
      glow(34.6, 105, 10, 5, '#ffda8299')
      dot(34.6, 98, 5.38, 8.8, '#210e24')
      draw('M34.6 94.3 L35.6 98 L37.5 99 L35.6 99.5 L34.6 104 L33.9 99.5 L31.5 99 L33.9 98Z', '#ffa35b')
      dot(34.6 - 5.5 * sign, 94.7, 2.85, 2.58, '#fff6ee')
      dot(34.6 - 8.6 * sign, 98.7, 1.1, 1.13, '#fffffb')
      dot(34.6 + 5.4 * sign, 106, 1.7, 1.2, '#fff0ae')
      c.restore()
      draw(
        'M12 104 Q19 89 38 86.5 Q48 85 55 87 Q61 89 68 83 Q66 88 60 91 L66 90 Q63 93 58 94 L63 94 L55 99 L56 93 Q31 84 12 104',
        '#1e1121',
      )
      draw('M46 88 Q55 88 58 81 Q58 86 54 89 M51 89 L63 81 L58 90', '#301221')
      draw('M20 107 Q38 117 55 99 Q52 107 42 110 L47 112 L41 111 Q30 114 20 107', '#5b2131')
      draw('M17 94 Q30 78 53 83 Q34 80 17 94', '#8a383fbe')
      draw('M55 101 L59 106 L54 104 L50 110Z', '#c82c3b')
    }
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function portrait(model, head, ink) {
  tailor(model)
  const face = new T.Group()
  face.name = 'Ilyra · portrait'
  // Author in model space then transfer the complete sculpt to the head bind frame.
  face.applyMatrix4(head.matrixWorld.clone().invert())
  head.add(face)
  const blink = { value: 1 },
    glow = { value: 0 }
  const geo = surface(99, 76, sculpt)
  const mat = new T.ShaderMaterial({
    uniforms: {
      skin: { value: makeup(false) },
      eyes: { value: makeup(true) },
      blink,
      glow,
      rim: ink.rim,
      flash: ink.flash,
    },
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;varying vec3 N;varying vec3 eye;
   void main(){
    st=vec2(.5+position.x*5.,(position.y-1.68)*5.);
    vec4 mv=modelViewMatrix*vec4(position,1.);eye=-mv.xyz;N=normalMatrix*normal;
    gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `varying vec2 st;varying vec3 N;varying vec3 eye;
    uniform sampler2D skin,eyes;
    uniform float blink,glow,rim,flash;
    void main(){
     vec3 n=normalize(N+vec3(1e-5));vec3 v=normalize(eye+vec3(1e-5));
     if(dot(n,v)<0.)n=-n;
     float ndl=dot(n,normalize((viewMatrix*vec4(-.55,.78,.45,0.)).xyz));
     float w=smoothstep(-.21,.11,ndl);
     vec3 base=texture2D(skin,st).rgb;
     float lash=.456+.047*pow(max(.001,(abs(st.x-.5)-.17)*10.),2.);
     vec2 lid=vec2(st.x,lash+(st.y-lash)/max(.038,blink));
     vec4 iris=texture2D(eyes,lid);
     vec3 tint=mix(vec3(.86,.672,.738),vec3(1.02,1.,1.),w);
     base=mix(base*tint,iris.rgb*(1.+glow*.64),iris.a*smoothstep(.09,.31,blink));
     float edge=1.-smoothstep(.0,.29,dot(n,v));
     base=base*(1.-.43*edge)+edge*rim*vec3(.35,.39,.51);
     gl_FragColor=vec4(mix(base,vec3(1.62,1.,.54),flash*.57),1.);
    }`,
  })
  mesh(geo, mat, face)
  const gold = new T.MeshStandardMaterial({
    color: 0xffbf64,
    roughness: 0.24,
    metalness: 0.42,
    emissive: 0x5f2608,
    side: T.DoubleSide,
  })
  const ruby = new T.MeshStandardMaterial({
    color: 0xc81334,
    roughness: 0.24,
    metalness: 0.17,
    emissive: 0x49021a,
    side: T.DoubleSide,
  })
  const drops = []
  for (const s of [-1, 1]) {
    const ear = new T.Group()
    ear.position.set(s * 0.074, 1.748, 0.035)
    face.add(ear)
    drops.push(ear)
    mesh(
      surface(12, 7, (u, v) => {
        const a = TAU * u,
          r = 0.0013 + 0.006 * sin(PI * v)
        return [sin(a) * r, -0.019 * v, cos(a) * r]
      }),
      gold,
      ear,
    )
    mesh(
      surface(32, 7, (u, v) => {
        const r = 0.0013,
          theta = v * TAU
        return [
          sin(TAU * u) * (0.011 + cos(theta) * r),
          -0.042 + cos(TAU * u) * (0.026 + cos(theta) * r),
          sin(theta) * r,
        ]
      }),
      gold,
      ear,
    )
    mesh(
      surface(7, 8, (u, v) => {
        const a = TAU * u,
          r = 0.0061 * sin(PI * v) * (0.51 + v)
        return [sin(a) * r, -0.019 - 0.043 * v, cos(a) * r]
      }),
      ruby,
      ear,
    )
  }
  return (time, power, f) => {
    const due = (time + 1.21) % 4.28
    blink.value = 1 - smooth(0, 0.083, due) * (1 - smooth(0.11, 0.235, due))
    if (f.cast?.id === 'lastBow') {
      const t = f.cast.t
      blink.value =
        1 -
        0.96 * (smooth(0.14, 0.37, t) - smooth(0.72, 0.857, t)) -
        0.98 * (smooth(7.24, 7.44, t) - smooth(8.52, 8.91, t))
    }
    if (f.state === 'won') blink.value *= 1 - smooth(0.51, 1.23, f.result)
    glow.value = power
    for (let j = 0; j < 2; j++) {
      const s = j === 0 ? -1 : 1
      drops[j].rotation.set(
        0.043 * sin(time * 4 + s) + power * 0.23,
        0,
        s * (0.092 + 0.09 * sin(time * 3.38 + s) + power * 0.34),
      )
    }
  }
}
