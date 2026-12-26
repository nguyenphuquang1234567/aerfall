// Meshes authored in object space. Flukes, fins, articulated fingers and the
// markings on them share a deformation field so details never trail their skin.
import * as T from 'three'
import { surface, rng, TAU } from '../mesh'
import { smooth as s } from '../combat'
import { shared } from './lake'
const { cos, sin, PI, sqrt, abs, pow, max, min } = Math

function carving() {
  const vertices = [],
    faces = [],
    colors = [],
    tint = new T.Color()
  function loft(n, m, color, fn) {
    const base = vertices.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const u = i / n,
          v = j / m,
          a = TAU * v
        const [x, y, z, c] = fn(u, a, cos(a), sin(a))
        vertices.push(x, y, z)
        tint.set(c ?? color)
        colors.push(tint.r, tint.g, tint.b)
        const k = base + i * (m + 1) + j
        if (i * j) faces.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1)
      }
  }
  function jewel(x, y, z, w, h, d, color, steps = 6) {
    loft(steps, steps * 2, color, (u, a, c, b) => {
      const r = sin(PI * u)
      return [x + w * r * c, y + h * cos(u * PI), z + d * r * b]
    })
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    return g
  }
  return { loft, jewel, finish }
}
const pearl = 0xcafaff,
  blue = 0x3189d8,
  deep = 0x15368c,
  mint = 0x63f5ec,
  amber = 0xffc161
export function leviathan() {
  const { loft, jewel, finish } = carving()
  const rand = rng(82)
  function hull(u, a, k = 0) {
    const c = cos(a),
      b = sin(a)
    const tail = s(0.45, 1, u)
    const r = pow(max(0, sin(PI * min(0.999, u ** 0.62))), 0.47) * (1 - 0.68 * tail)
    const jaw = (1 - s(0, 0.34, u)) * (c < 0 ? -0.24 : 0.31)
    return [
      -u * 10.62,
      0.18 * sin(PI * u * 2) + r * (c * 1.47 - jaw * 0.34) + k * c,
      (r * 1.49 * (1 - 0.19 * tail) + k) * b,
    ]
  }
  loft(72, 64, blue, (u, a, c) => {
    const base = hull(u, a)
    const white = c < -0.15 + 0.11 * sin(u * 6) && u < 0.78
    return [...base, white ? pearl : c < -0.07 && u < 0.72 ? mint : c < 0.41 ? blue : deep]
  })
  // Ventral grooves, jaw line, tubercles and an arched ridge above each eye.
  for (let i = -9; i <= 9; i++) {
    loft(30, 5, 0x5cace7, (u, a, c, b) =>
      hull(
        0.026 + u * (0.62 - 0.016 * abs(i)),
        PI + i * (0.143 - 0.068 * u) + 0.016 * b,
        0.019 + 0.019 * c,
      ),
    )
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      loft(35, 6, [0x061133, amber, mint][i], (u, a, c, b) =>
        hull(
          0.005 + 0.391 * u,
          side * (1.78 + 0.2 * sin(PI * u) + i * 0.037 + 0.022 * c),
          0.024 + 0.025 * b,
        ),
      )
    jewel(-2.77, 0.12, 1.42 * side, 0.27, 0.21, 0.112, 0x0c1531)
    jewel(-2.79, 0.14, 1.5 * side, 0.13, 0.12, 0.093, amber)
    jewel(-2.74, 0.17, 1.575 * side, 0.058, 0.057, 0.04, 0xfffedf)
    for (let j = 0; j < 52; j++) {
      const [x, y, z] = hull(0.037 + 0.85 * rand(), side * (0.28 + rand() * 1.17), 0.003)
      const r = 0.021 + rand() ** 3 * 0.091
      jewel(x, y, z, r * 1.42, r, r, j % 6 ? mint : amber, 3)
    }
    // Long scalloped pectoral fins with pale leading edges.
    loft(40, 16, mint, (u, a, c, b) => {
      const r = pow(sin(PI * u), 0.52)
      return [
        -3.2 - 2.64 * u + 0.66 * c * r + 0.091 * r * sin(13 * PI * u),
        -0.23 - 0.97 * sin(2.65 * u) + 0.21 * r * b + 0.26 * c * r,
        side * (0.99 + 3.43 * u - 0.41 * u * u),
        c > 0.63 ? pearl : b > 0.13 ? blue : mint,
      ]
    })
    // Flukes. The trailing edge sweeps forward before tapering into the two points.
    loft(38, 16, deep, (u, a, c, b) => {
      const r = pow(1 - u, 0.64) * (0.48 + 0.68 * s(0, 0.38, u))
      return [
        -10.02 - 1.91 * u * u + 1.03 * r * c,
        0.21 * sin(5 * u) + 0.32 * r * b + 0.48 * u * u,
        side * (0.03 + 3.84 * u),
        c > 0.72 || u > 0.92 ? mint : c < -0.71 ? pearl : blue,
      ]
    })
  }
  loft(18, 12, blue, (u, a, c, b) => [
    -6.4 - u * 1.07 + c * 0.94 * (1 - u),
    0.68 + 1.18 * u,
    0.2 * b * (1 - u),
    u > 0.7 ? mint : deep,
  ])
  return finish()
}
export function titan() {
  const { loft, jewel, finish } = carving()
  // Palm narrows into a cuff, then fans into a chipped glacial wrist.
  loft(34, 18, blue, (u, a, c, b) => {
    const y = -8 + 9.47 * u,
      r = 1.55 - 0.73 * s(-7, -3, y) + 0.57 * s(-2, 0, y) - 0.42 * s(1, 1.49, y)
    return [r * c, y, b * r * (0.74 - 0.35 * s(-3, -0.2, y)) + 0.062 * c * c, y < -2 ? deep : blue]
  })
  for (const [y, r, w, col] of [
    [-2.45, 1.24, 0.23, pearl],
    [-2.06, 1.12, 0.12, amber],
    [-1.79, 1.1, 0.08, mint],
  ]) {
    loft(8, 16, col, (u, a, c, b) => [
      (r + w * sin(PI * u)) * c,
      y + w * cos(PI * u),
      (r + w * sin(PI * u)) * 0.78 * b,
    ])
  }
  for (let j = 0; j < 9; j++) {
    const a = (TAU * j) / 9
    loft(9, 5, j % 2 ? mint : blue, (u, t, c, b) => {
      const r = 1.03 + u * 0.97 + c * 0.36 * (1 - u)
      return [r * cos(a) + b * 0.38 * (1 - u), -2.36 - u * (1.17 + 0.82 * (j % 2)), r * sin(a)]
    })
  }
  const lengths = [2.29, 2.84, 3.14, 2.84]
  for (let j = 0; j < 4; j++) {
    const L = lengths[j],
      x = (j - 1.5) * 0.642,
      base = 0.83 - 0.09 * abs(x)
    const finger = (u, r, c, b) => [
      x * (1 + 0.48 * u) + r * c,
      base + u * L,
      0.12 * u + 0.63 * u * u + 0.07 * abs(x) + b * r,
    ]
    loft(30, 10, blue, (u, a, c, b) => {
      const r = (0.363 - 0.16 * u + 0.025 * cos(4 * PI * u)) * (1 - s(0.865, 1, u))
      return [...finger(u, r, c, b), u > 0.89 ? pearl : u > 0.69 ? mint : blue]
    })
    for (const mid of [0.41, 0.69])
      loft(4, 12, j === 2 ? amber : pearl, (u, a, c, b) =>
        finger(mid + 0.032 * u, 0.398 - 0.156 * mid, c, b),
      )
  }
  loft(20, 10, blue, (u, a, c, b) => {
    const r = (0.52 - 0.32 * u) * (1 - s(0.84, 1, u))
    return [
      1.01 + 1.32 * sin(2.12 * u) + r * c,
      -0.83 + 1.93 * u + r * b * 0.43,
      0.18 + 1.15 * u * u + r * b,
      u > 0.8 ? mint : blue,
    ]
  })
  jewel(0, -0.15, -0.48, 0.6, 0.89, 0.24, amber, 4)
  jewel(0, -0.15, -0.64, 0.47, 0.76, 0.14, mint, 4)
  return finish()
}
export function blade() {
  const { loft, finish } = carving()
  // Extruded as a barbed ceremonial lance along local Y.
  loft(12, 6, mint, (u, a, c, b) => {
    const r = (0.074 + 0.13 * s(0.59, 0.78, u)) * (1 - s(0.78, 1, u))
    return [r * c, u * 3.64, r * b, u < 0.61 ? blue : u > 0.79 ? pearl : mint]
  })
  for (let i = 0; i < 4; i++) {
    const turn = (TAU * i) / 4
    for (const tip of [false, true])
      loft(11, 5, tip ? amber : pearl, (u, a, c, b) => {
        const r = 0.037 + (0.4 + 0.09 * sin(PI * u)) * u + 0.087 * c * sin(PI * u)
        return [
          cos(turn) * r - sin(turn) * b * 0.052,
          (tip ? 2.84 : 1.11) - u * (tip ? 0.65 : 1.22),
          sin(turn) * r + cos(turn) * b * 0.052,
        ]
      })
  }
  return finish()
}
export function petal() {
  return surface(16, 14, (u, v) => {
    const a = TAU * v,
      x = cos(a),
      r = sin(PI * pow(u, 1.54)) ** 0.61
    return [0.42 * r * x, u, 0.07 * r * sin(a) + 0.39 * u * u + 0.19 * x * x * r]
  })
}
export function fang() {
  return surface(12, 8, (u, v) => {
    const r = (1 - u) ** 0.68
    return [0.24 * r * cos(v * TAU), u, 0.2 * r * sin(v * TAU) + 0.29 * u * u]
  })
}
export function monolith() {
  return surface(5, 6, (u, v, i, j) => {
    const r = [0.71, 0.96, 1, 0.87, 0.63, 0.018][i],
      a = TAU * v
    return [cos(a) * r, u + 0.048 * sin(6 * a + u) + 0.11 * r * cos(a), sin(a) * r + 0.27 * u * u]
  })
}
// Directional two-tone transmission + facet and polished edge lobes. The
// internal fracture texture travels with the ice even on the bending whale.
export function iceMaterial(u, kind) {
  const painted = ['whale', 'hand', 'spear'].includes(kind)
  return new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexColors: painted,
    vertexShader: `
 varying vec3 wp,albedo,local,n;
 uniform float swim,grip;
 void main(){
 vec3 P=position;local=P;n=normal;
 ${
   kind === 'whale'
     ? `
 float t=swim+P.x/6.22;
 float a=clamp(t/2.53,0.,1.)*3.141593;
 float spin=sin(t*2.32)*.23+.28;
 float up=P.y*cos(spin)-P.z*sin(spin),side=P.y*sin(spin)+P.z*cos(spin);
 float drift=.22*sin(t*2.+P.x*.33);
 P=vec3(4.5-(4.5+up)*cos(a), (5.55+up)*sin(a)+6.18*(min(0.,t)-max(0.,t-2.53)),side+drift);
 n=vec3(n.x*sin(a)-n.y*cos(a),n.y*sin(a)+n.x*cos(a),n.z);
 `
     : kind === 'hand'
       ? `
 P.x*=gl_InstanceID==0?1.:-1.;n.x*=gl_InstanceID==0?1.:-1.;
 float tip=max(0.,P.y-1.16);
 P.z+=grip*tip*tip*.28;
 P.y-=grip*tip*tip*.246;
 `
       : ''
 }
 albedo=${painted ? 'color' : 'instanceColor'};
 vec4 w=modelMatrix*instanceMatrix*vec4(P,1.);
 wp=w.xyz;
 n=mat3(modelMatrix)*mat3(instanceMatrix)*n;
 gl_Position=projectionMatrix*viewMatrix*w;
 }`,
    fragmentShader:
      shared +
      `
 varying vec3 wp,albedo,local,n;
 uniform vec3 player;
 uniform float grip,heat;
 void main(){
 vec3 V=normalize(cameraPosition-wp);
 vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-12));
 vec3 smoothN=normalize(n+vec3(.000001));
 if(dot(smoothN,N)<0.)smoothN=-smoothN;
 N=normalize(mix(N,smoothN,${kind === 'whale' ? '.34' : kind === 'sun' ? '.80' : '.14'}));
 if(dot(V,N)<0.)N=-N;
 vec3 toPlayer=player-wp;
 float behind=dot(toPlayer,V);
 float hole=length((toPlayer-behind*V)*vec3(1.,.55,1.));
 if(behind<.08 && hole<.58+.25*h(gl_FragCoord.xy))discard;
 float rim=pow(max(0.,1.-abs(dot(V,N))),2.35);
 vec2 uv=local.xy*.31+local.z*vec2(.17,.26);
 vec4 r=texture2D(frost,uv*.58);
 vec4 thin=texture2D(frost,uv*1.24+r.a*.007);
 float cracks=pow(1.-r.x,6.)*(.12+.56*r.y)+pow(1.-thin.r,7.)*.17;
 vec3 H=normalize(V+vec3(-.5,.84,.56));
 float spec=pow(max(0.,dot(N,H)),31.);
 vec3 R=reflect(-V,N);
 float l=.5+.5*dot(N,normalize(vec3(-.86,1.,.49)));
 float strip=smoothstep(.7,.91,sin(8.*R.x+3.*R.z));
 vec3 tint=mix(vec3(.011,.024,.155),albedo,.21+.59*l+.26*r.b);
 vec3 c=tint*(.24+l*.7+strip*.29+r.y*.32);
 float ice=pow(max(0.,1.-abs(sin(7.*local.y+17.*local.x+1.88*thin.b+7.*local.z))),7.);
 c+=vec3(.032,.14,.18)*ice*(r.a+.32)*l;
 c+=vec3(.01,.38,.51)*cracks+albedo*(.38+.56*l)*sq(r.b)*.53;
 c+=vec3(.49,1.44,1.78)*(rim*.88+2.35*spec+.096*strip);
 if(albedo.r>albedo.b*1.5)c+=vec3(1.1,.39,.07);
 c+=flare*vec3(.26,.62,1.13)*(.32+rim);
 ${kind === 'hand' ? 'c+=heat*vec3(1.5,.31,.05)*(.35+rim+cracks)*smoothstep(-2.,2.,local.y);' : ''}
 ${
   kind === 'sun'
     ? `
 float plasma=cloud(uv*9.+vec2(.25*hour+sin(uv.y*12.),-hour*.46));
 float plates=smoothstep(.09,.22,r.x+plasma*.36-heat*.22+thin.g*.06);
 c=mix(vec3(5.,1.49,.26)*(1.+cracks+heat), vec3(.023,.002,.06)+vec3(1.,.093,.014)*pow(plasma,4.)*3.46,plates);
 c+=vec3(3.,.54,.053)*pow(rim,.5)+heat*vec3(1.7,.31,.062)*plasma;
 `
     : ''
 }
 gl_FragColor=vec4(c,1.);
 }`,
  })
}

// Mirror a summon through the lake, projecting back to the plane for depth
// testing. Share its instance transforms, deformation, and cut-off at y=0.
export function reflection(material, u) {
  const mirror = new T.ShaderMaterial({
    uniforms: u,
    vertexColors: material.vertexColors,
    side: T.FrontSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: material.vertexShader.replace(
      'wp=w.xyz;',
      `
     wp=w.xyz;
     vec3 below=vec3(w.x,-max(0.,w.y),w.z);
     w.xyz=mix(cameraPosition,below,(cameraPosition.y-.014)/max(.001,cameraPosition.y-below.y));`,
    ),
    fragmentShader: `
    varying vec3 wp,albedo,local,n;
    uniform float hour;
    uniform sampler2D frost;
    void main(){
      if(wp.y<.001)discard;
      vec2 uv=wp.xz*.12;
      float grain=texture2D(frost,uv+wp.y*.018).a;
      float opacity=exp(-wp.y*.39)*(.052+.13*grain);
      gl_FragColor=vec4(albedo,opacity);
    }`,
  })
  return mirror
}
