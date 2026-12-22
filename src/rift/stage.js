import { pit, vault, bowCamera } from './pit'
import { cathedral } from './cathedral'
import { hardShow, hardLens } from '../rift/hard/show'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, TAU, mesh, surface } from '../mesh'
import { clamp, smooth, lerp } from '../combat'
import { dancer } from './dancer'
import { overture } from './fx'
const { sin, cos, PI, abs, exp, max } = Math
const env = `
 ${vault}
 uniform sampler2D sky;
 uniform float dusk,toll,time;
 vec3 horizon(vec3 d){
   vec2 p=vec2(.5+atan(d.x,-d.z+.00001)/6.283185,.493+asin(clamp(d.y,-1.,1.))*.386);
   vec3 c=texture2D(sky,p).rgb;
   return deepSea(d,c*mix(vec3(1.,1.,1.),vec3(.49,.085,.15),dusk)+vec3(.052,.033,.06)*toll);
 }
`
const floorShader = `
 varying vec3 world;varying vec2 stage;
 uniform sampler2D stone,players;
 uniform float reflective;
 uniform vec2 resolution;
 uniform vec4 contact;
 uniform vec2 center;
 float line(float p,float w){float aa=max(.002,fwidth(p)*.58);return 1.-smoothstep(w-aa,w+aa,abs(p));}
 float arc(float r,float radius,float width){return line(r-radius,width);}
 void main(){
   vec2 p=stage;
   float r=length(p),a=atan(p.x,p.y+.00001);
   vec3 view=normalize(cameraPosition-world);
   vec3 tex=texture2D(stone,p*.135).rgb;
   float grain=texture2D(stone,p*.037+vec2(time*.003,-.003*time)).r;
   float basin=smoothstep(14.3,14.46,r);
   vec2 ripple=vec2(sin(6.*p.y+time*1.4+grain*12.),sin(15.*p.x+time+grain*16.))*(.006+.046*basin+.047*toll);
   vec3 mirror=horizon(normalize(vec3(-view.x+ripple.x,view.y-grain*.042+ripple.y,-view.z)));
   float fresnel=pow(1.-clamp(view.y,0.,1.),3.);
   vec3 c=vec3(.032,.071,.132)+vec3(.052,.117,.152)*tex.r;
   float tiles=ceil(r*.65);
   float n=8.*max(1.,tiles);
   float section=abs(fract(a/6.283185*n+.5)-.5)*6.283185*r/n;
   float joints=max(line(section,.014),line((fract(r*.65+.5)-.5)/.65,.014));
   c*=1.-.56*joints;
   float blade=cos(12.*a),petal=abs(sin(a*6.));
   float lace=arc(r,3.23+1.53*blade,.046)+arc(r,3.02+1.53*blade,.018);
   lace+=arc(r,4.36+1.39*petal,.021)+arc(r,5.75,.042)+arc(r,5.88,.015);
   lace+=arc(r,1.14+cos(6.*a)*.52,.032)+arc(r,.93,.027)+arc(r,.75,.06);
   lace+=arc(r,12.85-2.82*petal,.029)+arc(r,12.68-2.84*petal,.016);
   lace+=arc(r,10.04,.035)+arc(r,9.88,.015)+arc(r,13.45,.073)+arc(r,14.24,.03);
   float outer=abs(fract(a*11.459156+.5)-.5);
   float ivory=step(13.58,r)*step(r,14.21)*smoothstep(.02,.056,outer);
   c=mix(c,vec3(.34,.32,.33),ivory*(1.-.82*step(13.87,r)*step(0.,cos(a*72.))));
   float jewel=line(abs(r-8.)+petal*4.2,.14);
   lace+=jewel+line(abs(r-8.)+petal*4.2-.29,.023);
   c=mix(c,vec3(.82,.485,.176)*(.52+.49*tex.g+toll),clamp(lace,0.,1.));
   c=mix(c,vec3(.009,.036,.093),basin);
   c+=mirror*(.087+.36*fresnel+basin*.41);
   c*=1.-dusk*.52;
   if(submerged>.001){
     vec2 uv=p*vec2(.072,.125);
     float drift=texture2D(cloth,uv*.52+cueTime*.024).r;
     float scale=texture2D(cloth,uv+drift*.18-cueTime*.046).a;
     float crack=smoothstep(.61,.99,scale)*(.27+.73*drift);
     vec3 lake=vec3(.003,.008,.027)+mirror*(.112+.29*fresnel);
     lake+=vec3(.017,.057,.072)*crack+vec3(.068,.132,.138)*min(1.,lace)*(.21+drift);
     lake+=vec3(.19,.17,.086)*exp(-abs(r-13.47)*5.2);
     if(reflective>.5){
       vec2 st=gl_FragCoord.xy/max(vec2(1.),resolution);
       vec2 offset=vec2(.003,.013)*(2.*vec2(scale,drift)-1.);
       vec3 desk=texture2D(players,vec2(st.x,1.-st.y)+offset).rgb;
       lake+=desk*(.21+.47*fresnel)*(.59+.43*scale);
     }
     lake+=vec3(.02,.14,.12)*toll*drift;
     float solo=smoothstep(5.76,6.84,cueTime)-smoothstep(7.29,7.54,cueTime);
     lake*=1.-.52*solo;
     lake+=solo*vec3(.68,.28,.066)*exp(-r*r*.42)*(.42+.75*drift);
     lake=mix(lake,vec3(.003,.014,.039),.57*smoothstep(13.6,20.,r));
     lake*=1.-smoothstep(7.08,7.38,cueTime)*(1.-smoothstep(7.53,8.1,cueTime))*.62;
     c=mix(c,lake,submerged);
   }
   vec2 q=(p-contact.xy)*vec2(1.6,1.);
   vec2 b=(p-center)*vec2(1.46,1.);
   c*=1.-.76*max(exp(-dot(q,q)*2.3)*contact.z,exp(-dot(b,b)*1.95)*contact.w);
   gl_FragColor=vec4(c,1.);
 }`
function water(scene, arena, assets, uniforms) {
  const sky = assets.nocturne,
    stone = assets.stone
  sky.colorSpace = T.SRGBColorSpace
  sky.wrapS = stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.anisotropy = 4
  Object.assign(uniforms, {
    sky: { value: sky },
    stone: { value: stone },
    contact: { value: new T.Vector4() },
    center: { value: new T.Vector2() },
  })
  const skybox = mesh(
    new T.SphereGeometry(141, 48, 32),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: env + `varying vec3 d;void main(){gl_FragColor=vec4(horizon(normalize(d)),1.);}`,
    }),
    scene,
  )
  skybox.renderOrder = 99
  const floor = mesh(
    new T.CircleGeometry(120, 192).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 world;varying vec2 stage;void main(){world=(modelMatrix*vec4(position,1.)).xyz;stage=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader: env + floorShader,
    }),
    arena,
  )
  floor.name = 'Inlaid tidal stage'
  return skybox
}
const lathe = (path, n = 16) =>
  new T.LatheGeometry(
    path.map((v) => new T.Vector2(...v)),
    n,
  )
const ring = (r, t) => new T.TorusGeometry(r, t, 6, 64)
const tube = (pts, w, n = 24) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, w, 6, false)
const brass = 0xe3a354,
  obsidian = 0x253253,
  blue = 0x44517b,
  marble = 0xc2acac
function loggia(arena) {
  // A single baked bay is repeated around the orchestra. All filigree is solid.
  const parts = [],
    palette = new Map()
  function add(g, color, x = 0, y = 0, z = 0) {
    const c = palette.get(color) || new T.Color(color)
    palette.set(color, c)
    const tint = new Float32Array(g.attributes.position.count * 3)
    for (let k = 0; k < tint.length; k += 3) c.toArray(tint, k)
    g.setAttribute('color', new T.BufferAttribute(tint, 3))
    parts.push(g.translate(x, y, z))
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.49,
    metalness: 0.2,
  })
  const R = 26,
    bays = 16,
    w = R * Math.tan(PI / bays)
  function bake(name, r, count, phase = 0) {
    const geo = mergeGeometries(parts)
    parts.length = 0
    const batch = new T.InstancedMesh(geo, mat, count),
      m = new T.Matrix4()
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + phase)) / count
      batch.setMatrixAt(i, m.makeRotationY(a).setPosition(sin(a) * r, 0, cos(a) * r))
    }
    batch.name = name
    arena.add(batch)
    return batch
  }
  add(
    lathe(
      [
        [1.17, -0.8],
        [1.13, 0.41],
        [0.91, 0.56],
        [0.93, 0.97],
        [0.72, 1.32],
        [0.48, 2.16],
        [0.41, 7.76],
        [0.53, 8.34],
        [0.84, 8.86],
        [0.91, 9.36],
        [0.67, 9.71],
        [0.51, 11.66],
        [0.02, 14.68],
      ],
      12,
    ),
    obsidian,
    w,
  )
  for (const [y, r] of [
    [0.48, 1.07],
    [0.98, 0.938],
    [1.36, 0.74],
    [2.08, 0.55],
    [7.86, 0.516],
    [8.42, 0.675],
    [9.18, 0.943],
    [9.63, 0.77],
    [11.42, 0.63],
  ]) {
    add(
      lathe(
        [
          [r * 0.79, -0.16],
          [r, -0.06],
          [r, 0.055],
          [r * 0.79, 0.138],
        ],
        12,
      ),
      brass,
      w,
      y,
    )
  }
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    add(
      lathe(
        [
          [0.14, 1.52],
          [0.101, 4],
          [0.09, 7.7],
          [0.13, 8.5],
        ],
        7,
      ),
      blue,
      w + 0.48 * sin(a),
      0,
      0.48 * cos(a),
    )
  }
  for (const sign of [-1, 1]) {
    const arch = (k, offset) => [
      new V(sign * (w - k), 5.9, offset),
      new V(sign * (w - k - 0.32), 8.36, offset),
      new V(sign * (w - k - 1.35), 10.46, offset),
      new V(0, 12.74 - k, offset),
    ]
    add(tube(arch(0.39, 0), 0.31), blue)
    add(tube(arch(0.67, -0.18), 0.056), brass)
    add(tube(arch(0.15, -0.27), 0.083), brass)
    add(
      tube(
        [
          new V(sign * (w - 0.65), 6.2, 0),
          new V(sign * 2.67, 9.32, 0),
          new V(sign * 0.89, 9.73, 0),
          new V(0, 11.11, 0),
        ],
        0.082,
      ),
      brass,
    )
    add(ring(0.78, 0.078), brass, sign * 2.41, 10.39)
    add(ring(0.64, 0.11), obsidian, sign * 2.41, 10.39)
    add(
      lathe(
        [
          [0.01, -1.1],
          [0.225, -0.48],
          [0.18, 0.1],
          [0.01, 1.4],
        ],
        7,
      ),
      brass,
      sign * (w - 0.96),
      6.85,
      -0.17,
    )
    // Split velvet pennants.
    add(
      surface(28, 6, (u, v) => [
        sign * (w - 0.9 - 1.15 * v) + 0.25 * sin(u * 4),
        9.5 - 6 * u + 0.83 * abs(v - 0.5) * u,
        0.32 * sin(u * 7 + v * 2) + 0.25,
      ]),
      0x882343,
    )
  }
  add(ring(1.05, 0.11), brass, 0, 11.19)
  for (let j = 0; j < 6; j++)
    add(ring(0.343, 0.046), marble, 0.46 * sin((j * PI) / 3), 11.19 + 0.46 * cos((j * PI) / 3))
  add(
    lathe(
      [
        [0, -1.4],
        [0.26, -0.41],
        [0.22, 0.18],
        [0, 0.61],
      ],
      8,
    ),
    brass,
    0,
    10.5,
  )
  bake('The sixteen royal boxes', R, bays)
  for (let j = -5; j <= 5; j++) {
    const h = 8 + 12 * (1 - abs(j) / 6) ** 2
    add(
      lathe(
        [
          [0.38, -2],
          [0.425, 1],
          [0.34, h - 0.95],
          [0.42, h - 0.54],
          [0.37, h],
          [0.06, h + 0.11],
        ],
        12,
      ),
      j % 2 ? marble : blue,
      0.841 * j,
    )
    add(
      lathe(
        [
          [0.36, -0.3],
          [0.438, -0.24],
          [0.457, -0.06],
          [0.36, 0.02],
        ],
        12,
      ),
      brass,
      j * 0.841,
      h - 0.32,
    )
    add(
      lathe(
        [
          [0.03, -0.412],
          [0.44, 0.18],
          [0.06, 1.84],
        ],
        7,
      ),
      brass,
      j * 0.841,
      h,
    )
  }
  const pipes = bake('Resonators', 32, 8, 0.5)
  // Islands of lamps, gilded handrail and waterline coping leave the camera free.
  add(
    lathe(
      [
        [0.58, -0.5],
        [0.52, 0.37],
        [0.37, 0.52],
        [0.21, 1.69],
        [0.46, 2.02],
        [0.29, 2.18],
      ],
      10,
    ),
    obsidian,
  )
  add(
    lathe(
      [
        [0.26, 1.57],
        [0.58, 2.04],
        [0.33, 2.16],
        [0.53, 2.23],
        [0.08, 2.31],
      ],
      10,
    ),
    brass,
  )
  add(
    lathe(
      [
        [0.21, 3.15],
        [0.47, 3.31],
        [0.18, 3.58],
        [0.01, 4.44],
      ],
      10,
    ),
    brass,
  )
  for (let i = 0; i < 4; i++)
    add(
      tube([new V(0, 2, 0), new V(0.384, 2.71, 0), new V(0, 3.64, 0)], 0.037, 9).rotateY((i * PI) / 2),
      brass,
    )
  bake('Lantern piers', 17.75, 18)
  const glass = new T.MeshBasicMaterial({ color: new T.Color(2.3, 1.01, 0.29) })
  for (const m of [mat, glass]) {
    // Open a sightline if a lantern enters the follow camera near the edge.
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
       #include <clipping_planes_fragment>
       float d=1./gl_FragCoord.w;
       if(d<4.5 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>smoothstep(2.4,4.5,d)) discard;`,
      )
    }
  }
  const lamps = new T.InstancedMesh(
    lathe(
      [
        [0.01, 0],
        [0.3, 0.31],
        [0.24, 0.79],
        [0.04, 1.07],
      ],
      9,
    ),
    glass,
    18,
  )
  for (let i = 0; i < 18; i++)
    lamps.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(17.75 * sin((i * TAU) / 18), 2.19, 17.75 * cos((i * TAU) / 18)),
    )
  arena.add(lamps)
  for (const [r, y, s] of [
    [17.75, 0.47, 0.115],
    [17.75, 1.24, 0.069],
    [14.32, 0.018, 0.062],
    [14.51, 0.008, 0.028],
  ]) {
    mesh(
      new T.TorusGeometry(r, s, 7, 192).rotateX(-PI / 2),
      new T.MeshStandardMaterial({ color: brass, roughness: 0.35 }),
      arena,
    ).position.y = y
  }
  // The suspended dial marks the far end of the theatre.
  const dial = new T.Group()
  arena.add(dial)
  dial.position.set(0, 7.52, -25.28)
  const bronze = new T.MeshStandardMaterial({ color: brass, emissive: 0x6b3003, roughness: 0.24 })
  for (let i = 0; i < 3; i++) mesh(ring(3.26 + i * 0.365, i === 1 ? 0.046 : 0.094), bronze, dial)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    add(
      lathe(
        [
          [0.02, -0.54],
          [0.197, 0],
          [0.03, 0.42],
        ],
        6,
      ).rotateZ(-a),
      brass,
      3.59 * sin(a),
      3.59 * cos(a),
    )
    add(
      tube(
        [
          new V(0, 0.61, 0),
          new V(0.49, 2.08, 0),
          new V(0, 3.25, 0),
          new V(-0.49, 2.08, 0),
          new V(0, 0.61, 0),
        ],
        0.049,
        20,
      ).rotateZ(-a),
      brass,
    )
  }
  mesh(mergeGeometries(parts), mat, dial)
  mesh(
    lathe(
      [
        [0.003, -1.1],
        [0.63, -0.17],
        [0.46, 0.25],
        [0.01, 1.1],
      ],
      12,
    ),
    glass,
    dial,
  )
  return (time, toll, dusk) => {
    dial.rotation.z = time * 0.059 + dusk * 0.92
    dial.rotation.y = sin(time * 0.27) * 0.25
    pipes.position.y = toll * 2.72 - dusk * 2.6
    glass.color.setRGB(2.33 + toll, 1.02 - 0.77 * dusk + toll, 0.24 + toll)
    mat.emissive.setRGB(0.129 * toll, 0.062 * toll, 0.009)
  }
}
const shotPosition = new V(),
  shotAim = new V(),
  originalPosition = new V(),
  originalRotation = new T.Quaternion()
function shots(g, camera, cam) {
  const f = g.field,
    t = f.intro,
    aspect = camera.aspect,
    reduced = cam.reduced
  function set(x, y, z, tx, ty, tz, fov, roll = 0) {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    camera.rotateZ(reduced ? 0 : roll)
    camera.fov = fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  if (f.state === 'ready') {
    const b = aspect < 0.96
    set(-0.32, 1.59, b ? 3.71 : 2.78, b ? 0 : -0.294 * aspect, b ? 1.05 : 1.33, 0, b ? 39 : 33)
  } else if (f.state === 'intro') {
    if (reduced) set(-1.27, 1.35, 4.71, 0, 1.06, 0, 34)
    else if (t < 2.64) {
      const u = smooth(-1, 3.02, t)
      set(
        8.3 - 5 * u,
        5.2 - 4.41 * u,
        13.86 - 6.95 * u,
        0,
        2.85 - u * 1.49,
        0,
        49 - 13 * u,
        0.045 - 0.062 * u,
      )
    } else if (t < 4.95) {
      const u = (t - 2.64) / 2.31
      set(
        0.85 - 0.98 * u,
        1.19 + 0.55 * u,
        1.63 - 0.21 * u,
        0.012,
        1.19 + 0.48 * smooth(0, 0.72, u),
        0,
        29 + u * 0.55,
        -0.047 + 0.079 * u,
      )
    } else if (t < 6.96) {
      const u = (t - 4.95) / 2.01
      set(-2.83 + u * 2, 0.63, 0.92 + u * 2.43, 0, 1.18, 0, 37 + 8 * smooth(0.31, 0.77, u), 0.023)
    } else {
      const u = smooth(6.96, 8.4, t)
      set(-1.1 + u * 1.99, 1.32 + u * 2.51, 10.8 + u * 4.86, 0, 1.36, 5 * u, 46 + 5 * u)
    }
  } else if (f.state === 'won') {
    const u = smooth(0, 2, f.result)
    set(sin(f.yaw - 0.63) * (5 - u * 2.1), 1.31, cos(f.yaw - 0.63) * (5 - u * 2.1), 0, 0.86, 0, 36)
  } else if (
    (f.cast?.id === 'surge' || f.cast?.id === 'strings' || f.cast?.id === 'reprise') &&
    g.action?.id !== 'r' &&
    !cam.reverseAngle
  ) {
    const t = f.cast.t
    const silk = f.cast.id === 'reprise',
      strings = f.cast.id === 'strings'
    const release = f.cast.length - (silk || strings ? 0.04 : 0.28)
    const amount = reduced && (silk || strings) ? 0.54 : 1
    const w = amount * smooth(0.06, silk ? 0.76 : 1.12, t) * (1 - smooth(silk ? 1.72 : 2.17, release, t))
    const distance = silk ? 7.84 : strings ? 10.3 : 10.74
    const height = silk ? 5.73 : strings ? 9.24 : 6.26
    const yaw = cam.yaw,
      x = g.x * (strings ? 0.86 : 0.65),
      z = g.z * (strings ? 0.86 : 0.65)
    originalRotation.copy(camera.quaternion)
    originalPosition.copy(camera.position)
    camera.position.set(x + sin(yaw) * distance, height, z + cos(yaw) * distance)
    camera.lookAt(shotAim.set(x, silk ? 0.79 : strings ? 0.69 : 1.42, z))
    camera.quaternion.slerp(originalRotation, 1 - w)
    camera.position.lerp(originalPosition, 1 - w)
    camera.fov = lerp(camera.fov, aspect < 1 ? 75 : 57, w)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  } else if (f.cast?.id === 'lastBow') {
    bowCamera(g, camera, cam)
  } else if (f.cast?.id === 'cathedral') {
    const a = f.cast,
      k = a.t
    const u = smooth(0, 1.8, k) * (1 - smooth(a.length - 1.35, a.length, k))
    const reveal = reduced ? 0 : smooth(0.14, 0.86, k) * (1 - smooth(1.17, 2.23, k))
    const yaw = cam.yaw,
      high = 13.4 - 9.94 * reveal
    const distance = 10.6 + 1.13 * reveal
    const eye = camera.position,
      x = g.x * 0.59,
      z = g.z * 0.59
    const v = shotPosition.set(x + sin(yaw) * distance, high, z + cos(yaw) * distance)
    const aim = shotAim.set(x, 1.51 + 1.24 * reveal, z)
    const q = originalRotation.copy(camera.quaternion)
    const pos = originalPosition.copy(eye)
    camera.position.copy(v)
    camera.lookAt(aim)
    const wt = max(u, reveal)
    camera.quaternion.slerp(q, 1 - wt)
    camera.position.lerp(pos, 1 - wt)
    camera.fov = lerp(camera.fov, aspect < 1 ? 76 : 60, u)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
}
export function makeTheatre(scene, assets, effects, pipe) {
  const arena = new T.Group()
  scene.add(arena)
  const hemi = new T.HemisphereLight(0xffe4e0, 0xa197db, 1.67),
    sun = new T.DirectionalLight(0xffe9d3, 2.34),
    rim = new T.DirectionalLight(0xff9466, 1.75)
  sun.position.set(-5, 9, 4)
  rim.position.set(3, 3, -7)
  scene.add(hemi, sun, rim)
  scene.fog = new T.FogExp2(0xbe8baa, 0.021)
  const uniforms = { time: { value: 0 }, toll: { value: 0 }, dusk: { value: 0 } }
  const sky = water(scene, arena, assets, uniforms)
  const apse = cathedral(arena, matchMedia('(pointer:coarse)').matches)
  const boxes = new T.Group()
  arena.add(boxes)
  const music = loggia(boxes),
    ilyra = dancer(scene, assets.ilyra.scene),
    effect = overture(effects, scene, pipe)
  const hard = hardShow(scene, effects, pipe, 'ilyra')
  const section = pit(scene, effects, pipe, effect)
  Object.assign(uniforms, {
    players: { value: section.reflection?.texture || null },
    reflective: { value: pipe.touch ? 0 : 1 },
    resolution: pipe.size,
    cloth: effect.cloth,
    submerged: { value: 0 },
    cueTime: { value: 0 },
  })
  function update(g, camera, cam) {
    const f = g.field,
      a = f.cast ?? f.lastStroke
    const playing = a?.id === 'lastBow'
    const dusk = playing
      ? smooth(0, 0.92, a.t) * (1 - smooth(8.24, 9.93, a.t)) * (1 - smooth(0.26, 1.09, f.result))
      : 0
    boxes.position.y = -dusk * 24
    boxes.visible = dusk < 0.995
    uniforms.submerged.value = dusk
    uniforms.cueTime.value = playing ? a.t : 0
    sun.intensity = 2.34 - 1.37 * dusk
    rim.color.setRGB(1 - dusk * 0.85, 0.297 + 0.53 * dusk, 0.127 + 0.847 * dusk)
    const shade =
      a?.id === 'requiem'
        ? smooth(0, 1.21, a.t) * (1 - smooth(6.7, 8, a.t))
        : a?.id === 'cathedral'
          ? smooth(0, 0.92, a.t) * (1 - smooth(5.61, 6.95, a.t))
          : 0
    let toll = 0
    if (a?.ultimate)
      for (let j = 0; j < a.beats.length; j++) toll = max(toll, exp(-abs(a.t - a.beats[j]) * 4.85))
    arena.position.set(-f.ox, 0, -f.oz)
    ilyra.update(f, cam.reverseAngle)
    shots(g, camera, cam)
    hardLens(g, camera, cam)
    sky.position.copy(camera.position)
    uniforms.time.value = f.clock
    uniforms.dusk.value = dusk + shade * 0.59
    uniforms.toll.value = toll
    uniforms.contact.value.set(f.x, f.z, 1, exp(-ilyra.root.position.y))
    uniforms.center.value.set(f.ox, f.oz)
    hemi.intensity = 1.69 - 0.72 * dusk
    rim.intensity = 1.75 + toll * 2.64
    scene.fog.color.setRGB(
      0.45 - 0.25 * dusk - 0.31 * shade,
      0.21 - 0.176 * dusk - 0.13 * shade,
      0.32 - 0.245 * dusk,
    )
    apse(f, cam, toll)
    music(f.clock, toll, dusk)
    pipe.resetPulse()
    effect(g, ilyra, cam.reverseAngle, cam.reduced, cam)
    hard(g, ilyra, cam)
    section.evaluateAt(f, ilyra, cam)
  }
  update.oneLastBow = true
  update.dispose = () => {
    section.dispose()
    effect.dispose()
  }
  return update
}
