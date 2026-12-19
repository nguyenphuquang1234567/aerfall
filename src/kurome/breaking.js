// Sweet Madness, seventh cut. Everything here is in the same fixed deck
// coordinates as the locked step, even as the scene rebases under the player.
import * as T from 'three'
import { layer, haze } from './inkwake'
import { edgeInk } from './sweetEdge'
import { V, surface } from '../mesh'
import { smooth } from '../combat'
const { hypot } = Math

// A hooked, folded edge opens at the contact and separates into slivers.
// Coordinates stay in metres even as the trailing fibres peel away.
const print =
  edgeInk +
  `
  varying vec2 stroke;
  uniform float elapsed;
  void main(){
    float z=gap();
    float x=stroke.x, y=stroke.y;
    float aa=clamp(.62*fwidth(y),.002,.045);
    float open=smoothstep(.0,.073,elapsed);
    float dry=smoothstep(.029,.263,elapsed);
    float life=1.-dry;
    float u=clamp((x+3.28)/5.38,0.,1.);
    float end=smoothstep(.0,.46,u)*(1.-smoothstep(.48,1.,u));
    float split=smoothstep(.12,.75,u)*(1.-smoothstep(.76,1.,u));
    float q=4.*u*(1.-u);
    float age=dry*(.47+.53*smoothstep(-2.,1.,x));
    float peel=q*(.1+.19*open+.39*age);
    float n=noise(vec2(.21*x+.055*dry,y*2.9));
    float grain=noise(vec2(.47*x-.07*dry,y*6.1+.035*n));
    float ink=smoothstep(.29,.74,n+.21*grain-.43*age);
    float heat=smoothstep(.35,.78,grain+.29*n-.27*dry);
    // A needle-sharp edge with the flare concentrated at the crossing.
    float ridge=filament(y,(.005*q+.012*end)*life,aa);
    float flare=filament(y,.017*end*life+.034*end*end*life*life,aa);
    float rim=filament(y,.044*q*life,aa);
    float thickness=(.041+.18*n+.093*ink)*end*life;
    float belly=filament(y-.68*thickness,thickness,aa);
    float back=filament(y+(.045+.14*u)*q,.072*split*life*(.33+grain),aa);
    // The hooks converge at the tip but separate along their length.
    float hook=filament(y-peel*(.52+.69*u),(.006+.052*ink)*end,aa);
    float nick=filament(y-peel*(.93-.74*u),(.006+.016*heat)*q,aa);
    float broken=filament(y+peel*(.57+.36*u),(.009+.019*ink)*split,aa);
    float spray=filament(y-(.048+.59*u)*q-peel*.56,.022*ink*end,aa);
    float fine=filament(y+.47*q-.32*split,.005*q,aa);
    float glints=max(nick*heat,max(fine,broken*ink));
    float under=max(belly*(.68+.32*ink),max(back,hook)*ink);
    float threads=max(glints,max(hook*heat,spray*heat*ink));
    vec3 c=mix(coal,ox,.34*heat*ink);
    c+=vec3(1.31,.002,.029)*ink*hook;
    c=mix(c,vec3(2.37,.013,.071),max(.88*rim,threads));
    c+=vec3(1.42,.036,.017)*flare*life;
    c=mix(c,vec3(5.,3.84,2.87),ridge);
    c+=vec3(1.34,.5,.15)*glints*heat;
    float burn=smoothstep(.26,.9,dry+.24*(1.-ink));
    float a=max(max(under,threads),max(rim,ridge))*(1.-burn*(1.-heat));
    a*=smoothstep(.0,.23,q)*smoothstep(.0,.42,z)*(1.-smoothstep(.13,.285,elapsed));
    if(a<.003)discard;
    gl_FragColor=vec4(min(c,vec3(5.)),a);
  }`

// The long entry leans back and the point turns toward the deck. Fold
// the lip forward along the cutting edge, keeping the centre on the hit.
function incisionBlade() {
  return surface(60, 6, (u, v) => {
    const x = u * 5.38 - 3.28
    const y = (v - 0.5) * 1.68
    return [x, y + 0.108 * x * x, 0.18 * x - 0.28 * Math.abs(y)]
  })
}

const score =
  haze +
  `
  varying vec3 mark;
  void main(){
    float d=gap();
    if(d<-.002 || dot(P.xz,P.xz)>193.) discard;
    float age=clock-mark.z;
    float s=abs(mark.x);
    float n=noise(vec2(mark.y*1.85,mark.x*1.4));
    float heat=1.-smoothstep(.0,.38,age);
    float soot=1.-smoothstep(.32,.95,s+.57*(n-.44));
    float cut=1.-smoothstep(.036,.22,abs(mark.x+.13*(n-.5)));
    float rim=1.-smoothstep(.011,.098,abs(s-.4+.23*(n-.47)));
    vec3 c=coal+ox*rim+heat*(cut*milk+red*(.19+rim));
    float a=soot*smoothstep(.0,.12,mark.y)*(1.-smoothstep(.23,.78,age));
    gl_FragColor=vec4(c,a*smoothstep(-.002,.013,d));
  }`

export function breakingPoint(root, u, boss) {
  const elapsed = { value: 0 }
  const slash = layer(
    root,
    incisionBlade(),
    { ...u, elapsed },
    print,
    'varying vec2 stroke;',
    'stroke=vec2(position.x,(uv.y-.5)*1.68);',
  )
  slash.name = 'Sweet Madness · sever'
  slash.renderOrder = 12

  const cap = 64
  const path = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(6 * cap), 3).setUsage(T.DynamicDrawUsage)
  const ink = new T.BufferAttribute(new Float32Array(6 * cap), 3).setUsage(T.DynamicDrawUsage)
  path.setAttribute('position', pos)
  path.setAttribute('score', ink)
  const indices = []
  for (let j = 2; j < cap * 2; j += 2) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
  path.setIndex(indices)
  const gouge = layer(root, path, u, score, 'attribute vec3 score; varying vec3 mark;', 'mark=score;')
  gouge.name = 'Sweet Madness · incision'
  gouge.renderOrder = 6
  const front = new V(),
    right = new V()
  let n = 0,
    x = 0,
    z = 0,
    distance = 0,
    previous = -1
  function reset() {
    n = distance = 0
    previous = -1
    path.setDrawRange(0, 0)
    slash.visible = gouge.visible = false
  }
  reset()
  function draw(f, a, t, camera, still) {
    const p = a.marks[6]
    const age = p?.landed ? a.t - p.contactAt : -1
    slash.visible = age >= 0 && age < 0.285
    if (slash.visible) {
      elapsed.value = age
      right.setFromMatrixColumn(camera.matrixWorld, 0)
      front.setFromMatrixColumn(camera.matrixWorld, 2)
      const side = p.c * right.x - p.s * right.z >= 0 ? 1 : -1
      const size = (still ? 0.56 : 1) * (p.parried ? 0.67 : 1)
      slash.position.set(p.hitX, 0.94, p.hitZ).addScaledVector(front, 0.39)
      slash.quaternion.copy(camera.quaternion)
      slash.rotateZ(-0.722 * side)
      const grow = size * (0.82 + 0.32 * smooth(0, 0.077, age))
      slash.scale.set(side * grow, grow, size)
    }
    // Record only the portion that physically scrapes. Build each new
    // cross section perpendicular to the measured path of the sword tip.
    if (p && t > p.time && t < p.time + 0.39 && boss.tip.y < 0.086 && n < cap && t > previous) {
      const X = boss.tip.x + f.ox,
        Z = boss.tip.z + f.oz
      const len = n ? hypot(X - x, Z - z) : 0
      if (!n || len > 0.031) {
        const dx = n ? (X - x) / len : p.c,
          dz = n ? (Z - z) / len : -p.s
        distance += len
        const width = (still ? 0.107 : 0.193) * (1 - 0.68 * smooth(0.06, 0.39, t - p.time))
        for (let j = 0; j < 2; j++) {
          const side = j * 2 - 1
          pos.setXYZ(2 * n + j, X + side * width * dz, 0.034, Z - side * width * dx)
          ink.setXYZ(2 * n + j, side, distance, a.t)
        }
        x = X
        z = Z
        previous = t
        n++
        path.setDrawRange(0, 6 * (n - 1))
        pos.needsUpdate = ink.needsUpdate = true
      }
    }
    gouge.visible = n > 1 && a.t < previous + 0.79
  }
  return { draw, reset }
}
