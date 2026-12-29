import {
  lightningSites,
  windBase,
  windStrength,
  meteorBeat,
  releaseTime,
  sealBeat,
  stormHits,
  sealRadius,
  tempestEnd,
  pillarOffset,
  pillarWidth,
  pillarDuration,
} from './tempest'
import { floodplain } from './tempestField'
import { tempestSky } from './tempestSky'
import { cut } from './fault'
import { nightSky, obsidian } from './nightSky'
import { rooftops } from './rooftops'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, rng, V, sin, cos, TAU } from '../mesh'
import { smooth } from '../combat'
import { marquetry } from './inlay'
import { splinter } from './glass'
const sky = `
uniform sampler2D mist;
uniform float time,dark,impact,totality,twilight,salvo;
uniform vec3 magic;
float cloud(vec2 p){
 float v=0.,w=.58;
 for(int i=0;i<5;i++){
  v+=texture2D(mist,p).r*w;
  p=mat2(1.76,.92,-.92,1.76)*p+vec2(.234,.78);
  w*=.51;
 }
 return v;
}
${nightSky}
${tempestSky}
vec3 heavens(vec3 ray){
 vec3 rd=normalize(ray+vec3(.00001));
 if(storm.y>=1.)return stormLight(rd);
 if(midnight.y>=1.)return firmament(rd,vec3(0.));
 float h=max(.0,rd.y);
 vec3 sky=mix(vec3(.91,.299,.29),vec3(.236,.076,.32),smoothstep(.0,.26,h));
 sky=mix(sky,vec3(.017,.009,.082),smoothstep(.15,.61,h));
 vec3 sun=normalize(vec3(-.14,.24,-1.));
 float r=length(sun-rd);
 vec2 skyUV=rd.xz/(abs(rd.y)+.36);
 float n=cloud(skyUV*.072+vec2(.0017*time,.004));
 float haze=smoothstep(.34,.77,n);
 vec3 wisp=mix(vec3(.23,.064,.212),vec3(1.18,.56,.385),smoothstep(.44,.71,n));
 sky=mix(sky,wisp,haze*.82*(1.-smoothstep(.07,.6,h)));
 sky+=vec3(.36,.085,.033)*exp(-5.*r);
 float stars=texture2D(mist,skyUV*.81).r;
 sky+=vec3(.94,.75,1.)*smoothstep(.935,1.,stars)*smoothstep(.06,.27,h);
 sky=mix(sky,sky*vec3(.26,.24,.61),dark*.88);
 float disk=1.-smoothstep(.141,.143,r);
 float edge=abs(r-.142);
 vec3 flare=mix(vec3(1.9,.54,.204),vec3(.78,.29,1.4),dark);
 sky+=flare*(.71*exp(-edge*39.)+.085*exp(-r*3.8));
 sky=mix(sky,mix(vec3(3.4,1.62,.78),vec3(.034,.004,.051),1.-smoothstep(.135,.138,length(sun-rd+vec3(-.056,.038,.01)*(1.-dark)))),disk);
 sky+=flare*(1.39+impact)*exp(-230.*edge);
 sky+=magic*(.23+.4*haze)*exp(-3.*abs(rd.y));
 sky*=mix(vec3(1.),vec3(.028,.038,.078),totality);
 if(twilight>.001){
   vec2 p=rd.xz/(abs(rd.y+.12)+.43);
   float tangle=cloud(.029*p-vec2(time*.004,0.));
   float f=cloud(.062*p+.008*tangle+vec2(.34,time*.002));
   f=.66*tangle+.34*f;
   float bands=smoothstep(.38,.72,f);
   float horizon=exp(-3.32*abs(rd.y-.038));
   vec3 dusk=mix(vec3(.032,.024,.15),vec3(1.61,.31,.093),horizon*horizon);
   vec3 fire=mix(vec3(.083,.045,.184),vec3(1.5,.43,.18),horizon);
   dusk=mix(dusk,fire*(.73+.45*bands),smoothstep(.28,.54,f));
   dusk=mix(dusk,vec3(.042,.043,.128)*(.76+.64*f),smoothstep(.51,.63,f));
   dusk+=vec3(.94,.36,.17)*exp(-47.*abs(f-.501))*horizon*horizon;
   dusk+=vec3(.081,.034,.24)*bands*(.45+impact);
   dusk=mix(dusk,vec3(.032,.035,.14)+.19*bands*vec3(.53,.28,.78),smoothstep(.05,.51,rd.y));
   sky=mix(sky,dusk*(1.-.72*totality),twilight);
 }
 if(salvo>0.){
   float seam=exp(-6.*abs(rd.y-.017));
   float streak=cloud(vec2(.029,.086)*rd.xy+rd.zz*.047);
   float edge=smoothstep(.43,.72,streak);
   vec3 firelight=vec3(1.03,.247,.038)*seam*(.09+.71*edge);
   sky=mix(sky,sky*vec3(.46,.49,.69)+firelight,salvo);
 }
 sky=mix(sky,vec3(.06,.013,.11),smoothstep(.0,.4,-rd.y));
 if(storm.y>0.)sky=mix(sky,stormLight(rd),storm.y);
 return midnight.y>.0?firmament(rd,sky):sky;
}`
const vert = `varying vec3 p,world;
 void main(){p=position;vec4 at=modelMatrix*vec4(position,1.);world=at.xyz;gl_Position=projectionMatrix*viewMatrix*at;}`
const pavement =
  sky +
  `
${cut}
uniform vec2 hero,boss;
uniform vec4 stormGlow[${lightningSites}];
uniform vec3 windShadow;
uniform vec2 sealLight;
uniform vec4 pillar;
uniform sampler2D stone;
uniform float altitude;

varying vec3 p,world;
${marquetry}
float occlusion(vec2 v,vec2 size){vec2 q=v/size;return exp(-dot(q,q));}
void main(){
 vec2 x=p.xz;
 float r=length(x);
 vec2 uv=mat2(.707,-.707,.707,.707)*x;
 vec2 tile=abs(fract(uv*.55)-.5);
 float joint=stroke(min(tile.x,tile.y),.0026);
 float tileId=texture2D(mist,floor(uv*.55)/256.).r;
 vec3 grain=texture2D(stone,uv*.094).rgb;
 float fleck=dot(grain,vec3(.28,.62,.1));
 vec3 stoneColor=mix(vec3(.034,.018,.067),vec3(.124,.076,.17),tileId*.48+fleck*.46);
 float inlay;
 float pattern=courtLines(x,inlay);
 stoneColor*=.84+.17*fleck-.55*joint-.43*(1.-step(.0,inlay));
 vec3 reflection=reflect(normalize(world-cameraPosition+vec3(.00001)),vec3(0,1,0));
 vec3 sky=heavens(reflection+vec3(.015*grain.r,0.,.015*grain.b));
 float piers=smoothstep(.89,1.,cos(16.*atan(reflection.z,reflection.x+.00001)+.32));
 stoneColor+=sky*(.067+.218*pow(1.-abs(reflection.y),4.))*(1.-.69*piers);
 // Window glass between pairs of lancets. A bevel catches the reflection
 // along alternate facets while the stone outside stays matte.
 float az=atan(x.y,x.x+.00001);
 float fold=mod(az+.19635,.39269908)-.19634954;
 vec2 pane=r*vec2(cos(fold),abs(sin(fold)));
 float arch=.85*sin(.37*(pane.x-3.82))-.17-pane.y;
 float jewel=1.41-abs(pane.x-10.)-.65*pane.y;
 float mask=smoothstep(-.01,.035,max(arch,jewel))*step(3.82,pane.x)*step(pane.x,12.33);
 float slope=abs(pane.x-10.)+1.65*pane.y;
 float facets=fract(.73*pane.x+sign(fold)*.46*pane.y);
 float lead=stroke(slope-.84,.014)*step(.0,jewel)+stroke(facets-.5,.012)*step(.0,arch);
 float tint=sin(8.*az)+.4*sin(16.*az);
 float light=.19+.16*step(.5,facets)+.3*fleck+.34*pow(max(.0,1.-abs(reflection.x-.14*sign(fold))),5.);
 vec3 glaze=mix(vec3(.076,.051,.22),vec3(.037,.157,.243),.47+.41*tint);
 glaze=mix(glaze,vec3(.244,.054,.139),smoothstep(.01,.19,jewel));
 stoneColor=mix(stoneColor,glaze*light+sky*.114+vec3(.24,.095,.06)*lead,mask);
 float ray=abs(sin(4.*az))*r;
 stoneColor+=vec3(.126,.074,.18)*exp(-2.1*ray)*smoothstep(1.,4.,r)*(1.-smoothstep(9.,13.,r));
 float gold=pattern;
 vec3 col=mix(stoneColor,vec3(.69,.359,.184)*(.41+.74*fleck),clamp(gold,0.,1.)*.82);
 col+=impact*.24*vec3(.69,.13,.32)*gold+magic*(.085+.35*gold+.04*fleck);
 col*=1.-.51*salvo;
 if(storm.y>.001){
   vec2 broken=cleavage(.37*x+.31*grain.rg);
   float gloss=smoothstep(.21,.53,fleck+.04*tileId);
   float damp=1.-smoothstep(.37,.49,fleck+.11*broken.y);
   float mortar=1.-smoothstep(.003,.036,broken.x);
   float puddle=smoothstep(.45,.68,cloud(x*.005+grain.rg*.008)+.11*grain.r);
   vec3 wet=vec3(.008,.003,.017)+vec3(.09,.041,.036)*fleck*gloss+.017*gold;
   wet*=1.-.71*mortar;
   wet+=vec3(.32,.147,.089)*mortar*smoothstep(.32,.68,grain.b)*gloss;

   wet+=sky*(.023+1.23*exp(-abs(reflection.y)*3.6))*(.12+.74*damp+.78*puddle);
   for(int i=0;i<${lightningSites};i++){
     vec4 site=stormGlow[i];
     if(site.z>.001){
       vec2 delta=x-site.xy;
       vec2 line=normalize(cameraPosition.xz-world.xz+vec2(.00001));
       float along=dot(delta,line);
       float across=length(delta-along*line);
       float dist=length(delta)/(1.+site.w*1.7);
       float sheen=exp(-across*2.2-.39*abs(along))*smoothstep(-.6,.4,along);
       vec3 hot=mix(vec3(.79,.21,1.89),vec3(1.42,.29,.077),site.w);
       wet+=site.z*hot*(.62*exp(-.77*dist)+sheen*(damp+.47*puddle))*(.21+1.53*fleck);
     }
   }
   if(windShadow.z>.001){
     vec2 delta=x-windShadow.xy;
     float r=length(delta);
     float theta=atan(delta.y,delta.x+.00001)+4.46*storm.x-1.53*r;
     float furrow=sin(3.*theta+3.6*grain.g+.56*broken.y);
     float d=r+.14*furrow+.28*(grain.r-.5);
     wet*=1.-windShadow.z*(.63*exp(-.71*d*d)+.21*exp(-.16*d*d));
     wet+=windShadow.z*vec3(.23,.117,.098)*max(0.,furrow)*gloss*exp(-2.1*abs(d-1.66));
   }
   if(sealLight.y>.001){
     // Pool reflections broken by the stone grain, stretching away
     // from Veyra while the leading edge sweeps across the wet court.
     vec2 q=x-boss;
     float range=length(q);
     float offset=range-sealLight.x+.83*(grain.g-.5)+.37*(broken.y-.39);
     float shine=exp(-1.16*abs(offset))+.36*exp(-.56*abs(offset+1.94));
     float a=atan(q.y,q.x+.00001);
     float fan=.5+.5*cos(8.*(a+storm.w)+range*.24+1.7*grain.r);
     float ray=fan*fan*fan*exp(-.32*abs(offset+2.9));
     float glossMask=(.11+.88*damp+.66*puddle)*(1.-.73*mortar);
     vec3 dye=mix(vec3(.138,.044,.92),vec3(1.15,.36,1.67),fan);
     wet+=sealLight.y*glossMask*dye*(.35*shine+.28*ray+.14*exp(-range*.68));
     if(sealBurst.y>.001){
       float rift=sin(4.*(a+storm.w)+1.57+.22*grain.b+.17*broken.y-.041*range);
       float split=exp(-23.*abs(rift))+.32*exp(-4.*abs(rift));
       wet+=sealBurst.y*vec3(2.17,.89,2.34)*(.51+glossMask)*split;
     }
   }
   if(pillar.w>.001){
     // The upright light streaks towards the eye in the broken wet tiles.
     vec2 delta=x-pillar.xy;
     vec2 view=normalize(cameraPosition.xz-world.xz+vec2(.00001));
     float along=dot(delta,view);
     float across=length(delta-view*along)+.46*(grain.r-.5)+.23*broken.y;
     float pool=exp(-.52*length(delta)/(.37+pillar.z));
     float streak=exp(-abs(across)*1.9/(.2+pillar.z)-.22*abs(along))*smoothstep(-.71,.62,along);
     wet+=pillar.w*vec3(1.27,.39,2.47)*(.51*pool+1.07*streak)*(.08+.59*damp+.96*puddle)*(.33+fleck);
   }
   wet+=vec3(.105,.042,.134)*impact;
   col=mix(col,wet,storm.y);
 }
 ${obsidian}
 col*=1.-.72*occlusion(x-hero,vec2(.57,.41));
 col*=1.-.79*occlusion(x-boss,vec2(.51,.36))*(1.-.33*min(2.,altitude));
 gl_FragColor=vec4(col,1.);
}`
// Model a bay once. The profiles, archivolts, hanging pendants and distant
// copper-roofed skyline share vertex colours and a single lighting pass.
function courtyard(stage) {
  const random = rng(4356)
  const parts = []
  function add(g, color, x, y, z) {
    g.deleteAttribute('uv')
    g.translate(x, y, z)
    const c = new T.Color(color),
      a = new Float32Array(g.attributes.position.count * 3)
    for (let j = 0; j < a.length; j += 3) c.toArray(a, j)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    parts.push(g.index ? g.toNonIndexed() : g)
  }
  const obsidian = 0x36233e,
    plum = 0x70436a,
    gilt = 0xcb8755,
    light = 0xffcb87
  function profile(x, z, m, shape, r = 12) {
    add(
      new T.LatheGeometry(
        shape.map(([h, w]) => new T.Vector2(w, h)),
        r,
      ),
      m,
      x,
      0,
      z,
    )
  }
  function line(points, width, m, segments = 22) {
    add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new V(...p))), segments, width, 6),
      m,
      0,
      0,
      0,
    )
  }
  const r = 21,
    n = 16,
    w = Math.PI / n,
    l = r * Math.tan(w)
  profile(-l, -r, obsidian, [
    [-12, 0.12],
    [-6, 1.34],
    [-2, 1.14],
    [-0.36, 0.82],
    [0, 0.76],
    [0.31, 0.79],
    [0.53, 0.52],
    [1, 0.43],
    [7.21, 0.41],
    [7.36, 0.56],
    [7.71, 0.61],
    [8.1, 0.49],
    [12.42, 0.33],
    [14.3, 0.17],
    [16.1, 0.01],
  ])
  for (const y of [0.11, 0.31, 1, 6.97, 7.62, 11.38, 12, 12.48, 13.2]) {
    const b = y < 0.41 ? 0.825 : y === 7.62 ? 0.66 : y > 10 ? 0.38 : 0.47
    profile(-l, -r, gilt, [
      [y, b - 0.12],
      [y + 0.09, b],
      [y + 0.181, b - 0.01],
      [y + 0.21, b - 0.1],
    ])
  }
  for (const s of [-1, 1]) {
    for (const [shrink, thick, color, z] of [
      [0, 0.37, obsidian],
      [0.16, 0.052, gilt],
      [-0.24, 0.07, plum],
    ]) {
      const b = l - shrink
      line(
        [
          [s * b, 7.41, -r],
          [s * b * 0.95, 8.93, -r],
          [s * b * 0.78, 10.3, -r],
          [s * b * 0.48, 11.52, -r],
          [0, 12.94 - shrink, -r],
        ],
        thick,
        color,
        18,
      )
      if (color === gilt)
        line(
          [
            [s * b, 7.41, -r + 0.3],
            [s * b * 0.82, 8.58, -r + 0.3],
            [s * b * 0.45, 9.47, -r + 0.3],
            [0, 11.64, -r + 0.3],
          ],
          0.058,
          gilt,
        )
    }
    line(
      [
        [s * l, 6.03, -r],
        [s * l * 0.65, 5.06, -r - 0.1],
        [0, 4.57, -r],
      ],
      0.018,
      gilt,
      16,
    )
    line(
      [
        [s * l, 1.23, -r],
        [s * l * 0.66, 0.06, -r],
        [0, -0.61, -r],
      ],
      0.107,
      plum,
      12,
    )
    for (let j = 0; j < 4; j++) {
      const x = (s * (j + 0.5) * l) / 4,
        y = 4.59 + 0.074 * (j + 0.5) ** 2
      add(splinter().scale(0.19, 0.29, 0.2), gilt, x, y - 0.24, -r)
    }
  }
  line(
    [
      [0, 11.66, -r],
      [0, 8.03, -r],
    ],
    0.031,
    gilt,
    2,
  )
  add(splinter().scale(1.21, 1.77, 0.89), light, 0, 7.17, -r)
  add(splinter().scale(1.02, 1.53, 0.83), plum, 0, 7.17, -r + 0.081)
  add(splinter().scale(0.34, 0.68, 0.35), light, 0, 7.17, -r + 0.24)
  for (const s of [-1, 1])
    line(
      [
        [0, 9.6, -r],
        [s * 0.96, 7.5, -r],
        [0, 5.25, -r],
      ],
      0.054,
      gilt,
    )
  function batch(count, material) {
    const g = mergeGeometries(parts.splice(0))
    const o = new T.InstancedMesh(g, material, count)
    stage.add(o)
    return o
  }
  const lit = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.51,
    metalness: 0.22,
    side: T.DoubleSide,
  })
  // Fade the foreground bay from the lens, including the two cutaways
  // where the camera travels behind the brass suspension wires.
  lit.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `
     #include <clipping_planes_fragment>
     if (vViewPosition.z<11.9)discard;
   `,
    )
  }
  const bays = batch(n, lit)
  for (let i = 0; i < n; i++) bays.setMatrixAt(i, new T.Matrix4().makeRotationY((i * TAU) / n - 0.08))
  for (let i = 0; i < 153; i++) {
    const a = i * 2.3999,
      b = 32 + random() * 42,
      h = random() * 15 + (i % 9 === 0 ? 8 : 0) - 3
    const x = b * sin(a),
      z = b * cos(a),
      width = 0.59 + random() * 2.21
    profile(
      x,
      z,
      obsidian,
      [
        [-22, width * 0.53],
        [h - 5, width * 0.85],
        [h - 0.47, width * 0.97],
        [h, width * 1.1],
        [h + 0.4, width * 0.99],
      ],
      7,
    )
    profile(
      x,
      z,
      plum,
      [
        [h + 0.38, width * 1.16],
        [h + 1.2, width * 0.8],
        [h + width * 3.88, 0.061],
        [h + width * 4.3, 0.001],
      ],
      7,
    )
    for (let k = 0; k < 4; k++) {
      const sx = x + sin((k * TAU) / 4) * 0.91 * width,
        sz = z + cos((k * TAU) / 4) * 0.91 * width
      profile(
        sx,
        sz,
        obsidian,
        [
          [h - 7, width * 0.18],
          [h + 0.39, width * 0.23],
          [h + 2.84, 0.005],
        ],
        5,
      )
      add(
        splinter()
          .scale(0.28, 0.86, 0.24)
          .rotateY((k * TAU) / 4),
        light,
        sx + 0.18 * width * sin((k * TAU) / 4),
        h - 1.49,
        sz + 0.18 * width * cos((k * TAU) / 4),
      )
    }
  }
  const skyline = batch(1, lit)
  skyline.setMatrixAt(0, new T.Matrix4())
  profile(
    0,
    0,
    obsidian,
    [
      [-6, 10.31],
      [-2, 12.63],
      [-1.4, 13.77],
      [-1, 13.61],
      [-0.61, 14.12],
      [-0.18, 13.94],
      [0, 13.74],
    ],
    160,
  )
  for (const h of [-1.5, -0.71, -0.21])
    profile(
      0,
      0,
      gilt,
      [
        [h - 0.11, 13.72],
        [h, 14.15],
        [h + 0.08, 13.92],
      ],
      160,
    )
  batch(1, lit).setMatrixAt(0, new T.Matrix4())
  return { lit, bays, skyline }
}
export function court(scene, assets, fracture) {
  const random = rng(99),
    stage = new T.Group()
  stage.name = 'Mirror Court'
  scene.add(stage)
  const tex = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => random() * 256),
    256,
    256,
    T.RedFormat,
  )
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  const stone = assets.stone
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.anisotropy = 4
  const u = {
    ...fracture,
    mist: { value: tex },
    stone: { value: stone },
    twilight: { value: 0 },
    salvo: { value: 0 },
    storm: { value: new T.Vector4() },
    stormFlash: { value: 0 },
    windShadow: { value: new T.Vector3() },
    sealLight: { value: new T.Vector2() },
    pillar: { value: new T.Vector4() },
    sealBurst: { value: new T.Vector2() },
    stormGlow: { value: Array.from({ length: lightningSites }, () => new T.Vector4()) },
    time: { value: 0 },
    impact: { value: 0 },
    magic: { value: new T.Color(0) },
    dark: { value: 0 },
    totality: { value: 0 },
    midnight: { value: new T.Vector3() },
    altitude: { value: 0 },
    hero: { value: new T.Vector2() },
    boss: { value: new T.Vector2() },
  }
  const hills = floodplain(stage, u, matchMedia('(pointer: coarse)').matches)
  const districts = rooftops(stage, u)
  const dome = mesh(
    new T.SphereGeometry(119, 60, 36),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: vert,
      uniforms: u,
      fragmentShader:
        sky +
        `
 varying vec3 world;
 void main(){gl_FragColor=vec4(heavens(world-cameraPosition),1.);}`,
    }),
    scene,
  )
  dome.renderOrder = -2
  mesh(
    new T.CircleGeometry(13.749, 160).rotateX(-1.57079633),
    new T.ShaderMaterial({ vertexShader: vert, fragmentShader: pavement, uniforms: u }),
    stage,
  )
  const { lit: architecture, bays, skyline } = courtyard(stage)
  scene.fog = new T.FogExp2(0xd17992, 0.023)
  const debris = new T.InstancedMesh(
    splinter(),
    new T.MeshStandardMaterial({ color: 0x74488a, roughness: 0.21, metalness: 0.59, side: T.DoubleSide }),
    88,
  )
  const glow = new T.InstancedMesh(
    splinter(),
    new T.MeshBasicMaterial({ color: 0xffcf93, side: T.DoubleSide }),
    154,
  )
  stage.add(debris, glow)
  const pose = new T.Object3D()
  const clouds = [debris, glow]
  function update(g, c, dark, impact, alt, reduced) {
    const f = g.field,
      t = f.clock
    stage.position.set(-f.ox, 0, -f.oz)
    districts(f.cast)
    dome.position.copy(c.position)
    u.hero.value.set(f.x, f.z)
    u.boss.value.set(f.ox, f.oz)
    u.time.value = t
    u.dark.value = dark
    u.impact.value = impact
    const eye = f.cast?.id === 'witness'
    const dirge = f.cast?.id === 'dirge'
    const orrery = f.cast?.id === 'orrery'
    const volley =
      f.cast?.id === 'trace' ? smooth(0, 0.54, f.cast.t) * (1 - smooth(3.31, 4.22, f.cast.t)) : 0
    const seam = f.cast?.id === 'seam'
    const age = orrery ? f.cast.t : 0
    const night = smooth(0.49, 1.16, age) * (1 - smooth(17.28, 18.1, age))
    const st = f.cast?.id === 'vesperal' ? f.cast.t : 0
    const shift = smooth(0, 0.68, st) * (1 - smooth(tempestEnd - 0.54, tempestEnd - 0.01, st))
    const cloud =
      smooth(0.52, 1.23, st) * (1 - smooth(3.25, 3.82, st)) +
      smooth(9.38, 10.33, st) * (1 - smooth(11.95, 13.36, st))
    u.storm.value.set(st, shift, cloud, st ? f.cast.yaw : 0)
    const shadow = u.windShadow.value
    const strength = windStrength(st)
    if (strength > 0) {
      windBase(shadow, f)
      shadow.set(shadow.x + f.ox, shadow.z + f.oz, strength)
    } else shadow.z = 0
    u.sealLight.value.set(
      sealRadius(st),
      smooth(releaseTime, 14.89, st) * (1 - smooth(16.09, 16.63, st)) * (reduced ? 0.46 : 1),
    )
    const burst = st - stormHits[sealBeat]
    u.sealBurst.value.set(
      smooth(-0.72, -0.062, burst) *
        (1 - smooth(pillarDuration - 0.12, pillarDuration + 0.54, burst)) *
        (reduced ? 0.47 : 1),
      smooth(-0.009, 0.012, burst) * (1 - smooth(0.022, 0.46, burst)) * (reduced ? 0.19 : 1),
    )
    const yaw = u.storm.value.w
    u.pillar.value.set(
      f.ox - pillarOffset * sin(yaw),
      f.oz - pillarOffset * cos(yaw),
      pillarWidth(burst),
      smooth(-0.22, 0, burst) *
        (1 - smooth(pillarDuration - 0.31, pillarDuration + 0.19, burst)) *
        (reduced ? 0.5 : 1),
    )
    u.stormFlash.value =
      st > 0 && st < 3.6
        ? (reduced ? 0.19 : 1) * (impact + 0.16 + 0.14 * sin(24 * st + 3 * cos(st * 8)))
        : 0
    // All five strike positions come from the damage marks, then the falling rock.
    if (st > 0) {
      const index = st < 2.72 ? 0 : st < 3.8 ? 1 : meteorBeat
      const targets = f.cast.marks[index]
      const age = st - f.cast.beats[index]
      const energy =
        smooth(index === meteorBeat ? -0.74 : -0.23, 0.01, age) *
        (1 - smooth(0.04, index === meteorBeat ? 1.12 : 0.38, age))
      for (let i = 0; i < lightningSites; i++) {
        const p = targets[i]
        const light = u.stormGlow.value[i]
        if (!p) light.z = 0
        else light.set(p.x, p.z, (reduced ? 0.41 : 1) * energy, +(index === meteorBeat))
      }
    }
    hills(f.cast)
    u.salvo.value = volley
    u.midnight.value.set(age, night, orrery ? f.cast.yaw : 0)
    bays.visible = skyline.visible = glow.visible = debris.visible = night < 0.995 && shift < 0.995
    const d = eye ? f.cast.t - f.cast.beats[0] : -1
    const occlusion = orrery
      ? night
      : seam
        ? 0.79 * smooth(0.07, 0.94, f.cast.t) * (1 - smooth(2.27, 2.96, f.cast.t))
        : smooth(reduced ? -0.48 : -0.22, -0.061, d) * (1 - smooth(0.31, 1.33, d))
    // The witch draws the sky into the glass, then snuffs it on each downbeat.
    let funeral = 0
    if (dirge) {
      const a = f.cast
      funeral = 0.36 * smooth(3.15, 6.94, a.t) * (1 - smooth(a.length - 1.74, a.length - 0.33, a.t))
      for (const beat of a.beats) {
        const age = a.t - beat
        funeral += 0.29 * smooth(-0.24, -0.06, age) * (1 - smooth(0.11, 0.84, age))
      }
    }
    const eclipse = (occlusion + funeral) * (reduced ? 0.64 : 1)
    u.twilight.value = dirge
      ? smooth(0.08, 1.12, f.cast.t) * (1 - smooth(16.89, 18.36, f.cast.t))
      : volley
    // Raise the dais out of the arcade. The arena plane and its marks
    // remain in palace coordinates through the entire camera move.
    const lift =
      shift ||
      (orrery ? night : dirge ? smooth(0.22, 2.24, f.cast.t) * (1 - smooth(16.75, 18.44, f.cast.t)) : 0)
    bays.position.y = -19.8 * lift - 17.3 * volley
    skyline.position.y = -24 * lift - 21.5 * volley
    u.totality.value = eclipse
    architecture.color.setRGB(1 - 0.84 * eclipse, 1 - 0.83 * eclipse, 1 - 0.68 * eclipse)
    u.magic.value
      .setHex(dirge ? 0x9330ff : eye ? 0xff4a05 : orrery ? 0xb69aff : 0x4825cc)
      .multiplyScalar(dark * (impact + 0.19))
    u.altitude.value = alt
    scene.fog.color.setRGB(
      0.48 - 0.38 * dark + 0.16 * impact,
      0.141 - 0.112 * dark,
      0.272 - 0.068 * dark + 0.19 * impact,
    )
    scene.fog.color.multiplyScalar(1 - 0.78 * volley)
    scene.fog.color.r += u.magic.value.r * 0.21
    scene.fog.color.b += u.magic.value.b * 0.14
    scene.fog.color.multiplyScalar(1 - 0.94 * eclipse)
    if (!debris.visible) return
    for (const o of clouds) {
      const b = o === debris
      for (let i = 0; i < o.count; i++) {
        const a = i * 2.4 + t * (b ? 0.023 : 0.081),
          d = b ? 16.8 + 1.7 * sin(i * 4.35) : 4 + 12 * (0.5 + 0.5 * cos(23 * i))
        const size = b ? 0.67 + 0.39 * cos(34 * i) : 0.019 + 0.018 * sin(i + t)
        pose.scale.set(size * 1.65, size, size)
        pose.position.set(
          sin(a) * d,
          b
            ? -0.57 + 1.83 * sin(2.56 * i + t * 0.49) + dark * (4.45 + 3 * sin(i * 51)) + impact * 0.61
            : (i * 2.198 + t * 0.37) % 9,
          cos(a) * d,
        )
        if (dirge && b) pose.position.y -= 4.9 * lift
        if (b && pose.position.distanceToSquared(c.position) < 144) pose.scale.setScalar(0.0001)
        pose.rotation.set(0.47 * sin(i * 18 + t * 0.61), a + t * 0.73, 0.45 * cos(3 * i + t * 0.46))
        pose.updateMatrix()
        o.setMatrixAt(i, pose.matrix)
      }
      o.instanceMatrix.needsUpdate = true
    }
  }
  update.dispose = hills.dispose
  return update
}
