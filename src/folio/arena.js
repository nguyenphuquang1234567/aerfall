import { heavens, endpaper } from './firmament'
import { smooth } from '../combat'
import * as T from 'three'
import { mesh, rng, V, surface, TAU, sin, cos } from '../mesh'
import { workshop, lathe, star, binding } from './craft'
import { rim } from '../rift/duel'

const { PI } = Math
const bone = 0xffe2bb,
  gold = 0xebad59,
  wood = 0x532c43,
  plum = 0x331f3c,
  blue = 0x295081
// A double inlay of brass marquetry. Each petal has a second, inset edge.
// Contacts are evaluated in arena coordinates even during a camera rebase.
const parquet = `
varying vec3 at;
uniform float sea,night,pulse,altitude,clock;
uniform vec2 hero,witch;
uniform sampler2D stone;
float line(float d,float w){return 1.-smoothstep(w,w+max(.005,fwidth(d)),abs(d));}
${endpaper}
float shade(vec2 p,vec2 size){p/=size;return exp(-dot(p,p));}
void main(){
 vec2 p=at.xz;
 float r=length(p),a=atan(p.x,p.y+.00001);
 vec2 q=mat2(.707,.707,-.707,.707)*p;
 vec2 tile=abs(fract(q*.62+.5)-.5);
 float seam=line(.5-max(tile.x,tile.y),.003);
 vec3 paper=texture2D(stone,q*.076).rgb;
 float noise=dot(paper,vec3(.26,.54,.2));
 float grain=.63+.56*noise-.23*seam;
 float outer=step(11.76,r);
 float petal=pow(.5+.5*cos(12.*a),1.8);
 float dial=abs(r-4.22)-(.28+petal*1.86);
 float pet=abs(r-10.5)-(.36+.81*abs(sin(12.*a)));
 float rays=cos(8.*a);
 float core=r-1.15-.96*pow(.5+.5*rays,4.);
 vec3 base=mix(vec3(.117,.188,.29),vec3(.29,.31,.36),smoothstep(1.,12.,r));
 base=mix(base,vec3(.039,.095,.18),.58*step(min(min(dial,pet),core),0.)+.42*outer);
 base+=.063*pow(max(0.,sin(16.*a)),5.)*step(11.76,r);
 float tick=step(12.3,r)*step(r,12.94)*line(sin(72.*a),.082);
 float leaf=line(core,.019)+line(core+.15,.014)+line(pet,.023)+line(pet+.19,.012)+line(dial,.021)+line(dial+.16,.018);
 float brass=leaf+tick+line(abs(r-7.)-.083,.021)+line(r-11.76,.038)+line(abs(r-12.92)-.1,.025)+line(r-13.46,.062)+line(r-.79,.025);
 vec3 c=mix(base,vec3(.93,.599,.26)*(.91+.21*cos(a*3.)),min(1.,brass))*grain;
 c*=.94+.049*cos(p.x*.67-p.y*.83);
 float tide=sin(r*2.93-clock*4.+3.*noise+2.*sin(a*6.));
 c=mix(c,c*vec3(.27,.68,.99)+vec3(.014,.19,.22)*pow(.5+.5*tide,5.),sea);
 c=mix(c,c*vec3(.77,.42,.75)+vec3(.2,.064,.1)*line(sin(r*.91-clock*1.84),.067),night);
 c+=pulse*(sea*vec3(.27,.82,.96)+night*vec3(1.,.46,.22))*max(0.,1.-abs(r-11.7)*.36);
 if(fable.x>0.)c=mix(c,endLeaf(p,noise),fable.x);
 c*=1.-.46*shade(p-hero,vec2(.433,.281))-.24*shade(p-hero-vec2(.31,-.34),vec2(.63,.7));
 c*=1.-(.62-.17*altitude)*shade(p-witch,vec2(.52,.32)+altitude*.19)-.23*shade(p-witch-vec2(.3,-.37),vec2(.63,.7));
 gl_FragColor=vec4(c,1.);
}`
const vertexShader = `varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyShader = `
${heavens}
varying vec3 at;uniform sampler2D panorama;uniform float clock,sea,night,pulse;
void main(){
 vec3 n=normalize(at+vec3(.00001));
 vec2 uv=vec2(.5+atan(n.x,-n.z)/3.14159,.475+asin(n.y)*.71);
 uv.y+=sea*.012*sin(clock*2.+uv.x*44.);
 vec3 c=texture2D(panorama,uv).rgb;
 c=mix(c,vec3(.047,.166,.37),smoothstep(.78,1.,uv.y));
 c=mix(vec3(.94,.726,.59),c,smoothstep(.014,.25,uv.y));
 c=mix(c,c*vec3(.15,.59,.89)+vec3(.009,.134,.21),sea);
 c=mix(c,c*vec3(.35,.14,.46)+vec3(.048,.006,.067),night);
 if(fable.x>0.)c=mix(c,beyond(n),fable.x);
 gl_FragColor=vec4(c+.12*pulse*(night+sea),1.);
}`
function portico() {
  const { add, finish } = workshop()
  const pillar = lathe([
    [0.59, -2],
    [0.59, 0.15],
    [0.5, 0.18],
    [0.5, 0.31],
    [0.415, 0.33],
    [0.38, 0.73],
    [0.295, 0.8],
    [0.273, 5.61],
    [0.36, 5.72],
    [0.49, 5.81],
    [0.5, 5.94],
    [0.69, 5.95],
    [0.69, 6.18],
    [0.51, 6.29],
    [0, 6.29],
  ])
  const fillet = lathe(
    [
      [0.321, 0],
      [0.342, 0.038],
      [0.345, 0.076],
      [0.317, 0.095],
    ],
    16,
  )
  const rib = lathe(
    [
      [0, 0.79],
      [0.027, 0.87],
      [0.023, 5.58],
      [0, 5.7],
    ],
    7,
  )
  for (const s of [-1, 1]) {
    const x = s * 2.4
    add(pillar, bone, x)
    for (const y of [0.73, 1.07, 5.37, 5.59, 5.76])
      add(fillet, gold, x, y, 0, y === 5.76 ? 1.39 : 1, 1, y === 5.76 ? 1.39 : 1)
    for (let i = 0; i < 12; i++)
      add(rib, 0xe3ae7f, x + 0.283 * sin((i * PI) / 6), 0, 0.283 * cos((i * PI) / 6))
    for (let j = 0; j < 3; j++) {
      const points = []
      for (let i = 0; i <= 16; i++) {
        const a = (i * PI) / 32
        points.push(new V(x * cos(a), 5.99 + (2.64 + j * 0.303) * sin(a) - 0.31 * sin(a * 2), 0.12 * j))
      }
      add(
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, j === 1 ? 0.186 : 0.091, 9),
        j === 1 ? bone : gold,
      )
    }
  }
  const tip = lathe([
    [0.012, 0],
    [0.14, 0.31],
    [0.3, 0.47],
    [0.17, 0.59],
    [0.14, 0.76],
    [0, 1.36],
  ])
  add(tip, gold, 0, 9.09)
  add(star(), gold, 0, 8.85, 0, 0.59, 0.81, 0.9)
  return finish()
}
function spine() {
  // Only the embossed outer fold is visible inside the fixed cabinets.
  const { add, finish } = workshop()
  const back = surface(1, 4, (u, v) => [
    0.512 * sin((v - 0.5) * PI),
    u - 0.5,
    0.396 + 0.123 * cos((v - 0.5) * PI),
  ])
  add(back, 0x7187aa)
  for (const y of [-0.405, -0.334, 0.35]) add(back, 0xffc06a, 0, y, 0, 1.02, 0.041, 1.03)
  add(
    surface(1, 1, (u, v) => [u - 0.5, v - 0.5, 0]),
    0xffdf83,
    0,
    0,
    0.534,
    0.31,
    0.11,
    1,
    0,
    0,
    PI / 4,
  )
  return finish()
}
function cabinet() {
  const { add, finish } = workshop(),
    oak = new T.BoxGeometry()
  add(oak, plum, 0, 2.5, -0.63, 4.45, 6.52, 0.27)
  for (const s of [-1, 1]) add(oak, wood, s * 2.16, 2.58, -0.28, 0.27, 6.46, 0.79)
  for (let j = 0; j <= 6; j++) {
    const y = j * 0.87 + 0.18
    add(oak, wood, 0, y, -0.17, 4.4, 0.127, 0.71)
    add(oak, gold, 0, y + 0.019, 0.198, 4.39, 0.04, 0.044)
  }
  add(oak, gold, 0, 5.72, -0.25, 4.61, 0.19, 0.96)
  add(oak, wood, 0, 5.94, -0.25, 4.92, 0.26, 1.14)
  return finish()
}
function tower() {
  const { add, finish } = workshop()
  add(
    lathe([
      [3, -28],
      [3, -3.6],
      [3.4, -3.1],
      [3.4, -2.4],
      [2.7, -2],
      [2.65, 4.9],
      [3.07, 5.15],
      [3, 5.66],
      [2.65, 5.99],
      [2.62, 9],
      [3, 9.43],
    ]),
    bone,
  )
  const roof = lathe([
    [0.002, -0.24],
    [3.52, -0.22],
    [3.36, 0.16],
    [2.92, 0.54],
    [2.33, 1.48],
    [1.38, 3.65],
    [0.63, 6.16],
    [0.3, 7.82],
    [0, 8.1],
  ])
  add(roof, blue, 0, 9.53)
  add(
    lathe([
      [0.19, 16.97],
      [0.21, 17.41],
      [0.41, 17.93],
      [0.164, 18.25],
      [0, 19.43],
    ]),
    gold,
  )
  for (const y of [5.33, 8.94, 9.35])
    add(
      lathe([
        [2.65, 0],
        [3.1, 0.2],
        [3.1, 0.26],
        [2.69, 0.29],
      ]),
      gold,
      0,
      y,
    )
  const pane = lathe(
    [
      [0.01, 0],
      [0.4, 0.031],
      [0.4, 1.51],
      [0.32, 1.84],
      [0, 2.15],
    ],
    10,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    for (const y of [1.63, 6.24])
      add(pane, i % 3 ? 0xfebc63 : 0x684567, 2.59 * sin(a), y, 2.59 * cos(a), 1, 1, 0.35, a)
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new V(0, 0, 3.55),
          new V(0, 1.51, 2.36),
          new V(0, 3.66, 1.407),
          new V(0, 7.82, 0.33),
        ]),
        16,
        0.046,
        5,
      ),
      gold,
      0,
      9.53,
      0,
      1,
      1,
      1,
      a,
    )
  }
  return finish()
}
export function library(scene, assets) {
  const stage = new T.Group()
  scene.add(stage)
  const rnd = rng(962)
  const sky = assets.folio,
    stone = assets.stone
  sky.wrapS = T.MirroredRepeatWrapping
  sky.colorSpace = T.SRGBColorSpace
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.anisotropy = 4
  const uniforms = {
    fable: { value: new T.Vector4(0, 0, 0, 0) },
    panorama: { value: sky },
    stone: { value: stone },
    sea: { value: 0 },
    night: { value: 0 },
    pulse: { value: 0 },
    clock: { value: 0 },
    hero: { value: new T.Vector2() },
    witch: { value: new T.Vector2() },
    altitude: { value: 0 },
  }
  const dome = mesh(
    new T.SphereGeometry(102, 64, 36),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: skyShader,
      side: T.BackSide,
      depthWrite: false,
    }),
    scene,
  )
  dome.renderOrder = -10
  mesh(
    new T.CircleGeometry(rim + 0.31, 168).rotateX(-PI / 2),
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader: parquet }),
    stage,
  )
  const carved = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  // Outside the rail the orbit camera may pass behind a bookcase. Remove
  // only the foreground section beyond the playable lip, never the floor.
  const viewAxis = { value: new T.Vector3() }
  carved.onBeforeCompile = (shader) => {
    shader.uniforms.viewAxis = viewAxis
    shader.vertexShader =
      'varying vec2 stageXZ;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    stageXZ=(instanceMatrix*vec4(position,1.)).xz;
    #include <project_vertex>`,
      )
    shader.fragmentShader =
      'varying vec2 stageXZ;uniform vec3 viewAxis;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
    #include <clipping_planes_fragment>
    if(dot(stageXZ,viewAxis.xy)>13.87 && viewAxis.z>13.39)discard;`,
      )
  }
  const brass = new T.MeshLambertMaterial({ color: gold, emissive: 0x5b310b })
  mesh(
    lathe(
      [
        [13, -2],
        [13.92, -0.84],
        [14, -0.58],
        [13.75, -0.44],
        [13.98, -0.34],
        [13.97, -0.15],
        [rim + 0.31, -0.05],
        [rim + 0.31, -0.01],
      ],
      168,
    ),
    brass,
    stage,
  )
  const stamp = new T.Object3D()
  function batch(geo, capacity, material = carved) {
    const o = new T.InstancedMesh(geo, material, capacity)
    o.count = 0
    stage.add(o)
    o.frustumCulled = false
    return {
      obj: o,
      place(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0, tint) {
        stamp.rotation.set(rx, ry, rz, 'YXZ')
        stamp.position.set(x, y, z)
        stamp.scale.set(sx, sy, sz)
        stamp.updateMatrix()
        if (tint) o.setColorAt(o.count, tint)
        o.setMatrixAt(o.count++, stamp.matrix)
      },
    }
  }
  const gates = batch(portico(), 12),
    shelves = batch(cabinet(), 12),
    spires = batch(tower(), 28)
  const books = batch(spine(), 1200),
    stars = batch(star(), 20, brass)
  const dye = new T.Color()
  const pigments = [0xffc1b6, 0x749ddd, 0xffafa0, 0x4bd8cd, 0xfbc766, 0xff6c6f]
  const floating = []
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) * TAU) / 12,
      s = sin(a),
      c = cos(a)
    gates.place(18 * s, -0.3, 18 * c, a + PI)
    if (j % 3 !== 1) {
      shelves.place(18 * s, -0.3, 18 * c, a + PI)
      for (let k = 0; k < 6; k++) {
        let x = -1.98
        while (x < 1.847) {
          const w = 0.154 + 0.139 * rnd(),
            h = 0.494 + 0.246 * rnd(),
            z = 17.96 + 0.06 * rnd()
          x += 0.5 * w
          dye.setHex(pigments[Math.floor(rnd() * pigments.length)]).multiplyScalar(0.79 + rnd())
          books.place(
            s * z + c * x,
            k * 0.87 + h * 0.5 - 0.047,
            c * z - s * x,
            a + PI,
            w * 0.96,
            h,
            0.47,
            0,
            (rnd() - 0.5) * 0.043,
            dye,
          )
          x += 0.5 * w
        }
      }
    }
    for (let k = 0; k < 2; k++) {
      const u = a + 0.23 + k * 0.17,
        dist = 29 + k * 13
      spires.place(sin(u) * dist, -13 + rnd() * 9, cos(u) * dist, u, 0.61 + 0.78 * rnd())
    }
    stars.place(17.6 * s, 6.8, 17.6 * c, a, 0.23, 0.435, 0.12)
  }
  const flyers = batch(binding(), 62)
  for (let i = 0; i < 62; i++)
    floating.push([rnd() * TAU, 15 + rnd() * 10, rnd() * 10 - 0.79, 0.43 + rnd() * 0.71])
  const orrery = new T.Group()
  stage.add(orrery)
  orrery.position.set(0, 10.5, -21)
  const sun = mesh(star(8), brass, orrery)
  sun.scale.set(2.06, 2.06, 0.96)
  for (let k = 0; k < 3; k++) {
    const hoop = mesh(new T.TorusGeometry(2.96 + 0.41 * k, 0.065, 7, 96), brass, orrery)
    hoop.rotation.set(0.47 * k, 0.43 * k, 0.71)
  }
  const pendants = batch(
    lathe(
      [
        [0.001, 0],
        [0.086, 0.19],
        [0.275, 0.42],
        [0.174, 0.614],
        [0.02, 0.79],
        [0, 1.14],
      ],
      12,
    ),
    32,
    new T.MeshBasicMaterial({ color: new T.Color(2.39, 1.32, 0.456) }),
  )
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    pendants.place(14.32 * sin(a), -0.4, 14.32 * cos(a), a, 1, 0.86, 1)
  }
  const scenery = [gates.obj, shelves.obj, books.obj, stars.obj, spires.obj, flyers.obj, orrery]
  return (f, c, sea, night, pulse, altitude, cast) => {
    const a = cast?.id === 'final' ? cast : null
    const story = a
      ? smooth(0.38, 2.75, a.t) * (1 - smooth(a.length - (a.landingAt ? 0.65 : 1.9), a.length, a.t))
      : 0
    uniforms.fable.value.set(story, a?.t ?? 0, a ? smooth(17.55, 18.22, a.t) : 0, a?.yaw ?? 0)
    for (const group of scenery) {
      group.visible = story < 0.999
      group.position.y = (group === orrery ? 10.5 : 0) - 26 * story
    }
    const t = f.clock
    const cx = c.position.x + f.ox,
      cz = c.position.z + f.oz,
      length = Math.max(0.0001, Math.hypot(cx, cz))
    viewAxis.value.set(cx / length, cz / length, length)
    dome.position.copy(c.position)
    stage.position.set(-f.ox, 0, -f.oz)
    uniforms.hero.value.set(f.x, f.z)
    uniforms.witch.value.set(f.ox, f.oz)
    uniforms.altitude.value = altitude
    uniforms.sea.value = sea
    uniforms.night.value = night
    uniforms.clock.value = t
    uniforms.pulse.value = pulse
    orrery.rotation.set(0.23 * sea, 0.26 * sin(t * 0.61), t * 0.119 + 2 * night)
    sun.scale.setScalar(1.94 + night + sea + 0.48 * pulse)
    brass.emissive.setRGB(0.28 + 0.73 * night, 0.096 + 0.4 * sea, 0.016 + 0.49 * sea)
    if (!flyers.obj.visible) return
    flyers.obj.count = 0
    for (const [angle, r, h, k] of floating) {
      const a = angle + t * 0.049 + night * 0.61
      flyers.place(
        r * sin(a),
        h + 0.5 * sin(t * 0.87 + angle * 4) + sea * 2 + night * 4,
        r * cos(a),
        a + t * 0.31,
        0.32 * k,
        1.1 * k,
        0.87 * k,
        t * 0.47 + angle,
        0.22 + sin(angle + t * 0.58),
      )
    }
    flyers.obj.instanceMatrix.needsUpdate = true
  }
}
