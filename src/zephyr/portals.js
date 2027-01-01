// Still Water. One embossed, silver-edged opening repeated in six
// different planes. Coordinates in the ornament are in hundredths of
// the mouth radius. The upturned wings grow out of the inner engraving.
import * as T from 'three'
import { wash } from '../lunarch/sumi.js'
import { V, TAU } from '../mesh.js'

function engraving(touch) {
  // The headless combat tests instantiate the geometry without a renderer.
  if (typeof document === 'undefined') return null
  const size = touch ? 256 : 384
  const page = document.createElement('canvas')
  // Rasterise at twice the atlas scale so hairlines don't break up in
  // the first mip, particularly on the smaller touch texture.
  page.width = page.height = 2 * size
  const c = page.getContext('2d', { alpha: false })
  c.translate(size, size)
  c.scale(size / 126, -size / 126)
  // Coverage, return bevel and polished edge are independent of the
  // moving glint. Mipmaps keep the fine scrolls stable at combat distance.
  const metal = '#ff4500',
    silk = '#ffba19',
    frost = '#ffffcf',
    blue = '#bf0b00'
  const fill = (ink, d) => {
    c.fillStyle = ink
    c.fill(new Path2D(d))
  }
  for (const sign of [1, -1]) {
    c.save()
    c.scale(sign, 1)
    // Two long strokes meet at a rolled notch, leaving the counter
    // between them open. A second leaf curls back under the first.
    fill(metal, 'M 8 80 C 32 84 64 66 84 34 C 68 56 44 77 8 80')
    fill(silk, 'M 17 82 Q 50 79 78 45 Q 52 75 17 82')
    fill(blue, 'M 29 82 Q 65 71 82 43 Q 61 69 29 82')
    fill(silk, 'M 43 68 Q 65 55 77 35 L 78 29 Q 79 34 83 35 Q 69 55 43 68')
    fill(metal, 'M 79 38 C 85 32 88 28 84 24 C 76 17 84 11 106 11 C 81 10 69 14 79 26 Q 83 30 79 38')
    fill(frost, 'M 81 35 Q 90 29 82 24 Q 76 19 83 15 Q 73 18 79 25 Q 84 29 81 35')
    fill(silk, 'M 70 18 Q 76 7 94 9 Q 77 8 70 18')
    // The bird's wing and the underside feather share a tapered root.
    fill(metal, 'M 77 -17 C 76 6 103 -6 118 18 C 116 3 110 -3 98 -5 C 86 -6 79 -7 77 -17')
    fill(silk, 'M 78 -11 C 83 3 104 -3 118 18 Q 111 -1 94 -1 Q 81 -4 78 -11')
    fill(frost, 'M 87 -2 Q 107 2 118 18 Q 105 6 87 -2')
    fill(blue, 'M 82 -10 C 96 -4 107 -14 115 -3 Q 103 -6 101 -3 Q 93 -2 82 -10')
    fill(silk, 'M 87 -7 Q 104 -1 115 -3 Q 107 -9 87 -7')
    fill(frost, 'M 101 -7 Q 110 -6 115 -3 Q 106 -4 101 -7')
    fill(metal, 'M 87 -5 C 77 -12 88 -28 72 -47 Q 85 -27 80 -20 Q 77 -7 87 -5')
    fill(silk, 'M 85 -11 C 93 -37 51 -89 10 -83 C 39 -83 83 -47 85 -11')
    fill(blue, 'M 83 -17 Q 80 -55 33 -76 Q 79 -52 83 -17')
    fill(frost, 'M 79 -38 Q 71 -55 54 -66 Q 72 -51 79 -38')
    fill(silk, 'M 13 -88 Q 45 -86 66 -63 Q 41 -84 13 -88')
    c.restore()

    c.save()
    if (sign < 0) c.rotate(Math.PI)
    // The high and low crests are opposite halves of a compass needle.
    fill(metal, 'M -1 102 C 4 83 7 79 29 77 C 6 76 4 74 1 54 L -1 76 Z')
    fill(silk, 'M -1 102 Q 3 78 25 77 L 1 76 Z')
    fill(frost, 'M -1 102 L 1 76 L 1 54 L -2 76 Z')
    fill(silk, 'M -5 83 L -6 69 Q -10 76 -25 75 Q -12 77 -5 83')
    fill(frost, 'M -5 83 L -6 76 L -18 76 Q -10 78 -5 83')
    fill(metal, 'M -1 110 L 1 105 L -1 100 L -3 105 Z')
    c.restore()
  }
  const tile = document.createElement('canvas')
  tile.width = tile.height = size
  tile.getContext('2d').drawImage(page, 0, 0, size, size)
  const map = new T.CanvasTexture(tile)
  map.anisotropy = 4
  return map
}

// A shallow well. The blade passes through its centre at z=0. The lip
// rises above the face and the outer tips curl forward in profile.
function mouth(touch) {
  const n = touch ? 64 : 112
  const profile = [
    [0.56, 0.006],
    [0.8, 0.018],
    [0.95, 0.025],
    [1, 0.041],
    [1.04, 0.017],
    [1.26, 0.04],
  ]
  const xyz = [0, 0, 0],
    uv = [0, 0],
    indices = []
  for (const [r, z] of profile) {
    for (let i = 0; i < n; i++) {
      const x = r * Math.cos((TAU * i) / n)
      const y = r * Math.sin((TAU * i) / n)
      const bevel = Math.max(0, Math.abs(x) - 0.84)
      const k = xyz.length / 3
      xyz.push(x, y, z + bevel * bevel * 0.6)
      uv.push(x, y)
      const next = i + 1 === n ? k + 1 - n : k + 1
      if (k <= n) indices.push(0, k, next)
      else indices.push(k - n, k, next, k - n, next, next - n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(indices)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}

const vertex = /*glsl*/ `
varying vec2 st;
varying vec3 state, posVS, eye;
void main(){
  st=uv;
  state=instanceColor;
  vec3 p=position;
  // The scrollwork lifts clear of the bevel just before the draw.
  float r=length(p.xy);
  p.z+=state.y*(.05*smoothstep(.68,1.18,abs(p.x))-.048*smoothstep(.0,.48,r)*(1.-smoothstep(.56,.92,r)));
  mat4 basis=modelViewMatrix*instanceMatrix;
  posVS=(basis*vec4(p,1.)).xyz;
  eye=normalize((-posVS*mat3(basis))+vec3(1.e-6));
  gl_Position=projectionMatrix*vec4(posVS,1.);
}`

const aperture = /*glsl*/ `
uniform sampler2D inlay, plate;
uniform vec3 heroView;
uniform float clock;
varying vec3 state, posVS, eye;
float starField(vec2 q,float t){
  vec2 k=floor(q);
  float key=fract(sin(dot(k,vec2(25.13,73.91)))*1338.92);
  vec2 offset=.23+.54*fract(key*vec2(15.33,48.71));
  vec2 xy=fract(q)-offset;
  float pin=exp(-dot(xy,xy)*205.);
  return step(.88,key)*pin*(.57+.43*cos(13.*key+t));
}
void main(){
  float lane=state.x, fire=state.y, opening=state.z;
  float t=clock+lane*1.83, r=length(st);
  float px=clamp(fwidth(r),.0008,.18);
  vec3 mint=vec3(.026,.89,1.43),pearl=vec3(1.04,1.56,2.13);
  vec3 cyan=vec3(.018,.39,1.08),ice=vec3(1.68,2.51,3.15);
  float disc=1.-smoothstep(1.-.58*px,1.+.58*px,r);
  float rim=line(r-1.,.008+.12*px);
  // The outer silver catches warm and cold light in two short arcs.
  vec2 beacon=vec2(cos(3.8*clock+lane*2.),sin(3.8*clock+lane*2.));
  float sheen=abs(dot(beacon,st));
  float flare=exp(-32.*abs(1.-sheen));
  float caustic=exp(-29.*abs(r-.99));
  // Recessed blue sky. A pair of star layers sits at different depths
  // behind the throat. Both move with the scene as the player orbits.
  vec2 q=st-.19*eye.xy*(1.-min(1.,r*r));
  vec2 uv=q*.39+vec2(lane*.23,.074*t);
  float mist=texture2D(atlas,uv).r;
  float grain=texture2D(atlas,uv*1.67+.16*mist).r;
  vec2 sc=gl_FragCoord.xy/max(resolution,vec2(1.));
  vec3 reflection=texture2D(plate,clamp(sc-.103*q+.05*eye.xy,.002,.998)).rgb;
  float wave=abs(.58*q.x+q.y+.47+.35*(mist-.51));
  float cloud=exp(-5.*wave)*(.24+.76*grain);
  float dust=starField(q*4.7,7.*t)+.36*starField((q-.16*eye.xy)*9.1,4.*t);
  vec3 sky=vec3(.003,.002,.069)+vec3(.008,.009,.133)*(.12*mist+.41*r*r);
  sky+=vec3(.019,.022,.22)*cloud+vec3(.035,.001,.18)*smoothstep(.33,1.,-q.y)*grain;
  sky+=pearl*.27*dust+min(vec3(1.),reflection)*(.012+.077*caustic);
  // Pull the star at the throat into a fine slit on each launch.
  vec2 ray=vec2(.85*st.x+.527*st.y,.85*st.y-.527*st.x);
  float needle=exp(-40.*abs(ray.x)-6.*abs(ray.y))+exp(-66.*abs(ray.y)-3.8*abs(ray.x));
  float focus=exp(-13.*r*r);
  sky+=fire*(vec3(.011,.19,.71)*focus+vec3(.029,.048,.36)*exp(-3.*r*r));
  sky+=fire*ice*(.52*needle+.92*exp(-265.*r*r));
  // The bevel fits over the well, leaving the centre dark between shots.
  float lip=1.-smoothstep(.0,.11,abs(r-.943));
  sky+=vec3(.014,.038,.167)*lip*(.32+.68*grain);
  sky+=cyan*caustic*(.13+.53*flare);
  vec3 edge=mix(vec3(.13,.47,.98),vec3(.92,.99,1.07),.47+.47*cos(5.1*st.y+2.7*t));
  edge+=flare*vec3(.99,.75,.38);
  vec3 color=mix(sky,edge,rim);
  color+=vec3(.65,.22,.56)*(.16+.7*flare)*line(r-1.018,.004);
  vec2 mark=st*(1.+.065*(1.-opening)-.018*fire);
  vec3 ink=texture2D(inlay,.5+mark/2.52).rgb;
  float facet=.5+.5*sin(7.2*st.x+3.3*st.y+3.7*t);
  float chase=exp(-33.*abs(dot(beacon,st)-.37));
  vec3 silver=mix(vec3(.035,.095,.42),vec3(.036,.34,.72),facet);
  silver+=mint*(.16*fire+.42*chase+.18*flare);
  vec3 enamel=silver*ink.r+vec3(.056,.36,.36)*ink.g+vec3(.62,.51,.48)*ink.b;
  float coverage=min(1.,ink.r*1.07);
  color=mix(color,vec3(.0,.01,.089),coverage)+enamel;
  color+=vec3(.08,.46,.77)*exp(-100.*dot(abs(st)-vec2(1.,0.),abs(st)-vec2(1.,0.)))*(.24+.31*fire);
  float alpha=max(disc,max(coverage,rim));
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float cover=1.-.9*(1.-smoothstep(.17,.62,length(gap*vec2(1.,.58))))*smoothstep(-.15,.21,posVS.z-heroView.z);
  paint(color,alpha*cover*smoothstep(.0,.65,opening),.05);
}`

export function portals(root, pipe, clock) {
  const inlay = engraving(pipe.touch)
  const mesh = wash(
    root,
    pipe,
    pipe.staffAtlas,
    'Mirror gates (F)',
    50,
    mouth(pipe.touch),
    aperture,
    { clock, inlay: { value: inlay }, plate: pipe.sceneColor },
    vertex,
    6,
  )
  const matrix = new T.Matrix4(),
    scale = new V(),
    cue = new T.Color()
  mesh.material.depthWrite = true
  mesh.setColorAt(0, cue)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.material.addEventListener('dispose', () => inlay?.dispose())
  return {
    clear() {
      mesh.visible = false
      mesh.count = 0
    },
    set(hub, across, up, normal, radius, lane, fire, reveal) {
      matrix.makeBasis(across, up, normal).scale(scale.setScalar(radius)).setPosition(hub)
      mesh.setMatrixAt(mesh.count, matrix)
      mesh.setColorAt(mesh.count++, cue.setRGB(lane, fire, reveal))
    },
    draw() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
    },
  }
}
