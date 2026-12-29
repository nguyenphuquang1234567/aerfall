import * as T from 'three'
import { rng, TAU, buffer } from '../mesh'
const { sin, cos, min, max, hypot } = Math

// The court sinks into an autumn floodplain. No scenic card behind the witch.
// Ground, reeds, banner poles and their cloth all share the opaque depth pass.
export function floodplain(parent, u, small) {
  const rand = rng(1731)
  const pos = [],
    type = [],
    indices = []
  function vertex(x, y, z, kind, phase, tag) {
    type.push(kind, phase, tag)
    pos.push(x, y, z)
    return pos.length / 3 - 1
  }
  function corner(k, n) {
    indices.push(k - n - 1, k - 1, k, k, k - n, k - n - 1)
  }
  const height = (x, z) => {
    const d = hypot(x, z)
    const envelope = min(1, max(0, (d - 14) / 16))
    return (
      -0.27 +
      envelope *
        (0.52 * sin(x * 0.41 + cos(0.23 * z)) +
          0.81 * cos(z * 0.28 + x * 0.086) +
          0.142 * sin(x * 1.4 + z * 0.76)) +
      max(0, d - 48) * (0.074 + 0.037 * cos(x * 0.19 + sin(z * 0.13)))
    )
  }
  const rows = small ? 42 : 76,
    cols = small ? 142 : 249
  for (let i = 0; i <= rows; i++) {
    const d = 13.82 + 72 * (i / rows) ** 1.42
    for (let j = 0; j <= cols; j++) {
      const b = (j * TAU) / cols
      const x = sin(b) * d,
        z = cos(b) * d
      const y = height(x, z)
      const k = vertex(x, y, z, 0, 0, 0)
      if (j && i) corner(k, cols + 1)
    }
  }
  for (let i = 0; i < (small ? 2700 : 7300); i++) {
    const a = TAU * rand(),
      d = 14.17 + 26 * rand() ** 1.64
    const x = d * sin(a),
      z = d * cos(a),
      h = height(x, z) - 0.066
    const w = 0.035 + rand() * 0.084,
      l = 0.146 + rand() * 0.41
    const k = vertex(x - w, h, z + 0.043, 1, 0, rand())
    vertex(x + w, h, z, 1, 0, rand())
    vertex(x + 0.27 * l, h + l, z - 0.076, 1, 1, rand())
    indices.push(k, k + 1, k + 2)
  }
  for (let j = 0; j < (small ? 24 : 52); j++) {
    const a = (rand() - 0.5) * TAU,
      d = 20.6 + 29 * rand()
    const x = sin(a) * d,
      z = cos(a) * d,
      y = height(x, z)
    const h = 1.31 + rand() * 2.12,
      w = 0.019 + 0.022 * rand()
    const slant = (rand() - 0.5) * 0.67
    const pole = pos.length / 3
    for (let r = 0; r <= 1; r++) {
      for (let k = 0; k <= 5; k++) {
        const b = (k * TAU) / 5
        const n = vertex(x + w * sin(b) + r * slant * h, y - 0.14 + h * r, z + w * cos(b), 2, 0, r)
        if (k && r) corner(n, 6)
      }
    }
    for (let k = 0; k < 5; k++) {
      if (k === 0) vertex(x + slant * h, y + h + 0.137, z, 2, 0, 1)
      indices.push(pole + 6 + k, pole + k + 7, pole + 12)
    }
    if (j % 5 === 2) continue
    const length = 0.91 + 1.3 * rand(),
      half = 0.39 + rand() * 0.47
    const angle = 0.31 + (rand() - 0.5) * 1.47
    for (let r = 0; r <= 8; r++)
      for (let k = 0; k <= 14; k++) {
        const v = r / 8,
          s = k / 14
        const reach = s * length * (1 - 0.18 * v - 0.27 * rand() * s * s * s)
        const h0 = h - 0.31 - half * v
        const n = vertex(x + h0 * slant - reach * cos(angle), y + h0, z - reach * sin(angle), 3, s, v)
        if (k && r) corner(n, 15)
      }
  }
  const shape = buffer(pos, indices)
  shape.setAttribute('form', new T.Float32BufferAttribute(type, 3))
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec3 form;
      uniform vec4 storm;
      varying vec3 field,tag;
      void main(){
        tag=form;
        vec3 p=position;
        float t=storm.x;
        float gale=smoothstep(6.,7.6,t)*(1.-smoothstep(9.4,10.31,t));
        float gust=.42*sin(3.2*t+p.x*.31)+.44*sin(2.72*t+p.z*.56)+.95*gale;
        if(form.x==3.){
          float ripple=sin(11.*form.y-7.*t+position.x+2.*form.z);
          p.z+=form.y*(.38*ripple+.14*sin(t*13.-17.*form.y))*(.6+gale*.41);
          p.y+=form.y*(.1*ripple+.11*gust-.21);
        }else if(form.x==1.)p.x-=form.y*.22*gust;
        field=p;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform vec4 storm;
      uniform vec2 sealBurst;
      uniform sampler2D stone,mist;
      varying vec3 field,tag;
      void main(){
        float r=length(field.xz);
        float sunset=exp(-2.1*length(field.xz/max(.1,r)-vec2(-.43,-.902)));
        vec3 n=normalize(cross(dFdx(field),dFdy(field))+vec3(.00001));
        float rake=abs(dot(n,vec3(-.381,.231,-.89)));
        float haze=smoothstep(14.,86.,r);
        vec3 glow=vec3(.74,.21,.106)*sunset;
        vec3 deep=vec3(.035,.016,.061);
        vec3 color;
        if(tag.x<.5){
          vec3 m=texture2D(stone,field.xz*.13).rgb;
          float fine=texture2D(mist,field.xz*vec2(.007,.034)).r;
          float reed=smoothstep(.31,.81,fine+.46*m.r);
          color=deep+(.032+m.r)*vec3(.15,.076,.051)*(.46+1.7*rake);
          color+=glow*reed*(.09+1.34*rake);
          float pool=1.-smoothstep(-.61,.03,field.y+.34*m.g);
          color=mix(color,vec3(.083,.043,.113)+glow*(.33+1.7*reed),pool);
        }else if(tag.x<1.5){
          color=deep+vec3(.39,.14,.044)*tag.z*tag.y+glow*tag.y;
        }else if(tag.x<2.5){
          color=deep*.41+.086*glow*rake;
        }else {
          float trim=1.-smoothstep(.024,.054,abs(abs(tag.z-.5)-.371));
          float tear=texture2D(mist,vec2(tag.y*.047,tag.z*.083)).r;
          if(tear*tag.y*tag.y>.63)discard;
          color=mix(vec3(.075,.008,.029),vec3(.015,.014,.049),step(.5,fract(field.z*.017)));
          color+=vec3(.31,.093,.045)*trim+.29*glow*rake;
        }
        color+=glow*(.041+.39*haze);
        color=mix(color,vec3(.224,.093,.186)+glow*.48,haze*.84);
        color*=1.-.53*storm.z;
        color*=1.-vec3(.78,.73,.46)*sealBurst.x;
        color+=vec3(.19,.053,.29)*sealBurst.y*(1.-haze)*(.33+rake);
        gl_FragColor=vec4(color,1.);
      }`,
  })
  const field = new T.Mesh(shape, mat)
  field.name = 'Vesper Tempest · floodplain'
  parent.add(field)
  function update(a) {
    field.visible = a?.id === 'vesperal' && u.storm.value.y > 0.001
    if (!field.visible) return
    field.position.y = -15 * (1 - u.storm.value.y)
    field.rotation.y = a.yaw
  }
  update.dispose = () => {
    field.removeFromParent()
    shape.dispose()
    mat.dispose()
  }
  return update
}
