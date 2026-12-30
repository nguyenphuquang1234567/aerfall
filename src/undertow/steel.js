import * as T from 'three'

// A small HDR panorama for the metal only. Three filters it into the GGX
// roughness levels once. It stays in world space as the weapons turn.
function harbour() {
  const w = 256,
    h = 128
  const pixels = new Uint16Array(w * h * 4)
  const { sin, cos, exp, PI } = Math
  const half = T.DataUtils.toHalfFloat
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = ((x + 0.5) / w - 0.5) * 2 * PI
      const t = ((y + 0.5) / h - 0.5) * PI
      const up = sin(t)
      const horizon = 0.055 + 0.13 * sin(a * 3) + 0.065 * sin(a * 7) + 0.032 * cos(a * 19)
      const sky = up > horizon ? 0.52 + 0.36 * cos(a * 3) + 0.16 * sin(a * 7) + 0.32 * up : 0.048
      const water = up < -0.17 ? 0.17 + 0.14 * sin(a * 2) * cos(t) + 0.07 * cos(t * 16) * cos(t) : 0
      const sun = exp(55 * (cos(a + 0.87) * cos(t - 0.56) - 1)) * 6.5
      const strip = exp(-330 * (up - 0.18 - 0.21 * cos(a * 3)) ** 2)
      const sail = exp(122 * (cos(a - 1.76) - 1)) * exp(-6 * (t - 0.1) ** 2) * 3.2
      const quay = exp(-120 * (up + 0.32 + 0.09 * sin(a * 2)) ** 2) * (0.85 + 0.72 * cos(a * 4))
      const i = 4 * (y * w + x)
      pixels[i] = half(0.76 * sky + 0.58 * water + sun + 1.6 * strip + sail + quay)
      pixels[i + 1] = half(
        0.93 * sky + 0.8 * water + 0.88 * sun + 1.83 * strip + 0.96 * sail + 0.68 * quay,
      )
      pixels[i + 2] = half(1.15 * sky + water + 0.67 * sun + 2.06 * strip + 0.87 * sail + 0.46 * quay)
      pixels[i + 3] = half(1)
    }
  const texture = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}

// The small tile is sampled in local metres. Sharing the palette UVs
// between bevels therefore never repeats the wear at every face boundary.
function grain() {
  const n = 256,
    bytes = new Uint8Array(n * n * 4)
  let seed = 1697
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let y = 0; y < n; y++) {
    const line = 80 + random() * 81
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x)
      bytes[i] = random() * 255
      bytes[i + 1] = line + random() * 44
      bytes[i + 3] = 255
    }
  }
  for (let i = 0; i < 470; i++) {
    const x = random() * n,
      y = random() * n,
      slope = (random() - 0.5) * 1.6
    const len = 3 + random() ** 4 * 47
    for (let j = 0; j < len; j++) {
      const u = Math.floor(x + j) & 255,
        v = Math.floor(y + j * slope) & 255
      bytes[4 * (v * n + u) + 2] = Math.sin((j / len) * Math.PI) * 215
    }
  }
  const tex = new T.DataTexture(bytes, n, n)
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

export function fitSteel(blade, gun, anchor, power, reel, shatter) {
  const steel = blade.material
  const wear = grain()
  steel.envMap = harbour()
  steel.envMapIntensity = 1.12
  steel.map.anisotropy = 4
  steel.side = T.FrontSide
  for (const [part, mesh] of [blade, gun, anchor].entries()) {
    const count = mesh.geometry.attributes.position.count
    mesh.geometry.setAttribute('part', new T.BufferAttribute(new Uint8Array(count).fill(part), 1))
    mesh.material = steel
    mesh.visible = false
    mesh.castShadow = mesh !== anchor
    mesh.frustumCulled = false
  }
  steel.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { ember: power, reel, shatter, wear: { value: wear } })
    shader.vertexShader =
      'attribute float part; varying vec4 iron;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\niron=vec4(position,part);',
      )
    shader.fragmentShader =
      'uniform float ember,shatter,reel; uniform sampler2D wear; varying vec4 iron;\n' +
      shader.fragmentShader
        .replace('#include <metalnessmap_fragment>', surface)
        .replace('#include <normal_fragment_maps>', burrs)
        .replace('#include <opaque_fragment>', powder)
  }
  return () => {
    wear.dispose()
    steel.envMap.dispose()
    steel.map.dispose()
    if (steel.metalnessMap !== steel.roughnessMap) steel.metalnessMap.dispose()
    steel.roughnessMap.dispose()
    steel.dispose()
  }
}

const surface = /* glsl */ `
  #include <metalnessmap_fragment>
  bool fluke=iron.w>1.5;
  bool pistol=iron.w>.5 && !fluke;
  float slot=vMapUv.y<.125?floor(vMapUv.x*16.):-1.;
  bool dial=slot==12.;
  bool stone=slot>12.;
  vec3 local=iron.xyz*(fluke?1.45:pistol?15.:8.);
  vec2 chart=vec2(local.x+.61*local.z,local.y-.53*local.z);
  if(!pistol) chart=chart.yx;
  vec3 grit=texture2D(wear,chart*vec2(.81,1.27)).rgb;
  float stain=texture2D(wear,chart*.064).r;
  float fleck=grit.b-.04;
  float brushed=grit.g-.56;
  float scuff=.33*(grit.r-.5)+.56*brushed+.23*(stain-.5);
  roughnessFactor=clamp(roughnessFactor+.49*scuff+.14*fleck,.13,.82);
  diffuseColor.rgb*=clamp(.97+.38*scuff-.31*fleck,.38,1.21);
  vec3 centre=pistol?vec3(.022,.111,.041):vec3(0.,.122,.038);
  if(fluke) centre=iron.y>3.?vec3(0.,5.05,.322):vec3(0.,1.277,.742);
  vec2 q=(iron.xy-centre.xy)/centre.z;
  float r=length(q);
  if(dial||stone){
    float angle=atan(q.y+.00001,q.x+.00001);
    float cardinal=abs(cos(2.*angle));
    float needle=pow(max(.00001,cardinal),18.);
    float rose=.047+.415*needle+.168*pow(max(.00001,abs(sin(2.*angle))),24.);
    float cut=1.-smoothstep(rose-.012,rose+.012,r);
    float tick=1.-smoothstep(.1,.33,abs(sin(48.*angle)));
    float line=smoothstep(.79-.078*step(.94,cardinal),.805-.078*step(.94,cardinal),r);
    float etch=1.-smoothstep(.004,.018,min(abs(r-.703),abs(r-.515)));
    float brass=dial?max(etch,tick*line):max(etch,cut);
    float depth=smoothstep(.02,.55,r)*(.5+.4*cos(angle*12.+r*13.));
    vec3 glass=mix(vec3(.002,.014,.024),vec3(.008,.16,.19),depth);
    diffuseColor.rgb=mix(dial?vec3(.019,.022,.024):glass,vec3(.86,.568,.248),brass);
    metalnessFactor=brass;
    roughnessFactor=dial?.34:.141;
  }
`
const burrs = /* glsl */ `
  #include <normal_fragment_maps>
  vec3 nudge=vec3(scuff,brushed+fleck,grit.r-.5);
  normal=normalize(normal+mat3(viewMatrix)*nudge*.068*metalnessFactor+vec3(.00001));
`
const powder = /* glsl */ `
  float cut=smoothstep(110.,132.,reel)-smoothstep(135.,150.,reel);
  float dive=smoothstep(135.,158.,reel)-smoothstep(165.,196.,reel);
  float fuse=smoothstep(174.,201.,reel)-smoothstep(205.,217.,reel);
  float heat=fluke?max(fuse,dive):0.;
  if(stone){
    vec3 glow=mix(vec3(.22,.094,1.02),vec3(2.05,.24,.049),heat);
    outgoingLight+=glow*(.46*ember+heat)*(1.-smoothstep(.24,.58,r));
  }
  if(slot==6. || slot==5. || (slot<0. && vMapUv.y<.875)){
    float energy=fluke?.65*dive+fuse:pistol?.23*ember:.16*ember+.94*cut;
    outgoingLight+=mix(vec3(.29,.13,1.13),vec3(1.63,.23,.08),heat)*energy*diffuseColor.b;
  }
  if(fluke && shatter>0.){
    vec3 p=iron.xyz-vec3(0.,1.277,0.);
    float range=length(p*vec3(1.1,.76,1.));
    float score=sin(18.*range+3.*sin(7.*p.x)+.33*sin(51.*p.y));
    float scar=range+.27*score+.11*sin(dot(p,vec3(38.,29.,49.)))+.095*sin(93.*range);
    float d=scar+1.1-7.3*shatter;
    if(d<0.) discard;
    outgoingLight+=vec3(4.5,1.17,.21)*(1.-smoothstep(.028,.49,d));
    outgoingLight+=vec3(.49,.067,1.06)*pow(max(.0001,score),12.)*smoothstep(.008,.17,shatter);
  }
  #include <opaque_fragment>
  // Only the live ultimate needs dusk.js's impact mask. Leave the
  // animation viewer and bare renders fully opaque during canvas export.
  if(fluke && reel>0.) gl_FragColor.a=.46;
`
