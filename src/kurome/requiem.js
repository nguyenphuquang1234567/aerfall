import * as T from 'three'
import { atelier } from './porcelain'
import { surface, TAU } from '../mesh'
import { CONTACT, SEAM_Y, SEAM_Z } from './cut'
import { smooth } from '../combat'

// Encoded material values separate veil, hollow sockets, and funerary mask.
function shade() {
  const b = atelier(),
    veil = 0x555555,
    bone = 0xeeeeee
  b.shape(
    surface(30, 36, (u, v) => {
      const a = v * TAU,
        fold = Math.cos(a * 7 + 2 * u)
      const w = (0.04 + 0.49 * Math.sin(u * 1.68) ** 1.4) * (0.86 + 0.14 * fold)
      return [w * Math.sin(a), -3.71 + 3.29 * u + 0.74 * (1 - u) * fold, w * 0.57 * Math.cos(a)]
    }),
    veil,
  )
  b.egg(0, -0.14, -0.08, 0.457, 0.61, 0.38, veil)
  b.egg(0, -0.133, 0.241, 0.326, 0.524, 0.215, 0x14101c)
  b.egg(0, -0.324, 0.424, 0.018, 0.226, 0.046, veil)
  for (const j of [-1, 1]) {
    b.egg(0.135 * j, -0.049, 0.433, 0.115, 0.027, 0.047, bone, j * 0.5)
    b.stem(
      [
        [0, 0.64, 0.185],
        [0.33 * j, 0.04, 0.272],
        [0.422 * j, -0.42, 0.21],
        [0.55 * j, -0.89, 0.15],
      ],
      0.047,
      bone,
      0.02,
    )
    b.stem(
      [
        [0.23 * j, -0.56, 0],
        [0.63 * j, -0.52, 0.04],
        [0.95 * j, -0.28, 0.18],
        [1.14 * j, 0.34, 0.41],
      ],
      0.153,
      veil,
      0.31,
      14,
    )
    b.egg(1.14 * j, 0.34, 0.41, 0.092, 0.129, 0.057, bone)
    for (let i = -1; i <= 1; i++)
      b.stem(
        [
          [j * (1.14 + i * 0.057), 0.37, 0.41],
          [j * (1.13 + i * 0.084), 0.51, 0.47],
          [j * (1.06 + i * 0.114), 0.59 - 0.03 * Math.abs(i), 0.53],
        ],
        0.023,
        bone,
        0.17,
        5,
      )
    b.shape(
      surface(14, 7, (u, v) => [
        j * (0.28 + 0.78 * v) * (0.4 + 0.6 * u),
        -0.54 + 0.59 * v * v - (1 - u) * (1.56 + 0.77 * Math.cos(11 * v)),
        0.29 * v + 0.09 * Math.sin(13 * v + u),
      ]),
      veil,
    )
  }
  return b.finish()
}
export function requiem(parent, pipe) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexColors: true,
    uniforms: { depthMap: pipe.depth, viewport: pipe.size, heroView: pipe.heroView },
    vertexShader: `
 varying vec3 eye,n; varying vec4 shadeData;
 void main(){
 vec3 p=position;
 float train=clamp(-p.y/3.9,0.,1.);
 float age=instanceColor.x;
 float sweep=instanceColor.y;
 float sleeve=smoothstep(.4,1.13,abs(position.x));
 float drag=clamp(.5+position.x*sign(sweep)*.49,0.,1.);
 p.y-=sleeve*(.59+1.12*drag+.33*sin(age*4.+sweep));
 p.x*=1.-sleeve*.24;
 p.x-=sweep*train*train+.39*train*sin(7.*train+age*4.);
 p.z+=train*(.28*sin(7.*train-5.*age)+.42);
 p.y*=1.+train*.38;
 vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);
 eye=v.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;
 shadeData=vec4(color.r,train,age,instanceColor.z);
 gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: `
 uniform sampler2D depthMap;uniform vec2 viewport;uniform vec3 heroView;
 varying vec3 eye,n;varying vec4 shadeData;
 void main(){
 float dz=10.8/max(.0001,180.-179.94*texture2D(depthMap,gl_FragCoord.xy/viewport).x)+eye.z;
 if(dz<0.)discard;
 float rim=pow(max(.0001,1.-abs(dot(normalize(n+vec3(1.e-6)),normalize(eye+vec3(1.e-6))))),2.);
 float veil=shadeData.r, t=shadeData.y;
 float silk=.5+.5*cos(11.*t+3.*shadeData.z);
 vec3 c=mix(vec3(.071,.031,.19),vec3(.095,.22,.46),silk*.6+rim*.4)+rim*vec3(.61,1.04,1.46);
 c=mix(c,vec3(.88,1.57,1.93),smoothstep(.2,.7,veil));
 if(veil<.025)c=vec3(.009,.003,.032);
 float opacity=mix(.36+.5*rim,1.,step(.3,veil)+1.-step(.025,veil));
 vec2 delta=eye.xy*heroView.z/min(-.001,eye.z)-heroView.xy;
 gl_FragColor=vec4(c,opacity*shadeData.w*(1.-smoothstep(.24,.98,t))*smoothstep(0.,.24,dz)*smoothstep(.29,1.25,length(delta))*smoothstep(1.,3.,-eye.z));
 }`,
  })
  const ghosts = new T.InstancedMesh(shade(), mat, 8),
    m = new T.Object3D(),
    data = new T.Color()
  ghosts.name = 'ReleasedSouls'
  ghosts.setColorAt(0, data)
  ghosts.instanceColor.setUsage(T.DynamicDrawUsage)
  ghosts.instanceMatrix.setUsage(T.DynamicDrawUsage)
  ghosts.frustumCulled = false
  ghosts.renderOrder = 6
  parent.add(ghosts)
  function update(a, still) {
    ghosts.count = 0
    ghosts.visible = false
    if (a?.id !== 'ninth') return
    const dt = a.t - CONTACT,
      yaw = a.view
    if (dt < 0.055 || dt > 2.75) return
    for (let i = 0; i < 8; i++) {
      const j = i >> 1,
        side = i % 2 ? 1 : -1
      const age = dt - 0.055 - j * 0.156 - (i % 2) * 0.055
      if (age <= 0 || age >= 1.96) continue
      const reach = 1 - (1 - Math.min(1, age / 1.86)) ** 3
      const rise =
        reach * (0.91 * Math.sin(4.37 * i) + 0.33 * j) +
        age * (0.32 + j * 0.92) +
        age * age * (1.43 + j * 0.68)
      const x = side * reach * (12.24 - j * 3.14),
        z = SEAM_Z + reach * (2.02 + 0.82 * j + 1.42 * Math.sin(i * 4.6))
      const open = smooth(0, 0.39, age),
        fade = 1 - smooth(0.89, 1.84, age)
      const scale = open * (1.38 + 0.18 * Math.cos(i * 4.27)) * (0.56 + 0.44 * fade)
      m.position.set(
        x * Math.cos(yaw) + z * Math.sin(yaw),
        SEAM_Y + rise,
        z * Math.cos(yaw) - x * Math.sin(yaw),
      )
      m.rotation.set(
        -0.14,
        yaw + side * 0.37,
        -side * (1.04 - 0.23 * j) * (1 - smooth(0.29, 1.82, age)),
        'YXZ',
      )
      m.scale.set(scale, scale * (0.93 + 0.16 * Math.sin(i * 3.7)), scale)
      m.updateMatrix()
      ghosts.setMatrixAt(ghosts.count, m.matrix)
      ghosts.setColorAt(
        ghosts.count++,
        data.setRGB(age, side * reach * (still ? 0.48 : 1.68), fade * open),
      )
    }
    ghosts.visible = ghosts.count > 0
    ghosts.instanceMatrix.needsUpdate = ghosts.instanceColor.needsUpdate = true
  }
  function dispose() {
    ghosts.removeFromParent()
    ghosts.geometry.dispose()
    mat.dispose()
    ghosts.dispose()
  }
  return { update, dispose }
}
