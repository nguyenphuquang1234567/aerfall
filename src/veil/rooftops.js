import * as T from 'three'
import { rng } from '../mesh'
import { smooth } from '../combat'

// The first bolts hit real, out-of-bounds bell towers. These roof heights,
// bearings and contact times are shared with the falling masonry and lances.
export const belfries = [
  [-9.7, -19, 5.2, 7.23],
  [10.8, -18.8, 6, 7.34],
  [-17.4, -10.7, 5.4, 7.69],
  [18.2, -9.8, 4.5, 7.84],
  [-20.1, 2.4, 4.8, 10.19],
  [20.1, 2.8, 4.7, 11.25],
]

export function rooftops(stage, u) {
  const pos = [],
    paint = [],
    features = []
  const rand = rng(524115)
  const wall = [0.073, 0.056, 0.119],
    slate = [0.023, 0.024, 0.069],
    copper = [0.19, 0.076, 0.103]
  let fall = 30
  function quad(a, b, c, d, color, value, glow = 0) {
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p)
      paint.push(color[0] * value, color[1] * value, color[2] * value)
      features.push(fall, glow)
    }
  }
  function tower(x, z, y, w, spire, near = false) {
    const sides = near ? 8 : 4
    const angle = Math.atan2(x, z) + Math.PI / sides
    function edge(low, high, r, R, material, lights = false) {
      for (let i = 0; i < sides; i++) {
        const a = angle + (i * 2 * Math.PI) / sides,
          b = a + (2 * Math.PI) / sides
        const A = [x + r * Math.sin(a), low, z + r * Math.cos(a)],
          B = [x + r * Math.sin(b), low, z + r * Math.cos(b)]
        const C = [x + R * Math.sin(b), high, z + R * Math.cos(b)],
          D = [x + R * Math.sin(a), high, z + R * Math.cos(a)]
        const shade = 0.76 + 0.46 * Math.sin(a) + 0.11 * rand()
        quad(A, B, C, D, material, shade)
        if (!lights || Math.cos((a + b) / 2 - Math.atan2(x, z)) > 0) continue
        const corner = (t, h) => [
          A[0] + (B[0] - A[0]) * t + 0.018 * Math.sin((a + b) / 2),
          h,
          A[2] + (B[2] - A[2]) * t + 0.018 * Math.cos((a + b) / 2),
        ]
        for (let j = 0; j < (near ? 4 : 2); j++) {
          const h = high - 0.47 - j * 1.23
          if (h < low + 0.8) break
          for (const k of [0.26, 0.5, 0.74]) {
            if (rand() < 0.37) continue
            quad(
              corner(k - 0.042, h - 0.5),
              corner(k + 0.042, h - 0.5),
              corner(k + 0.042, h),
              corner(k - 0.042, h),
              copper,
              1,
              0.31 + rand(),
            )
          }
        }
      }
    }
    edge(-18, y, w, w, wall, true)
    edge(y - 0.17, y + 0.13, w * 1.085, w * 1.065, copper)
    edge(y + 0.13, y + 0.13 + spire, w * 1.16, 0.015, slate)
    if (near) {
      edge(y - 3.72, y - 3.48, w * 1.065, w * 1.04, slate)
      edge(y + 0.13 + spire, y + 0.88 + spire, 0.069, 0, copper)
      edge(y + 0.24, y + 0.52, 1.14 * w, 1.05 * w, copper)
    }
  }
  // Break the horizon into districts with low roofs between the spires.
  for (let i = 0; i < 544; i++) {
    const a = i * 2.39996,
      r = 23 + rand() * 56
    const h = (r - 21) * 0.092 + Math.sin(a * 9) * 1.21 + rand() * 4.7 - 7.55
    tower(
      Math.sin(a) * r,
      Math.cos(a) * r,
      h,
      0.66 + rand() * 1.37,
      1.08 + rand() * 2.64 + (i % 11 ? 0 : 4.27),
    )
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.803 + 0.52
    const x = 47 * Math.sin(a),
      z = 47 * Math.cos(a)
    tower(x, z, 5.6, 2.42, 7.28, true)
    for (let j = 0; j < 9; j++)
      tower(
        x + 5 * Math.sin(j * 2.39),
        z + 5 * Math.cos(j * 2.39),
        1.3 + rand() * 4.3,
        0.83 + rand(),
        2.5 + rand() * 4.18,
      )
  }
  for (const [x, z, y, t] of belfries) {
    fall = t
    tower(x, z, y - 1.1, 1.53, 3.44, true)
    for (let i = 0; i < 4; i++)
      tower(x + 1.46 * Math.sin(1.57 * i), z + 1.46 * Math.cos(1.57 * i), y - 1.44, 0.45, 1.82)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('dye', new T.Float32BufferAttribute(paint, 3))
  geo.setAttribute('features', new T.Float32BufferAttribute(features, 2))
  const mat = new T.ShaderMaterial({
    uniforms: { ...u, elapsed: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
    attribute vec3 dye;
    attribute vec2 features;
    uniform float elapsed;
    varying vec3 rgb,world;
    varying float age;
    void main(){
      age=elapsed-features.x;
      vec3 p=position;
      float fall=smoothstep(.01,1.27,age);
      p.xz*=1.+.32*fall*smoothstep(-3.,4.,p.y);
      p.y-=fall*19.;
      rgb=dye+features.y*vec3(1.62,.46,.087)*(.87+.13*sin(7.*elapsed+position.x));
      vec4 at=modelMatrix*vec4(p,1.);
      world=at.xyz;
      gl_Position=projectionMatrix*viewMatrix*at;
    }`,
    fragmentShader: `
    varying vec3 rgb,world;
    varying float age;
    uniform float impact,totality;
    void main(){
      float d=length(world-cameraPosition);
      if(d<11.)discard;
      float haze=smoothstep(24.,97.,d);
      vec3 c=mix(rgb,vec3(.26,.132,.275),haze*.86);
      c+=vec3(.46,.141,.13)*max(0.,.6-smoothstep(-8.,3.,world.y))*(.41+haze);
      c*=1.-.74*totality;
      c+=vec3(.291,.058,.57)*(.34*impact+2.3*exp(-abs(age)*8.));
      gl_FragColor=vec4(c,1.);
    }`,
  })
  const city = new T.Mesh(geo, mat)
  city.name = 'Dark Flame · rooftops'
  city.visible = false
  stage.add(city)
  return (a) => {
    city.visible = a?.id === 'dirge'
    if (!city.visible) return
    city.rotation.y = a.yaw
    mat.uniforms.elapsed.value = a.t
    city.position.y = -23 * (1 - smooth(0.36, 1.74, a.t) + smooth(16.83, 18.38, a.t))
  }
}
