import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { TAU, mesh, surface } from '../mesh.js'
const { sin, cos, PI, pow } = Math

// Turned ceramic, chased brass edges, an open filigree cage and a floating
// seed of light. Each assembly is one draw regardless of the number of ribs.
export function waystone(time) {
  const base = [],
    orb = []
  function lathe(list, rows, cols, hue, shape) {
    const color = new T.Color(hue)
    list.push(
      surface(rows, cols, (u, v, i) => {
        const [r, y, k = 1, angle = v * TAU] = shape(u, v * TAU, i)
        return [sin(angle) * r, y, cos(angle) * r, color.clone().multiplyScalar(k)]
      }),
    )
  }
  const profile = [
    [0.91, -0.34],
    [0.91, 0.012],
    [0.945, 0.042],
    [0.949, 0.078],
    [0.914, 0.118],
    [0.837, 0.14],
    [0.828, 0.205],
    [0.756, 0.273],
    [0.704, 0.315],
    [0.55, 0.34],
    [0.477, 0.412],
    [0.41, 0.55],
    [0.295, 0.58],
    [0.002, 0.625],
  ]
  lathe(base, profile.length - 1, 72, 0x24526a, (u, a, i) => {
    const [r, y] = profile[i]
    return [r * (1 + 0.019 * cos(12 * a)), y, 0.72 + 0.22 * cos(a * 12) + 0.32 * u]
  })
  for (const [r, y, w] of [
    [0.94, 0.079, 0.024],
    [0.835, 0.15, 0.012],
    [0.817, 0.214, 0.018],
    [0.703, 0.314, 0.027],
    [0.485, 0.423, 0.016],
    [0.371, 0.563, 0.023],
  ])
    lathe(base, 8, 96, 0xffc465, (u, a) => [
      r * (1 + 0.019 * cos(12 * a)) + w * cos(u * TAU),
      y + w * sin(u * TAU),
      1 + 0.24 * sin(u * TAU),
    ])
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    for (const side of [-1, 1])
      lathe(base, 17, 6, 0xffd480, (u, q) => {
        const k = sin(PI * u)
        return [
          0.83 + 0.008 * cos(q) + 0.019 * cos(12 * (a + (u * PI) / 6)),
          0.166 + 0.029 * side * k + 0.009 * sin(q),
          1,
          a + (u * PI) / 6,
        ]
      })
    for (let j = 0; j < 2; j++) {
      const odd = i % 2
      lathe(base, 21, 12, j ? 0x177283 : 0xffcd7c, (u, q) => {
        const w = pow(Math.max(0.0001, sin(PI * u)), 0.67)
        return [
          0.46 - 0.084 * sin(4.8 * u) + u * 0.18 + 0.093 * w * cos(q) + j * 0.019,
          0.33 + u * (odd ? 0.44 : 0.74) - 0.046 * j * u,
          0.75 + 0.39 * cos(q) + 0.24 * u,
          a + sin(q) * w * (j ? 0.208 : 0.253),
        ]
      })
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    for (const s of [-1, 1])
      lathe(orb, 30, 7, 0xffd082, (u, q) => {
        const w = sin(u * PI)
        return [
          0.067 + 0.354 * w + 0.021 * cos(q) * w,
          -0.73 + 1.48 * u + 0.018 * sin(q),
          0.9 + 0.27 * cos(q),
          a + s * (0.43 * w + 0.045 * sin(q)) + 0.61 * u,
        ]
      })
    lathe(orb, 25, 8, 0xd98835, (u, q) => [
      0.042 + 0.43 * sin(u * PI) + 0.026 * cos(q),
      -0.77 + u * 1.54 + 0.018 * sin(q),
      0.74 + 0.39 * cos(q),
      a + 0.61 * u + 0.061 * sin(q),
    ])
    for (const s of [-1, 1])
      lathe(orb, 14, 8, 0xffdf97, (u, q) => [
        0.047 + 0.17 * u * u + 0.039 * sin(u * PI) * cos(q),
        s * (0.61 + 0.32 * u),
        0.83 + 0.17 * sin(q),
        a + 0.18 * sin(q) * sin(u * PI),
      ])
  }
  const staticGeo = mergeGeometries(base),
    frameGeo = mergeGeometries(orb)
  const metal = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0xffebca,
    shininess: 58,
  })
  const seed = surface(34, 54, (u, v) => {
    const r = 0.316 * pow(Math.max(0.00001, sin(PI * u)), 0.83) * (0.96 + 0.069 * cos(v * TAU * 6))
    return [r * sin(TAU * v), 1.326 * (u - 0.5), r * cos(TAU * v)]
  })
  const gem = new T.ShaderMaterial({
    uniforms: { t: time },
    vertexShader: `
 varying vec2 st;varying vec3 N;varying vec3 view;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);view=-p.xyz;N=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float t;varying vec2 st;varying vec3 N;varying vec3 view;
 void main(){
  float a=st.y*6.283185,h=st.x;
  float rim=1.-abs(dot(normalize(N+1e-5),normalize(view+1e-5)));
  float curl=sin(6.*a+sin(h*16.-t*1.7)+h*12.+t);
  float lo=abs(h-.5)+.14*abs(sin(3.*a));
  float wire=1.-smoothstep(.004,.012,abs(lo-.195));
  vec3 c=mix(vec3(.003,.045,.17),vec3(.05,1.,.86),.31+.33*curl+.29*rim);
  c+=vec3(.23,1.2,1.35)*(rim*rim+exp(-15.*lo)) + vec3(1.4,.96,.44)*wire;
  gl_FragColor=vec4(c,1.);
 }`,
  })
  return (p) => {
    mesh(staticGeo, metal, p).castShadow = true
    const heart = new T.Group()
    p.add(heart)
    mesh(frameGeo, metal, heart)
    mesh(seed, gem, heart)
    return heart
  }
}
