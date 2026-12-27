import { rooftops } from './rooftops'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mesh, rng, V, sin, cos, TAU } from '../mesh'
import { smooth } from '../combat'
import { marquetry } from './inlay'
import { splinter } from './glass'
const sky = `
uniform sampler2D mist;
uniform float time,dark,impact,totality,twilight;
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
vec3 heavens(vec3 ray){
 vec3 rd=normalize(ray+vec3(.00001));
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
 return mix(sky,vec3(.06,.013,.11),smoothstep(.0,.4,-rd.y));
}`
const vert = `varying vec3 p,world;
 void main(){p=position;vec4 at=modelMatrix*vec4(position,1.);world=at.xyz;gl_Position=projectionMatrix*viewMatrix*at;}`
const pavement =
  sky +
  `
uniform vec2 hero,boss;
uniform sampler2D stone;
uniform float altitude;
uniform vec3 liturgy;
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
 if(liturgy.x>0.){
   // A foreshortened pool of stained glass for each surviving window.
   float a=1.570796-az-liturgy.y;
   float theta=mod(a+.261799,.523599)-.261799;
   float even=step(.0,cos(a*6.));
   float t=liturgy.x;
   float life=smoothstep(.12,1.34,t)*(1.-smoothstep(2.99,3.41,t)*even)*(1.-smoothstep(9.73,10.43,t));
   float sc=sin(theta)*r;
   float shard=abs(fract(.39*r-.69*abs(sc))-.5);
   vec2 roseUV=vec2(sc,.56*(r-10.4));
   float petals=abs(sin(4.*atan(roseUV.y,roseUV.x+.00001)));
   float glass=smoothstep(7.,10.8,r)*exp(-.44*sc*sc);
   float lit=glass*(.31+shard+.44*petals)*(.34+fleck);
   vec3 stain=mix(vec3(.19,.032,.61),vec3(.92,.012,.121),smoothstep(.16,.88,petals));
   col+=stain*lit*life;
   float ruin=smoothstep(10.32,10.52,t)*(1.-smoothstep(10.86,11.89,t))*smoothstep(6.31,6.49,r);
   float bell=smoothstep(11.61,12.03,t)*(1.-smoothstep(12.81,13.9,t))*(1.-smoothstep(6.72,7.13,r));
   // The fallen rose casts its negative into a pool of lacquer beneath
   // the mask. Broken radial panes erode back to the existing floor.
   float ink=texture2D(mist,x*.119+grain.xy*.061).r;
   float channel=abs(sin(6.*az+1.31*ink));
   float rose=abs(r-3.8-1.47*sin(9.*az+ink));
   float stainLine=stroke(rose,.046)+stroke(channel,.049);
   float shadow=max(ruin,bell);
   float glow=exp(-9.*abs(t-12.061))+exp(-8.*abs(t-10.54));
   col=mix(col,vec3(.009,.001,.019)+vec3(.065,.003,.043)*ink,shadow*.96);
   col+=shadow*(stainLine*.46+gold*.37+ink*.27+.63*glow)*vec3(.53,.006,.06)*liturgy.z;
   col+=bell*.19*vec3(.43,.13,.27)*smoothstep(.42,.59,ink)*channel;

 }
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
export function court(scene, assets) {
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
    mist: { value: tex },
    stone: { value: stone },
    twilight: { value: 0 },
    time: { value: 0 },
    impact: { value: 0 },
    magic: { value: new T.Color(0) },
    dark: { value: 0 },
    totality: { value: 0 },
    liturgy: { value: new T.Vector3() },
    altitude: { value: 0 },
    hero: { value: new T.Vector2() },
    boss: { value: new T.Vector2() },
  }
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
  return (g, c, dark, impact, alt, reduced) => {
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
    const vespers = f.cast?.id === 'vespers'
    const seam = f.cast?.id === 'seam'
    u.liturgy.value.set(vespers ? f.cast.t : 0, vespers ? f.cast.yaw : 0, reduced ? 0.48 : 1)
    // Obscure the second sun and let the windows fall into silhouette.
    const d = eye ? f.cast.t - f.cast.beats[0] : -1
    const occlusion = vespers
      ? smooth(0, 1.23, f.cast.t) *
        (1 - smooth(13.08, 14.13, f.cast.t)) *
        (0.74 + 0.23 * smooth(8.7, 10.31, f.cast.t))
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
    u.twilight.value = dirge ? smooth(0.08, 1.12, f.cast.t) * (1 - smooth(16.89, 18.36, f.cast.t)) : 0
    // Raise the dais out of the arcade. The arena plane and its marks
    // remain in palace coordinates through the entire camera move.
    const lift = dirge ? smooth(0.22, 2.24, f.cast.t) * (1 - smooth(16.75, 18.44, f.cast.t)) : 0
    bays.position.y = -19.8 * lift
    skyline.position.y = -24 * lift
    u.totality.value = eclipse
    architecture.color.setRGB(1 - 0.84 * eclipse, 1 - 0.83 * eclipse, 1 - 0.68 * eclipse)
    u.magic.value
      .setHex(dirge ? 0x9330ff : eye ? 0xff4a05 : vespers ? 0xe42963 : 0x4825cc)
      .multiplyScalar(dark * (impact + 0.19))
    u.altitude.value = alt
    scene.fog.color.setRGB(
      0.48 - 0.38 * dark + 0.16 * impact,
      0.141 - 0.112 * dark,
      0.272 - 0.068 * dark + 0.19 * impact,
    )
    scene.fog.color.r += u.magic.value.r * 0.21
    scene.fog.color.b += u.magic.value.b * 0.14
    scene.fog.color.multiplyScalar(1 - 0.94 * eclipse)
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
}
