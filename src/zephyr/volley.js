// Still Water. A bank of silver mirrors fires through the space the hand
// just vacated. Keep the apertures in the arena and aim at the moving target.
import { V } from '../mesh.js'
import { s, volley } from './moves.js'
import { volumes } from './volume.js'
import { portals } from './portals.js'

const { sin, cos, min, max, PI } = Math
const silver = /*glsl*/ `
uniform float clock;
uniform vec3 heroView;
varying vec4 type;
varying vec3 posVS;
void main(){
  float u=st.x,v=st.y,x=abs(v);
  float lane=type.y,fire=type.w;
  vec2 uv=vec2(.73*u-.54*clock,.24*v+.37*lane);
  vec2 n=texture2D(atlas,uv).rg;
  float grain=texture2D(atlas,uv*vec2(1.6,6.4)+.09*n).g;
  float tint=.14+.67*fract(.5*lane+.083*lane);
  vec3 ink=vec3(.002,.006,.068);
  vec3 blue=mix(vec3(.004,.23,1.03),vec3(.19,.053,.95),tint);
  vec3 edge=mix(vec3(.06,1.25,2.6),vec3(.86,.53,2.16),tint);
  vec3 frost=vec3(1.43,2.58,3.42);
  vec3 sun=vec3(3.48,1.92,.77);
  float span=4.*u*(1.-u);
  float alpha;
  vec3 col;
  if(type.x>3.5){
    // A broken reflection shears up from the passing blade. It has no
    // burning core, only one honed edge catching light as it banks.
    float lip=line(v-.6,.073);
    float flake=smoothstep(.29,.69,n.r+.39*grain-.23*fire);
    float glint=exp(-16.*abs(u-.1-.85*fire+.09*v));
    col=mix(blue*.34,edge*.73,smoothstep(-.14,-.09,v));
    col+=frost*(.12+.36*lip+.44*glint)*(1.-fire);
    alpha=(.16+.54*flake+.23*lip)*(1.-smoothstep(.64,.98,x));
  }else{
    // The edge keeps travelling past the victim. A narrower, broken
    // second edge separates, cools and peels back towards the exit.
    float hot=step(2.5,type.x);
    float bevel=exp(-8.*abs(v+.04));
    float cut=line(v,.021+.028*hot+.021*grain);
    float high=line(v-.24-.11*u,.022)*smoothstep(.19,.78,grain);
    float split=abs(v+.23+.32*u+.23*(grain-.5));
    float shard=exp(-15.*split)*smoothstep(.19,.71,n.r);
    float crest=exp(-12.*abs(u-.89));
    float light=smoothstep(.09,.79,grain+.26*bevel);
    float flake=smoothstep(.34,.69,n.x+.26*grain+.08*fire);
    float facetMask=smoothstep(-.57,-.21,v-.13*grain)*(1.-smoothstep(.045,.15,v));
    vec3 ice=mix(frost,sun,(.59+.41*hot)*smoothstep(.6,.95,u));
    col=ink+blue*(.13+.38*light+.38*bevel)+edge*(.16*light+.54*bevel+.47*shard);
    float bright=smoothstep(.25,.84,u+.29*grain-.39*fire);
    col+=ice*(.68*cut*bright+.46*high+.77*crest*bevel+.16*hot*bevel+.17*facetMask*flake);
    col+=edge*(.37*shard+.23*facetMask*light);
    col=mix(col,ink+blue*(.28+.31*grain)+edge*.64*cut,.75*fire);
    alpha=(.19*light+.07+.72*bevel+.55*cut+.63*shard+.38*high+.45*flake*facetMask)*(1.-smoothstep(.47,.98,x));
    alpha*=smoothstep(-.11,.43,u+.26*grain-.39*fire)*(.39+.61*bright);
    alpha*=.48+.52*max(crest,flake);
  }
  vec2 gap=posVS.xy*(-heroView.z/max(.001,-posVS.z))-heroView.xy;
  float cover=1.-.87*(1.-smoothstep(.17,.62,length(gap*vec2(1.,.58))))*smoothstep(-.15,.21,posVS.z-heroView.z);
  paint(col,alpha*type.z*cover*smoothstep(.0,.068,span),.053);
}`

// Half-span, height above the target, depth, radius, tilt, opening frame.
// The large pair opens first. Each crest stays upright relative to its lane.
const banks = [
  [0.94, 2.29, -1.04, 0.43, 0.68, 112],
  [1.87, 1.68, 0.15, 0.56, 0.43, 109],
  [3.81, 1.38, -0.28, 0.47, 0.39, 116],
]
const lean = [1.18, 1.16, 1.04, 0.38, 0.89, 0.92]

export function swordVolley(
  root,
  pipe,
  clock,
  { target, across, out, up, rig, ghost, flecks, seed, star },
) {
  const gates = portals(root, pipe, clock)
  // Eight wakes and six rising reflections share the same material.
  const glass = volumes(
    root,
    pipe,
    clock,
    'Sword afterimages (F)',
    14,
    pipe.touch ? 16 : 28,
    pipe.touch ? 6 : 10,
    51,
    silver,
  )
  const hubs = Array.from({ length: 6 }, () => new V())
  const planes = hubs.map(() => new V())
  const heat = new Float32Array(6)
  const origin = new V(),
    offset = new V(),
    spine = new V(),
    width = new V()
  const contact = new V(),
    tip = new V(),
    grip = new V(),
    axis = new V(),
    face = new V()
  const dir = new V(),
    p = new V()
  let cast

  function mirror(i, f) {
    const side = i % 2 ? 1 : -1
    const [x, y, z, radius, tilt, start] = banks[i >> 1]
    const d = f - start - (i % 2) * 1.4
    // The outside pair fires last at 152 and 155. Fold it away before
    // the camera follows the rising sword and crops the edge of the lip.
    const fold = i >= 4 ? 162 + (i - 4) * 2 : 171 + (i % 3) * 2
    const close = s(fold, fold + 9, f)
    const show = s(0, 6, d) * (1 - close)
    const fire = heat[i]
    const hub = hubs[i],
      plane = planes[i]
    hub
      .copy(target)
      .add(offset)
      .addScaledVector(across, side * x)
      .addScaledVector(up, y)
      .addScaledVector(out, z)
    if (!show) return
    // Opening and shutting move the lip, never the centre of the shot.
    const bank = lean[i] + 0.42 * (1 - s(0, 9, d)) + 0.24 * close
    plane
      .copy(out)
      .multiplyScalar(cos(bank) * cos(tilt))
      .addScaledVector(across, -side * sin(bank) * cos(tilt))
      .addScaledVector(up, -sin(tilt))
    width.crossVectors(up, plane).normalize()
    spine.crossVectors(plane, width)
    const size = s(0, 8, d) * (1 - close) * (1 + 0.054 * (1 - s(8, 12, d)))
    gates.set(hub, width, spine, plane, radius * size, i, fire, show)
    if (!close) return
    for (let j = 0; j < 7; j++) {
      const k = 4600 + 43 * i + j * 4
      dir
        .copy(spine)
        .multiplyScalar(seed[k] * 2 - 1)
        .addScaledVector(width, seed[k + 1] - 0.5)
      p.copy(hub)
        .addScaledVector(dir, 0.52 + 0.54 * close)
        .addScaledVector(up, -0.51 * close * close)
      flecks.put(p, dir, 0.009 + 0.021 * seed[k + 2], 0.06 + 0.12 * seed[k + 3], 0.55, show, 0.91)
    }
  }

  // At the crossing the silvering lifts off in two ranks. The low
  // shallow reflections climb first, leaving the centre for the pin.
  function reflection(i, side, d) {
    const age = d / 18
    if (age <= 0 || age >= 1) return
    const turn = 0.026 + 0.26 * i + 0.46 * age + 0.04 * side
    const rise = 1 - (1 - s(0, 0.46, age)) ** 2
    const peel = s(0.27, 1, age)
    const span = (3.59 - 0.25 * i + 0.13 * side) * rise
    const heel = 0.07 + 1.27 * peel
    dir
      .copy(across)
      .multiplyScalar(side * cos(turn))
      .addScaledVector(up, sin(turn))
      .addScaledVector(out, -0.28 + 0.13 * i)
    width
      .copy(up)
      .multiplyScalar(cos(turn))
      .addScaledVector(across, -side * sin(turn))
    for (let j = 0; j <= glass.n; j++) {
      const t = j / glass.n
      glass.points[j]
        .copy(target)
        .addScaledVector(dir, heel + span * t)
        .addScaledVector(out, 0.37)
        .addScaledVector(up, -0.29 + 0.12 * i)
      glass.width[j] = (0.048 + 0.048 * sin(PI * t)) * (1 - s(0.74, 1, t)) * (1 - 0.29 * peel)
    }
    const opacity = 0.79 * s(0, 0.14, age) * (1 - s(0.42, 1, age))
    glass.finish(4, i + side + 1, opacity, age, width, 0.36, side * 0.23)
  }

  function blade(shot, i, d, caught) {
    const { lane, side, damage, x, y } = shot
    const hub = hubs[lane]
    const heavy = !!damage
    contact
      .copy(target)
      .addScaledVector(across, x)
      .addScaledVector(up, y)
      .addScaledVector(out, 0.74 + 0.21 * sin(2.31 * i))
    axis.subVectors(contact, hub)
    const distance = axis.length()
    if (distance < 0.01) return
    axis.multiplyScalar(1 / distance)
    // The tip clears the throat first. Accelerate up to contact and
    // carry the same line out of the far side before eating the tail.
    const u = min(1, 1 + d / 8)
    const drive = max(0, d)
    const advance =
      distance * u * (0.32 + 0.68 * u * u) + (min(1.11, distance * 0.295) * drive) / (1 + 0.21 * drive)
    const life = s(-8, -5.6, d) * (1 - s(2.1, 7.8, d))
    const length = heavy ? 2.28 : 1.94
    tip.copy(hub).addScaledVector(axis, advance)
    grip.copy(tip).addScaledVector(axis, -length)
    face.copy(planes[lane])
    if (face.dot(axis) < 0) face.negate()
    // Keep the guard in the plane of the mouth until it clears the lip.
    dir.copy(face).addScaledVector(up, 0.18 * side * s(0, 4, d) * cos(d * 0.49 + i))
    if (width.crossVectors(axis, dir).lengthSq() < 1e-8) dir.copy(Math.abs(axis.y) > 0.98 ? across : up)
    ghost.sword(
      grip,
      tip,
      dir,
      side > 0 ? 0.57 : 0.09,
      life,
      0.28 + 0.38 * s(-1, 2, d),
      hub,
      face,
      false,
      0.82,
    )
    if (life > 0.02) star(tip, heavy ? 0.28 : 0.156, 1.71, life, 0.42 * side)
    const cool = s(1, 16, d),
      tail = s(2, 17, d) * distance
    const alpha = s(-6.5, -1.2, d) * (1 - cool)
    if (alpha > 0.003) {
      // Give the trail a real cross-section, including in profile.
      width.crossVectors(out, axis).normalize()
      for (let j = 0; j <= glass.n; j++) {
        const t = j / glass.n
        const fade = sin(PI * t)
        glass.points[j]
          .copy(hub)
          .addScaledVector(axis, tail + (advance - tail) * t)
          .addScaledVector(width, 0.12 * side * fade * cool)
        glass.width[j] = (heavy ? 0.286 : 0.217) * (0.23 + 0.77 * fade) * (1 - 0.43 * cool)
      }
      glass.finish(heavy ? 3 : 2, lane, alpha, cool, width, 0.41)
    }
    // Shed a small fan of silver along the bevel as the hilt emerges.
    if (d > -6 && d < 4) {
      for (let j = 0; j < (pipe.touch ? 4 : 9); j++) {
        const k = 5020 + 60 * i + j * 6
        const age = (d + 6 - 2 * seed[k]) / (4 + 4 * seed[k + 1])
        if (age <= 0 || age >= 1) continue
        dir
          .copy(axis)
          .multiplyScalar(0.47 + seed[k + 2])
          .addScaledVector(up, 0.51 * (seed[k + 3] - 0.5))
          .addScaledVector(across, 0.71 * (seed[k + 4] - 0.5))
        p.copy(hub).addScaledVector(dir, 0.3 + age * 1.31)
        flecks.put(p, dir, 0.007 + 0.009 * seed[k + 4], 0.05 + 0.14 * seed[k + 5], 0.18, 1 - age, 1.13)
      }
    }
    if (!caught || d < 0) return
    // Cut along the impact vector instead of a repeated radial flash.
    star(
      contact,
      heavy ? 1.18 : 0.67,
      heavy ? 1.81 : 0.15,
      1 - s(0.41, 4.36, d),
      Math.atan2(axis.y, axis.dot(across)),
    )
    for (let j = 0; j < (heavy ? 15 : 6); j++) {
      const k = 2110 + i * 110 + j * 6
      const age = (d - 1.1 * seed[k]) / (6 + 5 * seed[k + 1])
      if (age <= 0 || age >= 1) continue
      dir
        .copy(axis)
        .multiplyScalar(j % 4 ? 1 : -0.47)
        .addScaledVector(up, 1.12 * (seed[k + 2] - 0.29))
        .addScaledVector(across, 0.66 * (seed[k + 3] - 0.5))
        .normalize()
      p.copy(contact).addScaledVector(dir, (0.73 + 1.64 * seed[k + 4]) * age * (2 - age))
      p.y -= 0.48 * age * age
      if (p.y < 0.01) continue
      dir.y -= 0.65 * age
      flecks.put(
        p,
        dir,
        0.009 + 0.019 * seed[k + 5],
        (0.08 + 0.31 * seed[k + 4]) * (1 - age),
        j % 3 ? 0.31 : 1.81,
        1 - age,
        1.19,
      )
    }
  }

  function update(a, f, field) {
    if (f < 109 || f >= 186) return
    offset.set(field?.ox ?? 0, field?.oy ?? 0, field?.oz ?? 0)
    if (cast !== a) {
      cast = a
      origin.copy(offset)
    }
    offset.subVectors(origin, offset)
    const draw = s(109, 116, f) * (1 - s(117, 125, f))
    if (draw) star(rig.hand, 0.54 * draw, 1.72, draw, -0.4)
    heat.fill(0)
    for (const shot of volley) {
      const d = f - shot.at
      const flash = s(-11, -7, d) * (1 - s(-6, -1, d))
      const glint = 0.26 * s(-5, -2, d) * (1 - s(-2, 2, d))
      heat[shot.lane] = max(heat[shot.lane], flash, glint)
    }
    for (let i = 0; i < 6; i++) mirror(i, f)
    for (let i = 0; i < 3; i++) {
      reflection(i, -1, f - 120 - 4 * i)
      reflection(i, 1, f - 121 - 4 * i)
    }
    let hit = 3
    for (let i = 0; i < volley.length; i++) {
      const shot = volley[i]
      if (shot.damage) hit++
      const d = f - shot.at
      if (d > -8 && d < 16) blade(shot, i, d, hit >= 4 && a.confirmed & (1 << hit))
    }
  }
  return {
    clear() {
      gates.clear()
      glass.clear()
    },
    draw() {
      gates.draw()
      glass.draw()
    },
    update,
  }
}
