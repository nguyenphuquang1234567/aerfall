// Skylark's ceiling becomes a silvered floor. Local X runs between the
// outer swords, local Z towards the camera at cast time. Freeze that basis
// for the entire strike so the four feet don't slide during recoil.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { s } from './moves.js'

// The mirror sits just above the ground. Its four lips lift and fold
// back down to a second silver edge, leaving a point beyond each corner.
function mirrorGeometry() {
  const pos = [0, 0, 0],
    indices = []
  for (const [radius, height] of [
    [0.91, 0.01],
    [0.995, 0.105],
    [1.054, 0],
    [1.32, 0],
  ]) {
    const first = pos.length / 3
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      pos.push(Math.cos(a) * radius, height, Math.sin(a) * radius)
      const left = first + i,
        right = first + ((i + 1) % 4)
      if (first === 1) indices.push(0, left, right)
      else indices.push(left - 4, left, right, left - 4, right, right - 4)
    }
  }
  const geo = new T.BufferGeometry().setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  return geo
}
const floorVert = /*glsl*/ `
varying vec2 st;
uniform float age;
void main(){
  st=position.xz;
  vec3 p=position;
  p.y*=smoothstep(.0,4.,age)*(1.-smoothstep(13.,23.,age));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const floorFrag = /*glsl*/ `
uniform sampler2D plate;
uniform float age, power;
void main(){
  vec2 q=abs(st);
  float r=q.x+q.y;
  float tip=min(q.x,q.y);
  float lip=r-1.;
  vec2 n=texture2D(atlas,.26*st+vec2(.0,age*.002)).ba-.5;
  vec2 uv=gl_FragCoord.xy/max(resolution,vec2(1.));
  // Reflect the terrace in four pieces of tilted glass. Light travels
  // from the cut to the points before the second, inner bevel opens.
  vec2 slope=sign(st)*vec2(.037,.09)*(.21+r);
  vec3 image=texture2D(plate,clamp(uv+slope+.033*n,.002,.998)).rgb;
  float open=smoothstep(-1.,4.,age);
  float slam=1.-smoothstep(1.,7.,age);
  float peel=smoothstep(12.,26.,age);
  float run=r-.32*age+.04*n.x;
  float bounce=exp(-10.*abs(run));
  float flash=exp(-14.*abs(r-.19*(age-6.)+.061*n.y));
  float fold=exp(-27.*abs(q.x-q.y+.02*n.x));
  float rim=exp(-16.*abs(lip));
  float rail=line(lip+.008,.013)+.54*line(lip+.051,.004)+.65*line(lip-.054,.005);
  float echo=line(lip+.14*open,.006)*(1.-smoothstep(7.,14.,age));
  // The pointed ends extend past the physical edge. Two swept barbs
  // leave a gap between their tips and the thin outer silvering.
  float corner=1.-smoothstep(.0,.29,tip);
  float barb=lip-.043-.108*corner*corner;
  float fillet=1.-smoothstep(.003,.014*corner+.004,abs(barb));
  float spike=1.-smoothstep(.0,.012,max(0.,tip+.105*abs(lip-.055)-.016));
  float point=exp(-11.*abs(lip)-16.*tip);
  float wing=fillet*corner+line(barb+.019,.005)*corner+spike;
  float inner=1.-smoothstep(-.018,.0,lip);
  float bevel=smoothstep(-.018,.008,lip)*(1.-smoothstep(.05,.071,lip));
  float shine=exp(-10.*abs(st.x+.53*st.y+.91-age*.112+n.x*.19));
  float mirror=inner*(1.-peel);
  float flow=texture2D(atlas,st*.51+.072*n).r;
  vec3 col=vec3(.004,.019,.19)+image*vec3(.08,.32,.67);
  col+=vec3(.0,.21,.91)*(.13+.21*fold+flow*.27+.62*shine+rim*.51);
  col+=vec3(.024,.88,2.31)*(.47*bounce+.53*flash+.47*point+.39*rim+.47*echo);
  col+=vec3(.38,1.24,1.94)*exp(-r*3.9)*(.72+2.1*slam);
  col*=1.-.72*bevel;
  col+=vec3(1.68,2.69,3.1)*(rail+wing+.36*echo+.48*point+.28*shine);
  float edge=rail+wing+echo+point+rim*.39+bevel*.91;
  float alpha=mirror*(.87+.14*shine+flash)+edge+.24*bounce;
  float erode=1.-smoothstep(.0,.77,peel*1.97-flow-.59*corner);
  paint(col,power*smoothstep(-1.6,.2,age)*min(1.,alpha)*erode,.019);
}`

// A blade with two cutting edges, a raised spine and broad
// polished faces. The small reflected blades grow point-first upward.
function bladeGeometry() {
  const pos = [],
    uv = [],
    indices = []
  const profile = [
    [-1, 0],
    [-0.82, 0.54],
    [0, 1],
    [0.82, 0.54],
    [1, 0],
    [0.82, -0.54],
    [0, -1],
    [-0.82, -0.54],
  ]
  for (const [h, w] of [
    [0, 0.006],
    [0.068, 0.69],
    [0.167, 0.96],
    [0.51, 1],
    [0.64, 0.87],
    [0.73, 0.94],
    [1, 0.78],
  ]) {
    const row = pos.length / 3
    for (const [x, z] of profile) {
      const i = pos.length / 3
      pos.push(x * w, h, z * w)
      uv.push(x, h)
      if (row) {
        const j = row + ((i - row + 1) % 8)
        indices.push(i - 8, j - 8, i, i, j - 8, j)
      }
    }
  }
  const geo = new T.BufferGeometry().setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}
const bladeVert = /*glsl*/ `
varying vec2 st;
varying vec3 cue;
void main(){
  st=uv;
  cue=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const bladeFrag = /*glsl*/ `
uniform float age, power;
uniform sampler2D plate;
varying vec3 cue;
void main(){
  float u=st.x,x=abs(u),y=st.y;
  float great=cue.y;
  float pulse=smoothstep(-.7,.31,age)*(1.-smoothstep(1.,6.1,age));
  float rise=exp(-.31*abs(age-15.));
  vec2 uv=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec2 field=texture2D(atlas,vec2(.33*u+cue.z,.37*y-age*.012)).rg;
  float facet=step(.82,x);
  vec3 through=texture2D(plate,clamp(uv+vec2(.039*sign(u)*(.27+facet),-.057*y),.002,.998)).rgb;
  float taper=1.-smoothstep(.73,1.,y);
  float gliss=exp(-37.*abs(y+.051*u-.073*(age-6.)));
  float flame=exp(-5.*y)*(.57+.57*field.r+rise);
  float blade=exp(-12.*abs(x-.915));
  float ridge=exp(-28.*x);
  float edge=line(x-.943,.043)+.63*line(x-.79,.012);
  // Cut a paired kite-shaped channel through the centre of the blade.
  float bevel=x-.36*abs(y-.36)*8.;
  float cut=abs(bevel);
  float groove=1.-smoothstep(.006,.021,cut);
  float gap=1.-smoothstep(.12,.18,bevel);
  float inlay=groove+.62*line(cut-.058,.008);
  vec3 col=vec3(.006,.058,.46)+through*vec3(.16,.41,.78);
  col+=vec3(.0,.52,1.28)*(.072+.26*field.g+.24*step(0.,u)+.51*flame+blade+.19*ridge);
  col+=vec3(.0,.88,1.64)*(.71*facet+rise*.52+.61*inlay+.63*gliss);
  col+=vec3(1.57,2.31,2.67)*(edge+.62*inlay+.61*gliss+.29*ridge);
  col+=vec3(2.8,3.1,3.5)*(great*pulse*(1.-.92*x*x)+.23*flame);
  col*=mix(vec3(.39,.63,.92),vec3(1.),great);
  float opacity=mix(.57,.36,great)+facet*.58+edge+ridge*.26+inlay+gliss;
  opacity*=mix(1.,.52+.48*gap,great);
  paint(col,power*cue.x*taper*min(1.,opacity+great*pulse),.057);
}`

// Four planes of air bend out from the same corners as the mirror.
// Grain travels up the planes while the lens front passes the viewer.
const veilVert = /*glsl*/ `
varying vec2 st;
uniform float age;
void main(){
  st=uv;
  float crest=age*.44-3.2*uv.y;
  float bow=exp(-crest*crest)*.21+.023*sin(uv.y*9.+uv.x*12.-age*.4);
  vec3 p=position;
  p.xz*=1.+bow;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const veilFrag = /*glsl*/ `
uniform sampler2D plate;
uniform float age, power;
void main(){
  float h=st.y;
  vec2 n=texture2D(atlas,vec2(st.x*1.9,h*.27-age*.017)).rg;
  float side=fract(st.x*4.);
  float stripe=abs(side-.48+.053*(n.x-.5))*2.;
  float glint=exp(-87.*abs(stripe-.042-.074*n.g));
  float surge=exp(-abs(age-4.-6.*h)*.32);
  float low=exp(-h*11.);
  float shaft=smoothstep(.42,.85,n.x)*(.41+.59*n.y);
  float lace=exp(-34.*abs(n.x-.61));
  float core=glint+exp(-17.*stripe);
  float light=core*(.17+shaft)+.27*shaft+.086*lace+low*.23;
  float alpha=power*(1.-smoothstep(7.,19.,age))*(1.-smoothstep(.23,.91,h));
  alpha*=(light*(.33+.47*surge)+surge*.061)*smoothstep(.0,.24,min(side,1.-side));
  vec2 uv=gl_FragCoord.xy/max(vec2(1.),resolution);
  vec2 d=vec2(.044,.017)*(n-.5)*(1.+2.1*surge);
  vec3 col=texture2D(plate,clamp(uv+d,.002,.998)).rgb*vec3(.46,.65,.92);
  col+=vec3(.026,.25,1.38)*(.27+.73*shaft+.64*lace+core);
  col+=vec3(.49,1.41,2.29)*(.59*glint+low*.48)*(.37+surge);
  paint(col,alpha,.21);
}`
function facets() {
  const geo = new T.PlaneGeometry(1, 1, 4, 24)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const a = Math.PI * 2 * uv.getX(i)
    position.setXYZ(i, Math.cos(a), 6.2 * uv.getY(i), Math.sin(a))
  }
  return geo
}

export function skylarkGlass(root, pipe, seed, flecks, star) {
  const time = { value: 0 },
    power = { value: 0 }
  const params = { age: time, power, plate: pipe.sceneColor }
  const floor = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Skylark • silvering',
    42,
    mirrorGeometry(),
    floorFrag,
    params,
    floorVert,
  )
  const veil = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Skylark • refraction',
    44,
    facets(),
    veilFrag,
    params,
    veilVert,
  )
  const blades = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Skylark • falling glass',
    49,
    bladeGeometry(),
    bladeFrag,
    params,
    bladeVert,
    pipe.touch ? 10 : 16,
  )
  blades.material.side = T.FrontSide
  const color = new T.Color(),
    m = new T.Matrix4()
  const p = new T.Vector3(),
    scale = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const x = new T.Vector3(),
    z = new T.Vector3()
  blades.setColorAt(0, color)
  blades.instanceColor.setUsage(T.DynamicDrawUsage)
  function clear() {
    floor.visible = veil.visible = blades.visible = false
    blades.count = 0
  }
  function sword(width, height, alpha, bank, key, main = false) {
    if (alpha < 0.003) return
    x.set(Math.cos(bank), 0, -Math.sin(bank))
    z.crossVectors(x, up)
    const sign = main ? 1 : -1
    m.makeBasis(x, up, z)
      .scale(scale.set(width, sign * height, sign * width * 0.31))
      .setPosition(p)
    blades.setMatrixAt(blades.count, m)
    blades.setColorAt(blades.count++, color.setRGB(alpha, main ? 1 : 0, key))
  }
  // A buffered follow-up can start at frame 120, before the tips have
  // faded. Leave them at the first target even if the next lock moves.
  const origin = new T.Vector3(),
    at = new T.Vector3()
  const across = new T.Vector3(),
    out = new T.Vector3()
  let start = -Infinity
  function reset() {
    start = -Infinity
    clear()
  }
  function update(g, d, right, front) {
    clear()
    let confirmed = true
    if (d != null) {
      confirmed = !!(g.action.confirmed & (1 << 6))
      start = confirmed && d >= 0 ? g.time - d / 60 : -Infinity
      if (d <= -6 || d >= 35) return
      origin.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
      across.copy(right)
      out.copy(front)
      at.set(0, 0, 0)
    } else {
      d = (g.time - start) * 60
      if (!(d >= 14 && d < 35)) return
      at.set(g.field?.ox || 0, g.field?.oy || 0, g.field?.oz || 0)
      at.subVectors(origin, at)
    }
    const quiet = pipe.reduced
    const hit = confirmed && !quiet
    const angle = Math.atan2(out.x, out.z)
    const open = s(-1.6, 5.2, d)
    const fade = 1 - s(15, 32, d)
    time.value = d
    power.value = (quiet ? 0.71 : confirmed || d < 0 ? 1 : 0.62) * s(-6, -2, d)
    // Let the blade travel through the old lid before the mirror unfolds.
    const tip = 6.3 * (1 - s(-5.4, 0.13, d))
    p.copy(at).addScaledVector(out, -0.13)
    p.y += tip - 0.29
    sword(0.29 + 0.22 * open, 8.14, fade, angle + 0.095, 0.21, true)
    const width = 2.19 + 1.26 * open
    const depth = 1.66 + 0.54 * open
    const alpha = s(-1.6, 1.6, d)
    floor.position.set(at.x, at.y + 0.056, at.z)
    floor.rotation.y = angle
    floor.scale.set(width, 1, depth)
    floor.visible = alpha > 0.001 && d < 26
    veil.position.copy(floor.position)
    veil.rotation.y = angle
    veil.scale.copy(floor.scale)
    veil.visible = hit && d >= 0 && d < 19
    // Each reflected edge runs out of the ground at its own speed.
    // Keep the near corner clear so both the hand and target read.
    for (let i = 1; i < blades.instanceMatrix.count; i++) {
      const j = i * 7 + 7110
      const pair = i <= 4
      const t = d - (pair ? 2.1 + i * 0.91 : 1.4 + seed[j] * 10.8)
      if (t <= 0) continue
      const side = i % 2 ? 1 : -1
      const u = pair ? 0.61 + 0.16 * i : 1.37 + seed[j + 1] * 1.82
      const v = pair ? -0.29 - 0.87 * seed[j + 2] : (1 - u / 3.45) * (seed[j + 2] - 0.46) * 4.27
      const h = (pair ? 3.47 + seed[j] * 2.42 : 0.97 + seed[j + 3] * 2.73) * (1 - (1 - s(0, 8, t)) ** 3)
      p.copy(at)
        .addScaledVector(across, u * side)
        .addScaledVector(out, v)
      p.y += h - 0.065
      const opacity = s(0, 2, t) * (1 - s(8, 19 + seed[j + 4] * 6, t))
      sword(
        (pair ? 0.082 : 0.03) * (0.47 + seed[j + 5]),
        h,
        opacity,
        angle + side * (seed[j + 1] - 0.4),
        seed[j + 6],
      )
    }
    blades.visible = blades.count > 0
    if (blades.visible) blades.instanceMatrix.needsUpdate = blades.instanceColor.needsUpdate = true

    if (d < 0) return
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1
      p.copy(at).addScaledVector(i < 2 ? across : out, sign * (i < 2 ? width : depth))
      p.y += 0.138
      star(p, 0.21 + 0.29 * open, 0.12, alpha * (1 - s(6, 19, d)), 0.018)
    }
    for (let i = 0; i < (pipe.touch ? 26 : 68); i++) {
      const j = i * 5 + 6270
      const u = (d - seed[j] * 11) / (11 + seed[j + 1] * 17)
      if (u <= 0 || u >= 1) continue
      const dist = seed[j + 2] * 2 - 1
      const side = i % 2 ? 1 : -1
      p.copy(at)
        .addScaledVector(across, 3.31 * dist)
        .addScaledVector(out, side * (1 - Math.abs(dist)) * 2.29)
      p.y += 0.08 + (1 - (1 - u) ** 2) * (0.76 + seed[j + 3] * 3.76)
      const w = 0.002 + 0.01 * seed[j + 4]
      flecks.put(
        p,
        up,
        w,
        w + 0.31 * (1 - u) ** 3,
        seed[j] * 0.47,
        s(0, 0.1, u) * (1 - s(0.23, 1, u)),
        1.16,
      )
    }
  }
  return { reset, update }
}
