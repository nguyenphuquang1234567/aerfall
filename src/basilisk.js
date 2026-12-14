import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, surface, sin, cos, TAU } from './mesh'
import { smooth, lerp } from './combat'

// UVs index the rings of the body and the ribs of the expanding hood. Gold
// rims, ventral scales, enamel markings and the final dissolve share a shader.
const vertex = `
attribute float coat;
varying float skin;
varying vec3 N,L,P;
varying vec2 st;
void main(){
  skin=coat; st=uv;
  N=normalMatrix*normal; L=position;
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment = `
varying float skin;
varying vec3 N,L,P;
varying vec2 st;
uniform float age,decay;
void main(){
 float u=st.x,v=st.y;
 vec3 n=normalize(N+.000001);
 float facing=abs(n.z);
 float key=.42+.58*abs(dot(n,vec3(.34,.76,.55)));
 float rim=pow(1.-min(facing,1.),2.5);
 vec3 gold=vec3(1.68,.84,.135);
 vec3 ink=vec3(.019,.004,.048);
 vec3 jade=vec3(.049,.398,.208);
 vec3 lime=vec3(.74,1.67,.182);
 vec3 col=ink;
 if(skin<1.5){
   float a=6.283185*v;
   vec2 tile=vec2(v*22.,u*48.);
   tile.x+=.5*mod(floor(tile.y),2.);
   float plate=abs(fract(tile.x)-.5);
   float d=fract(tile.y)-plate*plate*1.69;
   float ribs=abs(cos(a))+.045*sin(u*28.);
   float flares=smoothstep(.78,.88,ribs);
   col=mix(ink,jade,.16+.71*fract(d)+.16*cos(a*8.));
   col*=.53+.47*smoothstep(.0,.087,fract(d));
   col+=mix(gold,lime,.43)*(.11+.77*flares)*smoothstep(.896,.986,fract(d));
   float border=abs(ribs-.67-.073*cos(60.*u));
   col+=gold*(1.-smoothstep(.02,.064,border));
   col+=vec3(.096,.811,.398)*pow(max(0.,cos(35.*u-age*7.)),13.);
 }else if(skin<2.5){
   float t=.5+.5*sin(34.*u+3.*v-.92);
   float band=sin(9.*v-4.*u+2.*sin(u*6.));
   float edge=abs(v-.92+.042*band);
   vec2 q=vec2((u-.629)*1.49,(v-.64)*1.03);
   q.y+=.29*q.x;
   float mark=length(vec2(abs(q.x)+.162*abs(q.y),q.y*.69));
   float iris=length(q*vec2(3.94,.53));
   col=mix(vec3(.088,.006,.124),vec3(.76,.029,.264),(.47+.35*band+.18*t)*smoothstep(.15,.75,v));
   col=mix(col,jade*(.46+.77*t),smoothstep(.716,.956,v));
   col+=vec3(.85,.087,.32)*pow(t,16.)*v;
   col=mix(col,ink,.94*(1.-smoothstep(.143,.178,mark)));
   float dots=abs(length(q)-.229-.026*sin(26.*v));
   col+=vec3(1.71,.53,.04)*(1.-smoothstep(.004,.014,dots))*(.33+.71*pow(abs(cos(119.*u)),6.));
   col+=gold*1.41*(1.-smoothstep(.006,.018,abs(mark-.169)));
   col+=lime*(1.-smoothstep(.091,.143,mark))*smoothstep(.041,.067,iris);
   col+=gold*1.21*(1.-smoothstep(.012,.029,edge));
   col+=lime*.62*smoothstep(.982,.999,v);
   col+=vec3(.521,.054,.455)*pow(max(0.,cos(16.*v-6.*age+5.*u)),7.);
   float lattice=abs(fract(16.*v+2.*sin(6.*u+2.*v))-.5);
   col+=vec3(.46,.074,.096)*(.34+.66*t)*(1.-smoothstep(.02,.074,lattice))*smoothstep(.176,.252,mark);
   col+=gold*.56*(1.-smoothstep(.005,.011,abs(fract(8.*u+v*.54)-.5)))*smoothstep(.224,.41,v)*(1.-smoothstep(.84,.98,v));
 }else if(skin<3.5){
   float ridges=pow(abs(cos(v*25.13+1.2*sin(4.*u))),8.);
   col=mix(ink,jade,.32+.27*ridges+.53*smoothstep(.0,1.,u));
   col+=vec3(.2,.61,.23)*smoothstep(.51,.79,n.y);
   vec2 cells=st*vec2(12.,21.);
   cells.y+=.5*mod(floor(cells.x),2.);
   float d=fract(cells.x)-1.41*pow(abs(fract(cells.y)-.5),2.);
   col*=.71+.41*fract(d);
   col+=vec3(.4,.9,.2)*.38*smoothstep(.917,.99,fract(d));
 }else if(skin<4.5){
   float glint=pow(max(.0,cos(13.*u-age*3.+3.*v)),14.);
   col=gold*(.33+.46*key+.47*pow(abs(cos(v*12.56)),2.)+1.41*pow(max(0.,n.y),17.));
   col+=vec3(2.15,1.74,.93)*glint*.67+gold*.44*rim;
 }else if(skin<5.5){
   col=mix(vec3(.38,.93,.16),vec3(2.51,2.86,.724),u);
 }else if(skin<6.5){
   col=vec3(.334,.008,.073)*(.12+.88*u);
 }else if(skin<7.5){
   col=vec3(2.16,2.41,.034)*(.61+.47*n.y)+vec3(1.41,.72,.17)*rim;
 }else if(skin<8.5){
   col=ink*.26;
 }else{
   col=vec3(2.09,.089,.604);
 }
 float mist=sin(P.x*7.+1.8*sin(5.*P.z))+sin(P.y*6.+cos(4.*P.x+age*2.))+sin(6.*P.z+age);
 float cut=1.-decay*1.61+.127*mist;
 if(cut<.01) discard;
 col*=.66+.46*key;
 col+=rim*vec3(.388,1.27,.506)*.73;
 col+=vec3(1.88,2.21,.417)*(1.-smoothstep(.022,.16,cut));
 if(P.y<.04)discard;
 gl_FragColor=vec4(col,1.);
}`

// A swept, tapered cross-section for horns, facial plates, eyes and fangs.
function coat(g, tag) {
  const c = new Float32Array(g.attributes.position.count).fill(tag)
  return g.setAttribute('coat', new T.BufferAttribute(c, 1))
}
function sweep(tag, knots, width, depth = width, rows = 20, sides = 14) {
  const curve = new T.CatmullRomCurve3(knots.map((p) => new V(...p)))
  const normals = curve.computeFrenetFrames(rows, false)
  const centers = curve.getPoints(rows)
  return coat(
    surface(rows, sides, (u, v, i) => {
      const a = v * TAU
      return centers[i]
        .clone()
        .addScaledVector(normals.normals[i], width(u) * cos(a))
        .addScaledVector(normals.binormals[i], depth(u) * sin(a))
        .toArray()
    }),
    tag,
  )
}
const arch = (t) => Math.max(0, sin(Math.PI * t))
function plate(tag, cx, cy, cz, w, h, d, tilt = 0) {
  return coat(
    surface(22, 32, (u, v) => {
      const a = TAU * v,
        b = Math.PI * (u - 0.5)
      const taper = 0.97 - 0.15 * sin(a)
      const x = w * cos(b) * cos(a) * taper,
        y = h * sin(b)
      return [
        cx + x * cos(tilt) - y * sin(tilt),
        cy + x * sin(tilt) + y * cos(tilt),
        cz + d * cos(b) * sin(a),
      ]
    }),
    tag,
  )
}
function cranialParts() {
  const face = [],
    jaw = [],
    ruff = []
  // Flared crown, projecting muzzle, dark palate and lower jaw.
  face.push(
    plate(3, 0, 0.116, 0.048, 1.03, 0.703, 0.939),
    plate(3, 0, 0.082, 0.748, 0.692, 0.414, 0.741),
    plate(6, 0, -0.219, 0.684, 0.612, 0.151, 0.753),
  )
  jaw.push(
    plate(3, 0, -0.332, 0.446, 0.785, 0.241, 0.927),
    plate(6, 0, -0.205, 0.529, 0.71, 0.104, 0.847),
  )
  face.push(
    sweep(
      4,
      [
        [0, 0.45, 1.121],
        [0, 0.778, 0.433],
        [0, 1.089, -0.062],
        [0, 1.374, -0.479],
      ],
      (u) => 0.235 * (1 - u) ** 0.71,
    ),
  )
  face.push(plate(9, 0, 0.625, 0.826, 0.135, 0.207, 0.088))
  for (const s of [-1, 1]) {
    // Each hood lobe is a cupped, fluted shell. The eye spots follow its UVs.
    const lobe = (u, v) => {
      const phi = (u - 0.5) * Math.PI
      const width = 0.28 + 2.61 * Math.pow(arch(u), 0.73) * (0.72 + 0.49 * u)
      const fringe = 1 + 0.062 * cos(24 * u + 0.251) + 0.022 * sin(43 * u)
      const x = s * (-0.018 + width * fringe * v)
      const y = -1.013 + 2.13 * sin(phi) + (0.221 - 0.34 * cos(24 * u)) * v * v + (0.48 * u - 0.21) * v
      const z = -0.421 - 0.507 * v + 0.8 * v * v - 0.64 * (1 - u) + 0.11 * sin(36 * u + 3 * v) * v
      return [x, y, z]
    }
    ruff.push(coat(surface(70, 29, lobe), 2))
    const edge = Array.from({ length: 53 }, (_, i) => lobe(i / 52, 0.999))
    ruff.push(sweep(4, edge, (u) => 0.056 * arch(u) ** 0.38, undefined, 64, 9))
    for (const j of [0, 1, 2]) {
      const q = 0.82 - 0.149 * j
      const a = lobe(q, 0.59),
        b = lobe(q, 0.99)
      a[2] -= 0.04
      b[2] += 0.06
      ruff.push(
        sweep(
          4,
          [a, b, [b[0] + s * (0.38 + 0.09 * j), b[1] + 0.612 - 0.173 * j, b[2] - 0.308]],
          (u) => 0.131 * arch(u) ** 0.85,
        ),
      )
    }
    // Layered eye sockets, almond pupils and sweeping crests.
    face.push(plate(8, s * 0.604, 0.195, 0.805, 0.359, 0.204, 0.152, 0.46 * s))
    face.push(plate(7, s * 0.596, 0.195, 0.907, 0.268, 0.139, 0.09, 0.46 * s))
    face.push(plate(8, s * 0.584, 0.197, 0.996, 0.046, 0.158, 0.043))
    face.push(plate(8, s * 0.251, 0.181, 1.391, 0.049, 0.069, 0.039, s * 0.58))
    face.push(
      sweep(
        4,
        [
          [s * 0.158, 0.12, 1.197],
          [s * 0.598, 0.433, 0.905],
          [s * 1.045, 0.575, 0.291],
          [s * 1.416, 1.023, -0.298],
        ],
        (u) => 0.146 * arch(u) ** 0.62,
      ),
    )
    face.push(
      sweep(
        4,
        [
          [s * 0.48, 0.49, 0.206],
          [s * 0.779, 0.942, -0.234],
          [s * 0.926, 1.31, -0.587],
          [s * 1.26, 1.586, -0.764],
        ],
        (u) => 0.232 * (1 - u) ** 0.83,
      ),
    )
    face.push(
      sweep(
        4,
        [
          [0, -0.145, 1.441],
          [s * 0.518, -0.209, 1.116],
          [s * 0.833, -0.195, 0.519],
          [s * 0.971, 0.022, 0.009],
        ],
        (u) => 0.046 * arch(u) ** 0.35,
      ),
    )
    face.push(
      sweep(
        5,
        [
          [s * 0.462, -0.196, 1.024],
          [s * 0.476, -0.493, 1.132],
          [s * 0.413, -0.827, 1.085],
          [s * 0.323, -1.002, 0.918],
        ],
        (u) => 0.151 * (1 - u) ** 0.79,
      ),
    )
    for (let i = 0; i < 4; i++) {
      const z = 0.897 - 0.164 * i,
        x = s * (0.58 + 0.03 * i)
      face.push(
        sweep(
          5,
          [
            [x, -0.194, z],
            [x * 0.94, -0.448 + 0.022 * i, z - 0.047],
          ],
          (u) => 0.074 * (1 - u),
          undefined,
          7,
          8,
        ),
      )
    }
    jaw.push(
      sweep(
        4,
        [
          [0, -0.312, 1.372],
          [s * 0.565, -0.296, 1.079],
          [s * 0.74, -0.257, 0.502],
          [s * 0.743, -0.263, 0.068],
        ],
        (u) => 0.041 * arch(u) ** 0.42,
      ),
    )
    jaw.push(
      sweep(
        9,
        [
          [0, -0.11, 0.677],
          [0, -0.06, 1.334],
          [s * 0.075, -0.038, 1.68],
          [s * 0.209, 0.041, 2.029],
        ],
        (u) => 0.078 * (1 - u),
      ),
    )
  }
  return [face, jaw, ruff].map((parts) => mergeGeometries(parts))
}

// A coil on the terrace feeds a flexible neck. Follow the joint at the base
// of the skull so recoil and the strike cannot open a gap behind the jaw.
export function makeBasilisk(world) {
  const root = new T.Group(),
    head = new T.Group()
  root.name = 'Basilisk'
  world.add(root)
  root.add(head)
  const uniforms = { age: { value: 0 }, decay: { value: 0 } }
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    side: T.DoubleSide,
  })
  const [skull, lower, hood] = cranialParts().map((geo) => new T.Mesh(geo, material))
  head.add(skull, lower, hood)
  const rows = 163,
    cols = 28
  const body = coat(
    surface(rows, cols, () => [0, 0, 0]),
    1,
  )
  const neck = new T.Mesh(body, material)
  root.add(neck)
  const { position, normal } = body.attributes
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  root.traverse((o) => (o.frustumCulled = false))
  const ring = Array.from({ length: rows + 1 }, () => new V())
  const axis = new V(),
    across = new V(),
    up = new V(),
    norm = new V()
  const joint = new V()
  root.visible = false
  return (t, azimuth) => {
    root.visible = t > 1.09 && t < 3.956
    if (!root.visible) return
    root.rotation.y = azimuth + Math.PI
    const rise = smooth(1.087, 2.081, t),
      hiss = smooth(1.872, 2.637, t),
      rear = smooth(2.694, 3.099, t),
      bite = smooth(3.108, 3.485, t)
    const sink = smooth(3.46, 3.941, t)
    const open = smooth(1.769, 2.32, t) * (1 - smooth(3.359, 3.491, t))
    uniforms.age.value = t
    uniforms.decay.value = sink
    head.position.set(
      (0.418 * sin(t * 4.1) + 0.112) * (1 - bite),
      -0.41 + 5.851 * rise - 0.28 * hiss + 0.63 * rear - 4.44 * bite - sink,
      -1.44 + 0.58 * rise + 0.55 * hiss - 0.775 * rear + 0.907 * bite,
    )
    head.rotation.set(
      0.257 - 0.274 * rise + 0.119 * hiss - 0.184 * rear + 1.02 * bite,
      0.237 * sin(t * 4.9) * (1 - bite),
      0.126 * cos(4.7 * t),
    )
    head.scale.setScalar((0.332 + 0.697 * rise) * (1 - 0.36 * sink))
    hood.scale.x = 0.319 + 0.676 * smooth(1.504, 2.184, t) + 0.043 * cos(6.24 * t) - 0.308 * bite
    hood.rotation.y = 0.081 * sin(5.12 * t)
    lower.rotation.x = 0.079 + 0.664 * open + 0.042 * sin(9 * t)
    lower.position.set(0, -0.129, -0.016)
    joint
      .set(0, -0.175, -0.34)
      .multiplyScalar(head.scale.x)
      .applyQuaternion(head.quaternion)
      .add(head.position)
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      if (u < 0.57) {
        const f = u / 0.57,
          a = TAU * 1.31 * (1 - f) + 0.18
        const r = (2.41 - 0.705 * f + 0.179 * cos(3 * a + t)) * (0.21 + 0.79 * smooth(1.08, 1.54, t))
        ring[i].set(
          sin(a) * r,
          -0.7 + 1.614 * f - 0.108 * cos(3 * a + 3 * t) - 1.1 * (1 - rise) - 0.79 * sink,
          -cos(a) * r,
        )
      } else {
        const f = (u - 0.57) / 0.43,
          arc = sin(Math.PI * f)
        ring[i].set(
          lerp(0.319, joint.x, f) + arc * (0.697 * cos(5.44 * f - 3.46 * t) - 0.36),
          lerp(0.816 - 1.1 * (1 - rise) - 0.79 * sink, joint.y, f) + 0.51 * arc * (1 + 1.92 * bite),
          lerp(-1.734, joint.z, f) - arc * (0.724 + 0.31 * cos(6 * f - 2 * t) + 1.67 * bite),
        )
      }
    }
    across.set(1, 0, 0)
    for (let i = 0; i <= rows; i++) {
      const c = ring[i],
        u = i / rows
      axis.subVectors(ring[Math.min(rows, i + 1)], ring[Math.max(0, i - 1)]).normalize()
      if (Math.abs(across.dot(axis)) > 0.981) across.set(0, 0, 1)
      up.crossVectors(axis, across).normalize()
      across.crossVectors(up, axis).normalize()
      const r =
        (0.182 + 0.41 * smooth(0, 0.52, u) + 0.236 * smooth(0.746, 1, u) + 0.044 * cos(u * 51 - t * 6)) *
        (0.05 + 0.95 * smooth(1.089, 1.795, t)) *
        (1 - 0.36 * sink)
      for (let j = 0; j <= cols; j++) {
        const a = (TAU * j) / cols,
          k = i * (cols + 1) + j
        norm.copy(across).multiplyScalar(cos(a)).addScaledVector(up, sin(a))
        normal.setXYZ(k, norm.x, norm.y, norm.z)
        position.setXYZ(k, c.x + r * norm.x, c.y + r * norm.y, c.z + r * norm.z)
      }
    }
    normal.needsUpdate = position.needsUpdate = true
  }
}
