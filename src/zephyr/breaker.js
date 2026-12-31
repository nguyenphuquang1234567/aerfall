// Each section of a bank runs its own clock. Evaluate the same profile
// on the GPU and at the instant a drop separates from the surface.
import { s } from './moves.js'

const contact = 0.62

// The blade gives the foot a short push. Let gravity close the barrel at
// a steady rate, then carry the spent foam into the surface current.
export function breakerAge(frames) {
  return frames / 112 + 0.127 * s(0, 16, frames)
}

// +V is the near end of the cut. The crest breaks toward -V.
// |lead| <= .151, so even the last section always moves forward.
function lead(v, key) {
  return (
    0.137 * (2 * s(0.055, 0.945, v) - 1) +
    0.009 * Math.sin(11 * v + 6 * key) +
    0.005 * Math.sin(23 * v - 14 * key)
  )
}

// Solve phase = t + 4*lead*t*(1-t) for the global time of the splash.
export function splashTime(v, key) {
  const a = 4 * lead(v, key)
  return (2 * contact) / (1 + a + Math.sqrt((1 + a) ** 2 - 4 * a * contact))
}

// Flow U runs from the foot, around the open barrel and down to the lip.
// The negative U rows form the outer slope and meet the crown at |U|=.75.
// Keep this profile in sync with breakWave for the spray launch positions.
export function sampleBreaker(out, temp, attributes, j, age, key = 0) {
  const { uv, position, barrel, impact, runout } = attributes
  const v = uv.getY(j)
  const u = Math.abs(uv.getX(j))
  const back = uv.getX(j) < 0 ? 1 : 0
  const crest = position.getY(j) + barrel.getY(j)
  const phase = age + 4 * lead(v, key) * age * (1 - age)
  // Interpolate the low broken water back into the Blender runout.
  out.fromBufferAttribute(position, j).add(temp.fromBufferAttribute(impact, j))
  const broken = out.y
  const tail = position.getY(j) + runout.getY(j)
  const t = phase * (0.81 + 0.19 * s(0, 0.21, phase))
  const rise = s(0.008, 0.207, t)
  const roll = s(0.008, 0.386, t)
  const curl = s(0.73, 1, u)
  const toe = 1 - s(0, 0.2, u)
  const draw = 0.7 * toe
  // Let the last ripples coast to rest as the lip enters free fall.
  const coast = Math.min(0.1, Math.max(0, t - 0.31))
  const wind = Math.min(t, 0.41) - 5 * coast * coast
  const ripple =
    0.073 * Math.sin(13 * v + 8 * key - 7 * wind) + 0.057 * Math.sin(29 * v - 11 * wind + 4 * u)
  const taper = 0.83 + 0.18 * s(0.02, 0.42, v) - 0.217 * s(0.49, 0.89, v)
  const outside = back * 4 * (u / 0.75) * (1 - u / 0.75)
  const arc = (u - 0.13 + 0.017 * toe) / 0.87
  const chop = 0.055 * Math.sin(42 * v + 6 * u + 7 * key) + 0.04 * Math.sin(71 * v - 9 * u)
  // The crest overtakes the free edge. Continue bending the upper face
  // into the hollow while the lip falls, without turning the foot under.
  const pitch = s(0.38, contact, t)
  const angle = (1.84 + (2.73 + 0.089 * Math.sin(23 * v + key) + 1.04 * chop) * roll) * arc
  const bend = 0.49 * pitch * s(0.4, 1, u)
  const radius =
    (1.75 * taper + 0.16 * Math.sin(7 * v + key) + 0.132 * Math.sin(10 * v + 3 * u + key) + chop) *
    (1 - 0.14 * curl)
  const depth = (0.44 + 0.27 * Math.sin(angle)) * outside
  // Every section must reach the floor before it can spread. Using the
  // instance age here would flatten the far end while it is still airborne.
  const flight = Math.min(1, Math.max(0, (t - 0.408) / (contact - 0.408)))
  const collapse = s(0.492, 0.792, t)
  const fall = collapse * (1 - curl) + flight * flight * curl
  const spread = s(contact, 0.95, t)
  const bore = (1.71 * taper + ripple + 0.059 * crest + 0.78 * chop) * rise
  const face = (1 - Math.cos(angle)) * bore * (1 - toe) + 0.069 * u + 0.24 * outside * rise
  const finger = Math.sin(58 * v + 13 * u - 9 * wind) + 0.47 * Math.sin(85 * v + key - 21 * wind)
  const crestHeight = face + 0.22 * finger * curl * roll
  const splash = s(contact, 0.704, t) * (1 - s(0.704, 0.916, t))
  const foam = splash * s(0.28, 0.75, u) * (0.314 + 0.102 * finger + 0.79 * chop)
  const y = crestHeight * (1 - fall) + fall * (0.22 * broken * (1 - spread) + 0.47 * tail * spread) + foam
  const drive = 1.14 * t + rise * (0.39 * v - 0.17) + 0.24 * pitch
  const wall = draw - radius * Math.sin(angle + bend) - depth
  const run = 3.87 * u - 1.45 + (1.23 * u + 0.24) * spread
  const forward = s(contact, 0.796, t)
  // As it breaks, the shoulder pours forward over the planted lip.
  // Bleed off the motion down the cut as the water fans across it.
  const push = 0.79 * s(0.54, 0.736, t) * s(0.22, 0.62, u) * (1 - s(0.71, 0.84, u))
  const x = drive + (wall + push) * (1 - forward) + run * forward
  const shear = Math.sin(15 * v + 3 * u - 7 * t + key)
  const travel = 1.82 * age - 0.62 * s(0.42, 0.99, age)
  const z = 3.8 * (v - 0.5) - travel - rise * (0.21 * u + 0.091 * shear + 0.41 * chop + 0.083 * outside)

  return out.set(x, y, z)
}

export const breakerVertex = /*glsl*/ `
attribute vec3 barrel;
attribute vec3 impact;
attribute vec3 runout;
vec3 breakWave(inout float age, float key) {
  float v=uv.y, u=abs(uv.x), back=1.-step(0.,uv.x);
  float crest=position.y+barrel.y;
  float lead=.137*(2.*smoothstep(.055,.945,v)-1.)+.009*sin(11.*v+6.*key)+.005*sin(23.*v-14.*key);
  float phase=age+4.*lead*age*(1.-age);
  float broken=position.y+impact.y, tail=position.y+runout.y;
  float t = phase * (0.81 + 0.19 * smoothstep(0., 0.21, phase));
  float rise = smoothstep(0.008, 0.207, t);
  float roll = smoothstep(0.008, 0.386, t);
  float curl = smoothstep(0.73, 1., u);
  float toe = 1. - smoothstep(0., 0.2, u);
  float draw = 0.7 * toe;
  // Let the last ripples coast to rest as the lip enters free fall.
  float coast = min(0.1, max(0., t - 0.31));
  float wind = min(t, 0.41) - 5. * coast * coast;
  float ripple = 0.073 * sin(13. * v + 8. * key - 7. * wind) + 0.057 * sin(29. * v - 11. * wind + 4. * u);
  float taper = 0.83 + 0.18 * smoothstep(0.02, 0.42, v) - 0.217 * smoothstep(0.49, 0.89, v);
  float outside = back * 4. * (u / 0.75) * (1. - u / 0.75);
  float arc = (u - 0.13 + 0.017 * toe) / 0.87;
  float chop = 0.055 * sin(42. * v + 6. * u + 7. * key) + 0.04 * sin(71. * v - 9. * u);
  float pitch = smoothstep(0.38, 0.62, t);
  float angle = (1.84 + (2.73 + 0.089 * sin(23. * v + key) + 1.04 * chop) * roll) * arc;
  float bend = 0.49 * pitch * smoothstep(0.4, 1., u);
  float radius = (1.75 * taper + 0.16 * sin(7. * v + key) + 0.132 * sin(10. * v + 3. * u + key) + chop) * (1. - 0.14 * curl);
  float depth = (0.44 + 0.27 * sin(angle)) * outside;
  // The falling lip leads. The shoulder drops into its footprint, then
  // the whole cross section flattens into a shallow surge along the floor.
  float flight = min(1., max(0., (t - 0.408) / (0.62 - 0.408)));
  float collapse = smoothstep(0.492, 0.792, t);
  float fall = collapse * (1. - curl) + flight * flight * curl;
  float spread = smoothstep(0.62, 0.95, t);
  float bore = (1.71 * taper + ripple + 0.059 * crest + 0.78 * chop) * rise;
  float face = (1. - cos(angle)) * bore * (1. - toe) + 0.069 * u + 0.24 * outside * rise;
  float finger = sin(58. * v + 13. * u - 9. * wind) + 0.47 * sin(85. * v + key - 21. * wind);
  float crestHeight = face + 0.22 * finger * curl * roll;
  float splash = smoothstep(0.62, 0.704, t) * (1. - smoothstep(0.704, 0.916, t));
  float foam = splash * smoothstep(0.28, 0.75, u) * (0.314 + 0.102 * finger + 0.79 * chop);
  float y = crestHeight * (1. - fall) + fall * (0.22 * broken * (1. - spread) + 0.47 * tail * spread) + foam;
  float drive = 1.14 * t + rise * (0.39 * v - 0.17) + 0.24 * pitch;
  float wall = draw - radius * sin(angle + bend) - depth;
  float run = 3.87 * u - 1.45 + (1.23 * u + 0.24) * spread;
  float forward = smoothstep(0.62, 0.796, t);
  float push = 0.79 * smoothstep(0.54, 0.736, t) * smoothstep(0.22, 0.62, u) * (1. - smoothstep(0.71, 0.84, u));
  float x = drive + (wall + push) * (1. - forward) + run * forward;
  float shear = sin(15. * v + 3. * u - 7. * t + key);
  float travel = 1.82 * age - 0.62 * smoothstep(0.42, 0.99, age);
  float z = 3.8 * (v - 0.5) - travel - rise * (0.21 * u + 0.091 * shear + 0.41 * chop + 0.083 * outside);
  age=t;
  return vec3(x,y,z);
}
`
