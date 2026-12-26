import * as T from 'three'
const { PI, cos, sin } = Math
export const grip = 0.276,
  radius = 0.67
// One half in its closed frame. Thin hollow grind, separated load-bearing spine,
// riveted sliding jaws and counterweight. Both halves use the same vertex buffer.
export function forge() {
  const C = [0x101222, 0x39405a, 0x54617a, 0x9abbd4, 0xf0fcff, 0x6c071c, 0xc61330, 0xff4551].map(
    (c) => new T.Color(c),
  )
  const pos = [],
    color = []
  function tri(a, b, c, k) {
    pos.push(...a, ...b, ...c)
    const tint = C[k]
    for (let i = 0; i < 3; i++) color.push(tint.r, tint.g, tint.b)
  }
  function quad(a, b, c, d, k) {
    tri(a, b, c, k)
    tri(c, d, a, k)
  }
  const polar = (a, r, z) => [cos(a) * r, sin(a) * r, z]
  function band(start, end, sections, steps = 48) {
    let prev
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        a = start + (end - start) * t
      const points = sections.map(([r, h]) => polar(a, typeof r === 'function' ? r(t) : r, h))
      if (prev)
        for (let j = 0; j < points.length; j++) {
          const n = (j + 1) % points.length
          quad(prev[j], points[j], points[n], prev[n], sections[j][2])
        }
      if (!i || i === steps)
        for (let j = 2; j < points.length; j++) tri(points[0], points[j - 1], points[j], 1)
      prev = points
    }
  }
  const edge = (t) => radius - 0.102 * (1 - t) ** 4 - 0.058 * t ** 7
  const inner = (t) => edge(t) - 0.029 - 0.103 * sin(PI * t) ** 0.67
  band(0.004, PI - 0.004, [
    [edge, 0, 4],
    [(t) => edge(t) - 0.013, 0.006, 3],
    [(t) => inner(t) + 0.022, 0.022, 2],
    [inner, 0.012, 1],
    [inner, -0.012, 2],
    [(t) => inner(t) + 0.022, -0.022, 3],
    [(t) => edge(t) - 0.013, -0.006, 4],
  ])
  // A narrow reinforced saddle carries the rider on the extended blade.
  band(
    1.531,
    1.611,
    [
      [0.664, 0.014, 1],
      [0.664, -0.014, 3],
      [0.662, -0.016, 0],
      [0.657, -0.018, 6],
      [0.655, -0.018, 1],
      [0.638, -0.005, 0],
      [0.638, 0.005, 1],
      [0.655, 0.018, 5],
      [0.657, 0.018, 0],
      [0.662, 0.016, 3],
    ],
    8,
  )
  for (let n = -3; n <= 3; n++) {
    const a = PI / 2 + n * 0.011
    band(
      a - 0.0027,
      a + 0.0027,
      [
        [0.6641, 0.013, 2],
        [0.6641, -0.013, 1],
        [0.662, -0.013, 0],
        [0.662, 0.013, 3],
      ],
      1,
    )
  }
  band(0.04, PI - 0.02, [
    [0.54, 0.019, 1],
    [0.508, 0.032, 0],
    [0.456, 0.025, 2],
    [0.448, -0.015, 0],
    [0.504, -0.032, 1],
    [0.54, -0.019, 0],
  ])
  // Tapered fuller on each face. Leave the silver grind exposed at both tips.
  for (const sign of [-1, 1]) {
    const skin = sign * 0.023
    band(
      0.27,
      2.95,
      [
        [(t) => 0.556 + 0.037 * sin(t * PI), skin, 1],
        [(t) => 0.553 + 0.009 * sin(t * PI), skin, 0],
        [(t) => 0.552 + 0.002 * sin(t * PI), skin + 0.001 * sign, 5],
      ],
      42,
    )
    for (let i = 0; i < 3; i++) {
      const r = 0.39 + i * 0.094
      band(
        r,
        r + 0.165,
        [
          [(t) => 0.556 + 0.058 * t, skin * 1.05, 1],
          [(t) => 0.536 + 0.077 * t, skin * 1.05, 6],
          [(t) => 0.529 + 0.08 * t, skin * 1.1, 0],
        ],
        6,
      )
    }
  }
  for (let n = 0; n < 6; n++) {
    const a = 0.054 + n * 0.508
    band(
      a,
      a + 0.472,
      [
        [0.524, 0.032, 2],
        [0.503, 0.043, 1],
        [0.471, 0.042, 0],
        [0.459, 0.016, 1],
        [0.459, -0.016, 0],
        [0.471, -0.042, 1],
        [0.503, -0.043, 2],
        [0.524, -0.032, 0],
      ],
      9,
    )
    band(
      a + 0.042,
      a + 0.441,
      [
        [0.501, 0.044, 6],
        [(t) => 0.484 + 0.015 * t, 0.044, 5],
        [(t) => 0.484 + 0.015 * t, -0.044, 6],
        [0.501, -0.044, 5],
      ],
      8,
    )
  }
  for (const s of [-1, 1]) {
    const blade = s === 1 ? 0.33 : PI - 0.87
    band(
      blade,
      blade + 0.53,
      [
        [(t) => 0.443 - 0.082 * sin(t * PI), 0.029, 3],
        [(t) => 0.45 - 0.037 * sin(t * PI), 0.039, 1],
        [0.464, 0.021, 0],
        [0.464, -0.021, 1],
        [(t) => 0.45 - 0.037 * sin(t * PI), -0.039, 3],
        [(t) => 0.443 - 0.082 * sin(t * PI), -0.029, 0],
      ],
      13,
    )
    const fin = s === 1 ? 0.063 : PI - 0.46
    band(
      fin,
      fin + 0.4,
      [
        [(t) => 0.538 + 0.114 * (s > 0 ? 1 - t : t), 0, 4],
        [(t) => 0.531 + 0.09 * (s > 0 ? 1 - t : t), 0.025, 1],
        [0.494, 0.027, 0],
        [0.494, -0.027, 1],
        [(t) => 0.531 + 0.09 * (s > 0 ? 1 - t : t), -0.025, 4],
      ],
      9,
    )
  }
  function rod(x, y, z, X, Y, Z, r, c, n = 8) {
    const ax = new T.Vector3(X - x, Y - y, Z - z).normalize()
    const u = new T.Vector3(0, 0, 1)
    if (Math.abs(ax.z) > 0.9) u.set(0, 1, 0)
    const v = u.clone().cross(ax).normalize()
    u.crossVectors(ax, v)
    const off = (i) =>
      u
        .clone()
        .multiplyScalar(r * cos((2 * PI * i) / n))
        .addScaledVector(v, r * sin((2 * PI * i) / n))
    for (let i = 0; i < n; i++) {
      const a = off(i),
        b = off(i + 1),
        lo = [x + a.x, y + a.y, z + a.z],
        hi = [X + a.x, Y + a.y, Z + a.z],
        lo2 = [x + b.x, y + b.y, z + b.z],
        hi2 = [X + b.x, Y + b.y, Z + b.z]
      quad(lo, hi, hi2, lo2, c)
      tri([x, y, z], lo2, lo, c)
      tri([X, Y, Z], hi, hi2, c)
    }
  }
  rod(-0.24, grip, 0, 0.24, grip, 0, 0.0155, 0, 10)
  for (let j = -4; j <= 4; j++) rod(j * 0.022, grip, 0, j * 0.022 + 0.004, grip, 0, 0.016, 5)
  for (const s of [-1, 1]) {
    rod(0.106 * s, grip, 0, 0.185 * s, grip, 0, 0.033, 2)
    rod(0.125 * s, grip, 0, 0.163 * s, grip, 0, 0.035, 0)
    rod(0.19 * s, grip, 0, 0.326 * s, 0.363, 0, 0.041, 1, 6)
    rod(0.174 * s, grip, 0, 0.217 * s, 0.42, 0, 0.023, 3, 6)
    rod(0.229 * s, 0.316, 0, 0.347 * s, 0.242, 0, 0.013, 6, 6)
    for (const [x, y, r] of [
      [0.343, 0.347, 0.053],
      [0.484, 0.043, 0.035],
      [0.21, 0.299, 0.028],
    ]) {
      rod(s * x, y, -0.049, s * x, y, 0.049, r, 0, 10)
      rod(s * x, y, -0.056, s * x, y, 0.056, r * 0.71, 2, 8)
      rod(s * x, y, -0.061, s * x, y, 0.061, r * 0.5, 5)
      rod(s * x, y, -0.064, s * x, y, 0.064, r * 0.24, 6, 4)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  return geo
}
// Fold-out heel and toe supports. The central collar is on the handle;
// in flight the upper ribs are 96 mm above the swept plane of the blade.
export function footplate() {
  const pos = [],
    colors = []
  function layer(width, front, rear, z0, z1, color) {
    const bevel = Math.min(0.016, (rear - front) * 0.26)
    const points = [
      [-width + bevel, front],
      [width - bevel, front],
      [width, front + bevel],
      [width, rear - bevel],
      [width - bevel, rear],
      [-width + bevel, rear],
      [-width, rear - bevel],
      [-width, front + bevel],
    ]
    const tint = new T.Color(color)
    function vertex(i, z) {
      pos.push(...points[i], z)
      colors.push(tint.r, tint.g, tint.b)
    }
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      vertex(i, z0)
      vertex(j, z0)
      vertex(j, z1)
      vertex(j, z1)
      vertex(i, z1)
      vertex(i, z0)
      if (i > 0 && i < 7) {
        vertex(0, z1)
        vertex(i, z1)
        vertex(j, z1)
        vertex(0, z0)
        vertex(j, z0)
        vertex(i, z0)
      }
    }
  }
  layer(0.061, -0.16, 0.072, -0.006, 0.027, 0x39405a)
  layer(0.063, -0.155, 0.067, 0.027, 0.033, 0x9abbd4)
  layer(0.058, -0.151, 0.064, 0.033, 0.039, 0x101222)
  for (let i = 0; i < 10; i++) {
    const y = 0.04 - 0.0195 * i
    layer(0.049, y, y + 0.009, 0.039, 0.042, i === 0 || i === 9 ? 0xc61330 : 0x54617a)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}
export function steel() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: {
      glint: { value: new T.Vector3() },
      heat: { value: 0 },
      light: { value: new T.Vector3() },
    },
    vertexShader: `varying vec3 tint,N,V,blade;varying float altitude;void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 altitude=(modelMatrix*vec4(position,1.)).y;blade=position;tint=color;N=normalMatrix*normal;V=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 tint,N,V,blade;varying float altitude;uniform float heat;uniform vec3 light,glint;
 void main(){
 vec3 n=normalize(N+1.e-5),v=normalize(V+1.e-5);
 vec3 r=reflect(-v,n);
 float line=smoothstep(.74,.97,abs(sin(r.y*4.+r.x*2.)));
 float edge=1.-abs(dot(v,n));float silver=step(.22,tint.b);
 float red=step(tint.g+.12,tint.r);
 vec3 base=tint*(.37+.26*abs(n.y)+line*.75+silver*.25);
 base+=vec3(.21,.35,.51)*(edge*edge+line*.55)*(.4+.6*silver);
 base+=red*vec3(1.,.027,.014)*(.088+heat*.64);
 base+=heat*silver*vec3(.43,.49,.63);
 if(light.x+light.z>0.){
   float radius=length(blade.xy);
   float bevel=smoothstep(.54,.67,radius);
   float crossLight=r.x*.7+r.y*.27-abs(blade.x+.036)*1.8;
   float grain=sin(radius*6143.+11.*crossLight)*.12;
   grain*=1.-smoothstep(.00025,.001,fwidth(radius));
   float flare=exp(-abs(abs(blade.x)-light.y*.68)*44.)*smoothstep(.02,.23,light.y);
   float bronze=smoothstep(.42,.95,bevel+.058*grain);
   vec3 sky=vec3(.018,.011,.025)+vec3(.26,.236,.23)*line*(.12+.79*silver);
   sky*=.64+.28*bevel+.08*grain;
   sky+=vec3(.37,.002,.015)*red;
   sky+=mix(vec3(.08,.104,.127),vec3(.57,.52,.47),smoothstep(-.35,.46,crossLight+bevel*.41))*silver*bronze;
   sky+=vec3(.41,.017,.012)*bevel*heat;
   sky+=vec3(1.98,.88,.35)*flare*(.04+.74*bronze+.39*red);
   sky+=vec3(.87,.035,.023)*smoothstep(.64,.666,radius)*light.x*(1.-light.y)*.35;
   base=mix(base,sky,light.x);
   // The two halves share the same material. A reflection runs down the
   // forged bevel of each half from latch to latch as the board banks.
   if(light.z>0.){
     float sweep=dot(blade.xy,vec2(cos(light.y),sin(light.y)));
     float glimmer=smoothstep(.89,.993,sweep/max(.001,radius));
     base+=light.z*(vec3(.74,.013,.017)*(.86*red+.39*bronze)
          +vec3(2.76,1.65,.63)*glimmer*bronze*silver);
   }
 }
 if(glint.y>0.){
   float band=abs(blade.x-.63+glint.x*1.26);
   float margin=smoothstep(.52,.64,length(blade.xy));
   float streak=exp(-band*9.)+1.47*exp(-band*49.);
   base+=glint.y*margin*(vec3(.78,.004,.021)+vec3(2.68,1.42,.71)*streak);
 }
 if(glint.z>0.){
   float cut=smoothstep(.48,.67,length(blade.xy));
   base+=glint.z*exp(-.62*abs(altitude)) * (vec3(1.47,.017,.015)*cut+vec3(2.19,.89,.36)*silver*cut*cut);
 }
 gl_FragColor=vec4(base,1.);}`,
  })
}
