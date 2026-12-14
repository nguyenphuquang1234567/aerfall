import * as T from 'three'
import { V, mesh, TAU, surface, rng } from '../mesh'
import { turn, wire, atelier, jewel } from './craft'
const { sin, cos, PI, pow } = Math
const brass = 0xe6a451,
  cream = 0xffedcf,
  ink = 0x25304c,
  enamel = 0x326c7a
function faceplate() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')
  c.translate(1024, 1024)
  c.fillStyle = '#3f4e68'
  c.fillRect(-1024, -1024, 2048, 2048)
  function path(d, col, w, fill) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    c.strokeStyle = col
    c.lineWidth = w
    c.stroke(p)
  }
  function circle(r, col, w) {
    c.strokeStyle = col
    c.lineWidth = w
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.stroke()
  }
  circle(918, '#283353', 136)
  circle(680, '#495d75', 317)
  circle(445, '#414f68', 116)
  circle(250, '#36475e', 260)
  for (let i = 0; i < 60; i++) {
    c.save()
    c.rotate((i * TAU) / 60)
    path('M0 -832L0 -808', '#d6ac76', i % 5 ? 3 : 9)
    if (i % 5 === 0) {
      c.fillStyle = '#efcf9a'
      c.font = 'bold 78px Georgia'
      c.textAlign = 'center'
      c.fillText(
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i / 5],
        0,
        -897,
      )
      path('M0 -134 Q-124 -302 0 -381 Q124 -302 0 -134Z', '#ad9070', 4, '#32506a')
      path('M0 -221 L-26 -307L0 -353L26 -307Z', '#c4a276', 3, '#86667b')
      path('M0 -504L0 -808', '#758097', 2)
      c.rotate(PI / 12)
      path('M0 -862L-14 -913L0 -965L14 -913Z', '#eec484', 3, '#9e657c')
      for (let j = 0; j < 2; j++) {
        c.scale(-1, 1)
        path('M0 -448 C34 -516 96 -454 93 -407 C87 -329 5 -374 38 -411 Q63 -427 61 -400', '#b79876', 3)
        path('M0 -840C101 -794 126 -700 36 -739C-3 -764 40 -797 59 -771', '#999482', 3)
        path('M0 -70 Q68 -220 0 -275 Q-68 -220 0 -70Z', '#d5aa77', 4, '#643d62')
      }
    }
    c.restore()
  }
  for (const r of [48, 95, 357, 365, 487, 494, 676, 837, 848, 975, 988, 998])
    circle(r, r === 676 ? '#70859f' : '#bc9c78', r === 988 ? 12 : 3)
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 8
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
const daylight = `
uniform sampler2D sky;
uniform float dusk,beat,time;
vec3 background(vec3 d){
 vec2 st=vec2(.5+atan(d.x,-d.z+.00001)/6.283185,.352+.68*asin(clamp(d.y,-1.,1.)));
 vec3 c=texture2D(sky,st).rgb;
 return mix(c,c*vec3(.26,.2,.48),dusk)+beat*vec3(.16,.09,.04);
}`
function porcelain(scene, root, assets, U) {
  assets.clockrose.colorSpace = T.SRGBColorSpace
  assets.clockrose.wrapS = T.RepeatWrapping
  assets.stone.wrapS = assets.stone.wrapT = T.RepeatWrapping
  U.sky = { value: assets.clockrose }
  U.dial = { value: faceplate() }
  U.stone = { value: assets.stone }
  const dome = mesh(
    new T.SphereGeometry(112, 64, 40),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: U,
      depthWrite: false,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        daylight + 'varying vec3 d;void main(){gl_FragColor=vec4(background(normalize(d)),1.);}',
    }),
    scene,
  )
  mesh(
    new T.CircleGeometry(15.92, 192).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: U,
      vertexShader:
        'varying vec3 world;varying vec2 p;void main(){p=position.xz;world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}',
      fragmentShader:
        daylight +
        `
 uniform sampler2D stone,dial;uniform vec4 feet;
 varying vec3 world;varying vec2 p;
 void main(){
 vec3 view=normalize(cameraPosition-world+vec3(1e-5));
 float r=length(p);
 float n=texture2D(stone,p*.129).r;
 vec3 marble=texture2D(dial,vec2(.5)+p*vec2(1.,-1.)/28.8).rgb;
 vec3 reflection=background(vec3(-view.x,view.y,-view.z)+.045*n);
 vec3 c=marble*(.6+.7*n)*mix(vec3(1.),vec3(.48,.38,.86),dusk);
 c+=reflection*(.055+.24*pow(max(.001,1.-view.y),4.));
 float a=atan(p.x,p.y+.00001);
 c+=vec3(.38,.21,.08)*beat*(.55+.45*cos(a*12.))*smoothstep(5.,13.,r);
 if(r>14.03)c=mix(vec3(.08,.16,.26),reflection,.39)+.07*sin(r*27.+time*3.+a*16.+n*11.);
 c*=1.-.7*exp(-2.6*dot(world.xz,world.xz))*feet.w;
 vec2 player=p-feet.xy;c*=1.-.65*exp(-3.*dot(player,player));
 gl_FragColor=vec4(c,1.);
 }`,
    }),
    root,
  )
  return dome
}
const hoop = (r, w, n = 48) => new T.TorusGeometry(r, w, 6, n)
function colonnade() {
  const { add, finish } = atelier()
  const R = 22,
    w = R * Math.tan(PI / 12)
  for (const s of [-1, 1]) {
    const x = s * w
    add(
      turn(
        [
          [0, -7],
          [0.4, -5],
          [0.76, -2],
          [0.86, -1.5],
          [0.68, 0],
          [0.72, 0.28],
          [0.52, 0.47],
          [0.38, 0.91],
          [0.32, 5.67],
          [0.5, 6.1],
          [0.64, 6.35],
          [0.45, 6.67],
          [0.22, 8.9],
          [0, 9.5],
        ],
        16,
      ),
      cream,
      x,
      0,
      0,
    )
    for (const y of [0.22, 0.88, 5.81, 6.23, 6.64])
      add(hoop(y === 0.22 ? 0.75 : y === 6.23 ? 0.64 : 0.49, 0.08, 18).rotateX(PI / 2), brass, x, y)
    for (let j = 0; j < 5; j++)
      add(
        wire(
          [
            [x + s * 0.38 * cos(1.26 * j), 0.89, 0.37 * sin(1.26 * j)],
            [x + s * 0.33 * cos(1.26 * j), 5.7, 0.32 * sin(1.26 * j)],
          ],
          0.035,
          3,
        ),
        brass,
      )
    for (let j = 0; j < 3; j++) {
      const k = j * 0.21
      add(
        wire(
          [
            [x - s * k, 5.92, 0],
            [x * 0.83, 9.22 - k, 0],
            [x * 0.5, 10.66 - k, 0],
            [0, 11.75 - k, 0],
          ],
          j === 1 ? 0.17 : 0.055,
          j === 1 ? 30 : 22,
        ),
        j === 1 ? enamel : brass,
      )
    }
    add(
      wire(
        [
          [x, 6.43, 0],
          [x * 0.64, 7.32, 0],
          [x * 0.49, 8.94, 0],
          [x * 0.16, 9.47, 0],
          [x * 0.295, 10.01, 0],
          [x * 0.31, 9.53, 0],
        ],
        0.073,
      ),
      brass,
    )
    add(
      wire(
        [
          [0, 11.56, 0],
          [x * 0.44, 12.31, 0],
          [x * 0.78, 10.54, 0],
          [x, 9.1, 0],
        ],
        0.089,
      ),
      brass,
    )
    add(
      wire(
        [
          [x, 6.6, 0],
          [x * 0.95, 11.7, -2.6],
          [x * 0.66, 15.9, -8.3],
          [0, 20.4, -21.9],
        ],
        0.116,
      ),
      enamel,
    )
  }
  add(
    wire(
      [
        [0, 11.68, 0],
        [0, 8.3, 0],
      ],
      0.042,
      3,
    ),
    brass,
  )
  add(jewel(0.38, 0.91, 0.38, 9), 0xffbf69, 0, 8.24)
  add(hoop(0.86, 0.042, 30), brass, 0, 8.38)
  return finish()
}
function gear(teeth) {
  const { add, finish } = atelier()
  add(hoop(1, 0.075), brass)
  add(hoop(0.82, 0.028), cream)
  add(hoop(0.23, 0.075, 24), brass)
  for (let i = 0; i < teeth; i++) {
    const a = (i * TAU) / teeth
    add(jewel(0.077, 0.138, 0.065, 5).rotateZ(-a), brass, 1.073 * sin(a), 1.073 * cos(a))
    if (i % 3 === 0)
      add(
        wire(
          [
            [0.22 * sin(a), 0.22 * cos(a), 0],
            [0.5 * sin(a + 0.21), 0.5 * cos(a + 0.21), 0],
            [0.99 * sin(a), 0.99 * cos(a), 0],
          ],
          0.037,
          10,
          5,
        ),
        brass,
      )
  }
  return finish()
}
function planter() {
  const { add, finish } = atelier(),
    random = rng(891)
  for (let i = 0; i < 15; i++) {
    const x = (random() - 0.5) * 4.16,
      h = 0.24 + random() * 0.94,
      z = (random() - 0.5) * 0.93
    add(
      wire(
        [
          [x, -0.42, z],
          [x - 0.13, h * 0.33, z],
          [x, h, z],
        ],
        0.028,
        4,
        4,
      ),
      0x247e74,
    )
    for (let j = 0; j < 3; j++) {
      const a = j * 2.1 + random() * 3
      add(
        surface(5, 3, (u, v) => [(v - 0.5) * 0.37 * sin(PI * u), u * 0.55, 0.22 * sin(PI * u) - 0.17 * u])
          .rotateZ(1.2)
          .rotateY(a),
        j % 2 ? 0x277764 : 0x49a396,
        x,
        h * 0.38,
        z,
      )
    }
    const r = 0.138 + 0.17 * random(),
      shade = [0xe23b65, 0xff85a9, 0xffced4][i % 3]
    add(
      surface(22, 5, (u, v) => {
        const a = u * TAU,
          w = r * (0.26 + v * 0.93 + 0.16 * cos(a * 5))
        return [w * cos(a), r * v * (1 + 0.27 * cos(5 * a)), w * sin(a)]
      }).rotateX(0.31),
      shade,
      x,
      h,
      z,
    )
    add(
      surface(27, 4, (u, v) => {
        const a = u * TAU * 2.9,
          rad = r * (0.092 + 0.71 * u + 0.14 * v)
        return [rad * cos(a), r * (0.57 + 0.53 * v + 0.28 * (1 - u) + 0.15 * cos(5 * a)), rad * sin(a)]
      }).rotateX(0.32),
      i % 2 ? 0xe65581 : 0xff9e91,
      x,
      h,
      z,
    )
    for (let j = 0; j < 4; j++)
      add(
        surface(4, 3, (u, v) => [
          (v - 0.5) * r * 2.11 * sin(PI * u),
          r * (1.05 * u - 0.18),
          r * (0.26 + 0.91 * u * u),
        ])
          .rotateX(0.24)
          .rotateY(j * 1.57 + i),
        shade,
        x,
        h,
        z,
      )
  }
  return finish()
}
export function palace(scene, assets) {
  const root = new T.Group()
  scene.add(root)
  const U = {
    time: { value: 0 },
    dusk: { value: 0 },
    beat: { value: 0 },
    feet: { value: new T.Vector4() },
  }
  const dome = porcelain(scene, root, assets, U)
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.51,
    metalness: 0.18,
  })
  const cast = new T.Object3D()
  function around(geometry, count, radius, height, scale = 1, offset = 0) {
    const inst = new T.InstancedMesh(geometry, material, count)
    root.add(inst)
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count + offset
      cast.position.set(radius * sin(a), height, radius * cos(a))
      cast.rotation.set(0, a, 0)
      cast.scale.setScalar(scale)
      cast.updateMatrix()
      inst.setMatrixAt(i, cast.matrix)
    }
    return inst
  }
  around(colonnade(), 12, 22, 0)
  around(planter(), 21, 15.04, -0.36, 1.1)
  const rail = atelier()
  rail.add(
    turn(
      [
        [0, -5.1],
        [10, -3.4],
        [14.6, -2.3],
        [15.5, -1.16],
        [15.91, -0.45],
        [15.99, 0.1],
        [15.59, 0.23],
        [15.51, -0.34],
      ],
      144,
    ),
    ink,
  )
  for (const r of [14.03, 15.71])
    rail.add(hoop(r, 0.057, 168).rotateX(PI / 2), brass, 0, r > 15 ? 0.22 : 0.02)
  rail.add(hoop(21.64, 0.25, 144).rotateX(PI / 2), brass, 0, -0.29)
  rail.add(hoop(4.8, 0.23, 64).rotateX(PI / 2), brass, 0, 19.21)
  mesh(rail.finish(), material, root)
  const light = atelier()
  light.add(
    turn(
      [
        [0.02, -0.3],
        [0.23, 0.05],
        [0.17, 0.24],
        [0.075, 0.41],
        [0.09, 1.24],
        [0.24, 1.37],
        [0.1, 1.45],
      ],
      10,
    ),
    brass,
  )

  light.add(hoop(0.43, 0.036, 23), brass, 0, 1.7)
  around(light.finish(), 24, 14.47, 0, 1, PI / 24)
  const halo = atelier()
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    halo.add(
      wire(
        [
          [0, 1.26, 0],
          [0.22 * sin(a), 1.58, 0.22 * cos(a)],
          [0.23 * sin(a), 1.84, 0.23 * cos(a)],
          [0, 2.24, 0],
        ],
        0.017,
        9,
        4,
      ),
      brass,
    )
  }
  halo.add(jewel(0.16, 0.37, 0.16, 9), 0xffd989, 0, 1.7)
  const lights = around(halo.finish(), 24, 14.47, 0, 1, PI / 24)
  lights.material = material.clone()
  // In an overhead shot the camera can pass straight through the glasshouse.
  // Cull the near side of the perimeter on rays that point into the garden.
  // The clockwork under Mirelle is inside the playable circle and stays solid.
  for (const m of [material, lights.material]) {
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader =
        'uniform mat4 modelMatrix;\n' +
        shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        vec3 world = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec2 radial = world.xz - modelMatrix[3].xz;
        float span = length(radial);
        if (span > 13.87 && dot(cameraPosition.xz - world.xz, radial) > -0.38 * span) discard;
        if (world.y > 9.0 && cameraPosition.y > 9.0 && vViewPosition.z < 14.) discard;
      `,
        )
    }
  }
  const wheels = around(gear(24), 6, 19.6, 5.7, 2.45, PI / 12)
  // The two halves of a clock rise from the inlay, recoil on each toll,
  // then telescope back into the floor. Each bearing spins independently.
  const machinery = [12, 24].map((teeth) => mesh(gear(teeth), material, root))
  const groups = Array.from({ length: 6 }, (_, i) => PI / 12 + (i * PI) / 3)
  wheels.frustumCulled = false
  return (f, cam, dusk, beat, height) => {
    root.position.set(-f.ox, 0, -f.oz)
    dome.position.copy(cam.position)
    U.feet.value.set(f.x, f.z, 0, Math.exp(-height))
    U.time.value = f.clock
    U.dusk.value = dusk
    U.beat.value = beat
    const dial = f.cast?.id === 'dial'
    for (let i = 0; i < 2; i++) {
      const wheel = machinery[i]
      wheel.visible = dial
      if (!dial) continue
      const t = f.cast.t,
        w = Math.min(1, t / 1.14, Math.max(0, (7.54 - t) / 0.67))
      wheel.position.set(0, 0.03 + w * (0.49 + 1.18 * i + 0.38 * beat), 0)
      wheel.rotation.set(PI * 0.5 + 0.24 * cos(t + PI * i), 0, t * (i ? 1.7 : -1.28))
      wheel.scale.setScalar((i ? 1.53 : 2.53) * w)
    }
    for (let i = 0; i < 6; i++) {
      const a = groups[i],
        h = 4.3 + 1.62 * cos(i * 2.96) + dusk * (0.7 + 1.72 * sin(i + f.clock * 1.7))
      cast.position.set(18.67 * sin(a), h, 18.67 * cos(a))
      cast.rotation.set(
        0.035 * sin(i),
        a,
        (i % 2 ? 1 : -1) * (0.124 * f.clock + (dial ? f.cast.t * 0.64 : 0)),
        'YXZ',
      )
      cast.scale.setScalar(1.74 + 0.92 * cos(i * 3) + 0.35 * beat)
      cast.updateMatrix()
      wheels.setMatrixAt(i, cast.matrix)
    }
    wheels.instanceMatrix.needsUpdate = true
    lights.material.emissive.setRGB(0.89 + beat, 0.31 + 0.28 * beat, 0.126)
    material.emissive.setRGB(beat * 0.24, beat * 0.074, beat * 0.037)
  }
}
