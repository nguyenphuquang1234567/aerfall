// The figure sealed inside the bell. All geometry is authored once in the
// same frame as the bronze, +Z towards the congregation. No image planes.
import * as T from 'three'
import { workshop } from './nave'
import { contact, brush } from './filigree'
import { rng } from '../mesh'

const { sin, cos, PI, abs, pow, exp } = Math
const tau = 2 * PI
const curve = (n, f) => Array.from({ length: n + 1 }, (_, j) => f(j / n))
const origin = [0, 0, 0]
function grid(tile, n, m, part, fn, anchor = origin, phase) {
  const rows = []
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) rows.push(fn(i / n, j / m))
  tile(rows, n, m, part, anchor, phase)
}

function angel(small) {
  const { tile, rib, finish } = workshop(),
    random = rng(1441)
  const face = 0,
    veil = 1,
    edge = 2,
    crown = 3,
    feather = 4,
    vane = 5,
    barb = 6
  // Bone china. The jaw tapers towards a small chin. Actual cheek, eye
  // socket, nose bridge, philtrum and brow relief stay visible from the side.
  grid(tile, small ? 30 : 52, small ? 48 : 86, face, (u, v) => {
    const a = tau * (v - 0.5),
      b = PI * (u - 0.5),
      k = cos(b),
      h = sin(b)
    const x = 1.66 * k * sin(a) * (1 + 0.29 * Math.min(0, h)),
      y = 2.04 * h
    const q = abs(x)
    const swell = (dx, dy, w, h) => exp(-((dx / w) ** 2 + (dy / h) ** 2))
    const z =
      1.41 * k * cos(a) +
      Math.max(0, cos(a)) ** 2 *
        (0.25 * swell(x, y + 0.17, 0.23, 0.74) +
          0.27 * swell(x, y + 0.53, 0.26, 0.21) +
          0.17 * swell(q - 0.72, y + 0.55, 0.61, 0.43) -
          0.13 * swell(q - 0.71, y - 0.09, 0.49, 0.24) +
          0.14 * swell(x, y + 1.07, 0.52, 0.2) +
          0.11 * swell(x, y + 1.59, 0.6, 0.37))
    return [x, 6.33 + y, z + 0.74]
  })
  // The mourning hood is open at the front. Its pleats sweep down into
  // the mouth of the fallen bell and split into ribbons as it ascends.
  const hood = (u, v) => {
    const a = 0.79 + 0.21 * u + v * (tau - 1.58 - 0.42 * u),
      h = 1 - u
    const r =
      (1.94 + 2.38 * u * u + 0.21 * sin(19 * a + 3 * u) + 0.11 * sin(11 * a - u)) *
      (0.11 + 0.89 * Math.min(1, Math.sqrt(u * 5.4)))
    return [sin(a) * r, 8.82 - 8.79 * u + 0.28 * sin(a * 8) * u ** 3, cos(a) * r + 0.59 + u * 0.58]
  }
  grid(tile, small ? 18 : 33, small ? 58 : 108, veil, hood)
  for (const s of [0, 1]) {
    rib(
      curve(32, (t) => hood(t, s)),
      0.088,
      edge,
    )
    rib(
      curve(32, (t) => hood(t, 0.012 + 0.976 * s)),
      0.024,
      edge,
    )
  }
  // Crown of seven lancets, with a long teardrop suspended on the brow.
  for (let j = -3; j <= 3; j++) {
    const a = j * 0.417,
      x = 1.77 * sin(a),
      z = 0.62 + 1.65 * cos(a),
      h = 7.06 + 0.48 * abs(sin(a))
    const tip = [3.31 * sin(a), 10.92 - 1.19 * abs(sin(a)) - 0.59 * (j % 2 !== 0), z - 0.94]
    const base = [x, h, z],
      mid = [x * 1.21, h + 1.49, z - 0.26]
    const pts = [
      base,
      [mid[0] - 0.42 * cos(a), mid[1], mid[2] + 0.42 * sin(a)],
      tip,
      [mid[0] + 0.42 * cos(a), mid[1], mid[2] - 0.42 * sin(a)],
      base,
    ]
    rib(pts, 0.068, edge, 6)
    grid(tile, 8, 6, crown, (t, v) => {
      const k = sin(PI * t) * 0.29
      return [
        x + (tip[0] - x) * t + cos(v * tau) * k,
        h + (tip[1] - h) * t,
        z + (tip[2] - z) * t + 0.14 + sin(v * tau) * k * 0.6,
      ]
    })
  }
  rib(
    curve(42, (t) => [
      1.84 * sin(3.5 * t - 1.75),
      7.03 + 0.62 * abs(sin(3.5 * t - 1.75)),
      0.67 + 1.65 * cos(3.5 * t - 1.75),
    ]),
    0.077,
    edge,
  )
  // Three ranks of pinions per wing. Each one has a tapered rachis, two
  // cambered vanes with split tips and its own delayed unfurling phase.
  for (const side of [-1, 1]) {
    for (let rank = 0; rank < 3; rank++) {
      const count = (small ? 12 : 17) - rank * 2
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1),
          phase = random()
        const start = [
          side * (1.26 + 0.41 * t + 0.94 * rank),
          3.73 + 2.96 * t + 0.19 * rank,
          -1.61 + 0.92 * rank,
        ]
        const end = [
          side * (4.34 + 8.59 * sin(t * 1.82) + 0.79 * phase) * (1 - 0.185 * rank),
          1.2 + 11.41 * t * t + 0.87 * phase - rank * 0.86,
          -0.32 - 2.53 * t + 1.34 * sin(t * PI) + rank * 1.11 + phase * 0.62,
        ]
        const span = (u, v) => {
          const w = v * 2 - 1,
            width = (0.97 + 0.21 * phase) * pow(Math.max(0.00001, sin(PI * u)), 0.63) * (1 - 0.44 * u)
          const serration = u > 0.49 && abs(w) > 0.91 ? 0.24 * pow(abs(sin(31 * u + phase * 7)), 4) : 0
          const s = width * w * (1 - serration)
          return [
            start[0] + (end[0] - start[0]) * u + side * (sin(u * PI) * 0.21 - s * t),
            start[1] + (end[1] - start[1]) * u + sin(u * PI) * (2.81 - 3.33 * t) + s * (1.04 - 0.37 * t),
            start[2] + (end[2] - start[2]) * u + 0.68 * sin(PI * u) - 0.58 * abs(s) + 0.16 * s,
          ]
        }
        grid(tile, small ? 12 : 24, 6, rank === 0 ? feather : vane, span, start, phase)
        if (!small || i % 2 === 0) {
          grid(
            tile,
            10,
            1,
            barb,
            (u, v) => {
              const p = span(u * 0.95, 0.5 + (v - 0.5) * 0.039)
              p[2] += 0.048
              return p
            },
            start,
            phase,
          )
        }
      }
    }
    // Blade-shaped temple ornaments and drop earrings, above the wing roots.
    for (let i = 0; i < 3; i++) {
      const x = 1.49 + i * 0.19,
        z = 1.68 - i * 0.31
      rib(
        [
          [x * side, 6.91, z],
          [side * (x + 0.48), 6.13, z + 0.07],
          [side * (x + 0.14), 4.29 - i * 0.48, z + 0.21],
          [side * (x - 0.04), 6.04, z],
          [side * x, 6.91, z],
        ],
        0.043,
        edge,
      )
    }
  }
  // A broken aureole of individual organ pipes behind the face.
  for (let i = -12; i <= 12; i++) {
    const a = (i * PI) / 25,
      r = 4.81 + (i % 2 === 0 ? 0.16 : 1.29) + 0.74 * random()
    grid(tile, 3, 6, edge, (u, v) => {
      const w = sin(v * tau) * 0.105 * (1 - u * u)
      return [
        sin(a) * (2.41 + u * (r - 2.41)) + w * cos(a),
        6.09 + cos(a) * (2.41 + u * (r - 2.41)) - w * sin(a),
        -1.04 + 0.14 * cos(v * tau) * (1 - u * u),
      ]
    })
  }
  return finish()
}

const awakening = `
attribute vec4 stamp;
attribute vec3 pivot;
uniform float toll,quiet;
varying vec4 art;
varying vec3 world,local,N;
varying float strength;
void main(){
 float t=toll;
 local=position;art=stamp;
 vec3 p=position;
 float open=smoothstep(.016,.51,t);
 float die=smoothstep(.83,1.51,t);
 float wing=step(3.5,stamp.x);
 float phase=smoothstep(.097+.084*stamp.y,.49+.116*stamp.y,t);
 float tilt=.54*(1.-open)-.18+.047*sin(t*4.)+.65*die;
 float k=mix(open,phase,wing);
 vec3 n=normal;
 if(wing>.5){
   float d=abs(p.x)-1.3;
   float a=sign(p.x)*((1.-phase)*.82-.36*die+.042*sin(t*5.+d*.26)*(1.-quiet));
   mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
   p-=pivot;
   p.xy=spin*p.xy;
   n.xy=spin*n.xy;
   p.x*=.38+.62*phase;
   p.z+=.19*d*sin(t*6.-stamp.w*2.+stamp.y*.29)*(1.-.66*quiet);
   p+=pivot;
   p.y+=.21*d*(1.-phase);
   p.xz*=1.+.071*die;
 }else{
   float weight=smoothstep(2.,5.7,p.y);
   p.y-=6.33;
   tilt*=weight;
   mat2 spin=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
   p.yz=spin*p.yz;
   n.yz=spin*n.yz;
   p.y+=6.33;
   if(stamp.x==1.)p.z+=.23*(1.-weight)*sin(7.*p.x+6.*t);
 }
 float rise=smoothstep(.014,.41,t);
 p*=vec3(.26+.74*k,.21+.79*rise,.28+.72*rise);
 p.y+=.62*sin(4.*t-.21)*rise + (1.-rise)*1.48 + die*1.42;
 strength=smoothstep(.005,.102,t)*(1.-smoothstep(1.05,1.53,t));
 world=(modelMatrix*vec4(p,1.)).xyz;
 N=mat3(modelMatrix)*n;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const mourning = `
${contact}
${brush}
uniform float toll;
varying vec4 art;
varying vec3 world,local,N;
varying float strength;
void main(){
 float gap=separation();
 if(gap<-.018||strength<.005)discard;
 vec3 norm=normalize(N+vec3(1e-5)), eye=normalize(cameraPosition-world+vec3(1e-5));
 float rim=pow(max(.0001,1.-abs(dot(norm,eye))),2.4);
 float key=.5+.5*dot(norm,normalize(vec3(-.43,.61,.69)));
 float gleam=pow(max(.001,abs(dot(norm,normalize(eye+vec3(.21,.5,-.2))))),14.);
 float part=art.x;
 vec2 uv=art.zw;
 vec2 soot=ink(vec2(local.x*.12+local.z*.083,local.y*.129-.41*toll),.64*toll);
 float dissolve=smoothstep(.84,1.51,toll);
 float mask=soot.x+.23*soot.y+.32-1.21*dissolve-.018*abs(local.x);
 if(mask<.0)discard;
 vec3 ruby=vec3(1.69,.018,.112),gold=vec3(1.17,.52,.17),pearl=vec3(2.7,1.64,1.21);
 vec3 c=vec3(.012,.002,.029);
 if(part<.5){
   vec2 f=vec2(abs(local.x),local.y-6.33);
   float q=(f.x-.692)*1.76;
   float lid=f.y-.051-.089*q-.107*q*q;
   float w=clamp(1.-q*q,0.,1.);
   float awaken=smoothstep(.35,.56,toll)*(1.-smoothstep(.91,1.17,toll));
   float socket=filament(lid,.027+.107*w*awaken)*(1.-smoothstep(.88,1.11,abs(q)));
   float tear=filament(f.x-.777+.019*sin(f.y*8.),.028)*(1.-smoothstep(-.23,.08,f.y))*smoothstep(-1.47,-1.27,f.y);
   float lip=filament(f.y+1.06-.116*f.x*f.x,.018)*(1.-smoothstep(.26,.44,f.x));
   float brow=filament(lid-.42+.09*q,.035)*(1.-smoothstep(.53,1.,abs(q)));
   float porcelain=clamp(.38+.33*key+.21*abs(norm.z)+.14*soot.y-.48*rim,0.,1.);
   c=mix(vec3(.11,.018,.069),vec3(1.17,.91,.804),porcelain);
   c*=.58+.42*smoothstep(-1.93,-.76,f.y);
   c*=1.-.48*exp(-9.*abs(lid))-.16*exp(-8.*abs(f.y+.74));
   c=mix(c,vec3(.014,.001,.016),max(max(socket,tear),max(brow,lip)));
   c+=ruby*socket*awaken*(.13+1.42*exp(-5.*abs(q)));
   c+=ruby*awaken*exp(-9.*abs(lid)-2.9*abs(q))*.28;
   c*=1.-.69*smoothstep(.71,1.72,f.y);
   c=mix(c,vec3(.11,.018,.063),.79*smoothstep(1.04,1.53,f.x+.11*soot.x));
   c+=pearl*filament(q,.027)*socket*awaken;
   c+=ruby*tear*awaken*.27;
   c+=gold*filament(f.x+.39*abs(f.y-.63)-.12,.019);
 }else if(part<1.5){
   c+=vec3(.034,.011,.069)*key+vec3(.35,.07,.13)*(rim+.36*gleam)*soot.x;
   c+=ruby*.31*smoothstep(.4,.87,soot.y)*smoothstep(.4,.9,uv.y);
 }else if(part<2.5){
   c=gold*(.18+.31*key+.62*rim+.47*gleam)+vec3(.33,.06,.11)*soot.x;
 }else if(part<3.5){
   c=ruby*(.08+.43*rim+.41*gleam)+pearl*gleam*.3;
 }else{
   float v=abs(uv.x-.5)*2.,u=uv.y;
   float rachis=filament(v,.014);
   float fringe=smoothstep(.81,1.,v);
   float line=sin(109.*u-9.*v+2.*sin(21.*u+art.y));
   if(v>.83&&line>.81&&u>.51)discard;
   float blade=smoothstep(.31,.92,u)*(.29+.71*soot.y);
   float under=part<4.5?.97:.42;
   c+=vec3(.092,.016,.121)*(.28+.39*key+.18*line+.21*rim)*(.25+u);
   c+=vec3(.38,.001,.052)*blade*blade*under*(.72+.28*line);
   c+=ruby*(fringe*.37+rachis*.18)*blade;
   c+=vec3(.81,.26,.31)*filament(v-.963,.012)*(.083+.65*blade);
   c*=.32+.74*smoothstep(.34,.98,u);
   c+=ruby*.71*filament(u-.78-.17*sin(7.*art.y+v*.66),.012)*smoothstep(.41,.73,soot.y);
   if(part>5.5)c=mix(vec3(.096,.021,.079),gold,.49*blade);
 }
 float backlight=exp(-14.*abs(mask));
 c+=mix(ruby,pearl,.21)*backlight*.59;
 c+=vec3(.119,.01,.064)*rim*smoothstep(.07,.24,toll)*(1.-smoothstep(.28,.84,toll));
 gl_FragColor=vec4(min(c,vec3(4.8)),strength*sightline(world)*smoothstep(-.02,.13,gap));
}`

// Black glass, individually cut in the shape of the lost window. Three
// staggered banks interlock across the entire width of a marked path.
function splinters(small) {
  const { tile, finish } = workshop(),
    rand = rng(721)
  const count = small ? 17 : 26
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < count; k++) {
      const r = rand(),
        side = j - 1,
        z = 26.8 * ((k + rand() * 0.69) / count - 0.5)
      const root = [side * 0.88 + 0.31 * (rand() - 0.5), 0.015, z]
      const sign = z > 0 ? -1 : 1,
        h = (1.29 + 1.67 * r) * (1 - 0.4 * abs(side))
      const tilt = side * (0.13 + rand() * 0.11),
        lean = sign * (0.4 + rand() * 0.92)
      const width = 0.36 + 0.21 * rand()
      const section = [
        [-0.9, 0.03],
        [0, 0.97],
        [0.46, 0.82],
        [0.86, 0.31],
        [1, 0.01],
      ]
      grid(
        tile,
        4,
        6,
        7,
        (u, v) => {
          const [f, w] = section[Math.round(u * 4)]
          return [
            root[0] + f * tilt + width * w * cos(v * tau),
            h * f,
            z + lean * f + 0.86 * w * sin(v * tau),
          ]
        },
        root,
        r,
      )
    }
  return finish()
}

// Each falling reliquary has real fluted stone, recessed windows, a
// capstone, eight ribbed prongs and a sharp central pendant.
function reliquary(small) {
  const { cast, rib, tile, finish } = workshop()
  cast(
    0,
    0,
    [
      [0, 0.005],
      [1.76, 0.3],
      [2.03, 0.32],
      [2.46, 0.46],
      [2.95, 0.4],
      [6.78, 0.43],
      [7.39, 0.29],
      [9.11, 0.002],
    ],
    16,
    0,
    0.21,
  )
  for (const [h, r] of [
    [1.91, 0.36],
    [2.23, 0.47],
    [2.45, 0.53],
    [3.02, 0.484],
    [6.66, 0.49],
    [6.99, 0.48],
    [7.16, 0.45],
  ]) {
    cast(
      0,
      0,
      [
        [h - 0.11, r - 0.082],
        [h - 0.026, r],
        [h + 0.047, r + 0.026],
        [h + 0.13, r - 0.041],
      ],
      16,
      1,
      0.09,
    )
  }
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8
    const at = (x, y, z) => [sin(a) * z + cos(a) * x, y, cos(a) * z - sin(a) * x]
    const s = j % 2 === 0 ? 1 : 0.79
    grid(
      tile,
      6,
      8,
      0,
      (u, v) => {
        const h = u * 6.21 + 0.04 + (1 - s) * 1.68
        const r = 0.49 + 0.34 * (1 - u) * s + 0.19 * sin(PI * u * 1.41)
        const w = [0.004, 0.065, 0.122, 0.146, 0.112, 0.047, 0.001][Math.round(u * 6)]
        return at(w * cos(v * tau), h, r + w * sin(v * tau))
      },
      origin,
      j / 8,
    )
    rib(
      [at(0, 0.64, 0.927 * s), at(0, 2.11, 1.036 * s), at(0, 3.55, 0.919 * s), at(0, 5.22, 0.54 * s)],
      0.027,
      1,
      5,
    )
    const arc = [
      at(0, 2.5, 0.58),
      at(0.145, 3.18, 0.54),
      at(0.142, 5.61, 0.54),
      at(0, 6.57, 0.58),
      at(-0.142, 5.61, 0.54),
      at(-0.145, 3.18, 0.54),
      at(0, 2.5, 0.58),
    ]
    rib(arc, 0.037, 1, 5)
    grid(tile, small ? 5 : 10, 4, 2, (u, v) =>
      at(0.135 * sin(PI * u) * cos(tau * v), 2.63 + u * 3.81, 0.528 + 0.053 * sin(PI * u) * sin(tau * v)),
    )
    rib([at(0, 6.02, 0.53), at(0, 7.18, 0.71), at(0, 8.03, 0.59)], 0.045, 1, 6)
  }
  return finish()
}

const fallVert = `
uniform float age,echo;
attribute vec3 pivot;
attribute vec4 stamp;
varying vec3 world,local,N;
varying vec4 art;
varying float amount;
void main(){
 vec3 p=position;local=p;art=stamp;
 vec3 n=normal;
 #ifdef GLASS
   float f=age+.062-.004*(13.4-abs(pivot.z))-.033*stamp.y;
   float rise=smoothstep(-.117,.002,f);
   float crack=smoothstep(.045,.51,f);
   float turn=sign(pivot.z)*(.24*(1.-rise)-crack*(.29+stamp.y));
   vec3 offset=p-pivot;
   offset.y*=.04+rise;
   offset.zy=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*offset.zy;
   p=pivot+offset;
   p.y+=-.18*(1.-rise)+crack*(1.7*stamp.y-4.27*crack);
   amount=rise*(1.-smoothstep(.18,.48,f));
   p=(instanceMatrix*vec4(p,1.)).xyz;
   n=mat3(instanceMatrix)*n;
 #else
   float down=clamp((age+.31)/.31,0.,1.);
   float collapse=smoothstep(.084,.78,age+.086*(1.-echo));
   float torque=.74*(1.-down*down)-.049*sin(age*25.)*smoothstep(-.02,.07,age);
   mat2 turn=mat2(cos(torque),sin(torque),-sin(torque),cos(torque));
   p.xz=turn*p.xz;
   n.xz=turn*n.xz;
   p.y*=.75+.44*echo;
   p.y+=16.8*(1.-down*down)-.72*smoothstep(-.037,.034,age);
   p.xz*=1.-.54*collapse;
   p.y-=2.96*collapse;
   amount=smoothstep(-.31,-.16,age)*(1.-smoothstep(.39,.78,age));
 #endif
 world=(modelMatrix*vec4(p,1.)).xyz;
 N=mat3(modelMatrix)*n;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fallFrag = `
${brush}
${contact}
uniform float age,echo;
uniform sampler2D sceneColor;
varying vec3 world,local,N;
varying vec4 art;
varying float amount;
void main(){
 float gap=separation();
 if(world.y<0.||gap<-.02||amount<.004)discard;
 vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-world+vec3(.00001));
 float rim=pow(max(.001,1.-abs(dot(n,v))),2.8);
 float shine=pow(max(.001,abs(dot(n,normalize(v+vec3(.68,.63,.19))))),15.);
 vec2 noise=ink(vec2(local.x*1.58+local.z*.71,local.y*.264+.79*age),.65*age);
 float crack=noise.x+.26*noise.y-.11-smoothstep(.12,.71,age)*.82;
 vec3 ruby=vec3(1.88,.015,.099),ivory=vec3(2.1,1.21,.64);
 float pulse=(1.-smoothstep(.02,.24,abs(age)))*(1.-quiet*.74);
 
 vec3 c;
 #ifdef GLASS
   float facet=abs(fract(art.z*6.+.5)-.5);
   float rimLine=filament(facet,.013);
   vec3 pane=mix(vec3(.217,.001,.034),vec3(.057,.007,.273),smoothstep(.32,.82,art.y));
   c=pane*(.21+.62*noise.y+.81*rim+.62*pulse)*(.36+.84*art.w);
   float lead=abs(fract(art.w*3.+art.z*1.61)-.5);
   c+=ivory*(.22*rimLine+.32*shine+.063*filament(lead,.024));
   c+=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+n.xy*.022,.001,.999)).rgb*.083;
   c+=vec3(.96,.27,.09)*smoothstep(.83,1.,art.w);
 #else
   if(crack<0.)discard;
   c=vec3(.012,.003,.031)+vec3(.134,.041,.184)*(.21*noise.y+rim+.62*shine);
   if(art.x==1.)c=vec3(.86,.32,.106)*(.12+.18*noise.y+.37*rim+.88*shine);
   if(art.x==2.){
      float iris=abs(art.w-.49)+abs(art.z-.5)*.43;
      c=ruby*(.41+noise.y)+ivory*(filament(iris-.22,.019)+filament(art.z-.5,.033));
   }
   c+=ruby*(.013+.14*rim)*noise.y;
   c+=ruby*exp(-12.*abs(crack));
   c+=ivory*(.58*shine+.11*rim)*pulse;
 #endif
 float contactGlow=1.-smoothstep(.02,.34,gap);
 c+=vec3(.91,.051,.086)*contactGlow*(.46+pulse);
 float a=amount*sightline(world)*smoothstep(-.02,.11,gap)*clearFloor(world);
 if(a<.02)discard;
 gl_FragColor=vec4(min(c,vec3(4.8)),a);
}`

// The rubble is solid chipped masonry, the ash is a second mesh of folded
// lobes. Each particle has a full ballistic arc, a short skid and a rest.
function debris(small, dust) {
  const { tile, finish } = workshop(),
    rand = rng(dust ? 671 : 277)
  const count = dust ? (small ? 34 : 61) : small ? 53 : 104
  for (let j = 0; j < count; j++) {
    const a = j * 2.39996,
      scale = 0.44 + 0.69 * rand(),
      p = [sin(a), rand(), cos(a)]
    if (dust) {
      const phase = rand() * tau
      grid(
        tile,
        small ? 6 : 10,
        small ? 11 : 17,
        0,
        (u, v) => {
          const x = cos(v * tau) * sin(PI * u),
            z = sin(v * tau) * sin(PI * u),
            y = cos(u * PI)
          const k =
            scale * (1 + 0.17 * sin(x * 5 + phase) * sin(z * 6 - y * 5) + 0.09 * cos(x * 7 + y * 3))
          return [x * k, y * k, z * k]
        },
        p,
        rand(),
      )
    } else {
      const length = scale * (0.68 + rand()),
        height = 0.29 + 0.46 * rand(),
        lean = rand() - 0.5
      const stone = j % 4 === 0
      grid(
        tile,
        4,
        5,
        stone ? 0 : 1,
        (u, v) => {
          const r = [0, 0.86, 1, 0.74, 0][Math.round(u * 4)]
          const d = length * r * (0.82 + 0.17 * cos(2 * tau * v))
          return [
            (stone ? 0.67 : 0.27) * d * cos(tau * v) + lean * u * length,
            (u - 0.5) * height * 2.3,
            d * sin(tau * v) * (stone ? 0.74 : 0.056),
          ]
        },
        p,
        rand(),
      )
    }
  }
  return finish()
}
const debrisVert = `
attribute vec4 stamp;
attribute vec3 pivot;
uniform float age,burst;
varying vec3 world,N,q;
varying vec3 style;
void main(){
 float k=stamp.y,r=pivot.y;
 vec2 axis=pivot.xz;
 float t=max(0.,age+.044-.103*r);
 float v=1.-exp(-t*(3.3+k*3.));
 vec3 p=position;
 float end=1.-smoothstep(.54+k*.13,1.21+.41*r,t);
 float scale=smoothstep(.0,.091,t)*end;
 vec3 n=normal;
 float d,y;
 #ifdef DUST
   d=mix(13.41-(1.08+4.56*k)*v,(1.12+4.42*r)*v,burst);
   y=(.06+.47*r+1.21*k*v)*(.73+.44*burst);
   float a=1.6*k+t*.86;
   p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
   p*=scale*(.57+v*1.42);
   p.y*=.68+.29*r;
 #else
   float air=.31+.59*k;
   float bounce=max(0.,t-air);
   float fly=min(1.,t/air);
   d=mix(13.24-(.68+5.51*r)*v,(2.43+3.79*r)*v,burst);
   y=fly*(1.-fly)*(3.+k*11.) + max(.0,bounce*(.23-bounce)*21.)+.26*scale;
   float a=min(t,air+.16)*(.5-k)*24.+r*4.;
   mat2 roll=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.xy=roll*p.xy;p.yz=roll*p.yz;
   n.xy=roll*n.xy;n.yz=roll*n.yz;
   p*=scale*(.51+k*.87);
 #endif
 q=position;
 p.xz+=axis*d;
 p.y+=y;
 world=(modelMatrix*vec4(p,1.)).xyz;
 style=vec3(stamp.x,k,scale);
 N=mat3(modelMatrix)*n;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const debrisFrag = `
${contact}
${brush}
uniform float age,burst;
varying vec3 world,N,q;
varying vec3 style;
void main(){
 float gap=separation();
 if(gap<-.01||world.y<.005||style.z<.002)discard;
 vec3 n=normalize(N+vec3(.00001)),eye=normalize(cameraPosition-world+vec3(.00001));
 float grazing=abs(dot(n,eye)),rim=pow(max(.0001,1.-grazing),3.);
 float height=length(world.xz+origin);
 float alpha=style.z*sightline(world);
 float mask=mix(smoothstep(6.34,6.65,height),1.-smoothstep(5.69,7.1,height),burst);
 #ifdef WAKE
   alpha*=clearFloor(world)*(1.-smoothstep(.24,.71,age));
 #else
   alpha*=mask;
 #endif
 float light=(1.-smoothstep(.02,.44,age))*(1.-quiet*.59);
 vec3 color;
 #ifdef DUST
   vec2 noise=ink(.31*world.xy+.143*world.zx+vec2(.32*style.y,-age*.38),age*.41);
   float mass=noise.x+.29*noise.y-.28*rim-.08-.44*(1.-style.z);
   alpha*=smoothstep(.06,.48,mass)*smoothstep(-.01,.66,gap)*.73*smoothstep(.0,.32,world.y);
   alpha*=mix(1.-smoothstep(.16,.74,age),1.-smoothstep(.14,.81,age)*.84,burst);
   color=mix(vec3(.008,.003,.021),vec3(.074,.018,.084),clamp(rim+.28*q.y+.23*noise.y,0.,1.));
   color+=vec3(.46,.014,.071)*exp(-.91*world.y)*(.41+light);
   color+=vec3(.61,.14,.091)*light*rim;
 #else
   if(style.x<.5){
     color=vec3(.042,.018,.065)+vec3(.22,.078,.144)*(.69*rim+.31*abs(n.y));
     color+=vec3(.87,.38,.106)*filament(q.y-.11,.051);
   }else{
     color=mix(vec3(.51,.009,.038),vec3(.064,.012,.25),style.y);
     color*=.57+texture2D(grain,q.xy*.42).g*.93;
     color+=vec3(1.72,.74,.28)*(rim+.43*light)*.67;
   }
   alpha*=smoothstep(-.01,.13,gap);
 #endif
 if(alpha<.012)discard;
 gl_FragColor=vec4(color,alpha);
}`

// The last choir is drawn up into the bell. Each point of a winding sheet
// samples the same curved path as its mask, a little further in the past.
function choir(small) {
  const { tile, finish } = workshop()
  grid(tile, small ? 14 : 23, small ? 22 : 36, 0, (u, v) => {
    const h = sin(PI * (u - 0.5)),
      r = cos(PI * (u - 0.5)),
      x = sin(v * tau) * r * (0.56 + 0.18 * h)
    const z = cos(v * tau) * r * (0.52 + 0.11 * h)
    return [x, h * 0.87, z + 0.17 * exp(-((x / 0.12) ** 2 + (h / 0.29) ** 2)) + 0.26]
  })
  // A single pleated cowl over the shoulders, with an open throat.
  grid(tile, small ? 23 : 41, small ? 28 : 54, 1, (u, v) => {
    const a = 0.84 + v * (tau - 1.68),
      side = sin(a)
    const hood = Math.min(1, Math.sqrt(u * 7.8))
    const w = hood * (0.86 + u * 1.02) * (1 - u ** 3)
    const taper = 0.94 + 0.18 * sin(11 * a + 8 * u) + 0.097 * sin(22 * a - 6 * u)
    return [
      side * w * taper,
      1.38 - u * 6.81 + 0.98 * sin(a * 6) * u ** 3,
      cos(a) * w * taper - 0.19 - 0.86 * u,
    ]
  })
  return finish()
}
const choirVert = `
attribute vec4 stamp;
uniform float crash,ritual;
varying vec3 local,world,N;
varying vec4 art;
void main(){
  float offset=fract(.381966*float(gl_InstanceID)+.17);
  float cloth=step(.5,stamp.x);
  float tail=cloth*smoothstep(.24,1.,stamp.w);
  float d=ritual-crash+.061-.18*offset;
  float t=clamp((d-tail*.341)/1.03,0.,1.);
  float follow=t*t*(3.-2.*t);
  float r=(10.35+1.3*offset)*(1.-follow*follow);
  float a=.91*follow+.135*sin(t*6.+offset*7.);
  float y=.71+9.21*follow+sin(3.14159*t)*(1.68+1.61*offset);
  vec3 center=(modelMatrix*instanceMatrix*vec4(r*sin(a),y,r*cos(a),1.)).xyz;
  vec3 front=normalize(cameraPosition-center+vec3(.00001));
  vec3 right=normalize(vec3(front.z,0.,-front.x));
  vec3 look=normalize(mix(front,vec3(0.,.15,1.),.22));
  right=normalize(vec3(look.z,0.,-look.x));
  mat3 pose=mat3(right,cross(look,right),look);
  float bank=.38*sin(5.*t+.91+3.41*offset);
  mat2 turn=mat2(cos(bank),sin(bank),-sin(bank),cos(bank));
  vec3 p=position;
  p.x+=tail*.53*sin(13.*tail-9.*d+offset);
  p.y+=tail*.56*sin(15.*tail+offset*15.+8.*d);
  p.xy=turn*p.xy;
  float scale=smoothstep(0.,.19,t)*(1.-smoothstep(.69,1.,t));
  world=center+pose*p*scale*1.14;
  local=position;
  art=vec4(stamp.x,stamp.zw,scale);
  N=pose*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const choirFrag = `
${brush}
${contact}
uniform float ritual;
varying vec3 local,world,N;
varying vec4 art;
void main(){
 float gap=separation();
 if(art.w<.015||gap<-.025||world.y<.02)discard;
 vec3 n=normalize(N+vec3(.00001)),v=normalize(cameraPosition-world+vec3(.00001));
 float rim=pow(max(.0,1.-abs(dot(n,v))),2.);
 vec2 noise=ink(vec2(local.x*.46+.21*local.z,local.y*.17+ritual*.31),ritual*.64);
 float x=abs(local.x),y=local.y;
 float alpha=art.w*sightline(world)*smoothstep(-.03,.26,gap)*clearFloor(world);
 vec3 c;
 if(art.x<.5){
   // Hollow eye sockets and an unvoiced note.
   float eye=length(vec2((x-.255)*4.72,(y+.034-x*.27)*11.));
   float crown=filament(y-.26-.69*x,.025)+filament(y-.36-.7*x,.012);
   float jewel=abs(x)+.48*abs(y-.53);
   float mouth=length(vec2(x*6.,(y+.41-x*.21)*48.));
   float dark=1.-smoothstep(.75,1.09,min(eye,mouth));
   float tears=filament(x-.25-y*.117,.023)*step(y,.04);
   c=mix(vec3(.069,.005,.038),vec3(.91,.61,.51),clamp(.59+noise.y*.32-rim-y*.47,0.,1.));
   c=mix(c,vec3(.019,.002,.014),max(dark,.78*tears));
   c*=1.-.83*smoothstep(.21,.34,y-.69*x);
   c+=vec3(1.34,.579,.13)*(crown+filament(jewel-.078,.024));
   c+=vec3(2.1,.009,.053)*(1.-smoothstep(.0,.87,eye));
 }else{
   float billow=noise.x+.25*noise.y-.51*art.z-.32*rim;
   if(billow<.062)discard;
   float hem=1.-smoothstep(.067,.151,billow);
   c=vec3(.013,.002,.032)+vec3(.143,.004,.069)*(.21*noise.y+.63*rim);
   c+=vec3(1.7,.085,.134)*(.23*hem+.116*rim);
   float hemline=min(art.y,1.-art.y);
   c+=vec3(.55,.21,.097)*(filament(hemline-.013,.004)+.29*filament(hemline-.047,.003))*(.59+noise.y*.43);
   alpha*=(1.-smoothstep(.33,.94,art.z))*smoothstep(.08,.39,billow);
   alpha*=smoothstep(.12,2.91,world.y);
 }
 if(alpha<.02)discard;
 gl_FragColor=vec4(c,alpha);
}`

export function requiem(group, uniforms, small) {
  function piece(name, geometry, vert, frag, extra, defines = {}, count = 0, order = 4, solid = true) {
    const mat = new T.ShaderMaterial({
      uniforms: { ...uniforms, ...extra },
      defines,
      vertexShader: vert,
      fragmentShader: frag,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthWrite: solid,
    })
    const obj = count ? new T.InstancedMesh(geometry, mat, count) : new T.Mesh(geometry, mat)
    obj.name = name
    obj.renderOrder = order
    obj.frustumCulled = false
    group.add(obj)
    return obj
  }
  const saint = piece('Saint of Silence', angel(small), awakening, mourning, {}, {}, 0, 5)
  const glass = piece(
    'The broken choir',
    splinters(small),
    fallVert,
    fallFrag,
    { age: { value: 0 }, echo: { value: 0 } },
    { GLASS: 1 },
    3,
  )
  const transform = new T.Matrix4()
  for (let i = 0; i < 3; i++) glass.setMatrixAt(i, transform.makeRotationY((PI * i) / 3))
  const lost = piece('Choir of the lost', choir(small), choirVert, choirFrag, {}, {}, 8, 5)
  for (let i = 0; i < lost.count; i++)
    lost.setMatrixAt(i, transform.makeRotationY((tau * i) / lost.count))
  const needle = reliquary(small)
  const pillars = Array.from({ length: 3 }, (_, i) =>
    piece('Pillar ' + (i + 1), needle, fallVert, fallFrag, { age: { value: 0 }, echo: { value: +!i } }),
  )
  const rubble = piece('Fallen stones', debris(small, false), debrisVert, debrisFrag, {
    age: { value: 0 },
    burst: { value: 0 },
  })
  const clouds = piece(
    'Ash from the vault',
    debris(small, true),
    debrisVert,
    debrisFrag,
    { age: { value: 0 }, burst: { value: 0 } },
    { DUST: 1 },
    0,
    6,
    false,
  )
  const debrisLayers = [rubble, clouds]
  const wakes = pillars.map((_, i) =>
    piece(
      'Cinders ' + i,
      clouds.geometry,
      debrisVert,
      debrisFrag,
      { age: { value: 0 }, burst: { value: 1 } },
      { DUST: 1, WAKE: 1 },
      0,
      6,
      false,
    ),
  )
  const update = (a, camera, crash, toll) => {
    const d = a.t - a.beats[0]
    lost.visible = crash > -0.061 && toll < -0.014
    lost.rotation.y = a.yaw
    glass.visible = d > -0.18 && d < 0.69
    glass.rotation.y = a.yaw
    glass.material.uniforms.age.value = d
    saint.visible = toll > 0.003 && toll < 1.53
    // The apparition addresses the observer. The actual bell and all six
    // damage footprints remain locked to the court while the camera orbits.
    saint.rotation.y = Math.atan2(camera.position.x, camera.position.z)
    for (const m of debrisLayers) {
      const drop = toll > -0.08,
        age = drop ? toll : crash
      m.visible = age > -0.045 && age < 1.64
      m.rotation.y = a.yaw
      m.material.uniforms.age.value = age
      m.material.uniforms.burst.value = +drop
    }
    for (const m of pillars) m.visible = false
    for (const m of wakes) m.visible = false
    for (let i = 1; i <= 3; i++) {
      const age = a.t - a.beats[i]
      if (age < -0.32 || age > 0.78) continue
      for (let j = 0; j < i; j++) {
        const p = a.marks[i][j],
          m = pillars[j]
        m.position.set(p.x, 0, p.z)
        m.rotation.y = p.yaw
        m.scale.set(p.w, 1, p.w)
        m.visible = true
        m.material.uniforms.age.value = age
        const ash = wakes[j]
        ash.visible = age >= 0
        ash.scale.set(p.w * 0.174, 0.84, p.w * 0.174)
        ash.position.copy(m.position)
        ash.rotation.y = p.yaw
        ash.material.uniforms.age.value = age
      }
    }
  }
  return update
}
