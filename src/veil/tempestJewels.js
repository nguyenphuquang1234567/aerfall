import * as T from 'three'
import { surface, TAU } from '../mesh'
import { volume } from './witchfireVolume'
const { sin, cos, PI, abs } = Math
const dye = `
vec3 dye(float hue){
  return mix(mix(vec3(.53,.063,1.83),vec3(.019,.87,1.92),clamp(-hue,0.,1.)),
    vec3(1.83,.108,.73),clamp(hue,0.,1.));
}`

// Sweep a diamond cross-section along the engraved rails. The rosette,
// compass points, outer teeth and cursive petal knots sit at different depths.
function compass(small) {
  const points = [],
    indices = [],
    tags = [],
    rays = []
  let sector = -1
  function path(n, at, radius, kind) {
    let k = points.length / 3
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = at(i / n)
      const [a, b] = at(i / n + 0.0001)
      const r = typeof radius === 'function' ? radius(i / n) : radius
      const inv = r / Math.max(0.0000001, Math.hypot(a - x, b - y)),
        u = (a - x) * inv,
        v = (b - y) * inv
      points.push(x - v, y + u, z, x, y, z + r, x + v, y - u, z, x, y, z - r)
      tags.push(kind, kind, kind, kind)
      rays.push(sector, sector, sector, sector)
      if (i)
        for (let j = 0; j < 4; j++) {
          const h = k + j,
            m = k + ((j + 1) % 4)
          indices.push(h - 4, h, m, m, m - 4, h - 4)
        }
      k += 4
    }
  }
  function band(radius, width, z, key) {
    path(small ? 60 : 100, (t) => [cos(TAU * t) * radius, sin(TAU * t) * radius, z], width, key)
  }
  band(1, 0.012, 0, 1)
  band(0.965, 0.005, 0.024, 1)
  band(0.821, 0.009, -0.019, 1)
  band(0.782, 0.006, -0.026, 1)
  band(0.288, 0.01, 0.032, 2)
  band(0.192, 0.006, 0.063, 2)
  for (let i = 0; i < 8; i++) {
    sector = i
    const p = (i * PI) / 4,
      s = sin(p),
      c = cos(p)
    const point = (u, v, d) => [u * c - v * s, u * s + v * c, d]
    const size = i % 2 ? 0.63 : 1.14
    for (const side of [-1, 1]) {
      path(
        12,
        (t) =>
          point(
            0.104 + t * (size - 0.104),
            side * 0.105 * sin(PI * t) * (1.13 - t),
            0.048 - 0.115 * side * sin(PI * t),
          ),
        (t) => 0.009 + 0.014 * sin(PI * t),
        3,
      )
      path(
        small ? 9 : 17,
        (t) =>
          point(
            0.31 + 0.46 * sin(t * PI),
            side * (0.106 + 0.062 * sin(TAU * t)) * (1 - t),
            -0.13 + 0.13 * t,
          ),
        0.006,
        2,
      )
      path(3, (t) => point(0.746 + 0.279 * t, side * 0.065 * sin(t * PI), 0.039 * sin(t * PI)), 0.009, 1)
    }
    path(1, (t) => point(0.02 + size * t, 0, 0.06), 0.006, 3)
  }
  sector = -1
  for (let i = 0; i < 48; i++) {
    const p = ((i + 0.5) * TAU) / 48
    const at = (r, v) => [r * cos(p) - v * sin(p), r * sin(p) + v * cos(p), 0.014]
    const k = (i * 13) % 7,
      r = 0.89
    // Individual V, Y and rising stroke glyphs. All have a reverse face.
    path(2, (t) => at(0.849 + 0.079 * t, 0.018 * cos(t * TAU + k)), 0.008, 4)
    path(
      1,
      (t) => at(r + 0.039 * (k % 2 ? 1 : -1) * t, 0.018 * cos(PI + k) + t * (k % 3 ? -0.038 : 0.038)),
      0.007,
      4,
    )
    if (k > 2) path(1, (t) => at(0.944 - 0.022 * t, 0.023 - 0.042 * t), 0.005, 4)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('part', new T.Float32BufferAttribute(tags, 1))
  g.setAttribute('sector', new T.Float32BufferAttribute(rays, 1))
  g.setIndex(indices)
  return g
}
export function jewels(layer, small) {
  const seal = layer(
    'engraved astrolabes',
    12,
    compass(small),
    `
    // Vary the spoke count and piercing of each of the eight final seals.
    float key=arc.w;
    float spin=params.w*(part==2.?-.56:part==3.?.31:1.);
    if(sector>=0. && key>.5){
      float count=3.+mod(key,6.);
      spin+=sector*(6.283185/count-.785398);
      if(sector>=count || (part==3. && key==6.) || (part==2. && key==2.)){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
    }
    vec3 positionGate=position;
    // The ceiling gates have an open iris for the blades. Fold the
    // original petals back against the inner wall of the engraved rim.
    if(key<-.5) {
      float r=length(position.xy);
      float rim=part==3. ? .62+.2*r : part==2. ? .53+.17*r : r;
      positionGate.xy*=rim/max(r,.0001);
    }
    float c=cos(spin),s=sin(spin);
    vec3 p=positionGate;
    p.xy=mat2(c,s,-s,c)*p.xy;
    if(key>.5 && part==3.){
      if(mod(key,2.)==1.)p.xy*=.81;
      if(key==4.)p.xy*=1.17;
    }
    p.z*=arc.z;
    p.yz=mat2(cos(arc.y),sin(arc.y),-sin(arc.y),cos(arc.y))*p.yz;
    p.xz=mat2(cos(arc.x),-sin(arc.x),sin(arc.x),cos(arc.x))*p.xz;
    world+=at.w*p;
    state.w=key<-.5?-part:part;`,
    dye +
      `
    void main(){
      float r=length(local.xy);
      float a=atan(local.y,local.x+.00001);
      float flash=.5+.5*cos(6.*a+11.*r-5.*clockFire);
      float inner=1.-smoothstep(.16,.91,r);
      vec3 light=dye(state.y);
      if(state.w<0.){
        float line=state.w==-1.?1.32:state.w==-4.?.87:.54;
        paint((light+vec3(.19,.27,.25))*line*(.69+.31*flash),.64,state.x);
        return;
      }
      if(state.w==3.)light=mix(light,vec3(2.41,1.32,2.52),.38*inner+.17*flash);
      if(state.w==4.)light+=vec3(.31,.46,.32);
      float energy=.72+flash*.31+state.z*(.61-.35*quiet);
      paint(light*energy+vec3(.088,.071,.085),.67,state.x);
    }`,
    { declarations: 'attribute float part,sector;', side: T.DoubleSide },
  )
  const halo = volume(
    layer,
    'light through the glass',
    32,
    small ? 7 : 11,
    `
    radii*=vec3(1.,1.,1.);
  `,
    dye +
      `
    float visibility(vec3 p){return state.x;}
    vec4 medium(vec3 p){
      float r=dot(p,p);
      float core=exp(-51.*r);
      float glow=exp(-5.*r)*(1.-smoothstep(.55,1.,r));
      vec3 light=dye(state.y)*(.72+2.2*core)+vec3(2.8,2.01,2.54)*core;
      return vec4(light,(.23*glow+core*4.)*state.z);
    }`,
  )
  const glint = layer(
    'cut starlight',
    1100,
    new T.OctahedronGeometry(1),
    `
    vec3 p=position;
    p.y*=params.z;
    world+=aroundY(arc.xyz)*p*at.w;
  `,
    dye +
      `
    void main(){
      vec3 c=dye(state.y);
      if(state.y>1.2)c=vec3(2.64,.57,.106);
      paint(c*(1.34+abs(state.w))+vec3(.42,.39,.47),.19,state.x*smoothstep(.76,2.29,length(cameraPosition-world)+step(0.,state.w)*2.4));
    }`,
  )
  // A rising folded sheet with a thick rim and two eroding skirts.
  const surge = layer(
    'tidal front',
    4,
    surface(small ? 98 : 178, 16, (u, v) => [cos(u * TAU), v, sin(u * TAU)]),
    `
    float h=position.y;
    float az=atan(position.z,position.x+.00001);
    float crest=sin(h*3.141593);
    float ripple=sin(az*13.+clockFire*9.)+.44*cos(az*29.-clockFire*17.);
    float r=at.w-params.z*h+.12*ripple*crest;
    world.xz+=position.xz*r;
    world.y+=params.w*(.6*crest+.23*ripple*crest+.15*sin(6.283*h)+.11*sin(az*6.+h*7.+clockFire*3.));
  `,
    dye +
      `
    void main(){
      vec2 swirl=ink(local.xz*.66-vec2(clockFire*.06),clockFire*.9);
      float u=local.y, r=u+.19*(swirl.x-.5)+.11*(swirl.y-.5);
      float edge=exp(-43.*abs(r-.122))+.41*exp(-55.*abs(r-.37));
      float speed=(.26+swirl.y)*smoothstep(.23,.84,swirl.x);
      float mist=smoothstep(.0,.18,u)*(1.-smoothstep(.19,.99,u));
      float a=mist*speed+edge;
      float cover=clearFloor(world)*sightline(world);
      vec3 light=dye(state.y)*(.51+1.82*edge)+edge*vec3(1.7,.94,1.56);
      paint(light*a,.33*a,cover*state.x*smoothstep(.91,2.1,length(world-cameraPosition)));
    }`,
    { side: T.DoubleSide },
  )
  return { seal, halo, glint, surge }
}

// Midpoint displacement retains each resolved knuckle as the origin of
// smaller forks. Keep the crown and the actual impact point pinned.
export function lightning(layer, small) {
  const segment = layer(
    'forked discharge',
    6144,
    new T.CylinderGeometry(1, 1, 1, small ? 5 : 8, 1, true),
    `
    vec3 radial=vec3(position.x,0.,position.z);
    if(params.z<.5) radial=aroundY(arc.xyz)*radial;
    local=radial;
    float radius=mix(at.w,arc.w,.5+position.y);
    world+=position.y*arc.xyz+radius*radial;
    `,
    `
    void main(){
      vec3 view=normalize(cameraPosition-world+vec3(.00001));
      float grazing=abs(dot(view,normalize(local+vec3(.00001))));
      float core=state.y;
      vec3 heat=mix(vec3(.47,.027,1.16)*grazing*grazing,vec3(4.83,3.21,5.67),core);
      float power=state.x*mix(sightline(world),1.,state.w);
      paint(heat,.47*core,power);
    }`,
    { side: T.DoubleSide },
  )
  const points = (n) => Array.from({ length: n + 1 }, () => new T.Vector3())
  const trunk = points(64),
    branch = points(16),
    hair = points(8)
  const tip = new T.Vector3()
  let seed = 0
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return seed / 2147483648
  }
  function line(list, n, a, b, width, power, level, head = 1, tail = 0) {
    const span = a.distanceTo(b)
    const down = +(abs(b.y - a.y) > 0.49 * span)
    list[0].copy(a)
    list[n].copy(b)
    let amplitude = span * (level ? 0.175 : 0.112)
    for (let stride = n; stride >= 2; stride >>= 1) {
      for (let i = 0; i < n; i += stride) {
        const p = list[i + (stride >> 1)]
        p.lerpVectors(list[i], list[i + stride], 0.5)
        p.x += noise() * amplitude
        p.y += noise() * amplitude * (down ? 0.39 : 1)
        p.z += noise() * amplitude
      }
      amplitude *= 0.575
    }
    let prev = width
    for (let i = 1; i <= n; i++) {
      const p = list[i - 1],
        q = list[i]
      const x = (p.x + q.x) * 0.5,
        y = (p.y + q.y) * 0.5,
        z = (p.z + q.z) * 0.5
      const dx = q.x - p.x,
        dy = q.y - p.y,
        dz = q.z - p.z
      const w = width * (0.98 + 0.25 * noise()) * (1 - ((level ? 0.96 : 0.28) * i) / n)
      const along = i / n
      const hot = power * Math.max(0, Math.min(1, (head - along) * 12 + 1, (along - tail) * 14))
      if (hot > 0.003) {
        if (!level) segment(x, y, z, prev * 4.6, hot * 0.32, 0, down, 0, dx, dy, dz, w * 4.6)
        segment(x, y, z, prev, hot, 1, down, 0, dx, dy, dz, w)
      }
      prev = w
    }
  }
  return (a, b, width, key, power, head = 1, tail = 0) => {
    if (power < 0.003 || width < 0.0001) return
    seed = Math.imul(key + 17, 179459213)
    const span = a.distanceTo(b)
    const n = span < 2.7 ? 16 : small ? 32 : 64
    line(trunk, n, a, b, width, power, 0, head, tail)
    const count = span < 2.7 ? 2 : small ? 5 : 9
    const sign = b.y < a.y ? -1 : 1
    for (let j = 0; j < count; j++) {
      const origin = 1 + Math.floor(((n - 2) * (j + 0.5 + 0.39 * noise())) / count)
      const p = trunk[origin]
      const length = Math.max(0, Math.min(1, (head - origin / n) * 6))
      const bright = power * Math.max(0, Math.min(1, (origin / n - tail) * 9)) * length
      const reach = span * (0.12 + 0.092 * noise())
      const theta = 2.4 * j + key * 0.9 + noise()
      tip.set(
        p.x + cos(theta) * reach,
        p.y + sign * reach * (0.7 + 0.57 * noise()),
        p.z + sin(theta) * reach,
      )
      if (sign < 0 && a.y > 2) tip.y = Math.max(b.y + 0.08, tip.y)
      line(branch, 16, p, tip, width * 0.39, bright * 0.71, 1, length)
      if (small || reach < 0.56) continue
      for (let k = 0; k < 2; k++) {
        const root = branch[4 + 6 * k]
        const angle = theta + (k ? 1.1 : -1.3)
        tip.set(
          root.x + 0.42 * reach * cos(angle),
          root.y + sign * reach * 0.29,
          root.z + 0.42 * reach * sin(angle),
        )
        line(hair, 8, root, tip, width * 0.15, bright * 0.48, 2, Math.max(0, length * 2 - 1))
      }
    }
  }
}

// The last eight seals break open along their spokes. Each shard of light
// has a fluted, narrowing section and drifts away from its own origin.
export function releaseLight(layer, small) {
  const ray = layer(
    'splitting beams',
    184,
    surface(7, 5, (u, v) => [Math.cos(v * TAU), u, Math.sin(v * TAU)]),
    `
    float h=position.y;
    float w=at.w*(.07+.98*sin(3.141593*h))*(1.-.79*h);
    vec3 p=position*vec3(w,length(arc.xyz),w);
    mat3 basis=aroundY(arc.xyz);
    world+=basis*p;
    vec3 normalRay=basis*vec3(position.x,0.,position.z);
    local.xz=vec2(abs(dot(normalRay,normalize(cameraPosition-world+vec3(.00001)))),params.y);
    `,
    `
    void main(){
      float h=local.y;
      float streak=sin(3.141593*h);
      float hot=smoothstep(.08,.5,streak);
      vec3 c=mix(vec3(.29,.113,1.56),vec3(1.68,1.21,2.38),state.y);
      vec2 n=ink(vec2(.091*h+state.y,.11*local.x+.35*h-.86*clockFire),.47*clockFire);
      float edge=local.x*local.x*(.14+smoothstep(.11,.76,n.x));
      float fade=state.x*edge*streak*hot*mix(1.,clearFloor(world)*sightline(world),state.z);
      paint(c*(1.-.63*h),.16,fade*(1.-.55*quiet));
    }`,
    { side: T.DoubleSide },
  )
  // A swept pressure sheet with two hot caustics and a translucent wake.
  // The wave breaks into eight inclined lobes only at the perimeter.
  const wave = layer(
    'diffracted wave front',
    2,
    surface(small ? 132 : 256, small ? 20 : 36, (u, v) => [Math.cos(TAU * u), v, Math.sin(TAU * u)]),
    `
    float h=position.y;
    float a=atan(position.z,position.x+.00001);
    float tooth=pow(max(.0001,.5+.5*cos(8.*a+params.w)),4.);
    float ripple=sin(17.*a+clockFire*9.)+.46*cos(29.*a-clockFire*19.);
    float crest=sin(3.141593*h);
    float fold=params.y*crest*(.21+1.19*tooth+.33*ripple);
    float r=at.w-h*params.z+crest*(.031*ripple+.59*fold);
    world.xz+=position.xz*r;
    world.y+=fold+.086*crest+.032*sin(6.283*h)+.031*ripple*crest;
    `,
    `
    uniform sampler2D sceneColor;
    void main(){
      vec2 n=ink(.53*local.xz+vec2(.33*local.y,-clockFire*.19),clockFire*.39);
      float h=local.y;
      float folded=state.y;
      float u=h+(.024+.132*h+.34*folded)*(n.x-.5)+.086*h*(n.y-.5);
      float edge=exp(-63.*abs(u-.124))+.88*exp(-59.*abs(u-.491));
      float veil=sin(h*3.14159)*(1.-h)*(.29+.76*n.y);
      float foam=veil*smoothstep(.31,.78,n.x);
      vec2 uv=gl_FragCoord.xy/size+.023*(n-.5)*veil;
      vec3 glass=texture2D(sceneColor,clamp(uv,.002,.998)).rgb;
      vec3 c=vec3(.135,.068,.61)*(.53*veil+foam);
      c+=vec3(1.14,.78,2.33)*edge+vec3(.26,.13,1.36)*exp(-13.*abs(u-.133));
      c+=vec3(.31,.14,1.28)*exp(-14.*abs(u-.492));
      c+=vec3(.45,.19,.82)*foam*folded+glass*.24*veil;
      float vis=mix(1.,sightline(world)*clearFloor(world),smoothstep(14.98,15.18,clockFire));
      vis*=smoothstep(.0,.081,h)*(1.-smoothstep(.74,1.,h));
      paint(c,.53*edge+.41*veil,state.x*vis*(1.-.51*quiet)*smoothstep(.56,1.47,length(world-cameraPosition)));
    }`,
    { side: T.DoubleSide },
  )
  const flare = volume(
    layer,
    'light scattering from the broken seals',
    1,
    small ? 10 : 19,
    `radii*=vec3(1.,.81,1.);`,
    `
    float visibility(vec3 p){return state.x*(1.-.71*quiet);}
    vec4 medium(vec3 p){
      vec3 q=p;
      float d=length(q);
      vec4 n=noiseAt(q*.61-vec3(.33,.95,.11)*clockFire);
      vec4 v=noiseAt(q*1.41+n.gbr*.27);
      float r=d+.35*n.r+.22*v.b;
      float core=exp(-8.*d*d);
      float edge=exp(-26.*abs(.47-r));
      vec3 c=mix(vec3(.23,.086,.92),vec3(1.57,.82,2.23),core+.19*edge);
      float fog=(1.-smoothstep(.24,.96,r))*(1.-smoothstep(.61,1.,d));
      return vec4(c,fog*(.46+.53*edge+core*2.71));
    }`,
  )
  return { ray, wave, flare }
}
