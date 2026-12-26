import { Vector3 as V } from 'three'
import { clamp, smooth as S } from '../combat.js'
import { grid, history, strip, wash } from './sumi.js'

const { sin, cos, PI, min, max, abs, sqrt } = Math

// One continuous wake. Gravity pools the ink in the trough. The pale
// crest breaks into isolated curls which run from the bow to the stern.
const breaker = /* glsl */ `
uniform vec3 current;
void main(){
  float u=st.x,x=2.*st.y-1.,v=abs(x);
  float time=current.x;
  float landing=current.z;
  vec2 p=vec2(u-time,.54*x+.04*sin(8.*u+2.*x-time*3.));
  vec2 curl=texture2D(atlas,p*.6).ba-.5;
  vec2 q=p+curl*vec2(.09,.063);
  vec2 n=texture2D(atlas,q*.97).rg-.5;
  vec2 fine=texture2D(atlas,q*vec2(2.91,2.24)).rg-.5;
  float brine=.57*n.r+.33*fine.r+.1*fine.g;
  float tide=sin(8.4*u+2.3*x-time*4.);
  float ridge=.8+.06*tide+.14*brine;
  float swell=v-ridge+.09*n.g;
  float bank=mix(-.24,.6,smoothstep(.1,.91,u))-.21*landing;
  float foam=line(swell+.18*brine,.01+.015*(1.-u));
  float lip=smoothstep(.39,.64,.46+n.r+.58*fine.g)*foam;
  float wash=1.-smoothstep(.06,.14,swell+.073*fine.r);
  float wake=smoothstep(bank-.17,bank+.14,v+.54*n.g+.21*fine.g);
  float dry=smoothstep(.03,.24,.23+.51*n.g+.35*fine.g+.13*v-.21*u*u);
  float shadow=smoothstep(.018,.12,swell+.205+brine*.44);
  float falloff=smoothstep(.22,.86,u);
  float tears=sin(27.*u-13.*time+6.*n.r+abs(x)*13.);
  float tideLine=smoothstep(-.72,.64,tears+.19*fine.r);
  float leaf=smoothstep(.08,.18,n.r-.32*fine.r)*line(swell-.089,.008);
  float surface=(.88+.12*tideLine)*wash*wake*dry;
  float eddy=smoothstep(.69,.84,.44+.66*n.r+.51*fine.r+.31*fine.g);
  float broken=1.-smoothstep(.71,1.,u-.29*brine-.096*n.g);
  float spray=max(lip,leaf)+eddy*wash*wake;
  vec3 black=vec3(.004,.003,.016);
  vec3 wine=vec3(.13,.001,.015);
  vec3 red=vec3(.91,.008,.017);
  vec3 c=mix(black,wine,smoothstep(.03,.19,brine)+.11*shadow);
  c=mix(c,red,shadow*(.63+.36*tideLine));
  c=mix(c,black,smoothstep(.49,.79,.39+fine.g+.34*n.g)*.87);
  c+=vec3(.52,.045,.017)*tideLine*shadow;
  float under=abs(swell+.33+.08*tide+.16*n.r);
  c+=vec3(.83,.008,.028)*line(under,.012+.043*fine.r)*dry;
  float ripple=sin(63.*v+10.*n.r+9.*n.g+17.*brine-4.*time);
  c+=vec3(.23,.003,.008)*smoothstep(.38,.83,ripple)*tideLine;
  surface*=1.-.75*smoothstep(.51,.97,u)*smoothstep(.28,.78,ripple);
  c=mix(c,vec3(1.84,.99,.51),clamp(spray,0.,1.));
  float fade=smoothstep(0.,.082,u)*(1.-smoothstep(.95,1.,v));
  paint(c, max(spray,surface)*broken*fade*current.y*(1.-.23*falloff),.083);
}`

function wave(group, pipe, atlas) {
  const n = pipe.touch ? 36 : 60,
    rows = pipe.touch ? 16 : 28
  const { geo, pos } = grid(n, rows)
  const current = { value: new V() }
  const mesh = wash(group, pipe, atlas, 'Gravity Waltz • bow wave', 4, geo, breaker, { current })
  const path = history(96),
    lateral = history(96),
    lift = history(96)
  const origin = new V(),
    center = new V(),
    across = new V(),
    up = new V(),
    aft = new V(),
    p = new V()
  function reset() {
    path.reset()
    lateral.reset()
    lift.reset()
    mesh.visible = false
  }
  function paint(time, opacity, landing) {
    mesh.visible = opacity > 0.004
    current.value.set(time * (pipe.reduced ? 0.32 : 1), opacity, landing)
    pos.needsUpdate = true
  }
  // Each row remembers the orientation at emission. A barrel roll leaves
  // a curved wake in space without sweeping last frame's crest at the lens.
  function ride(g, board, amount, dive) {
    const l = g.moon,
      f = g.field,
      q = board.quaternion
    const speed = clamp(l.thrust)
    const launch = l.flight ? 1 - S(0.35, 0.82, 5 - l.flight) : 0
    origin.set(f?.ox || 0, f?.oy || 0, f?.oz || 0)
    center.copy(board.position).add(origin)
    across.set(1, 0, 0).applyQuaternion(q)
    up.set(0, 0, 1).applyQuaternion(q)
    const span = min(
      0.115 + 0.152 * speed,
      path.push(g.time, center),
      lateral.push(g.time, across),
      lift.push(g.time, up),
      l.flight ? max(0, 5 - l.flight - 0.328) : 1,
    )
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        t = g.time - span * u * u
      path.at(t, center).sub(origin)
      lateral.at(t, across).normalize()
      lift.at(t, up).normalize()
      aft.crossVectors(up, across).normalize()
      const nose = sqrt(max(0, u * (2 - u)))
      const neck = sin(PI * u)
      const radius = nose * (1.42 + 0.56 * neck + 0.61 * launch + 0.51 * speed * u)
      const run = (2.95 + 0.63 * speed) * u - 1.27
      const pressure = (0.32 + 0.54 * launch + 0.32 * speed) * neck
      center
        .addScaledVector(aft, run * amount)
        .addScaledVector(up, -0.08 - 0.39 * neck + 0.91 * u * u * dive)
      for (let j = 0; j <= rows; j++) {
        const v = (2 * j) / rows - 1
        const broken = sin(9.8 * u - 5.64 * g.time + v * 2.6)
        const crest = v * v * (0.24 + pressure * (0.68 + 0.32 * broken))
        const lip = crest * max(0, abs(v) - 0.68) * 3
        p.copy(center)
          .addScaledVector(across, v * (radius - 0.41 * lip) * amount)
          .addScaledVector(up, (crest + 0.23 * lip * lip) * amount)
          .addScaledVector(aft, v * v * (0.78 * u + 0.14 * broken))
        pos.setXYZ(i * (rows + 1) + j, p.x, p.y, p.z)
      }
    }
    paint(g.time * 0.63, amount, 0)
  }
  // On landing the fold hits the floor heel-first and breaks ahead of
  // the two cutting edges. The dry ends fall back into the terrain.
  function land(g, a, t) {
    const f = g.field,
      c = cos(a.dir),
      s = sin(a.dir)
    const rush = 1 - (1 - clamp((t + 0.012) / 0.29)) ** 3
    const fall = 1 - S(0.068, 0.39, t)
    const follow = S(0.063, 0.42, t)
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const k = follow + (rush - follow) * u
      for (let j = 0; j <= rows; j++) {
        const v = (2 * j) / rows - 1
        const r = abs(v),
          lip = r * r * r
        const out = v * (0.3 + 4.37 * sin(k * 1.74)) - 0.67 * v * lip * fall
        const run = 3.76 * k * (1 - 0.66 * r * r) - 0.46
        const x = g.x + c * out + s * run,
          z = g.z - s * out + c * run
        const h = f?.groundAt?.(x + (f.ox || 0), z + (f.oz || 0)) || 0
        const swell = sin(PI * u) * rush * fall
        pos.setXYZ(
          i * (rows + 1) + j,
          x,
          h - (f?.oy || 0) + 0.039 + swell * (0.22 + lip * (3.45 + 0.31 * cos(6 * k - 17 * t + v))),
          z,
        )
      }
    }
    paint(0.6 * t, 1 - S(0.19, 0.4, t), 1)
  }
  return { ride, land, reset }
}

// The travelling blades have two pointed tips and carry their own
// silver leading face so a shot stays legible across the darker wake.
const dartFace = /* glsl */ `
uniform float weight;
void main(){
  float u=2.*st.x-1.,v=st.y;
  vec2 n=texture2D(atlas,vec2(st.x*.84,v*.71)).rg-.5;
  float edge=.86-.09*u*u;
  float shine=line(v-edge,.049+.038*(1.-u*u));
  float dry=smoothstep(.05,.37,v+n.g*.37+.11*n.r);
  float k=smoothstep(.32,.67,v+n.g*.53);
  vec3 pigment=mix(vec3(.01,.001,.014),vec3(1.67,.005,.032),k);
  float tip=1.-smoothstep(.84,1.,abs(u));
  float bevel=1.-smoothstep(edge,edge+.089,v);
  vec3 c=mix(pigment,vec3(3.73,2.83,2.15),shine);
  paint(c,max(shine,bevel*dry)*tip*weight,.083);
}`

export function waltz(group, pipe, atlas) {
  const surf = wave(group, pipe, atlas)
  // At most three shots in the air (610 ms lifetime, 304 ms cancel / haste).
  const darts = [0, 1, 2].map((i) => strip(group, pipe, atlas, 'Waltz • dart ' + i, dartFace))
  const position = new V(),
    forward = new V(),
    side = new V(),
    vertical = new V(),
    normal = new V(),
    center = new V()
  function reset() {
    surf.reset()
    for (const d of darts) d.mesh.visible = false
  }
  function update(g, rig) {
    const l = g.moon,
      f = g.field,
      a = g.action,
      id = a?.id
    const dive = id === 'dive',
      time = a?.t || 0
    const power = l.flight
      ? (id === 'f' ? S(0.267, 0.366, time) : 1) * S(0, 0.19, l.flight)
      : dive
        ? 1 - S(0.066, 0.247, time)
        : 0
    if (power > 0) {
      const board = rig.halves[l.swapped].mesh
      surf.ride(g, board, power, dive ? S(0, 0.2, time) : 0)
    } else if (dive && time >= 0.56) {
      const t = time - 0.56
      surf.land(g, a, t)
    } else surf.reset()

    for (let j = 0; j < darts.length; j++) {
      const p = l.bolts[j],
        dart = darts[j]
      if (!p) {
        dart.mesh.visible = false
        continue
      }
      const age = g.time - p.at
      forward.set(p.vx, p.vy, p.vz).normalize()
      side.set(cos(p.a.dir), 0, -sin(p.a.dir))
      vertical.crossVectors(forward, side)
      side.addScaledVector(vertical, p.a.hand * (0.72 + age)).normalize()
      position.set(p.x - (f?.ox || 0), p.y - (f?.oy || 0), p.z - (f?.oz || 0))
      const k = 0.56 + 0.44 * S(0, 0.068, age)
      for (let i = 0; i <= dart.n; i++) {
        const u = (i / dart.n - 0.5) * 2
        center
          .copy(position)
          .addScaledVector(side, u * 1.26 * k)
          .addScaledVector(forward, -k * (1.88 * u * u + 0.18 * u))
        normal
          .copy(forward)
          .addScaledVector(side, 1.23 * u)
          .addScaledVector(vertical, 0.48)
          .normalize()
        center.addScaledVector(normal, -0.425 * k * (1 - u * u))
        dart.rails(i, center, normal, 1.34 * k * (1 - u * u))
      }
      dart.draw(1 - S(0.47, 0.61, age), 0)
    }
  }
  return { reset, update }
}
