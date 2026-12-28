import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, TAU } from '../mesh'

// Grip at negative Y. The terminal apex is (0,1,0) in blade space, so
// translating the hilt by -axis lands the point on the judged coordinate.
function sword() {
  const parts = []
  function add(g, part) {
    const flat = g.index ? g.toNonIndexed() : g
    flat.deleteAttribute('uv')
    flat.computeVertexNormals()
    flat.setAttribute(
      'part',
      new T.Float32BufferAttribute(new Float32Array(flat.attributes.position.count).fill(part), 1),
    )
    parts.push(flat)
  }
  const profile = [
    [0, 0.028],
    [0.137, 0.076],
    [0.31, 0.056],
    [0.71, 0.034],
    [0.88, 0.014],
    [1, 0],
  ]
  add(
    surface(profile.length - 1, 4, (u, v, i) => {
      const [y, w] = profile[i]
      return [w * Math.cos(v * TAU), y, w * 0.65 * Math.sin(v * TAU)]
    }),
    0,
  )
  add(new T.CylinderGeometry(0.028, 0.005, 0.214, 6).translate(0, -0.091, 0), 1)
  for (const s of [-1, 1]) {
    add(
      new T.OctahedronGeometry(1)
        .scale(0.087, 0.021, 0.018)
        .rotateZ(-s * 0.46)
        .translate(s * 0.054, 0.032, 0),
      1,
    )
    add(
      new T.OctahedronGeometry(1)
        .scale(0.019, 0.152, 0.021)
        .rotateZ(-s * 0.26)
        .translate(s * 0.086, 0.064, 0),
      2,
    )
    add(new T.OctahedronGeometry(1).scale(0.043, 0.086, 0.031).translate(0, 0.019, s * 0.034), 2)
  }
  return mergeGeometries(parts)
}
export function iceSwords(layer) {
  return layer(
    'ice swords',
    36,
    sword(),
    `
    float c=cos(arc.w),s=sin(arc.w);
    vec3 p=position;
    p.xz=mat2(c,s,-s,c)*p.xz;
    world+=aroundY(arc.xyz)*p*at.w;
    state.w=part;
  `,
    `
    void main(){
      vec3 N=normalize(cross(dFdx(world),dFdy(world))+vec3(.00001));
      vec3 view=normalize(cameraPosition-world+vec3(.00001));
      float face=abs(dot(N,vec3(-.61,.42,.64)));
      float flank=1.-abs(dot(view,N));
      float ridge=filament(local.x,.0023);
      float edge=filament(local.z,.004);
      float cut=filament(local.y-abs(local.x)*1.8-.08,.005);
      vec2 crystal=ink(vec2(local.x*1.96,local.y*.41)+state.z,.085*clockFire);
      float shine=.64*smoothstep(.77,.91,face)+.55*flank*flank;
      float refraction=smoothstep(.34,.76,crystal.x+.69*local.x+.25*face);
      vec3 c=mix(vec3(.009,.061,.228),vec3(.084,.36,.72),refraction);
      c+=vec3(.27,.53,.73)*filament(crystal.x+.31*crystal.y-.66,.01);
      c+=vec3(.76,1.14,1.42)*(ridge+edge+cut+.62*shine+.29*state.y+.91*smoothstep(.7,.94,local.y));
      c*=.46+.66*crystal.y+.54*smoothstep(.51,.73,crystal.x);
      c+=vec3(.22,.46,.64)*step(.39,fract(3.*local.y+7.*local.x+crystal.x*.44))*(.45+face);
      if(state.w>.5)c=vec3(.037,.12,.46)+vec3(.44,.86,1.1)*(.56*face+shine);
      if(state.w>1.5)c=vec3(.17,.58,.97)*(.65+shine);
      paint(c,1.,state.x*sightline(world));
    }`,
    { solid: true, side: T.DoubleSide, declarations: 'attribute float part;' },
  )
}

// Tapered sheath, pulled in the opposite direction to the descending point.
// Narrow refractive streaks follow the same tilted axis all the way down.
export function frostWake(layer, small) {
  const trail = layer(
    'shearing frost',
    27,
    surface(small ? 4 : 9, 8, (u, v) => [Math.sin(v * TAU), u, Math.cos(v * TAU)]),
    `
    float h=position.y;
    float w=at.w*(.59+.54*sin(h*3.14159))*(1.-h*h);
    vec3 q=position*vec3(w,params.z,w);
    world+=aroundY(arc.xyz)*q;
    `,
    `
    void main(){
      float h=local.y;
      float a=atan(local.x,local.z+.00001);
      vec2 tex=ink(vec2(.1*a,.29*h-clockFire*1.09)+state.y,.36*clockFire);
      float filaments=smoothstep(.4,.69,tex.y+.17*cos(9.*a));
      float frost=(1.-h)*(1.-h)*(.09+.27*filaments+.135*tex.x);
      paint(vec3(.39,.88,1.39)*frost,frost*.72,state.x*sightline(world));
    }`,
    { side: T.DoubleSide },
  )
  const split = layer(
    'fractured ground ice',
    9,
    new T.CircleGeometry(1, 36).rotateX(-Math.PI / 2),
    `world+=position*at.w;`,
    `
    void main(){
      vec2 uv=local.xz;
      float r=length(uv);
      vec2 n=ink(uv*.53+state.y,.03*clockFire);
      float a=atan(uv.x,uv.y+.00001);
      float crack=abs(sin(7.*a+6.*n.x+1.4*n.y));
      float rim=exp(-17.*crack);
      float frost=(1.-smoothstep(.42,.98,r+.22*(n.x-.48)));
      vec3 c=vec3(.037,.132,.35)*(.54+n.y)+vec3(.53,1.35,1.85)*rim;
      paint(c,.73,state.x*frost);
    }`,
    { side: T.DoubleSide },
  )
  return { trail, split }
}
