// Sweet Madness, seventh cut. Everything here is in the same fixed deck
// coordinates as the locked step, even as the scene rebases under the player.
import * as T from 'three'
import { layer, haze } from './inkwake'
import { V } from '../mesh'
import { smooth } from '../combat'
const { hypot } = Math

// A single slash of torn lacquer laid across the contact. A solid ivory
// cutting edge parts two asymmetric masses of ink. Let the bristles break
// into islands as the lacquer thins, then leave just the cut in the floor.
const print =
  haze +
  `
  varying vec2 stroke;
  uniform float elapsed;
  void main(){
    float z=gap();
    if(z<0.)discard;
    float u=stroke.x,v=stroke.y;
    float k=smoothstep(.0,.29,elapsed);
    float n=noise(vec2(.32*u-.18*k,2.7*v));
    float hair=noise(vec2(.64*u-.43*k,15.*v+.12*n));
    float r=abs(u+.053);
    float end=1.-smoothstep(.44,.996,r);
    float taper=max(.001,(1.-r)*(.63+.31*n));
    // Pointed exit, split bristles on the entry side. Fade into the
    // deck before it clips the stroke at the lower end of the cut.
    float contact=smoothstep(.0,1.16,z);
    float y=(v+.081*u*u)/max(.09,contact);
    float diagonal=hair+.43*n;
    float streak=sin((v*.83+u*.058+n*.034)*113.);
    float teeth=smoothstep(.35,.65,hair+.28*n-.29*k);
    float side=abs(y)/(y>0.?1.:.51);
    float width=taper*(.18+.75*n+.39*teeth)*(1.-k);
    float edge=1.-smoothstep(.013,.041,abs(y)/taper);
    float dry=1.-smoothstep(.29,.62,side/max(.001,width));
    float under=1.-smoothstep(.81,1.1,side/max(.001,width));
    float breakage=smoothstep(.22,.73,hair+.23*n+.21*end-.9*k);
    float root=1.-smoothstep(.05,.14,abs(y-.051));
    vec3 lacquer=mix(coal,vec3(1.55,.008,.042),dry*(.28+.72*teeth));
    lacquer=mix(lacquer,coal,smoothstep(.13,.54,y+.18*n)*teeth);
    lacquer=mix(lacquer,coal,.77*smoothstep(.47,.92,diagonal+.26*streak));
    lacquer+=vec3(1.4,.013,.027)*root*teeth;
    float crack=abs(y+.075*u-.05*(n-.5));
    float flake=(1.-smoothstep(.008,.022,crack))*(1.-teeth);
    lacquer+=vec3(2.55,.049,.022)*flake;
    float rim=1.-smoothstep(.006,.026,abs(y+.176-.082*u));
    float split=1.-smoothstep(.005,.017,abs(y-.307-.173*u));
    float gleam=max(rim*.78,split)*end*(.37+.63*teeth);
    float blade=1.-smoothstep(.004,.009+.023*end*end*(1.-.85*k),abs(y));
    float brush=smoothstep(.39,.78,hair+.17*streak)*smoothstep(.21,.44,abs(y));
    gleam+=.48*brush*under;
    vec3 c=mix(lacquer,vec3(4.6,3.1,2.24),max(edge,blade));
    c+=gleam*vec3(2.65,.07,.09);
    float alpha=max(under*(.26+.74*breakage),max(gleam,blade))*smoothstep(.0,.64,end);
    gl_FragColor=vec4(min(c,vec3(5.)),alpha*(1.-smoothstep(.096,.285,elapsed))*smoothstep(.0,.43,z));
  }`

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
    new T.PlaneGeometry(2, 2),
    { ...u, elapsed },
    print,
    'varying vec2 stroke;',
    'stroke=position.xy;',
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
      slash.scale.set(
        size * (5.45 + 1.64 * smooth(0, 0.086, age)),
        size * (1.08 - 0.72 * smooth(0, 0.24, age)),
        1,
      )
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
