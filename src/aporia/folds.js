import * as T from 'three'
import { common } from './ink.js'

// Three vertices across each section. The two outside edges and raised spine
// are placed in world space, so a quill can bank, fold and turn edge-on.
const vertexShader = /* glsl */ `
attribute vec4 pigment;
attribute vec2 finish;
varying vec3 tint;
varying vec3 viewPos;
varying vec2 tex,style;
varying float opacity;
void main(){
  tint=pigment.rgb;
  opacity=pigment.a;
  style=finish;
  tex=uv;
  viewPos=(modelViewMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(viewPos,1.);
}`
const fragmentShader =
  common +
  /* glsl */ `
varying vec2 style;
varying vec3 viewPos;
varying float opacity;
float etch(float d,float width,float aa){
  return 1.-smoothstep(width,width+aa,abs(d));
}
void main(){
  float d=gap();
  if(d<=0.) discard;
  float u=tex.x, v=tex.y, h=abs(v);
  float seed=style.y;
  float px=clamp(fwidth(v)*.72,.008,.32);
  vec3 gold=vec3(2.16,.92,.177);
  vec3 pearl=vec3(2.53,2.08,1.33);
  vec3 base=vec3(.006,.003,.033);
  vec3 c;
  float cover=opacity;
  if(style.x<.5){
    // Dark cut sapphire, a broken gold inlay and a pale bevel. Deliberately
    // different values either side of the keel, even without the bloom pass.
    float bevel=etch(h-.912,.04,px);
    float rib=etch(v,.024,px);
    float vein=h-.71+.18*sin(4.6*u+seed)-.9*smoothstep(.63,.99,u);
    float score=etch(vein,.013,px);
    float cell=abs(fract(4.*u+.11*seed)-.5);
    float gilt=etch(h+cell*2.5-.43,.022,px)*step(u,.57);
    vec2 noise=texture2D(atlas,vec2(u*.48-age*.12,v*.24+seed)).rg;
    float cut=step(.0,v)*.28+.28*step(.7,h)+.22*step(.84,noise.g+.26*h);
    float flash=1.-smoothstep(.0,.16,abs(u+.12*v-fract(.66*age+seed*.07)*1.42+.23));
    c=base+tint*(.035+cut*.52+noise.r*noise.g*.44);
    c=mix(c,base,.76*step(vein,0.)*smoothstep(.01,.34,h));
    c+=tint*(.5*score+.21*flash+smoothstep(.65,1.,u)*.48);
    c+=mix(gold,pearl,flash)*(.73*bevel+step(.0,seed)*(.37*rib+.33*gilt));
    c+=pearl*(flash*.19*step(.0,v)+smoothstep(.92,1.,u)*.45);
    cover*=.92+.08*bevel;
  }else{
    // A moving inner stream tears through the outer sheet. Coloured gas
    // dissolves first, leaving a hot ragged edge which runs out to the tip.
    vec2 uv=vec2(u*.79-age*.81+seed,v*.39+.37*seed);
    vec2 n=flow(uv,age*.71+seed);
    float brush=texture2D(atlas,uv*vec2(.56,2.32)+n*.19).g;
    float shred=1.41*(n.g-.5)+1.36*(n.r-.5)+.86*(brush-.5);
    float edge=h*.94+shred*.88+.87*(1.-opacity);
    float body=1.-smoothstep(.27,.88,edge);
    float fire=1.-smoothstep(.005,.33,edge);
    float line=etch(edge-.63,.023,px*.8);
    float core=etch(v+.19*shred,.04,.06+px);
    c=base+tint*(.07+body*(.46+brush*.87)+1.19*fire);
    c+=(tint*.85+pearl*.31)*line+pearl*(.47*core+.19*fire);
    cover*=(1.-smoothstep(.69,.92,edge))*(1.-smoothstep(.81,1.,h));
  }
  soft(c,cover*clearCaster(viewPos),d,.093);
}`

export function makeFolds(ink, small) {
  const capacity = small ? 2100 : 3600
  const geo = new T.BufferGeometry()
  const attributes = []
  function field(name, n) {
    const attr = new T.BufferAttribute(new Float32Array(capacity * n), n).setUsage(T.DynamicDrawUsage)
    attributes.push(attr)
    geo.setAttribute(name, attr)
    return attr
  }
  const position = field('position', 3)
  const uv = field('uv', 2)
  const pigment = field('pigment', 4)
  const finish = field('finish', 2)
  const index = new T.BufferAttribute(new Uint16Array(capacity * 4), 1).setUsage(T.DynamicDrawUsage)
  geo.setIndex(index)
  const material = new T.ShaderMaterial({
    uniforms: ink.uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    side: T.DoubleSide,
    depthTest: false,
    depthWrite: false,
  })
  material.forceSinglePass = true
  const mesh = ink.put(new T.Mesh(geo, material), 'Folds', 21)
  let count = 0,
    first = 0,
    indices = 0,
    tone,
    alpha,
    salt,
    kind
  function begin(color, power, seed, plasma = false) {
    first = count
    tone = color
    alpha = power
    salt = seed
    kind = plasma ? 1 : 0
  }
  function section(p, wing, crest, u) {
    if (count + 3 > capacity) throw Error('Aporia fold capacity exceeded')
    for (let v = -1; v <= 1; v++) {
      const k = count++
      if (v) position.setXYZ(k, p.x + wing.x * v, p.y + wing.y * v, p.z + wing.z * v)
      else position.setXYZ(k, p.x + crest.x, p.y + crest.y, p.z + crest.z)
      uv.setXY(k, u, v)
      pigment.setXYZW(k, tone[0], tone[1], tone[2], alpha)
      finish.setXY(k, kind, salt)
      if (v === -1 || k - first < 3) continue
      index.setXYZ(indices, k - 4, k - 3, k - 1)
      index.setXYZ(indices + 3, k - 1, k - 3, k)
      indices += 6
    }
  }
  const ranges = [...attributes, index].map(() => ({ start: 0, count: 0 }))
  function upload(attr, range, n) {
    range.count = n * attr.itemSize
    attr.clearUpdateRanges()
    attr.updateRanges.push(range)
    attr.needsUpdate = true
  }
  return {
    begin,
    section,
    reset() {
      count = indices = 0
    },
    finish() {
      if (!indices) return
      mesh.visible = true
      geo.setDrawRange(0, indices)
      for (let i = 0; i < attributes.length; i++) upload(attributes[i], ranges[i], count)
      upload(index, ranges[attributes.length], indices)
    },
  }
}
