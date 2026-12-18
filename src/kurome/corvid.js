// The two familiars are cut from the same pattern. Local +Z points out
// of the beak. The mantle is this same pair of wings, without the bird.
import * as T from 'three'
import { buffer, TAU } from '../mesh'
const { sin, cos, PI, abs } = Math

export function carving(form) {
  const positions = [],
    indices = [],
    uv = [],
    attributes = []
  const far = form === 'flock'
  function piece(rows, cols, part, side, seed, at) {
    for (let i = 0; i <= rows; ++i)
      for (let j = 0; j <= cols; ++j) {
        const a = positions.length / 3,
          b = a - cols - 1
        const t = i / rows,
          v = j / cols
        positions.push(...at(t, v))
        uv.push(t, v)
        attributes.push(part, side, seed)
        if (i && j) indices.push(b - 1, b, a, a, a - 1, b - 1)
      }
  }
  // Tapered rachis with an offset leading vane, a folded ridge and a
  // graduated curve. Separate the distal primaries like splayed fingers.
  function quill(side, seed, x, y, z, X, Y, Z, width, bend, curl, part = 0) {
    const dx = X - x,
      dz = Z - z,
      len = Math.hypot(dx, dz) || 1
    piece(far ? 4 : 14, far ? 2 : 6, part, side, seed, (u, v) => {
      const k = v * 2 - 1,
        arch = sin(u * PI)
      const w = width * (0.045 + Math.pow(Math.max(0, arch), 0.61)) * (1 - 0.39 * u + 0.29 * k)
      const bow = bend * arch + k * w
      return [
        x + dx * u - (bow * dz) / len,
        y + (Y - y) * u + curl * arch + width * (0.29 * (1 - abs(k)) - 0.13 * k * k) * arch,
        z + dz * u + (bow * dx) / len,
      ]
    })
  }
  // Sections of the breast, neck, cranial dome and hooked bill.
  function lathe(part, rows, fn) {
    piece(far ? 6 : rows, far ? 6 : 16, part, 0, 0, (u, v) => {
      const [x, y, z, w, h] = fn(u)
      return [x + w * cos(TAU * v), y + h * sin(TAU * v), z]
    })
  }
  if (form === 'loose') {
    quill(0, 0.14, 0, 0, 0, 0.062, 0.085, 1, 0.157, 0.102, 0.099)
  } else {
    if (form !== 'mantle') {
      lathe(2, 20, (u) => {
        const s = sin(u * PI) ** 0.64
        return [0, 0.205 * u * u - 0.078, -0.94 + 1.71 * u, 0.314 * s * (0.57 + 0.92 * u), 0.314 * s]
      })
      lathe(2, 14, (u) => {
        const s = sin(u * PI) ** 0.54
        return [0, 0.163 + 0.041 * sin(PI * u), 0.26 + 0.698 * u, 0.229 * s, 0.221 * s]
      })
      lathe(5, 14, (u) => [
        0,
        0.151 + 0.041 * sin(u * PI) - 0.13 * u ** 4,
        0.731 + 0.608 * u,
        0.158 * (1 - u ** 1.43),
        0.12 * (1 - u ** 2.13),
      ])
      for (let j = -3; j <= 3; j++)
        quill(
          0,
          0.13 * j,
          0,
          -0.026,
          -0.38,
          j * 0.16,
          0.094,
          -1.9 + 0.088 * abs(j),
          0.163,
          0.05 * j,
          0.057,
        )
      if (!far)
        for (const s of [-1, 1]) {
          lathe(4, 8, (u) => [
            s * 0.213,
            0.211 + 0.028 * u,
            0.595 + u * 0.174,
            0.042 * sin(PI * u),
            0.043 * sin(PI * u),
          ])
          for (let j = 0; j < 4; j++)
            quill(
              0,
              0.2 * j,
              s * 0.128,
              0.146 - j * 0.071,
              0.737,
              s * (0.254 + 0.049 * j),
              0.31 - j * 0.119,
              0.075,
              0.091,
              -s * 0.046,
              0.018,
            )
          lathe(3, 12, (u) => [
            s * (0.137 * (1 - u) + 0.011),
            0.14 - 0.114 * u ** 4,
            0.755 + 0.58 * u,
            0.012,
            0.009,
          ])
          // Talons drawn back under the keel, golden bind at each ankle.
          for (let j = -1; j <= 1; j++)
            lathe(8, 9, (u) => [
              s * 0.164 + j * 0.065 * u,
              -0.162 - 0.205 * sin(2.45 * u) - 0.07 * u,
              -0.24 + 0.452 * u,
              0.035 * (1 - u),
              0.033 * (1 - u),
            ])
        }
    }
    for (const s of [-1, 1]) {
      // Undivided shoulder web. Forearm leads the folding wrist.
      piece(far ? 6 : 20, far ? 3 : 8, 1, s, 0.3, (u, v) => {
        const arch = sin(PI * u)
        return [
          s * (0.076 + 1.91 * u),
          0.027 + 0.23 * arch + 0.084 * sin(PI * v),
          0.372 + 0.312 * arch - 0.365 * u - v * (0.78 + 0.295 * arch) * (1 - u ** 3),
        ]
      })
      for (let j = 0; j < 10; j++) {
        const k = j / 9
        quill(
          s,
          k,
          s * (0.85 + 0.64 * k),
          0.12 + 0.072 * k,
          -0.178 + 0.437 * k,
          s * (1.5 + 1.34 * sin(k * 2.17) + 0.335 * k),
          0.127 + 0.327 * k * k,
          -1.46 + 1.99 * k,
          0.238 - 0.077 * k,
          -0.078 + 0.214 * k,
          0.201 - 0.132 * k,
        )
      }
      for (let j = 0; j < 7; j++) {
        const k = j / 6
        quill(
          s,
          k,
          s * (0.123 + 0.92 * k),
          0.11 + 0.066 * k,
          0.12,
          s * (0.46 + 1.16 * k),
          0.07 + 0.096 * k,
          -0.96 - 0.487 * k,
          0.167,
          0.073 * s,
          0.14,
        )
      }
      if (!far)
        for (let layer = 0; layer < 2; layer++) {
          for (let j = 0; j < 12; j++) {
            const k = j / 11
            quill(
              s,
              k,
              s * (0.06 + 1.39 * k),
              0.21 + 0.145 * sin(k * PI),
              0.286 + 0.151 * sin(PI * k),
              s * (0.27 + (2.04 - 0.45 * layer) * k),
              0.188 + 0.079 * k + 0.147 * layer,
              -0.697 + 0.41 * layer + 0.984 * k ** 3 - 0.174 * sin(k * PI),
              0.18 - 0.042 * layer,
              s * 0.045,
              0.136,
              1,
            )
          }
        }
    }
  }
  const g = buffer(positions, indices, uv)
  g.setAttribute('plumage', new T.Float32BufferAttribute(attributes, 3))
  return g
}

const vertexShader = `
attribute vec3 plumage;
varying vec3 style,mark,view,point;varying float spine;
varying vec2 st;
void main(){
   style=instanceColor;
   mark=plumage;
   st=uv;spine=length(instanceMatrix[0].xyz)>3.5 ? abs(position.x) : -1.;
   vec3 p=position;
   if(abs(plumage.y)>.5){
     float span=abs(p.x), hinge=max(0.,span-.13);
     float lift=style.y;
     float joint=clamp((span-.65)*.51,0.,1.);
     float angle=plumage.y*(lift*(1.08-joint*.28)+joint*(.24*lift-.11));
     vec2 rel=vec2(hinge*plumage.y,p.y);
     p.xy=vec2(.13*plumage.y,0.)+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*rel;
     p.z-=joint*joint*(.35+lift*.39);
   }
   vec4 local=instanceMatrix*vec4(p,1.);
   point=local.xyz;
   vec4 pos=modelViewMatrix*local;
   view=pos.xyz;
   gl_Position=projectionMatrix*pos;
}`

// These meshes render into the separate effects depth attachment. Read
// the opaque scene only. A cut rosette never obscures the two white paths.
export const clearance = `uniform sampler2D depthMap,base,grain;
uniform vec2 viewport;
uniform vec3 heroView,eye;
uniform vec4 shelter;
uniform float clock,still,refuge;
float lin(float z){return 10.8/max(.001,180.-z*179.94);}
float line(float d,float r){return 1.-smoothstep(r,r+max(.001,fwidth(d)),abs(d));}
float lane(vec2 p){
 float x=dot(p,shelter.xy),z=dot(p,vec2(-shelter.y,shelter.x));
 float u=((abs(shelter.w)>.5?z*shelter.w:abs(z))-7.)/5.85;
 return abs(x)-shelter.z*(1.-u*u);
}
float visibility(vec3 point,vec3 view){
 float pass=1.;
 if(refuge>.5){
    vec3 ray=point-eye;
    vec2 floorHit=eye.xz+ray.xz*((eye.y-.059)/max(.001,-ray.y));
    float d=min(lane(floorHit),lane(point.xz));
    pass=smoothstep(.0,.94,d);
 }
 vec2 delta=view.xy*heroView.z/min(-.001,view.z)-heroView.xy;
 if(view.z>heroView.z-.34)pass*=smoothstep(.33,.89,length(delta*vec2(1.,.65)));
return pass;
}
`
const fragmentShader = `
${clearance}
varying vec3 style,mark,view,point;varying float spine;
varying vec2 st;
void main(){
 vec2 screen=gl_FragCoord.xy/viewport;
 float gap=lin(texture2D(depthMap,screen).x)-lin(gl_FragCoord.z);
 if(gap<-.012) discard;
 float pass=visibility(point,view);
 if(pass<.015)discard;
 vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(.00001));
 vec3 ray=normalize(-view+vec3(.00001));
 float light=abs(dot(n,vec3(-.45,.76,.47)));
 float grazing=pow(max(.00001,1.-abs(dot(n,ray))),3.);
 float ivory=style.x,burn=max(0.,style.z),loss=max(0.,-style.z);
 float u=st.x,k=st.y*2.-1.,v=abs(k);
 float comb=u-.108*v-.13*mark.z;
 float noise=texture2D(grain,vec2(.77*u+.081*mark.z,k*.25+clock*.06)).r;
 float fade=.44*u+.17*v+.32*noise+.07*mark.z;
 bool wings=spine>=0. && abs(mark.y)>.5;
 if(wings)fade=clamp(.97-.294*spine+.07*noise,.01,1.);

 if(fade<loss) discard;
 vec3 black=vec3(.006,.002,.012),red=vec3(.79,.003,.046);
 vec3 porcelain=vec3(.81,.79,.91),gilt=vec3(1.52,.617,.143);
 vec3 hot=mix(vec3(2.56,.096,.036),vec3(2.21,1.61,.99),ivory);
 vec3 body=mix(vec3(.028,.003,.028),vec3(.084,.052,.115),ivory);
 vec3 dye=body*(.3+.77*light)+grazing*gilt*.19;
 if(mark.x<1.5){
   float dark=step(.5,mark.x);
   float splits=fract(comb*11.9+.27*sin(11.*mark.z));
   if(v>.46 && splits<.085 && splits*.9+.44*(1.-v)<.083)discard;
   float furrow=cos(comb*147.)*.044+.076*noise;
   float mask=smoothstep(.41,.91,u-.19*v);
   float wet=pow(max(.00001,abs(dot(n,vec3(-.69,.318,.65)))),9.);
   vec3 tips=mix(red,porcelain,ivory);
   dye=mix(body,tips,clamp(mask*(1.-.72*dark)+.118*ivory,0.,1.));
   dye*=.32+.51*light+.28*step(.0,k)+furrow;
   dye+=tips*(wet*.41+grazing*.41+.15*burn);
   float nib=line(comb-.601,.021)+.57*line(comb-.547,.009);
   float shaft=line(k,.014)*smoothstep(.2,.6,u);
   float leaf=step(.717,comb)*.77;
   dye=mix(dye,dye*.21,leaf*(1.-.22*ivory));
   dye+=gilt*(.24*nib*(1.-dark)+.15*shaft+.056*line(v-.97,.014));
   dye+=hot*(.073+.36*burn)*(line(v-.99,.006)+line(u-.986,.008));
   dye+=hot*exp(-abs(comb-1.15+burn*.96)*17.)*.47*burn;
 }else if(mark.x>3.5&&mark.x<4.5)dye=vec3(1.53,.007,.018)+gilt*pow(max(.001,light),14.);
 else if(mark.x>2.5)dye=mark.x<3.5?gilt*(.27+.75*light):mix(black,vec3(.32,.144,.127),light*light)+gilt*.34*grazing;
 else dye+=mix(red,porcelain,ivory)*.16*burn;
 float contact=1.-smoothstep(.01,.42,gap);
 dye+=hot*(.48*contact+.73*(1.-smoothstep(.0,.055,fade-loss))*step(.01,loss)*(wings?.28:1.));
 if(burn>.01 && still<.5){
   vec3 bounce=texture2D(base,clamp(screen+n.xy*.008*burn,.002,.998)).rgb;
   dye+=bounce*burn*.27;
 }
 gl_FragColor=vec4(min(dye,vec3(4.)),pass*smoothstep(-.015,.102,gap));
}`

export function aviary(parent, pipe, grain) {
  const root = new T.Group()
  root.name = 'Sisters • corvids'
  parent.add(root)
  const u = {
    clock: { value: 0 },
    still: { value: 0 },
    refuge: { value: 0 },
    shelter: { value: new T.Vector4() },
    eye: { value: new T.Vector3() },
    heroView: pipe.heroView,
    depthMap: pipe.depth,
    base: pipe.sceneColor,
    viewport: pipe.size,
    grain: { value: grain },
  }
  const mat = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: u,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: true,
  })
  const batches = []
  function batch(name, limit) {
    const m = new T.InstancedMesh(carving(name), mat, limit)
    m.name = name
    m.frustumCulled = false
    m.renderOrder = 3
    m.setColorAt(0, new T.Color())
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    root.add(m)
    batches.push(m)
    return m
  }
  const pen = new T.Object3D(),
    c = new T.Color()
  function place(m, x, y, z, yaw, pitch, roll, span, h, len, white, beat, heat) {
    if (span <= 0.0001 || m.count >= m.instanceMatrix.count) return
    pen.position.set(x, y, z)
    pen.rotation.set(pitch, yaw, roll, 'YXZ')
    pen.scale.set(span, h, len)
    pen.updateMatrix()
    m.setMatrixAt(m.count, pen.matrix)
    m.setColorAt(m.count++, c.setRGB(+white, beat, heat))
  }
  function begin(t, mark, camera, f, reduced) {
    for (const m of batches) m.count = 0
    root.visible = t >= 0
    if (!root.visible) return
    u.clock.value = t
    u.still.value = +reduced
    u.refuge.value = mark ? 1 : 0
    if (mark) {
      u.shelter.value.set(cos(mark.yaw), -sin(mark.yaw), mark.r, mark.side || 0)
      u.eye.value.set(camera.position.x + f.ox, camera.position.y, camera.position.z + f.oz)
    }
  }
  function finish() {
    for (const m of batches) {
      m.visible = m.count > 0
      if (m.visible) m.instanceColor.needsUpdate = m.instanceMatrix.needsUpdate = true
    }
  }
  return {
    begin,
    finish,
    place,
    hero: batch('raven', 3),
    flock: batch('flock', 40),
    feather: batch('loose', 90),
    uniforms: u,
    mantle: batch('mantle', 2),
  }
}
