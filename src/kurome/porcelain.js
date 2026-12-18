// Utensils of the Velvet Wake. Everything in this file is modelled once.
// The same ceramic joints are used at human scale and in the puppet gallery.
import * as T from 'three'
import { surface, TAU, V } from '../mesh'
import { builder } from './harbour'
const { sin, cos, PI, abs, pow } = Math
const coal = 0x19121e,
  ink = 0x31172b,
  wine = 0x75132a,
  ruby = 0xc92740,
  gold = 0xe4a453,
  shade = 0x975235,
  cream = 0xffe2be,
  ivory = 0xfff0dc,
  rose = 0xff7e78,
  smoke = 0x73485f,
  pearl = new T.Color(2.44, 1.36, 0.66),
  fire = new T.Color(3.42, 0.12, 0.08)
export function atelier() {
  const b = builder()
  function egg(x, y, z, a, h, d, c, rz = 0, rx = 0, ry = 0) {
    const g = new T.SphereGeometry(1, 12, 8)
    g.scale(a, h, d)
    b.shape(g, c, x, y, z, rx, ry, rz)
  }
  function stem(path, r, col, tip = 0.02, n = 10, strands = 6) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new V(...p)))
    const g = new T.TubeGeometry(curve, n, r, strands, false)
    const pos = g.attributes.position
    for (let i = 0; i <= n; i++) {
      const point = curve.getPointAt(i / n)
      for (let j = 0; j <= strands; j++) {
        const k = i * (strands + 1) + j,
          q = new V().fromBufferAttribute(pos, k).lerp(point, (1 - tip) * (i / n) ** 1.6)
        pos.setXYZ(k, q.x, q.y, q.z)
      }
    }
    b.shape(g, col)
  }
  function gem(x, y, z, r, h, col) {
    b.shape(new T.OctahedronGeometry(1).scale(r, h, r), col, x, y, z)
  }
  function fan(x, y, z, r, c, twist = 0) {
    b.shape(
      surface(7, 32, (u, v) => {
        const a = v * TAU + u * twist,
          k = r * (0.11 + 0.88 * u) * (0.9 + 0.12 * cos(6 * a))
        return [k * cos(a), k * sin(a), r * (0.25 * sin(u * PI) + 0.2 * sin(a * 6) * u)]
      }),
      c,
      x,
      y,
      z,
    )
  }
  return { ...b, egg, stem, gem, fan }
}
function flower(b, x, y, z, r) {
  for (let i = 0; i < 3; i++)
    b.fan(x, y, z + i * r * 0.21, r * (1 - i * 0.24), [wine, ruby, rose][i], 1.34 - i * 0.49)
  b.gem(x, y, z + 0.68 * r, r * 0.17, r * 0.24, pearl)
}
export function porcelain(pipe, jewel = false) {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  m.customProgramCacheKey = () => (jewel ? 'jewel' : pipe ? 'doll' : 'gallery')
  m.onBeforeCompile = (s) => {
    if (pipe) {
      s.uniforms.heroView = pipe.heroView
      s.fragmentShader =
        'uniform vec3 heroView;\n' +
        s.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
      #include <clipping_planes_fragment>
      vec2 offset=vViewPosition.xy*heroView.z/max(.001,vViewPosition.z)-heroView.xy;
      float cut=smoothstep(.67,1.49,length(offset*vec2(1.,.67)));
      float keep=max(cut,smoothstep(-.2,.72,vViewPosition.z+heroView.z));
      keep*=smoothstep(1.21,3.65,vViewPosition.z);
      if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>keep)discard;
    `,
        )
    }
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     float facing=abs(dot(normal,normalize(vViewPosition+vec3(.00001))));
     float glaze=pow(max(.0001,1.-facing),3.6);
     vec3 hot=max(diffuseColor.rgb-1.,0.);
     vec3 pigment=mix(diffuseColor.rgb,outgoingLight,.62);
     outgoingLight=min(vec3(4.),pigment*(.68+.32*smoothstep(.19,.8,facing))+glaze*vec3(.144,.064,.087)+hot*.74);
     vec3 edgeLight=vec3(1.06,.61,.25)*pow(max(.0001,dot(normal,normalize(vec3(-.44,.74,-.44)))),2.);
     outgoingLight+=edgeLight*(.19+glaze*.51)+diffuseColor.rgb*.095;
     vec3 tint=diffuseColor.rgb;
     float hem=pow(max(.001,1.-facing),2.);
     outgoingLight+=vec3(.45,.11,.063)*(hem*.27+smoothstep(.87,1.,tint.r)*.13);
     #include <opaque_fragment>
   `,
    )
    if (jewel) {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        // Each facet reflects the same two tall apertures in the countess' box.
        vec3 ray=reflect(-normalize(vViewPosition+vec3(1.e-5)),normal);
        float aperture=pow(max(.0001,1.-abs(ray.x-.48*ray.y+.23)*1.24),12.);
        float glint=pow(max(.0001,dot(ray,normalize(vec3(.68,.48,.58)))),18.);
        float red=1.-smoothstep(.036,.14,tint.g);
        vec3 jewel=outgoingLight*(.25+.71*pow(max(.0001,ray.y*.5+.5),1.51))
          + vec3(1.,.022,.058)*(.18+.37*glint)+vec3(1.34,.65,.46)*(aperture*.83+glint*.88);
        outgoingLight=mix(outgoingLight,jewel,red)+.37*totalEmissiveRadiance;
        #include <opaque_fragment>
      `,
      )
    }
  }
  return m
}
// A porcelain death mask. The eyelids and lips follow the cheek loft,
// so the face reads from below as well as from the high combat angle.
export function mask(grand = false) {
  const b = atelier(),
    hair = 0x171024,
    sil = 0x433049
  const skin = 0xffe2d4
  function face(y, a) {
    const u = (y + 0.327) / 0.64
    const w =
      0.246 * Math.sqrt(Math.max(0.0001, 1 - (2 * u - 1) ** 2)) * (0.79 + 0.23 * Math.min(1, 2.5 * u))
    const x = w * sin(a),
      z = 0.053 + w * cos(a) * 0.99 + 0.069 * (1 - u) ** 3
    const nose = Math.exp(-x * x * 1060 - (y + 0.085) ** 2 * 184)
    return [x, y, z + 0.037 * nose * Math.max(0, cos(a))]
  }
  b.shape(
    surface(28, 40, (u, v) => face(0.312 - 0.637 * u, (v - 0.5) * TAU)),
    skin,
  )
  b.egg(0, 0.065, -0.09, 0.285, 0.309, 0.287, hair)
  const on = (x, y, d = 0.009) => {
    const w = face(y, PI / 2)[0]
    const p = face(y, Math.asin(Math.max(-0.999, Math.min(0.999, x / w))))
    p[2] += d
    return p
  }
  for (const s of [-1, 1]) {
    // The sharpened lash line, a second crease and one garnet tear.
    b.shape(
      surface(12, 2, (u, v) =>
        on(
          s * (0.041 + 0.161 * u),
          -0.021 - 0.027 * sin(PI * u) + 0.032 * u ** 4 + (0.006 + 0.016 * sin(PI * u)) * (v - 0.5),
          0.011,
        ),
      ),
      hair,
    )
    for (let j = 0; j < 3; j++) {
      const q = 0.136 + 0.016 * j
      b.stem(
        [
          on(s * q, -0.047 + 0.008 * j),
          on(s * (q + 0.019), -0.054 + 0.013 * j),
          on(s * (q + 0.029), -0.048 + 0.016 * j),
        ],
        0.005,
        hair,
        0.01,
        5,
      )
    }
    b.stem([on(0.044 * s, 0.052), on(0.113 * s, 0.078), on(0.185 * s, 0.061)], 0.008, sil, 0.12)
    b.stem([on(0.112 * s, -0.05), on(0.11 * s, -0.102), on(0.109 * s, -0.139)], 0.004, wine, 0.34)
    const drop = on(0.109 * s, -0.143, 0.015)
    b.gem(...drop, 0.009, 0.023, fire)
    b.stem([on(0, -0.177), on(0.022 * s, -0.179), on(0.058 * s, -0.164)], 0.006, wine, 0.16)
    // Long lacquered locks with a curved, tapered cross section.
    for (let j = 0; j < 7; j++) {
      const a0 = 0.91 + j * 0.37
      b.shape(
        surface(20, 7, (u, v) => {
          const a = a0 + (v - 0.5) * 0.56 + 0.24 * sin(PI * u) + 0.14 * u
          const r =
            0.13 + 0.166 * sin(Math.min(1, u * 3.2) * 1.57) + 0.036 * cos(v * 6.28) + u * u * 0.136
          const k = 1 - u ** 5
          return [
            s * (r * sin(a) * k + u ** 5 * (0.285 + 0.046 * j) + 0.065 * sin(8 * u) * u),
            0.34 - u * (0.84 + 0.086 * j) + 0.085 * sin(4 * u),
            r * cos(a) - 0.04 - 0.27 * u * u + 0.055 * sin(v * PI),
          ]
        }),
        j % 3 ? hair : 0x281a32,
      )
    }
    for (let j = 0; j < 4; j++) {
      // Brow-length swept bangs, drawn as curved pointed leaves.
      b.shape(
        surface(16, 6, (u, v) => {
          const w = (v - 0.5) * 0.132 * (1 - u * u)
          const x = 0.016 + j * 0.046 + u * 0.112 - 0.032 * cos(PI * u) + w
          return [
            s * x,
            0.344 - 0.033 * j - (0.22 + 0.03 * j) * u + 0.043 * sin(PI * u),
            0.15 + 0.168 * sin(u * 1.97) - 0.72 * x * x + 0.018 * sin(PI * v),
          ]
        }),
        j === 2 ? 0x352238 : hair,
      )
    }
    b.egg(s * 0.251, -0.042, 0.037, 0.038, 0.077, 0.042, skin)
    b.stem(
      [
        [s * 0.272, -0.075, 0.085],
        [s * 0.29, -0.203, 0.147],
        [s * 0.296, -0.325, 0.164],
      ],
      0.007,
      gold,
      0.65,
    )
    b.gem(s * 0.296, -0.326, 0.164, 0.027, 0.076, pearl)
    for (let j = 0; j < 3; j++) {
      const x = 0.248 + j * 0.054
      b.stem(
        [
          [0.091 * s, 0.21, 0.233],
          [s * x, 0.226, 0.101],
          [s * (x + 0.08), 0.366 + 0.069 * j, -0.083],
        ],
        0.022,
        j % 2 ? shade : gold,
        0.05,
      )
    }
  }
  b.gem(0, 0.099, 0.31, 0.018, 0.054, ruby)
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.36
    const x = sin(a),
      z = cos(a)
    b.stem(
      [
        [0.018 * Math.sign(j), 0.137, 0.306],
        [x * 0.258, 0.24, z * 0.262],
        [x * 0.41, 0.32 + 0.143 * cos(a * 3), z * 0.272],
      ],
      0.012,
      gold,
      0.13,
    )
    b.gem(x * 0.34, 0.294 + 0.067 * cos(a * 3), 0.272 * z, 0.014, 0.039, pearl)
  }
  flower(b, -0.237, 0.157, 0.197, 0.106)
  flower(b, -0.308, 0.101, 0.112, 0.072)
  // Transparent gaps between the fan ribs are real negative space.
  if (grand) {
    for (let j = -12; j <= 12; j++) {
      const a = j * 0.14,
        h = (j % 2 ? 0.781 : 0.91) + 0.08 * cos(a * 6)
      b.stem(
        [
          [0.33 * sin(a), 0.31 * cos(a), -0.33],
          [0.55 * sin(a), 0.54 * cos(a), -0.39],
          [h * sin(a), h * cos(a), -0.41],
        ],
        j % 2 ? 0.011 : 0.023,
        j % 2 ? pearl : gold,
        0.04,
        12,
      )
      if (!(j % 2)) {
        b.gem(0.628 * sin(a), 0.628 * cos(a), -0.39, 0.017, 0.048, pearl)
        const path = []
        for (let k = 0; k <= 10; k++) {
          const ang = a + (k - 5) * 0.028,
            r = 0.62 - 0.108 * sin((k * PI) / 10)
          path.push([r * sin(ang), r * cos(ang), -0.41])
        }
        b.stem(path, 0.007, gold, 1)
      }
    }
  }
  b.shape(
    surface(18, 48, (u, v) => {
      const a = (v - 0.5) * 4.1,
        r = 0.31 + 0.086 * sin(u * PI) + u * u * (grand ? 0.73 : 0.48) + 0.039 * sin(17 * a)
      return [
        r * sin(a),
        0.24 - (grand ? 2.14 : 1.45) * u + 0.097 * sin(a * 7) * u,
        -0.133 - r * cos(a) - 0.42 * u,
      ]
    }),
    0x24182d,
  )
  return b.finish()
}
export function gown(white = false, grand = false) {
  const b = atelier(),
    cloth = white ? 0xffeed4 : 0x1c1026,
    satin = white ? 0xbcdce3 : 0x64132e
  b.post(0, 1.839, 0, 0.09, 0.26, cream, 0.8)
  b.post(0, 1.79, 0, 0.105, 0.07, ink, 0.97)
  b.post(0, 1.79, 0, 0.109, 0.014, gold)
  b.shape(
    surface(18, 30, (u, v) => {
      const w = 0.14 + 0.121 * Math.abs(2 * u - 1) ** 1.52 + 0.075 * Math.exp(-((u - 0.836) ** 2) * 90)
      return [sin(TAU * v) * w, 1.024 + 0.693 * u, cos(TAU * v) * w * 0.739]
    }),
    cloth,
  )
  for (let j = 0; j < 2; j++) {
    const hem = (u, v) => {
      const a = v * TAU + 0.193 * u
      const scallop = 0.059 * cos(a * 8) + 0.027 * cos(a * 16)
      const flare = 0.25 + 0.49 * u ** 1.45 + 0.046 * cos(a * 16) * u
      const r = flare * (1 - 0.107 * j)
      return [
        r * sin(a),
        1.149 - u * (0.669 + 0.212 * j) + u * (scallop + 0.171 * cos(a)) - 0.074 * u * u,
        r * cos(a) * 0.82 - 0.249 * u,
      ]
    }
    b.shape(surface(10, 96, hem), j ? satin : cloth)
    const trim = []
    for (let i = 0; i <= 96; i++) trim.push(hem(1, i / 96))
    b.stem(trim, j ? 0.012 : 0.016, white ? pearl : gold, 1, 126, 4)
  }
  for (const s of [-1, 1]) {
    b.egg(0.285 * s, 1.632, 0, 0.133, 0.104, 0.153, satin)
    b.egg(0.388 * s, 1.579, 0, 0.095, 0.073, 0.117, shade)
    for (let j = 0; j < 3; j++) {
      b.stem(
        [
          [0.008, 1.56 - j * 0.103, 0.231 - j * 0.023],
          [0.184 * s, 1.62 - j * 0.054, 0.172],
          [0.381 * s, 1.609 + j * 0.053, 0.063],
        ],
        0.009,
        j === 0 ? pearl : gold,
        0.5,
      )
    }
    b.stem(
      [
        [0.087 * s, 1.691, 0.197],
        [0.177 * s, 1.33, 0.075],
        [0.432 * s, 0.719, 0.426],
        [0.721 * s, 0.377, 0.029],
      ],
      0.038,
      satin,
      0.13,
    )
    b.stem(
      [
        [0.043 * s, 1.119, 0.199],
        [0.168 * s, 0.796, 0.341],
        [0.41 * s, 0.566, 0.454],
      ],
      0.013,
      gold,
      0.58,
    )
    b.stem(
      [
        [0.12 * s, 0.59, 0],
        [0.115 * s, 0.253, 0.067],
        [0.084 * s, 0.021, 0.114],
        [0.093 * s, -0.16, 0.192],
      ],
      0.069,
      cloth,
      0.33,
    )
    b.gem(0.091 * s, -0.157, 0.192, 0.032, 0.089, gold)
    if (grand)
      for (let j = 0; j < 5; j++)
        b.stem(
          [
            [s * 0.17, 1.44, 0.13],
            [s * 0.54, 1.6 - j * 0.04, -0.11],
            [s * (0.78 + j * 0.131), 1.98 - j * 0.047, -0.34],
          ],
          0.074,
          j % 2 ? satin : cloth,
        )
  }
  if (white) {
    b.shape(
      surface(19, 46, (u, v) => {
        const a = TAU * (v - 0.5) * 0.45
        const w = 0.34 + 0.52 * u + 0.047 * cos(14 * a) * u
        return [w * sin(a), 2.46 - 1.95 * u + 0.127 * cos(6 * a) * u * u, -w * cos(a) - 0.16 * u + 0.022]
      }),
      0xe0eafd,
    )
    for (let i = -3; i <= 3; i++)
      b.gem(0.078 * i, 2.48 - 0.012 * i * i, 0.017, 0.044, 0.221 - 0.015 * abs(i), pearl)
  }
  flower(b, 0, 1.54, 0.259, 0.108)
  b.gem(0, 1.36, 0.186, 0.041, 0.113, white ? pearl : fire)
  return b.finish()
}
export function arm() {
  const b = atelier()
  b.egg(0.0, 0, 0, 0.098, 0.098, 0.098, gold)
  b.stem(
    [
      [0, 0, 0],
      [0.31, -0.07, 0.025],
      [0.55, 0.04, 0.09],
    ],
    0.067,
    cream,
    0.64,
  )
  b.egg(0.31, -0.07, 0.025, 0.068, 0.068, 0.068, shade)
  b.egg(0.57, 0.06, 0.11, 0.104, 0.043, 0.067, ivory)
  for (let i = 0; i < 4; i++)
    b.stem(
      [
        [0.615, 0.07, 0.05 + 0.031 * i],
        [0.716, 0.06, 0.05 + 0.036 * i],
        [0.787 - 0.014 * i, 0.019, 0.05 + 0.033 * i],
      ],
      0.017,
      ivory,
      0.55,
      5,
    )
  return b.finish()
}
// The three poses have identical topology. The dorsal rosette faces
// +Z. The fingers have to close behind the knuckles, towards -Z.
// thumb and index live on the guard side of the sword.
function linkPose(points, nail, radius) {
  const b = atelier()
  for (let i = 0; i < 3; i++) {
    const [x, y, z] = points[i],
      next = points[i + 1]
    const w = radius * (1 - 0.065 * i)
    b.egg(x, y, z, w, w, w, shade)
    b.stem(
      [points[i], [(x + next[0]) * 0.5, (y + next[1]) * 0.5, (z + next[2]) * 0.5], next],
      w * 0.965,
      ivory,
      0.86,
      8,
      12,
    )
    b.egg(
      (x + next[0]) * 0.5,
      (y + next[1]) * 0.5,
      (z + next[2]) * 0.5,
      w * 0.97,
      w * 0.93,
      w * 0.97,
      cream,
    )
  }
  b.stem([points[3], ...nail], radius * 0.76, wine, 0.07, 10, 10)
  return b.finish()
}
function poses(geo, targets) {
  for (const k of ['position', 'normal']) geo.morphAttributes[k] = targets.map((g) => g.attributes[k])
  return geo
}
export function finger() {
  const open = linkPose(
    [
      [0, 0, 0],
      [0, -0.31, 0.045],
      [0, -0.62, 0.18],
      [0, -0.89, 0.39],
    ],
    [
      [0, -0.97, 0.5],
      [0, -0.99, 0.742],
    ],
    0.102,
  )
  // Centre of tsuka in hand space is (0,-.17,-.225), radius .105.
  const wrap = linkPose(
    [
      [0, 0, 0],
      [0, -0.305, -0.031],
      [0, -0.395, -0.3],
      [0, -0.18, -0.445],
    ],
    [
      [0, -0.113, -0.447],
      [0, -0.039, -0.394],
    ],
    0.098,
  )
  const oppose = linkPose(
    [
      [0, 0, 0],
      [-0.057, -0.146, -0.223],
      [0.028, -0.284, -0.45],
      [0.247, -0.349, -0.486],
    ],
    [
      [0.34, -0.384, -0.5],
      [0.45, -0.398, -0.447],
    ],
    0.113,
  )
  // The fingertips must go *around* the grip. Interpolating straight from
  // open to shut sends the distal phalanges straight through the handle.
  const cradle = linkPose(
    [
      [0, 0, 0],
      [0, -0.313, -0.005],
      [0, -0.563, -0.153],
      [0, -0.678, -0.404],
    ],
    [
      [0, -0.694, -0.53],
      [0, -0.61, -0.641],
    ],
    0.1,
  )
  const reach = linkPose(
    [
      [0, 0, 0],
      [-0.092, 0.039, -0.212],
      [-0.128, -0.037, -0.469],
      [0.054, -0.154, -0.605],
    ],
    [
      [0.165, -0.235, -0.68],
      [0.247, -0.31, -0.689],
    ],
    0.111,
  )
  return poses(open, [wrap, oppose, cradle, reach])
}
export function palm() {
  const b = atelier()
  b.egg(0, 0.335, 0, 0.548, 0.582, 0.232, cream)
  for (let i = -2; i <= 2; i++) {
    b.stem(
      [
        [0.23 * i, 0.047, 0.175],
        [0.18 * i, 0.49, 0.234],
        [0.09 * i, 0.84, 0.13],
      ],
      0.024,
      gold,
    )
  }
  b.post(0, 0.96, 0, 0.343, 0.29, ink, 1.26)
  b.post(0, 0.836, 0, 0.377, 0.059, gold)
  b.post(0, 1.108, 0, 0.46, 0.055, gold)
  b.shape(
    surface(18, 56, (u, v) => {
      const r = 0.423 + u * u * 0.49 + 0.046 * sin(12 * TAU * v) * u
      return [r * cos(v * TAU), 1.08 + u * (1.78 + 0.19 * cos(v * TAU * 6)), r * sin(v * TAU)]
    }),
    0x211326,
  )
  for (let j = 0; j < 12; j++) {
    const v = (j * TAU) / 12
    b.stem(
      [
        [0.462 * cos(v), 1.08, 0.462 * sin(v)],
        [0.586 * cos(v), 1.98, 0.586 * sin(v)],
        [0.983 * cos(v), 2.88 + 0.19 * cos(6 * v), 0.983 * sin(v)],
      ],
      0.015,
      j % 2 ? shade : gold,
      0.13,
    )
  }
  flower(b, 0, 0.415, 0.261, 0.131)
  const open = b.finish(),
    grip = open.clone()
  const pos = grip.attributes.position
  // The forearm trails the pommel, while the knuckles remain on the hilt.
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i) - 0.39,
      z = pos.getZ(i)
    if (y <= 0) continue
    const angle = -0.57 * Math.min(1, y / 0.56)
    pos.setXYZ(i, x * cos(angle) - y * sin(angle), 0.39 + x * sin(angle) + y * cos(angle), z - 0.19 * y)
  }
  grip.computeVertexNormals()
  return poses(open, [grip])
}
export function pin() {
  const b = atelier()
  // A hollow eye, chased hilt and a tapered double edged steel shaft.
  b.shape(
    surface(26, 8, (u, v) => {
      const r = (0.112 + 0.23 * (1 - u) ** 6) * (1 - u ** 4)
      return [r * sin(TAU * v), 0.21 + u * 3.09, 0.61 * r * cos(TAU * v)]
    }),
    ivory,
  )
  b.post(0, 1.16, 0, 0.046, 2.27, pearl, 0.74)
  for (const s of [-1, 1]) {
    b.stem(
      [
        [0, -0.91, 0],
        [s * 0.42, -0.45, 0],
        [s * 0.297, 0.024, 0],
        [0, 0.36, 0],
      ],
      0.11,
      gold,
      0.48,
      16,
    )
    b.stem(
      [
        [0, -0.76, 0],
        [s * 0.294, -0.42, 0],
        [0, 0.26, 0],
        [s * 0.28, 0.54, 0],
        [0, 2.16, 0],
      ],
      0.05,
      wine,
      0.18,
      21,
    )
    b.stem(
      [
        [0, 0.12, 0],
        [s * 0.77, 0.42, 0],
        [s * 0.92, 0.23, 0],
        [s * 0.79, -0.09, 0],
      ],
      0.09,
      gold,
      0.12,
      16,
    )
  }
  b.gem(0, -0.911, 0, 0.147, 0.421, fire)
  b.gem(0, 0.24, 0.22, 0.21, 0.38, ruby)
  return b.finish()
}
export function shears(s) {
  const b = atelier()
  b.shape(
    surface(28, 8, (u, v) => {
      const a = TAU * v,
        r = (1 - u ** 6) * (0.25 + 0.32 * sin(PI * u))
      return [cos(a) * r + s * 0.61 * u * (1 - u), 0.12 * sin(a), u * 15.3]
    }),
    ink,
  )
  for (const k of [-1, 1]) {
    b.stem(
      [
        [0, 0.04, 0],
        [k * 0.41 + s * 0.12, 0.08, 3.7],
        [k * 0.56 + s * 0.13, 0.06, 10.4],
        [0, 0.04, 15.39],
      ],
      0.068,
      k === s ? gold : pearl,
      0.05,
      23,
    )
  }
  for (let i = 0; i < 2; i++) {
    const ribbon = []
    for (let j = 0; j <= 24; j++)
      ribbon.push([s * (1.18 + 1.03 * cos((j * TAU) / 24)), 0, -2.31 + sin((j * TAU) / 24) * 1.89])
    b.stem(ribbon, i ? 0.078 : 0.144, i ? ruby : gold, 1, 42)
  }
  b.stem(
    [
      [0, 0, 2],
      [0.04 * s, 0, 0],
      [0.54 * s, 0, -0.79],
    ],
    0.148,
    gold,
    0.88,
  )
  b.post(0, 0.086, 0, 0.562, 0.274, shade, 0.87, 20)
  b.post(0, 0.216, 0, 0.518, 0.083, gold, 0.842, 20)
  b.gem(0, 0.284, 0, 0.331, 0.201, fire)
  b.shape(
    surface(32, 4, (u, v) => {
      const w = (1 - u ** 6) * (0.25 + 0.32 * sin(PI * u))
      return [s * (0.61 * u * (1 - u) - w * (0.34 + 0.68 * v)), 0.136 - 0.096 * v * v, 15.3 * u]
    }),
    pearl,
  )
  for (let j = 0; j < 6; j++) {
    let z = 0.92 + j * 1.83
    b.stem(
      [
        [0.09 * s, 0.127, z],
        [0.397 * s, 0.127, z + 0.48],
        [0.44 * s, 0.121, z + 0.89],
        [0.134 * s, 0.119, z + 1.41],
      ],
      0.025,
      gold,
      0.15,
    )
  }
  b.stem(
    [
      [s * 0.33, 0, -0.37],
      [s * 1.97, 0, -0.75],
      [s * 2.74, 0, -1.76],
      [s * 2.56, 0, -3.21],
      [s * 1.12, 0, -4.73],
    ],
    0.123,
    shade,
    0.01,
    28,
  )
  b.gem(s * 1.13, 0, -4.23, 0.259, 0.166, ruby)
  for (let j = 0; j < 8; j++) b.gem(0.094 * s, 0.124, 1.09 + j * 1.44, 0.112, 0.093, j % 2 ? pearl : ruby)
  return b.finish()
}
export function coffin(white) {
  const b = atelier()
  const contour = [
    [-0.73, -1.65],
    [0.73, -1.65],
    [1.1, 0.55],
    [0.74, 1.65],
    [-0.74, 1.65],
    [-1.1, 0.55],
    [-0.73, -1.65],
  ]
  for (let i = 0; i < 3; i++) {
    const k = 1 - i * 0.096
    const outline = new T.Shape(contour.map((p) => new T.Vector2(p[0] * k, p[1] * k)))
    const g = new T.ExtrudeGeometry(outline, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelThickness: 0.04,
      bevelSize: 0.045,
    })
    g.rotateX(-PI / 2)
    b.shape(g, [coal, gold, white ? ivory : ink][i], 0, i * 0.134, 0)
  }
  // Recessed lock plate and red cabochons at the ends of the crosspieces.
  const rim = white ? shade : gold,
    inset = white ? 0x78bcbc : 0x981436
  for (const s of [-1, 1]) {
    b.stem(
      [
        [0, 0.474, 1.29],
        [s * 0.51, 0.465, 0.62],
        [s * 0.706, 0.464, -0.57],
        [s * 0.02, 0.442, -1.32],
      ],
      0.043,
      rim,
      0.59,
      23,
    )
    for (const z of [-0.71, 0.71]) {
      b.stem(
        [
          [0, 0.451, z],
          [s * 0.368, 0.481, z],
          [s * 0.572, 0.449, z * 0.781],
        ],
        0.061,
        rim,
        0.36,
        12,
      )
      b.egg(s * 0.395, 0.514, z, 0.064, 0.061, 0.066, white ? inset : fire)
    }
    for (const z of [-1.12, 0.78]) {
      const x = s * (z > 0 ? 0.83 : 1.013)
      b.stem(
        [
          [x, 0.172, z - 0.22],
          [x * 1.166, 0.172, z - 0.136],
          [x * 1.166, 0.172, z + 0.136],
          [x, 0.172, z + 0.22],
        ],
        0.044,
        gold,
        1,
      )
    }
  }
  b.post(0, 0.481, 0, 0.429, 0.082, rim, 1.0, 8)
  b.post(0, 0.536, 0, 0.361, 0.047, inset, 1.0, 8)
  b.egg(0, 0.574, -0.076, 0.119, 0.03, 0.118, coal)
  b.bar(0, 0.568, 0.091, 0.12, 0.032, 0.284, coal)
  return b.finish()
}
// Pendant and alternating swan-neck candle arms. Local y=0 is the lowest
// crystal. One shared pivot keeps the links seated when the shade opens.
export function canopyRib(i) {
  const b = atelier(),
    R = i ? 3.94 : 2.61,
    H = i ? 1.72 : 2.88
  const path = [
    [0, 1.54, 0.16],
    [0, 1.76, 0.52],
    [0, H - 0.68, R * 0.58],
    [0, H - 0.64, R * 0.91],
    [0, H, R],
  ]
  b.stem(path, 0.112, shade, 0.74, 26)
  b.stem(
    path.map(([x, y, z]) => [x, y + 0.079, z]),
    0.045,
    gold,
    0.95,
    24,
  )
  b.stem(
    [
      [0, H - 0.683, R * 0.66],
      [0, H - 0.12, R * 0.84],
      [0, H + 0.024, R * 0.742],
      [0, H - 0.261, R * 0.718],
    ],
    0.053,
    gold,
    0.27,
    19,
  )
  b.stem(
    [
      [0, 3.84, 0.06],
      [0, 2.52, 0.62],
      [0, H - 0.665, R * 0.58],
    ],
    0.029,
    gold,
    0.94,
    14,
  )
  b.post(0, H, R, 0.135, 0.241, shade, 2.33, 12)
  b.post(0, H + 0.121, R, 0.33, 0.05, gold, 1, 12)
  b.post(0, H + 0.43, R, 0.111, 0.61, cream, 0.91)
  b.egg(0, H + 0.914, R, 0.072, 0.232, 0.073, pearl, 0.13)
  b.gem(0, H + 0.87, R, 0.104, 0.191, pearl)
  for (let j = 0; j < 3; j++) {
    const z = R * (0.567 + 0.15 * j),
      y = H - 0.738,
      h = j === 1 ? 0.423 : 0.242
    b.stem(
      [
        [0, y + 0.17, z],
        [0, y - 0.16, z],
      ],
      0.022,
      gold,
      1,
      3,
    )
    b.gem(0, y - h - 0.088, z, 0.098, h, j === 1 ? pearl : ivory)
  }
  const chain = []
  for (let j = 0; j <= 16; j++) {
    const a = (j * PI) / 64,
      y = H - 0.12 - 0.45 * sin(4 * a),
      x = sin(a) * R,
      z = cos(a) * R
    chain.push([x, y, z])
    if (j % 4 === 0) b.gem(x, y - 0.084, z, 0.059, 0.135, cream)
  }
  b.stem(chain, 0.027, gold, 1, 18, 4)
  return b.finish()
}
export function canopy() {
  const b = atelier()
  const p = [
    [0.07, 0.01],
    [0.39, 0.64],
    [0.24, 1.09],
    [0.59, 1.34],
    [0.67, 1.62],
    [0.34, 1.75],
    [0.23, 2.31],
    [0.41, 3.02],
    [0.19, 3.61],
    [0.43, 3.84],
    [0.14, 4.11],
    [0.04, 7.98],
  ]
  b.shape(
    new T.LatheGeometry(
      p.map((v) => new T.Vector2(...v)),
      26,
    ),
    wine,
  )
  for (const [r, h] of p.slice(2, -1)) b.post(0, h, 0, r + 0.036, 0.074, gold, 1, 24)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.stem(
      p.slice(1, -1).map(([r, h]) => [r * sin(a), h, r * cos(a)]),
      0.043,
      gold,
      0.41,
      24,
    )
  }
  b.gem(0, 0.6, 0, 0.48, 0.598, pearl)
  return b.finish()
}
export function arch() {
  const b = atelier()
  for (const s of [-1, 1]) {
    b.post(4.4 * s, 6.14, 0, 0.38, 14.7, coal, 0.53)
    for (let i = 0; i < 4; i++) b.post(4.4 * s, 1 + i * 3.43, 0, 0.454, 0.15, gold, 0.93)
    b.gem(4.4 * s, 13.7, 0, 0.36, 2.87, coal)
    b.gem(4.4 * s, 16.63, 0, 0.105, 0.42, pearl)
    for (let j = 0; j < 3; j++) {
      const w = 4.4 - j * 0.36
      b.stem(
        [
          [w * s, 0, 0],
          [s * w, 8.07, 0],
          [w * s * 0.77, 10.87 - j * 0.52, 0],
          [0, 13.64 - j * 0.79, 0],
        ],
        0.231 - j * 0.065,
        j === 1 ? gold : ink,
        0.67,
        24,
      )
    }
    for (let k = 0; k < 4; k++) {
      b.stem(
        [
          [s * (1.41 + k * 0.54), 7.52, 0],
          [s * (1.6 + k * 0.61), 9.2, 0],
          [s * 3.77, 10.23, 0],
        ],
        0.052,
        k % 2 ? gold : shade,
        0.6,
      )
      b.gem(s * (1.41 + k * 0.54), 7.48, 0, 0.07, 0.36, pearl)
    }
    b.stem(
      [
        [0, 7.31, 0],
        [s * 1.37, 8.82, 0.0],
        [0, 11.71, 0],
      ],
      0.093,
      gold,
      0.76,
      18,
    )
    b.stem(
      [
        [s * 4.36, 2.1, 0],
        [s * 3.51, 4.2, 0],
        [s * 4.36, 6.17, 0],
      ],
      0.137,
      coal,
      0.87,
    )
    b.gem(4.23 * s, 5.34, 0.35, 0.136, 0.61, fire)
  }
  b.gem(0, 9.29, 0, 0.37, 1.57, ruby)
  b.gem(0, 9.29, 0.32, 0.096, 0.47, pearl)
  return b.finish()
}

// The regent's death mask. The two cut surfaces meet at the blade station.
export function regent(top) {
  const b = atelier(),
    s = top ? 1 : -1,
    bone = 0x998578,
    iron = 0x100b1a,
    shadow = 0x030107
  const path = top
    ? [
        [0, 0.79, 0.74],
        [0.33, 0.89, 0.91],
        [0.69, 1.39, 1.06],
        [1.17, 1.63, 1.09],
        [1.61, 1.53, 1.12],
        [2.03, 1.29, 0.97],
        [2.32, 0.82, 0.64],
        [2.46, 0.02, 0.01],
      ]
    : [
        [0, 0.79, 0.74],
        [0.45, 0.81, 0.86],
        [1.04, 0.67, 0.81],
        [1.21, 0.54, 0.62],
        [1.28, 0.02, 0.01],
      ]
  const curve = new T.CatmullRomCurve3(path.map(([a, x, z]) => new V(x, a, z)))
  b.shape(
    surface(36, 64, (u, v) => {
      const { x, y, z } = curve.getPointAt(u),
        a = v * TAU
      return [x * sin(a), s * y, z * cos(a)]
    }),
    bone,
  )
  b.egg(0, 0, 0, 0.98, 0.022, 0.74, fire)
  for (const j of [-1, 1]) {
    if (top) {
      // Sunken eyes set below a raised bone brow and a gilt tear.
      b.egg(j * 0.714, 1.086, 0.936, 0.656, 0.312, 0.253, shadow, j * 0.46)
      b.egg(j * 0.734, 1.084, 1.17, 0.142, 0.038, 0.046, wine, j * 0.46)
      b.gem(j * 0.734, 1.084, 1.205, 0.026, 0.144, fire)
      b.stem(
        [
          [0.08 * j, 1.07, 1.16],
          [0.61 * j, 1.42, 1.18],
          [1.18 * j, 1.84, 0.756],
          [1.52 * j, 1.36, 0.4],
        ],
        0.17,
        bone,
        0.35,
      )
      b.stem(
        [
          [0.03 * j, 1.04, 1.18],
          [0.66 * j, 1.54, 1.21],
          [1.35 * j, 1.93, 0.81],
          [1.96 * j, 2.54, 0.42],
        ],
        0.127,
        iron,
        0.01,
        18,
      )
      b.stem(
        [
          [0.12 * j, 1.13, 1.31],
          [0.58 * j, 1.5, 1.32],
          [1.31 * j, 1.88, 0.938],
          [1.97 * j, 2.54, 0.42],
        ],
        0.036,
        shade,
        0.01,
        17,
      )
      b.stem(
        [
          [1.22 * j, 1.31, 1.03],
          [0.86 * j, 0.74, 1.12],
          [0.64 * j, 0.36, 0.93],
          [0.61 * j, 0.09, 0.83],
        ],
        0.094,
        shadow,
        0.09,
      )
      b.stem(
        [
          [1.31 * j, 1.23, 0.93],
          [1.22 * j, 0.64, 0.84],
          [0.91 * j, 0.1, 0.69],
        ],
        0.137,
        bone,
        0.035,
      )
      b.egg(1.209 * j, 0.659, 0.692, 0.333, 0.221, 0.26, bone, j * 0.43)
      b.egg(0.092 * j, 0.552, 1.003, 0.127, 0.337, 0.096, shadow, j * 0.29)
      b.stem(
        [
          [0.91 * j, 0.764, 1.04],
          [1.05 * j, 0.534, 0.917],
          [0.87 * j, 0.359, 0.69],
        ],
        0.043,
        gold,
        0.11,
      )
    } else {
      b.stem(
        [
          [0, -1.23, 0.26],
          [0.86 * j, -0.88, 0.45],
          [1.46 * j, -0.37, 0.09],
          [1.56 * j, -0.06, 0],
        ],
        0.19,
        bone,
        0.56,
      )
      b.stem(
        [
          [0, -1.42, 0.28],
          [1.06 * j, -1.04, 0.51],
          [1.67 * j, -0.35, 0.12],
          [1.72 * j, -0.04, 0],
        ],
        0.105,
        gold,
        0.32,
      )
    }
    // Hooked black antlers brace the upper crown and the inverted lower jaw.
    const rail = [
      [0.83 * j, 0.11 * s, 0],
      [1.83 * j, 0.57 * s, 0],
      [2.51 * j, 1.18 * s, 0],
      [2.99 * j, 2.23 * s, -0.46],
    ]
    b.stem(rail, 0.31, iron, 0.01, 25, 10)
    b.stem(
      rail.map(([x, y, z], i) => [x, y, z + 0.29 - i * 0.088]),
      0.045,
      gold,
      0.08,
      24,
    )
    b.stem(
      [
        [1.69 * j, 0.54 * s, 0],
        [2.36 * j, 0.49 * s, 0],
        [3.21 * j, 0.82 * s, -0.27],
      ],
      0.148,
      iron,
      0.01,
    )
    b.gem(j * 2.21, 0.91 * s, 0.28, 0.123, 0.26, ruby)
    for (let i = 0; i < 3; i++) {
      const x = j * (1.4 + 0.35 * i),
        y = s * (0.49 + 0.24 * i)
      b.stem(
        [
          [x, y, 0],
          [x - 0.23 * j, y + 0.46 * s, 0],
          [x - 0.13 * j, y + 0.93 * s, 0],
        ],
        0.125,
        gold,
        0.03,
      )
    }
  }
  // Nine bone fastenings pierced by a single zigzag of scarlet thread.

  for (let i = -4; i <= 4; i++) {
    const a = i * 0.235,
      x = 0.91 * sin(a),
      z = 0.949 * cos(a)
    b.egg(x, s * 0.164, z, 0.095, 0.237, 0.118, ivory, 0, 0, a)
    b.gem(x, 0.242 * s, z + 0.116, 0.056, 0.076, iron)
    b.stem(
      [
        [x, s * 0.24, z + 0.167],
        [x + 0.113, 0.004 * s, z + 0.167],
      ],
      0.022,
      ruby,
      1,
      4,
    )
  }
  if (top) {
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.462,
        y = 1.77 + 0.044 * i * i,
        h = i === 0 ? 2.36 : 1.74 - 0.25 * (i % 2 === 0)
      const z = 1.04 - 0.095 * i * i
      b.gem(x, y + 0.31, z, 0.378, 0.612, iron)
      b.stem(
        [
          [x, y, z],
          [x * 1.08, y + h * 0.49, z],
          [x * 1.22, y + h, z - 0.25],
        ],
        0.25,
        iron,
        0.012,
      )
      b.stem(
        [
          [x, y + 0.14, z + 0.224],
          [x * 1.08, y + h * 0.49, z + 0.17],
          [x * 1.22, y + h, z - 0.25],
        ],
        0.043,
        shade,
        0.02,
      )
      b.gem(x, y + 0.41, z + 0.228, 0.102, 0.245, i === 0 ? fire : ruby)
    }
  } else {
    b.gem(0, -1.64, 0.14, 0.61, 1.43, iron)
    b.gem(0, -1.7, 0.51, 0.264, 1.08, gold)
    b.gem(0, -1.59, 0.72, 0.159, 0.66, fire)
    for (const j of [-1, 1])
      b.stem(
        [
          [1.58 * j, -0.76, 0],
          [0.97 * j, -1.69, 0],
          [0.13 * j, -2.48, 0.15],
          [0, -3.06, 0],
        ],
        0.137,
        gold,
        0.04,
      )
  }
  return b.finish()
}
// Paired halves of a small clasp, split on local x. The bronzework moves
// with the enamel instead of leaving a floating decal.
export function clasp(side) {
  const b = atelier()
  const outline = [
    [0, -0.87],
    [0.31, -0.51],
    [0.5, -0.17],
    [0.39, 0.263],
    [0.18, 0.59],
    [0, 0.83],
  ]
  const pts = outline.map(([x, y]) => new T.Vector2(x * side, y))
  const g = new T.ExtrudeGeometry(new T.Shape(pts), {
    depth: 0.18,
    bevelThickness: 0.035,
    bevelSize: 0.017,
    bevelSegments: 2,
  })
  b.shape(g, ink, 0, 0, -0.09)
  for (const s of [-1, 1]) {
    b.stem(
      outline.map(([x, y]) => [x * side, y, 0.105 * s]),
      0.048,
      gold,
      1,
      18,
    )
    b.stem(
      [
        [side * 0.061, -0.529, s * 0.163],
        [side * 0.257, -0.13, s * 0.168],
        [side * 0.051, 0.54, s * 0.163],
      ],
      0.076,
      ruby,
      0.26,
    )
    b.gem(side * 0.143, -0.089, s * 0.124, 0.116, 0.21, pearl)
  }
  return b.finish()
}
