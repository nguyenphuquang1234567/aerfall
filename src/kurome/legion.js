// Joint-local armour. The court marches to three shared skeletons,
// and the assault companies get their own weapon/shoulder timing.
import * as T from 'three'
import { carver } from './regalia'
import { smooth as s } from '../combat'
const { PI, sin, cos, min, max, abs, sqrt } = Math
export const pair = [-1, 1]
const metal = (c, m = 0.68) => [new T.Color(c), m]
const brass = metal(0x97583b)
export const patina = {
  iron: metal(0x383044),
  onyx: metal(0x15101e, 0.31),
  gold: metal(0xd49b56, 0.88),
  edge: metal(0xe5c79a),
  bone: metal(0xd9c8ad, 0.14),
  steel: metal(0x777387, 0.92),
  silk: metal(0x781328, 0),
  velvet: metal(0x370e20, 0),
  coal: metal(0x0c0914, 0),
  blood: metal(0xb9222b, 0.34),
  ember: [new T.Color(3.2, 0.092, 0.036), 0],
}
const { iron, onyx, gold, edge, bone, steel, silk, velvet, coal, blood, ember } = patina
const vertex = `
 attribute float joint;
 attribute vec2 finish;
 uniform mat4 bones[20];
 uniform float clock;
 varying vec3 P,N,tint,V;
 varying float m,j;
 void main(){
   mat4 B=bones[int(joint)];
   #ifdef USE_INSTANCING
   B=instanceMatrix*B;
   #endif
   vec3 pt=position;
   pt.z+=finish.y*(.18*sin(6.*clock+pt.x*4.1+pt.y*3.5)-.12);
   pt.x+=finish.y*.085*sin(clock*4.3+pt.z*4.);
   vec4 p=B*vec4(pt,1.);
   P=p.xyz; V=(modelViewMatrix*p).xyz;
   mat3 R=mat3(B);
   for(int i=0;i<3;i++) R[i]/=max(.00001,dot(R[i],R[i]));
   N=normalMatrix*R*normal;
   tint=color;m=finish.x;j=joint;
   gl_Position=projectionMatrix*vec4(V,1.);
 }`
const fragment = `
 uniform float decay,charge,clock,remote,monarch,reverse;
 uniform vec3 heroView;
 uniform sampler2D grain;
 varying vec3 P,N,tint,V;
 varying float m,j;
 void main(){
   if(P.y<.003) discard;

   // Cut a sightline on the near side of the orbit. No opaque plate can
   // pass between the lens and Liora during the high execution stance.
   float sight=length((V.xy*heroView.z/min(-.01,V.z)-heroView.xy)*vec2(1.,.68));
   float vis=max(smoothstep(.35,1.26,sight),smoothstep(-.1,.52,heroView.z-V.z))*smoothstep(1.2,4.5,-V.z);
   if(remote>.5 && -V.z<max(6.,-heroView.z-4.)) discard;
   if(vis<.999 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>vis) discard;
   float n=texture2D(grain,(P.xy+P.z*.218)*mix(.31,.11,monarch)).r;
   float fine=texture2D(grain,P.xy*.83+P.z*.31).b;
   float ash=1.-1.59*decay+.21*(n-.5)+.13*(fine-.5)-P.y*mix(.112,.025,monarch);
   // Erode the parts that can interpose on a rear orbit, including
   // the crossguard of the raised sword. Preserve the tips in the distance.
   ash-=monarch*(1.-reverse)*1.62*(1.-smoothstep(-heroView.z+1.,-heroView.z+9.,-V.z));
   if(ash<0.)discard;
   vec3 normal=normalize(N+vec3(.00001)),eye=normalize(-V+vec3(.00001));
   if(dot(normal,eye)<0.)normal=-normal;
   float rim=pow(max(.0001,1.-dot(normal,eye)),2.5);
   float l=dot(normal,vec3(-.45,.77,.43));
   vec3 refl=reflect(-eye,normal);
   vec3 amber=vec3(1.,.49,.23);
   float line=1.-smoothstep(.01,.113,abs(refl.x+.22*refl.y+.23));
   float wet=smoothstep(.15,.26,refl.y)-.7*smoothstep(.47,.89,refl.y);
   vec3 col=tint*mix(vec3(.28,.23,.34),vec3(.97,.91,.96),smoothstep(-.04,.18,l)*.73+max(l,0.)*.32);
   col+=(tint+.106)*m*(amber*line*.82+vec3(.38,.46,.6)*wet+vec3(.88,.08,.032)*smoothstep(.42,.88,-refl.y));
   col*=.82+.25*fine+.13*n;
   col+=rim*mix(vec3(.29,.036,.022),vec3(.8,.32,.15),m)*(.51+.49*charge);
   col+=vec3(.99,.025,.017)*charge*(.04+step(13.5,j)*(.1+.45*line));
   col=mix(col,vec3(.046,.007,.022),remote*(.18+.34*smoothstep(16.,26.,length(P.xz))));
   col+=vec3(.1,.008,.018)*(1.-smoothstep(.02,.85,P.y));
   col+=vec3(1.89,.058,.016)*(1.-smoothstep(.01,.061,ash));
   gl_FragColor=vec4(min(col,vec3(4.2)),1.);
 }`
export function armour(root, uniforms, geometry, name, count = 0, far = false, titan = false) {
  const bones = Array.from({ length: 20 }, () => new T.Matrix4())
  const uniformsLocal = {
    ...uniforms,
    bones: { value: bones },
    remote: { value: +far },
    monarch: { value: +titan },
    decay: { value: 0 },
    charge: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: uniformsLocal,
    vertexColors: true,
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  })
  const body = count ? new T.InstancedMesh(geometry, mat, count) : new T.Mesh(geometry, mat)
  body.name = name
  body.frustumCulled = false
  root.add(body)
  const o = new T.Object3D(),
    A = new T.Vector3(),
    B = new T.Vector3(),
    C = new T.Vector3()
  function pose(i, x, y, z, rx = 0, ry = 0, rz = 0) {
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.updateMatrix()
    bones[i].copy(o.matrix)
  }
  function link(j, from, to, twist = 0) {
    B.subVectors(to, from)
    C.set(sin(twist), 0, cos(twist))
    A.crossVectors(B, C)
    if (A.lengthSq() < 0.00001) A.set(1, 0, 0)
    A.normalize()
    C.crossVectors(A, B).normalize()
    bones[j].makeBasis(A, B, C).setPosition(from)
  }
  return { body, bones, pose, link, u: uniformsLocal }
}
// Each order carries a different relic. Keep the expensive chasing on
// the assault figures only; the high seats read as silhouettes.
function funeralDress(b, archer, heavy) {
  const { loft, leaf, seam, stud, bind } = b
  const blackened = metal(0x282033),
    pewter = metal(0x898397)
  bind(0)
  loft(
    blackened,
    [
      [0.416, 0.23, 0.153],
      [0.49, 0.236, 0.16, 0, 1, 0.082],
      [0.567, 0.193, 0.145],
      [0.572, 0.118, 0.092],
    ],
    0.018,
    18,
  )
  loft(
    archer ? velvet : brass,
    [
      [0.548, 0.197, 0.151],
      [0.574, 0.194, 0.148],
    ],
    0,
    18,
  )
  leaf(
    archer ? velvet : silk,
    [
      [0, 0.067, 0.162],
      [0, -0.197, 0.286],
      [0, -0.437, 0.259],
    ],
    0.117,
  )
  leaf(
    gold,
    [
      [0, 0.029, 0.193],
      [0.012, -0.17, 0.265],
      [0, -0.36, 0.278],
    ],
    0.013,
  )
  stud(brass, 0, 0.051, 0.157, 0.084, 0.067, 0.029)
  stud(blood, 0, 0.051, 0.182, 0.045, 0.045, 0.017)
  if (archer) {
    // The hood hangs over a torn mantle with a feathered edge.
    for (let j = 0; j < 3; j++) {
      const z = 0.16 + j * 0.021
      seam(
        j === 0 ? gold : velvet,
        [
          [-0.198, 0.482, 0.108],
          [0.03, 0.16 + j * 0.108, z + 0.13],
          [0.237, 0.438, 0.089],
        ],
        j === 0 ? 0.014 : 0.043,
        9,
      )
    }
    for (let j = 0; j < 4; j++) {
      const x = 0.167 + 0.047 * j
      leaf(
        j % 2 ? bone : pewter,
        [
          [-x, 0.42, 0.127],
          [-x - 0.095, 0.435 - 0.075 * j, 0.091],
          [-x - 0.076, 0.193 - 0.073 * j, 0.006],
        ],
        0.057,
        [1, 0, 0],
        [0, 0, 1],
        0.028,
      )
    }
    // Hollow quiver and ivory fletchings visible above the shoulder.
    seam(
      onyx,
      [
        [0.101, -0.16, -0.218],
        [-0.16, 0.232, -0.222],
        [-0.373, 0.539, -0.204],
      ],
      0.109,
      9,
      0.92,
    )
    for (let j = 0; j < 5; j++) {
      const x = -0.33 - j * 0.03,
        y = 0.73 + 0.066 * cos(4 * j)
      seam(
        brass,
        [
          [x + 0.066, 0.4, -0.205],
          [x, 0.547, -0.24],
          [x - 0.101, y, -0.26],
        ],
        0.011,
        4,
        0.95,
      )
      leaf(
        bone,
        [
          [x, 0.551, -0.237],
          [x - 0.073, 0.622, -0.262],
          [x - 0.145, y + 0.009, -0.244],
        ],
        0.032,
        [1, 0, 0],
        [0, 0, 1],
        0.012,
        6,
      )
    }
  } else {
    for (const h of pair) {
      for (let j = 0; j < 4; j++) {
        const y = 0.447 - 0.054 * j
        const x = (heavy ? 0.317 : 0.241) - 0.024 * j
        seam(
          heavy ? brass : pewter,
          [
            [h * x, y, 0.092],
            [h * x * 0.67, y - 0.076, 0.241],
            [h * 0.019, y - 0.115, 0.211 - 0.014 * j],
          ],
          heavy ? 0.032 : 0.018,
          7,
          0.53,
        )
      }
      if (!heavy)
        leaf(
          bone,
          [
            [h * 0.13, 0.49, 0.132],
            [h * 0.19, 0.52, 0.197],
            [h * 0.237, 0.614, 0.049],
          ],
          0.041,
        )
    }
    leaf(
      gold,
      [
        [0, 0.456, 0.182],
        [0, 0.294, 0.305],
        [0, 0.086, 0.159],
      ],
      0.056,
      [1, 0, 0],
      [0, 0, 1],
      0.031,
    )
    stud(blood, 0, 0.361, 0.256, 0.041, 0.072, 0.022)
  }
  bind(1)
  for (const h of pair) {
    if (archer) {
      seam(
        velvet,
        [
          [h * 0.12, -0.16, 0.124],
          [h * 0.249, 0.174, 0.134],
          [0, 0.24, 0.084],
        ],
        0.05,
        10,
        0.58,
      )
      seam(
        brass,
        [
          [h * 0.14, -0.127, 0.162],
          [h * 0.165, 0.132, 0.207],
          [0, 0.193, 0.134],
        ],
        0.013,
        9,
      )
      leaf(
        bone,
        [
          [h * 0.109, -0.025, 0.138],
          [h * 0.094, -0.109, 0.211],
          [0, -0.183, 0.219],
        ],
        0.042,
        [1, 0, 0],
        [0, 0, 1],
        0.038,
      )
    } else {
      // Raised ridges carry the crest over the visor and protect the jaw.
      seam(
        brass,
        [
          [0, 0.008, 0.197],
          [h * 0.104, 0.102, 0.208],
          [h * 0.182, 0.099, 0.04],
        ],
        0.012,
        7,
        0.76,
      )
      leaf(
        heavy ? brass : pewter,
        [
          [h * 0.141, 0.033, 0.11],
          [h * 0.151, -0.11, 0.157],
          [h * 0.067, -0.215, 0.157],
        ],
        0.058,
        [1, 0, 0],
        [0, 0, 1],
        0.037,
      )
      if (heavy) {
        seam(
          brass,
          [
            [h * 0.15, 0.097, 0.08],
            [h * 0.368, 0.144, -0.012],
            [h * 0.304, 0.34, -0.138],
          ],
          0.081,
          11,
          0.11,
        )
        for (let k = 0; k < 3; k++) {
          const x = h * (0.017 + k * 0.033)
          seam(
            steel,
            [
              [x, -0.041, 0.202],
              [x, -0.123, 0.221],
              [x * 0.74, -0.181, 0.195],
            ],
            0.011,
            4,
            0.86,
          )
        }
      } else {
        leaf(
          blood,
          [
            [0, 0.173, -0.05],
            [h * 0.066, 0.581, -0.128],
            [h * 0.02, 0.273, -0.626],
          ],
          0.084,
          [1, 0, 0],
          [0, 1, 0],
          0.076,
          14,
          0.34,
        )
      }
    }
    const j = h < 0 ? 2 : 6
    bind(j + 1)
    loft(
      blackened,
      [
        [-0.14, 0.046, 0.078],
        [0.03, 0.132, 0.143],
        [0.24, 0.122, 0.126, 0, 1, 0.101],
        [0.67, 0.087, 0.099, 0, 1, 0.138],
      ],
      0.036,
      10,
    )
    leaf(
      archer ? brass : pewter,
      [
        [0, -0.081, 0.11],
        [0, 0.163, 0.21],
        [0, 0.769, 0.107],
      ],
      0.069,
    )
    loft(
      brass,
      [
        [0.152, 0.135, 0.145, 0, 1, 0.091],
        [0.211, 0.128, 0.136, 0, 1, 0.11],
      ],
      0,
      10,
    )
    bind(j + 2)
    for (let k = 0; k < (heavy ? 3 : 2); k++) {
      const y = 0.11 + k * 0.19,
        r = (heavy ? 0.314 : archer ? 0.167 : 0.218) - 0.023 * k
      loft(
        heavy ? blackened : archer ? velvet : steel,
        [
          [y - 0.287, r * 0.22, r * 0.24],
          [y - 0.11, r * 0.9, r * 0.88],
          [y, r, r, 0, 0.78, 0.13],
          [y + 0.12, r * 0.85, r * 0.91, 0, 1, 0.133],
        ],
        0.039,
        12,
      )
      loft(
        heavy ? gold : brass,
        [
          [y + 0.054, r * 0.966, r * 0.994, 0, 1, 0.129],
          [y + 0.096, r * 0.926, r * 0.947, 0, 1, 0.134],
        ],
        0.039,
        12,
      )
    }
    if (heavy)
      for (let k = -1; k < 2; k++)
        leaf(
          pewter,
          [
            [h * 0.19, 0.27, 0.137 * k],
            [h * 0.381, 0.041, 0.168 * k],
            [h * 0.424, -0.318 - 0.14 * cos(2 * k), k * 0.184],
          ],
          0.088,
          [0, 0, 1],
          [h, 0, 0],
          0.092,
          7,
        )
    bind(h === -1 ? 11 : 12)
    stud(onyx, 0, 0, 0, 0.087, 0.097, 0.089)
    for (let k = 0; k < 4; k++) {
      const y = 0.053 - k * 0.036
      seam(
        k === 0 ? brass : steel,
        [
          [h * 0.079, y, -0.024],
          [h * 0.062, y, 0.129],
          [-h * 0.061, y, 0.051],
        ],
        0.022,
        5,
        0.81,
      )
    }
    seam(
      pewter,
      [
        [-h * 0.016, 0.072, 0.026],
        [-h * 0.091, 0.087, 0.094],
        [-h * 0.069, -0.041, 0.069],
      ],
      0.036,
      6,
      0.59,
    )
  }
  bind(10)
  for (const h of pair) {
    if (heavy) {
      leaf(
        brass,
        [
          [0, 0.927, h * 0.487],
          [0, 1.098, h * 0.598],
          [0, 1.28, h * 0.492],
        ],
        0.201,
        [1, 0, 0],
        [0, 0, h],
        0.078,
      )
      stud(blood, h * 0.308, 1.087, 0, 0.046, 0.111, 0.152)
      for (let k = 0; k < 3; k++)
        leaf(
          pewter,
          [
            [h * 0.213, 0.908, -0.218 + 0.22 * k],
            [h * 0.354, 1.117, -0.23 + 0.22 * k],
            [h * 0.232, 1.42, -0.254 + 0.22 * k],
          ],
          0.122,
          [0, 0, 1],
          [h, 0, 0],
          0.071,
          7,
        )
    } else if (archer) {
      seam(
        velvet,
        [
          [0, 0.042 * h, 0],
          [0.001, 0.271 * h, 0.092],
          [0.001, 0.596 * h, 0.05],
        ],
        0.029,
        11,
        0.84,
      )
      leaf(
        gold,
        [
          [0, 0.164 * h, 0.061],
          [0.007, 0.341 * h, 0.302],
          [0.003, 0.559 * h, 0.073],
        ],
        0.046,
        [1, 0, 0],
        [0, 0, 1],
        0.031,
      )
    } else {
      seam(
        brass,
        [
          [0, 0.084, 0.023],
          [h * 0.221, 0.227, 0.003],
          [h * 0.283, 0.36, 0],
        ],
        0.037,
        9,
        0.26,
      )
      leaf(
        blood,
        [
          [0, 0.279, h * 0.044],
          [0, 0.674, h * 0.046],
          [0, 1.405, h * 0.033],
        ],
        0.03,
        [1, 0, 0],
        [0, 0, h],
        0.012,
      )
      stud(gold, 0, 0.181, h * 0.064, 0.066, 0.072, 0.037)
      stud(blood, 0, 0.181, h * 0.09, 0.043, 0.041, 0.021)
    }
  }
}

function armoury(type, far) {
  const b = carver(),
    { loft, leaf, bind, seam, patch } = b
  const archer = type === 1,
    heavy = type === 2,
    w = heavy ? 1.34 : archer ? 0.81 : 1
  const n = far ? 7 : 16
  // Raised breastplate, tassets, blood red divided cape.
  loft(
    iron,
    [
      [-0.17, 0.24, 0.16],
      [-0.06, 0.157, 0.12],
      [0.13, 0.16, 0.125],
      [0.36, 0.279 * w, 0.184, 0, 1, 0.09],
      [0.47, 0.236 * w, 0.144],
      [0.55, 0.096, 0.082],
    ],
    0.056,
    n,
  )
  loft(
    gold,
    [
      [0.025, 0.183, 0.14],
      [0.079, 0.177, 0.135],
    ],
    0,
    n,
  )
  loft(
    velvet,
    [
      [-0.33, 0.28, 0.21, -0.041],
      [-0.16, 0.217, 0.167],
      [0.02, 0.174, 0.13],
    ],
    0.12,
    n,
  )
  for (const h of pair) {
    patch(far ? 3 : 9, far ? 4 : 9, heavy ? onyx : archer ? velvet : silk, (u, v) => [
      h * (0.235 * v + 0.44 * u * v + 0.046 * u),
      0.495 - u * (1.21 - 0.24 * v + 0.12 * sin(v * 8.4)),
      -0.12 - u * u * 0.44 - 0.061 * cos(v * 13 + u * 2),
      0.64 + 0.31 * sin(v * 12),
      u * u,
    ])
    leaf(
      gold,
      [
        [h * 0.216, 0.456, 0.11],
        [h * 0.147, 0.255, 0.184],
        [0, 0.167, 0.158],
      ],
      0.026,
      [0, 1, 0],
      [0, 0, 1],
      0.016,
      4,
    )
    if (!far)
      for (let k = 0; k < 3; k++)
        leaf(
          steel,
          [
            [h * 0.072, -0.014, 0.104],
            [h * (0.14 + k * 0.051), -0.17, 0.175],
            [h * (0.069 + k * 0.121), -0.349, 0.16],
          ],
          0.062,
        )
  }
  bind(1)
  loft(
    archer ? velvet : onyx,
    [
      [-0.19, 0.147, 0.137],
      [-0.08, 0.171, 0.155],
      [0.13, 0.146, 0.16],
      [archer ? 0.311 : 0.19, 0.01, 0.014, -0.073],
    ],
    0.032,
    n,
  )
  loft(
    bone,
    [
      [-0.15, 0.038, 0.028, 0.132],
      [-0.059, 0.113, 0.08, 0.094],
      [0.06, 0.122, 0.089, 0.088],
      [0.109, 0.089, 0.064, 0.087],
    ],
    0,
    n,
  )
  for (const h of pair) {
    leaf(
      coal,
      [
        [h * 0.017, 0.008, 0.181],
        [h * 0.079, 0.013, 0.177],
        [h * 0.123, 0.055, 0.139],
      ],
      0.039,
      [0, 1, 0],
      [0, 0, 1],
      0.011,
      4,
    )
    leaf(
      ember,
      [
        [h * 0.022, 0.01, 0.194],
        [h * 0.073, 0.022, 0.19],
        [h * 0.102, 0.033, 0.167],
      ],
      0.012,
      [0, 1, 0],
      [0, 0, 1],
      0.005,
      4,
    )
    if (!archer)
      leaf(
        heavy ? gold : steel,
        [
          [h * 0.107, -0.08, 0.096],
          [h * 0.252, 0.103, 0.042],
          [h * (heavy ? 0.37 : 0.18), heavy ? 0.28 : 0.444, -0.19],
        ],
        0.085,
        [1, 0, 0],
        [0, 0, 1],
        0.044,
        6,
      )
    if (!far)
      for (let i = 0; i < 3; i++)
        seam(
          iron,
          [
            [h * (0.012 + i * 0.019), -0.058, 0.182],
            [h * (0.013 + i * 0.018), -0.11, 0.175],
            [h * 0.041, -0.133, 0.158],
          ],
          0.006,
          3,
        )
  }
  if (!archer)
    loft(
      steel,
      [
        [0.042, 0.164, 0.186, 0, 1, 0.047],
        [0.072, 0.169, 0.192],
        [0.114, 0.145, 0.148],
        [0.242, 0.008, 0.009, -0.09],
      ],
      0.068,
      n,
    )
  for (const h of pair) {
    const j = h < 0 ? 2 : 6
    for (let i = 0; i < 4; i++) {
      bind(j + i)
      const d = (i < 2 ? 0.113 : 0.088) * w
      loft(
        iron,
        [
          [0, d * 0.83, d],
          [0.28, d, d * 1.08],
          [0.93, d * 0.64, d * 0.76],
          [1, d * 0.67, d * 0.73],
        ],
        0.07,
        n,
      )
      loft(
        gold,
        [
          [0.77, d * 0.83, d * 0.9],
          [0.85, d * 0.81, d * 0.87],
        ],
        0,
        n,
      )
      if (i === 2)
        loft(
          heavy ? steel : iron,
          [
            [-0.18, 0.069, 0.087],
            [0.12, 0.171 * w, 0.176 * w],
            [0.46, 0.153 * w, 0.15 * w, 0, 0.7, 0.125],
            [0.54, 0.14 * w, 0.14 * w],
          ],
          0.047,
          n,
        )
      if (i === 1)
        loft(
          onyx,
          [
            [0.81, 0.076, 0.101],
            [1, 0.086, 0.16, 0.055],
            [1.24, 0.091, 0.176, 0.071],
            [1.27, 0.01, 0.01],
          ],
          0,
          n,
        )
      if (i === 3)
        loft(
          steel,
          [
            [0.87, 0.057, 0.064],
            [1, 0.079, 0.086],
            [1.24, 0.046, 0.065],
          ],
          0,
          n,
        )
    }
  }
  bind(10)
  if (archer) {
    if (!far) {
      bind(15)
      loft(
        brass,
        [
          [0, 0.012, 0.012],
          [0.83, 0.012, 0.012],
          [0.85, 0.063, 0.045],
          [1, 0.001, 0.001],
        ],
        0,
        6,
      )
      for (const h of pair)
        leaf(
          silk,
          [
            [0, 0.211, 0],
            [h * 0.039, 0.073, 0],
            [h * 0.058, -0.046, 0],
          ],
          0.034,
        )
      bind(10)
    }
    for (const h of pair) {
      seam(
        gold,
        [
          [0, 0, 0],
          [0, h * 0.56, 0.27],
          [0, h * 1.01, -0.186],
        ],
        0.041,
        9,
      )
      bind(h < 0 ? 13 : 14)
      loft(
        steel,
        [
          [0, 0.008, 0.008],
          [1, 0.008, 0.008],
        ],
        0,
        5,
      )
      bind(10)
      leaf(
        bone,
        [
          [0, h * 0.55, 0.04],
          [0, h * 0.73, 0.004],
          [0, h * 1.15, -0.23],
        ],
        0.062,
        [0, 0, 1],
        [1, 0, 0],
        0.043,
      )
    }
  } else if (heavy) {
    loft(
      steel,
      [
        [-0.66, 0.046, 0.046],
        [1.17, 0.051, 0.051],
      ],
      0,
      n,
    )
    loft(
      iron,
      [
        [0.86, 0.19, 0.32],
        [0.914, 0.267, 0.46],
        [1.26, 0.289, 0.46],
        [1.32, 0.168, 0.25],
        [1.52, 0.001, 0.001],
      ],
      0.061,
      n,
    )
    for (const y of [0.94, 1.22])
      loft(
        gold,
        [
          [y, 0.288, 0.497],
          [y + 0.042, 0.284, 0.48],
        ],
        0,
        n,
      )
    for (const h of pair)
      leaf(
        steel,
        [
          [h * 0.244, 0.91, 0],
          [h * 0.386, 1.3, -0.2],
          [h * 0.24, 1.57, -0.413],
        ],
        0.138,
        [0, 0, 1],
        [h, 0, 0],
        0.092,
      )
  } else {
    loft(
      gold,
      [
        [-0.31, 0.036, 0.036],
        [0.12, 0.045, 0.04],
        [0.16, 0.263, 0.065],
        [0.2, 0.058, 0.037],
      ],
      0,
      n,
    )
    loft(
      steel,
      [
        [0.159, 0.07, 0.027],
        [0.36, 0.115, 0.034],
        [1.36, 0.069, 0.031],
        [1.68, 0.001, 0.001],
      ],
      0,
      6,
    )
    leaf(
      bone,
      [
        [0, 0.24, 0.033],
        [0, 1, 0.047],
        [0, 1.58, 0.008],
      ],
      0.023,
    )
  }
  if (!far) funeralDress(b, archer, heavy)
  return b.finish()
}
const names = ['The sword levy', 'The blind archers', 'The iron bearers']
function ranks(root, u, type, far, low) {
  const count = far ? (low ? 19 : 32) : [5, 8, 2][type]
  const {
    body,
    bones,
    pose,
    link,
    u: mat,
  } = armour(root, u, armoury(type, far), names[type] + (far ? ' • ranks' : ' • assault'), count, far)
  const start = new T.Vector3(),
    end = new T.Vector3(),
    hinge = new T.Vector3(),
    stamp = new T.Object3D()
  const size = [1.24, 1.17, 1.63][type]
  const period = 0.48
  return (a, t) => {
    const target = a.marks[type]
    body.visible = far ? t > 0.69 + type * 0.27 && t < 16.23 : !!target && t < target.time + 0.69
    if (!body.visible) return
    const age = t - (far ? 0.69 + type * 0.27 : target.start)
    const d = t - a.beats[type],
      heavy = type === 2,
      archer = type === 1
    const rise = s(0, far ? 1.15 : 0.38, age)
    const brace = s(-1.06, -0.47, d) - s(-0.22, -0.03, d)
    const drive = s(heavy ? -0.31 : -0.23, 0.025, d) - s(0.16, 0.61, d)
    const wind = far || archer ? 0 : brace
    const stride = s(1.93, 2.19, t) - s(5.95, 6.42, t)
    const march = far ? stride * sin(((t - 2.14) * PI) / period) : 0
    const kneel = far ? s(11.58, 12.78, t) : 0
    const draw = archer ? s(-1.12, -0.65, d) - s(-0.54, -0.42, d) : 0
    const aim = archer ? s(-1.1, -0.66, d) - s(-0.41, 0.1, d) : 0
    const reach = archer ? 0.24 * (s(-0.55, -0.46, d) - s(-0.37, -0.16, d)) : far ? 0 : drive
    const down = 1 - rise
    const h = 0.942 - 0.31 * down - 0.067 * abs(march) - 0.244 * kneel - 0.207 * reach
    const bend = 0.82 * down + 0.43 * kneel + 0.62 * reach - 0.18 * wind
    const twist = 0.37 * wind - 0.61 * reach + 0.53 * draw
    mat.decay.value = far ? s(14.55 + type * 0.22, 15.75 + type * 0.21, t) : s(0.2, 0.66, d)
    mat.charge.value = far ? s(12, 13.8, t) - s(14.03, 14.42, t) : wind + 0.62 * drive
    pose(0, 0, h, 0, bend, twist)
    start.set(0, 0.663, 0).applyMatrix4(bones[0])
    pose(1, start.x, start.y, start.z, 0.6 * bend + 0.43 * down, 0.39 * twist)
    pose(
      10,
      archer ? 0.15 : -0.26 + reach * 0.22,
      h + 0.28 + 0.21 * wind + 0.376 * aim + 0.045 * march,
      0.36 + 0.19 * reach + 0.23 * aim,
      archer
        ? -0.32 * aim
        : 1.24 * down + 0.24 - 0.55 * wind + reach * (heavy ? 1.92 : 1.55) + 0.84 * kneel,
      archer ? 0.59 * aim : -0.67 * wind + 0.19 * reach,
      archer ? -0.27 : 0.28 - 0.51 * wind,
    )
    // The nock follows the drawing hand to the cheek. After release,
    // the string returns to the brace while the hand carries on.
    if (archer) {
      end.set(0, 0, -0.201 - 0.488 * draw).applyMatrix4(bones[10])
      if (!far) {
        if (d < -0.51) {
          start.set(0.035, 0.105, 0.464).applyMatrix4(bones[10])
          link(15, end, start)
        } else pose(15, 0, -5, 0)
      }
      for (const h of pair) {
        start.set(0, h * 1.01, -0.186).applyMatrix4(bones[10])
        link(h < 0 ? 13 : 14, start, end)
      }
    }
    for (const side of pair) {
      const j = side < 0 ? 2 : 6
      const foot = far ? march * side : 0
      start.set(side * 0.131, h, 0)
      end.set(
        side * 0.179,
        0.113 + max(0, foot) * 0.125,
        side * (0.12 + 0.19 * reach) +
          (far ? 0.059 : 0) * stride * side * cos(((t - 2.14) * PI) / period) -
          0.4 * kneel * max(0, side),
      )
      hinge.lerpVectors(start, end, 0.5)
      hinge.z += sqrt(max(0.005, 0.463 ** 2 - 0.25 * start.distanceToSquared(end)))
      link(j, start, hinge)
      link(j + 1, hinge, end)
      start.set(side * (heavy ? 0.292 : 0.233), 0.428, 0).applyMatrix4(bones[0])
      if (archer && side < 0) {
        const hold = s(-1.12, -0.65, d) - s(-0.29, 0.17, d)
        const recovery = s(-0.53, -0.415, d) - s(-0.269, 0.165, d)
        end.set(0, 0, -0.201 - 0.488 * hold).applyMatrix4(bones[10])
        end.x -= 0.37 * recovery
        end.z -= 0.102 * recovery
      } else if (!archer && !heavy && side > 0)
        end.set(0.39, h + 0.043 - 0.14 * march, -0.031 - 0.29 * reach)
      else end.set(0, heavy ? (side < 0 ? 0.14 : -0.28) : 0, 0).applyMatrix4(bones[10])
      pose(
        side < 0 ? 11 : 12,
        end.x,
        end.y,
        end.z,
        archer && side < 0 ? 0.14 : bones[10].elements[6],
        0.27 * side,
        archer ? -0.27 : 0.28 - 0.51 * wind,
      )
      hinge.lerpVectors(start, end, 0.52)
      hinge.x += side * 0.161
      hinge.y -= 0.19
      hinge.z -= 0.107
      link(j + 2, start, hinge)
      link(j + 3, hinge, end)
    }
    let used = 0
    for (let k = 0; k < count; k++) {
      let x,
        z,
        yaw = 0,
        scale = size,
        y = 0
      if (far) {
        const row = k % 2,
          phi = (PI * 2 * (k + 0.308 * type)) / count
        const r = 14.72 + type * 2.05 + row * 0.81 + (1 - s(1.97, 6.33, t)) * 0.79
        x = r * sin(phi)
        z = r * cos(phi)
        y = 0.14 + type * 1.18 - 2.16 * (1 - rise)
        yaw = phi + PI + 0.26 * (1 - kneel) * sin(phi * 7)
      } else if (archer) {
        x = (k % 2 ? 1 : -1) * (11.16 - 1.01 * rise)
        z = (k >> 1) * 3.52 - 8.03
        yaw = Math.atan2(target.u - x, target.v - z)
      } else {
        x = target.u + (heavy ? (k ? 1 : -1) : k - 2) * target.span
        z = target.v
        if (x * x + z * z > (heavy ? 17 : 16.55) ** 2) continue
        yaw = z < 0 ? PI : 0
        const travel = heavy ? 1.57 + 0.74 * (1 - reach) : 1.21 + 6.28 * (1 - s(-0.49, 0.04, d))
        z -= cos(yaw) * travel
        y = heavy ? 1.53 * sin(PI * s(-0.66, -0.028, d)) : 0.34 * sin(PI * s(-0.49, 0, d))
      }
      stamp.position.set(x, y - 2.17 * scale * down, z)
      stamp.rotation.y = yaw
      stamp.scale.setScalar(scale)
      stamp.updateMatrix()
      body.setMatrixAt(used++, stamp.matrix)
    }
    body.count = used
    body.instanceMatrix.needsUpdate = true
  }
}
export function musterArmy(root, u, low) {
  const groups = []
  for (let i = 0; i < 3; i++)
    for (const distant of [true, false]) groups.push(ranks(root, u, i, distant, low))
  return (a, t) => {
    for (const wave of groups) wave(a, t)
  }
}
