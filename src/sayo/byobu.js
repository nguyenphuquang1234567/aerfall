import * as T from 'three'
import { rng, TAU, mesh, buffer } from '../mesh'
import { execution } from './alibi'
const { sin, cos, PI } = Math

// A single continuous landscape across the hinges. Make the scenery once,
// in its flat state, so even a torn-off piece carries the original artwork.
function landscape(touch) {
  const canvas = document.createElement('canvas')
  const w = 2400,
    h = 720,
    random = rng(79481)
  const c = canvas.getContext('2d')
  canvas.width = touch ? 1200 : w
  canvas.height = touch ? 360 : h
  c.scale(canvas.width / w, canvas.width / w)
  const gold = c.createLinearGradient(0, 0, 0, h)
  for (const [v, tint] of [
    [0, '#ac5828'],
    [0.21, '#e2a858'],
    [0.53, '#ffdf98'],
    [0.71, '#f7c775'],
    [1, '#ae6235'],
  ])
    gold.addColorStop(v, tint)
  c.fillStyle = gold
  c.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 48)
    for (let y = 0; y < h; y += 48) {
      c.globalAlpha = 0.09 * random()
      c.fillStyle = random() < 0.5 ? '#82301b' : '#ffefbb'
      c.fillRect(x, y, 48, 48)
      c.fillStyle = '#813111'
      c.fillRect(x, y, 1, 48)
      c.fillRect(x, y, 48, 1)
    }
  function stroke(x, y, a, b, r, tint) {
    c.strokeStyle = tint
    c.lineWidth = r
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  function petal(x, y, rx, ry, theta, tint) {
    c.fillStyle = tint
    c.beginPath()
    c.ellipse(x, y, rx, ry, theta, 0, TAU)
    c.fill()
  }
  // Ridge lines in diluted ink. Leave the central bay empty for the performer.
  for (let k = 0; k < 5; k++) {
    c.globalAlpha = 0.17 + 0.08 * k
    c.fillStyle = ['#bd7839', '#a3562a', '#69303b', '#3b1931', '#19112b'][k]
    c.beginPath()
    c.moveTo(0, h)
    for (let x = 0; x <= w; x += 3) {
      const y =
        445 +
        53 * k -
        128 * Math.abs(x / w - 0.5) +
        58 * cos(x * 0.011 + k * 4) +
        22 * sin(0.028 * x + 7 * k) +
        8 * cos(0.072 * x) +
        6 * random()
      c.lineTo(x, y)
    }
    c.lineTo(w, h)
    c.fill()
    for (let i = 0; i < 22; i++) {
      const x = random() * w,
        y = 260 + random() * 350,
        length = 38 + random() * 375
      c.globalAlpha = random() * 0.34
      petal(x, y, length, 3 + random() * 7, 0, '#ffe4a0')
      stroke(x - length * 0.88, y + 9, x + length * 0.67, y + 9, 1.5, '#ffe4a0')
    }
  }
  const bark = '#1a0e1c'
  function bloom(x, y, r) {
    const hue = ['#750524', '#aa1329', '#da221e', '#ae0a1b', '#f04422', '#faecc6'][
      Math.floor(5.15 * random())
    ]
    const start = random() * TAU
    for (let i = 0; i < 5; i++) {
      const a = start + (TAU * i) / 5
      petal(x + r * cos(a) * 0.56, y + sin(a) * r * 0.56, r * 0.65, r * 0.47, a, hue)
    }
    petal(x, y, r * 0.28, r * 0.28, 0, '#ffcd68')
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6
      petal(x + r * 0.45 * cos(a), y + r * 0.45 * sin(a), 0.83, 0.83, 0, '#ffe8a1')
    }
  }
  function branch(x, y, theta, width, len, depth) {
    const steps = 6
    for (let i = 0; i < steps; i++) {
      const a = theta + 0.45 * (random() - 0.5),
        thick = width * (1 - i * 0.068)
      const dx = (len * cos(a)) / steps,
        dy = (len * sin(a)) / steps
      c.globalAlpha = 0.98
      stroke(x, y, x + dx, y + dy, thick, bark)
      if (thick > 4) {
        c.globalAlpha = 0.6
        stroke(x - 0.23 * thick, y, x + dx - 0.26 * thick, y + dy, thick * 0.088, '#9b5231')
        stroke(x - 0.43 * thick, y, x + dx - 0.41 * thick, y + dy, 1, '#e9ba62')
      }
      x += dx
      y += dy
      if (depth > 0 && (i === 2 || i === 4)) {
        branch(
          x,
          y,
          theta + (i === 2 ? -1 : 1) * (0.39 + random() * 0.83),
          width * 0.38,
          len * (0.32 + 0.33 * random()),
          depth - 1,
        )
      }
      if (depth <= 1 && i % 2 === 0) {
        for (let j = 0; j < 4; j++) {
          c.globalAlpha = 0.66 + 0.34 * random()
          bloom(x + random() * 51 - 22, y + random() * 37 - 17, 2.4 + random() * 7.4)
        }
      }
    }
    if (depth > 0) branch(x, y, theta + 0.95 * (random() - 0.5), width * 0.62, len * 0.74, depth - 1)
  }
  c.lineCap = 'round'
  branch(430, 744, -1.18, 61, 322, 4)
  branch(1988, 753, -2.17, 78, 288, 4)
  branch(2200, -55, 2.84, 41, 343, 4)
  branch(140, -21, 0.45, 36, 279, 3)
  for (let i = 0; i < 14200; i++) {
    c.globalAlpha = random() * 0.35
    c.fillStyle = i % 3 ? '#fff0ad' : '#6d2016'
    c.fillRect(w * random(), h * random(), 0.7 + random() * 3, 0.4 + random() * 2)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Fourteen lacquer leaves hinged in depth. The upper and lower portions
// share precisely the same sloping edge until the blade passes through.
export function byobu(parent, U, touch) {
  const positions = [],
    data = [],
    indices = []
  const panels = 14,
    half = panels / 2
  for (let j = 0; j < panels; j++)
    for (const top of [0, 1]) {
      const k = positions.length / 3
      for (const x of [0, 1])
        for (const y of [0, 1]) {
          const u = j + x - half
          const edge = 0.49 + 0.037 * u
          const v = top ? edge + (1 - edge) * y : y * edge
          positions.push(u * 4.18, v * 17.6, (j + x) % 2)
          data.push(x, v, j - half + 0.5, top)
        }
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
  const geometry = buffer(positions, indices)
  geometry.setAttribute('leaf', new T.Float32BufferAttribute(data, 4))
  const picture = landscape(touch)
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...U, picture: { value: picture } },
    vertexShader: `
    attribute vec4 leaf;
    uniform float time, reduced;
    varying vec4 face;
    varying vec3 ink;
    void main(){
      float n=abs(leaf.z);
      float signSide=sign(leaf.z);
      float fold=smoothstep(1.29+.037*n,1.91+.069*n,time);
      float spread=.024+.976*fold;
      float cut=time-${execution}-.011*leaf.z;
      float slip=1.-exp(-10.*max(0.,cut));
      float drop=max(0.,cut-.27);
      float factor=1.-.66*reduced;
      float u=position.x/58.52+.5;
      float along=position.x/4.18;
      vec3 p=vec3(position.xy,-15.23);
      p.x*=spread;
      p.z+=position.z*sqrt(max(.001,18.49-17.47*spread*spread));
      p.z+=max(0.,abs(along)-3.)*1.04;
      p.y-=18.*(1.-smoothstep(1.24,1.7+.034*n,time));
      float upper=leaf.w;
      float dir=upper*2.-1.;
      float seed=fract(leaf.z*42.621);
      float spin=dir*(drop*drop*(.69+seed)*signSide+.04*slip)*factor;
      vec2 hinge=vec2(leaf.z*4.18,(.49+leaf.z*.037)*17.6);
      p.xy=hinge+mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*(p.xy-hinge);
      p.x+=dir*factor*(2.52*slip+(1.6+seed*3.5)*drop);
      p.y+=dir*(1.64*slip+2.41*drop)-drop*drop*(12.+9.*seed);
      p.z+=factor*drop*(5.*seed-2.)+upper*slip*.74;
      ink=vec3(u,abs(leaf.y-.49-.037*along),cut);
      face=vec4(leaf.x,leaf.y,leaf.z,fold);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
      varying vec4 face;
      varying vec3 ink;
      uniform float time, reduced;
      uniform sampler2D picture,cloth;
      void main(){
        vec2 uv=vec2(ink.x,face.y);
        float fiber=texture2D(cloth,uv*vec2(7.,2.)).r;
        float erode=1.-smoothstep(11.74,12.61,time);
        if(erode<1. && fiber+.12*sin(uv.x*76.)>erode*1.24)discard;
        vec3 gold=texture2D(picture,uv).rgb;
        float pane=mod(floor(face.z),2.);
        float side=face.x*(1.-face.x);
        float shade=.66+.23*pane+.22*side+.14*fiber;
        float gild=sin(11.*uv.x-time*.72+pane*.83+face.y*.51);
        gold*=shade*(.94+.38*max(0.,gild));
        float border=min(min(face.x,1.-face.x),min(face.y,1.-face.y)*4.21);
        float wire=1.-smoothstep(.003,.009,abs(border-.036));
        float pin=1.-smoothstep(.002,.006,abs(border-.064));
        vec3 c=mix(vec3(.018,.004,.008),gold,smoothstep(.021,.025,border));
        c+=vec3(1.09,.71,.22)*(.91*wire+.34*pin);
        c*=.57+.43*face.w;
        float cut=ink.z;
        float lip=(1.-smoothstep(.001,.006,ink.y));
        float flare=step(0.,cut)*exp(-max(0.,cut)*5.);
        c=mix(c,c*vec3(1.26,.24,.24),smoothstep(7.37,8.6,time)*.46);
        c+=vec3(3.4,1.84,.67)*lip*step(0.,cut)*(.34+flare);
        c+=vec3(1.04,.027,.012)*exp(-ink.y*25.)*flare*(1.-.81*reduced);
        gl_FragColor=vec4(clamp(c,0.,4.7),1.);
      }`,
  })
  const screen = mesh(geometry, mat, parent)
  screen.name = 'The witness · plum and gold leaf'
  screen.frustumCulled = false
  return picture
}
