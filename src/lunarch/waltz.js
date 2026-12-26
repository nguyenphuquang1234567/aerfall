import { Vector3 as V, OctahedronGeometry, Color, Object3D } from 'three'
import { clamp, smooth as S } from '../combat.js'
import { grid, splinters, wash } from './sumi.js'
import { lunarMoves } from './moves.js'

const { sin, cos, PI, max } = Math
const contact = lunarMoves.dive.hit[0]

// Both cuts are stationary in world space. The small branches and gold
// slivers are brightest where steel first touches the stone.
function gouge(group, pipe, atlas, sign) {
  const n = pipe.touch ? 30 : 58,
    rows = 4
  const { geo, pos } = grid(n, rows)
  const age = { value: 0 }
  const mesh = wash(
    group,
    pipe,
    atlas,
    'Gravity Waltz • cut ' + sign,
    3,
    geo,
    /* glsl */ `
  uniform float age;
  void main(){
    float u=st.x,x=2.*st.y-1.;
    vec2 grit=texture2D(atlas,vec2(u*2.71,.51*x)).rg-.5;
    float ragged=texture2D(atlas,vec2(5.*u,.83*x)).r-.5;
    float taper=4.*u*(1.-u);
    float d=abs(x-.08*grit.y-.043*ragged);
    float heat=1.-smoothstep(.01,.29,age+.069*u);
    float teeth=1.-smoothstep(.13,.27,d-.41*grit.x-.23*ragged);
    float charred=1.-smoothstep(.0,.73,d-.16*ragged);
    float split=line(d-.21-.47*grit.y,.05)*smoothstep(.011,.27,ragged);
    float light=exp(-7.*d)*heat;
    float scar=line(d,.025+.047*heat);
    vec3 color=vec3(.008,.002,.016)+vec3(1.33,.023,.017)*(light+split);
    color+=vec3(3.21,1.95,.79)*heat*scar;
    float fade=(1.-smoothstep(.17,.39,age+.072*grit.x))*smoothstep(.0,.32,taper);
    paint(color,fade*max(scar,.59*charred+.69*teeth+split+light),.022);
  }`,
    { age },
  )
  let last
  const origin = new V(),
    forward = new V(),
    lateral = new V()
  function reset() {
    mesh.visible = false
    last = null
  }
  function draw(g, a, t) {
    const f = g.field
    if (last !== a) {
      last = a
      const dir = a.dir + sign * 0.82
      forward.set(sin(dir), 0, cos(dir))
      lateral.set(cos(dir), 0, -sin(dir))
      origin.set(g.x + (f?.ox || 0) + sin(a.dir) * 0.98, 0, g.z + (f?.oz || 0) + cos(a.dir) * 0.98)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          along = (u - 0.5) * (sign > 0 ? 7.47 : 6.28)
        for (let j = 0; j <= rows; j++) {
          const side = (j / rows - 0.5) * 1.23 * sin(PI * u)
          const x = forward.x * along + lateral.x * side,
            z = forward.z * along + lateral.z * side
          const h = f?.groundAt?.(origin.x + x, origin.z + z) ?? (f?.elevation || 0) + (f?.oy || 0)
          pos.setXYZ(i * (rows + 1) + j, x, h + 0.043, z)
        }
      }
      pos.needsUpdate = true
    }
    mesh.position.set(origin.x - (f?.ox || 0), -(f?.oy || 0), origin.z - (f?.oz || 0))
    age.value = t
    mesh.visible = true
  }
  return { mesh, forward, lateral, reset, draw }
}

// Original Xích Nguyệt shot (53c8eac). One ivory point and two thinner
// ruby facets, a metre apart along the velocity. Nine instances cover
// three simultaneous shots at full momentum.
function projectiles(group, pipe, atlas) {
  const mesh = wash(
    group,
    pipe,
    atlas,
    'Gravity Waltz • bolts',
    6,
    new OctahedronGeometry(),
    /* glsl */ `
    varying vec3 pigment;
    void main(){
      if(room()<-.029)discard;
      gl_FragColor=vec4(pigment,1.);
    }`,
    {},
    /* glsl */ `
    varying vec2 st;
    varying vec3 pigment;
    void main(){
      st=uv;
      vec3 n=normalize(mat3(modelViewMatrix*instanceMatrix)*normal+1e-5);
      pigment=instanceColor*(.97+.53*abs(n.z));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    9,
  )
  const obj = new Object3D(),
    fwd = new V(0, 1, 0),
    dir = new V()
  const light = new Color(2.95, 2.27, 1.61),
    ruby = new Color(2.1, 0.028, 0.057)
  for (let i = 0; i < 9; i++) mesh.setColorAt(i, i % 3 ? ruby : light)
  function reset() {
    mesh.count = 0
    mesh.visible = false
  }
  function update(g) {
    reset()
    const f = g.field
    for (const p of g.moon.bolts) {
      dir.set(p.vx, p.vy, p.vz).normalize()
      obj.quaternion.setFromUnitVectors(fwd, dir)
      for (let j = 0; j < 3; j++) {
        obj.position
          .set(p.x - (f?.ox || 0), p.y - (f?.oy || 0), p.z - (f?.oz || 0))
          .addScaledVector(dir, -j)
        obj.scale.set(0.106 - j * 0.038, 1.07, 0.083 - j * 0.024)
        obj.updateMatrix()
        mesh.setMatrixAt(mesh.count++, obj.matrix)
      }
    }
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
  }
  return { reset, update }
}

export function waltz(group, pipe, atlas) {
  const cuts = [gouge(group, pipe, atlas, -1), gouge(group, pipe, atlas, 1)]
  const count = pipe.touch ? 11 : 18
  const steel = splinters(group, pipe, atlas, 'Gravity Waltz • filings', count * 2)
  const bolts = projectiles(group, pipe, atlas)
  const root = new V(),
    tip = new V(),
    axis = new V()

  function ride(g, board) {
    const l = g.moon,
      t = 5 - l.flight
    const roll = g.action?.id === 'dash'
    const thrust = clamp(l.thrust)
    const launch = S(0.205, 0.34, t) * (1 - S(0.36, 0.62, t))
    const amount = S(0, 0.18, l.flight) * max(launch, roll ? 0.89 : S(0.22, 0.98, thrust))
    if (!amount || pipe.reduced) return
    // Tiny swarf comes off the actual rear grind. It travels below the
    // rider and lasts less than a tenth of a second at full throttle.
    for (let i = 0; i < count; i++) {
      const u = (g.time * 10.5 + i / count) % 1,
        k = i * 2.39996
      const a = 1.58 + 0.9 * cos(k)
      const r = 0.666 * board.scale.x
      root.set(
        r * cos(a) + u * 0.18 * cos(2 * k),
        r * sin(a) + u * (0.28 + 0.8 * thrust),
        -0.013 - u * (0.19 + 0.17 * sin(k)),
      )
      tip.copy(root)
      tip.y += 0.076 + 0.18 * (1 - u)
      tip.z -= 0.033
      axis.set(0.017 * cos(k), 0, 0.018)
      root.applyQuaternion(board.quaternion).add(board.position)
      tip.applyQuaternion(board.quaternion).add(board.position)
      axis.applyQuaternion(board.quaternion)
      steel.add(root, tip, axis, 0, 1.38 - u, amount * sin(PI * u))
    }
  }

  function plunge(g, a, t) {
    const f = g.field
    for (let j = 0; j < 2; j++) {
      const cut = cuts[j],
        age = t - 0.018 * j
      if (age < 0) continue
      cut.draw(g, a, age)
      if (pipe.reduced) continue
      for (let i = 0; i < count; i++) {
        const k = i * 2.39996 + j * 1.18,
          side = cos(k * 4.1)
        const u = clamp(age / (0.18 + 0.136 * (0.5 + 0.5 * sin(k * 3))))
        const power = sin(PI * u)
        if (power <= 0) continue
        const dist = side * (0.44 + 2.36 * u)
        root
          .copy(cut.mesh.position)
          .addScaledVector(cut.forward, dist)
          .addScaledVector(cut.lateral, 0.68 * cos(k) * u)
        const h =
          f?.groundAt?.(root.x + (f.ox || 0), root.z + (f.oz || 0)) ?? (f?.elevation || 0) + (f?.oy || 0)
        root.y += h + 0.06 + power * (0.53 + 0.43 * sin(k))
        tip.copy(root).addScaledVector(cut.forward, side * (0.66 - 0.47 * u))
        tip.y += (0.68 - u) * (0.39 + 0.33 * sin(k))
        axis.copy(cut.lateral).multiplyScalar(0.027 + 0.021 * cos(3 * k))
        axis.y = 0.023
        steel.add(root, tip, axis, 0, 1.16 * (1 - u), 1 - S(0.46, 0.99, u))
      }
    }
  }

  function reset() {
    steel.clear()
    bolts.reset()
    for (const cut of cuts) cut.reset()
  }
  return {
    reset,
    update(g, rig) {
      steel.clear()
      const l = g.moon,
        a = g.action
      if (l.flight) ride(g, rig.halves[l.swapped].mesh)
      if (a?.id === 'dive' && a.t >= contact) plunge(g, a, a.t - contact)
      else for (const cut of cuts) cut.reset()
      bolts.update(g)
      steel.draw()
    },
  }
}
