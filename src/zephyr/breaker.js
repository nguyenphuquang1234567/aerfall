// Each section of a bank runs its own clock. Evaluate the same profile
// on the GPU and at the instant a drop separates from the surface.
import { s } from './moves.js'

const contact = 0.62

// A fast lift off the blade, then a steady roll into the surface current.
export function breakerAge(frames) {
  return frames / 112 + 0.127 * s(0, 16, frames)
}

// +V is the near end of the cut. The crest breaks toward -V.
// |lead| <= .151, so even the last section's clock always runs forward.
function lead(v, key) {
  return (
    0.137 * (2 * s(0.055, 0.945, v) - 1) +
    0.009 * Math.sin(11 * v + 6 * key) +
    0.005 * Math.sin(23 * v - 14 * key)
  )
}

// Solve phase = t + 4*lead*t*(1-t) for the global time of the splash.
export function splashTime(v, key) {
  return contactAge(4 * lead(v, key))
}

function contactAge(a) {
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
  const offset = 4 * lead(v, key)
  const phase = age + offset * age * (1 - age)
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
  const pitch = s(0.386, contact, t)
  const turn = 2.73 + 0.089 * Math.sin(23 * v + key) + 1.04 * chop
  const angle = (1.84 + turn * roll) * arc
  // Raise the lower face vertically in its fully rolled footprint.
  // Only the upper half wraps across the hollow.
  const wallAngle = (1.84 + turn) * arc - turn * (1 - roll) * Math.max(0, 2 * u - 1)
  const bend = 0.49 * pitch * s(0.4, 1, u)
  const radius =
    (1.75 * taper + 0.16 * Math.sin(7 * v + key) + 0.132 * Math.sin(10 * v + 3 * u + key) + chop) *
    (1 - 0.14 * curl)
  const depth = (0.44 + 0.27 * Math.sin(wallAngle)) * outside
  const bore = (1.71 * taper + ripple + 0.059 * crest + 0.78 * chop) * rise
  const face = (1 - Math.cos(angle)) * bore * (1 - toe) + 0.069 * u + 0.24 * outside * rise
  const finger = Math.sin(58 * v + 13 * u - 9 * wind) + 0.47 * Math.sin(85 * v + key - 21 * wind)
  const crestHeight = face + 0.22 * finger * curl * roll

  // The lip leaves first. The rising face still feeds the crown behind it.
  // Drop each parcel along a parabola until it runs into the surface below.
  const release =
    0.574 - 0.166 * s(0.448, 1, u) + 0.006 * finger + 0.03 * chop + 0.006 * Math.sin(31 * v + key)
  const free = Math.max(0, t - release)
  const flight = Math.max(0, (t - 0.408) / (contact - 0.408))
  const drop = (54 + 12 * (1 - s(0.48, 0.69, u))) * free * free
  const plunge = crestHeight - drop * (1 - curl) - crestHeight * flight * flight * curl

  // Anchor the roll at its landing site. The wall can still close in
  // behind the lip, then the broken water runs out across the floor.
  const wash = Math.max(contact, t)
  const drive = 1.14 * wash + 0.39 * v + 0.07
  const wall = draw - radius * Math.sin(wallAngle + bend) - depth
  const feed = s(0.092, 0.31, u) * (1 - s(0.5, 0.98, u))
  const push = 3.32 * feed * s(0.522, 0.801, t)
  const spread = s(0.672, 0.998, t)
  const run = 3.37 * u - 0.36 + (0.95 * u + 0.13) * spread
  const pour = s(0.662 - 0.048 * curl, 0.817 - 0.016 * curl, t)
  const x = drive + (wall + push) * (1 - pour) + run * pour

  // A second front of water springs up under the plunging jet. The
  // crest trails this splash and drives a wider, lower ridge behind it.
  const strike = contact + (1 - s(0.48, 1, u)) * (0.047 + 0.009 * finger)
  const pulse = Math.min(1, Math.max(0, (t - strike) / 0.17))
  const spray = 4 * pulse * (1 - pulse) * s(0.38, 0.9, u)
  const foam = spray * (0.69 + 0.139 * finger + 0.92 * chop + 0.089 * Math.sin(21 * v - 16 * u + key))
  const bed = s(0.523, contact, t) * (0.19 * broken * (1 - spread) + 0.47 * tail * spread)
  const y = Math.max(plunge, bed + foam)
  const shear = Math.sin(15 * v + 3 * u - 7 * wash + key)
  // Travel along the cut uses the global clock. Hold it at this row's
  // contact time so the handoff to the existing foam path is continuous.
  const drift = Math.max(contactAge(offset), age)
  const travel = 1.82 * drift - 0.62 * s(0.42, 0.99, drift)
  const z = 3.8 * (v - 0.5) - travel - (0.21 * u + 0.091 * shear + 0.41 * chop + 0.083 * outside)

  return out.set(x, y, z)
}

export const breakerVertex = /*glsl*/ `
attribute vec3 barrel;
attribute vec3 impact;
attribute vec3 runout;
vec3 breakWave(inout float age, float key, out vec2 washLevel) {
  const float contact = ${contact};
  float v=uv.y, u=abs(uv.x), back=1.-step(0.,uv.x);
  float crest=position.y+barrel.y;
  float lead=.137*(2.*smoothstep(.055,.945,v)-1.)+.009*sin(11.*v+6.*key)+.005*sin(23.*v-14.*key);
  float offset=4.*lead;
  float phase=age+offset*age*(1.-age);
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
  float pitch = smoothstep(0.386, contact, t);
  float turn = 2.73 + 0.089 * sin(23. * v + key) + 1.04 * chop;
  float angle = (1.84 + turn * roll) * arc;
  float wallAngle = (1.84 + turn) * arc - turn * (1. - roll) * max(0., 2. * u - 1.);
  float bend = 0.49 * pitch * smoothstep(0.4, 1., u);
  float radius = (1.75 * taper + 0.16 * sin(7. * v + key) + 0.132 * sin(10. * v + 3. * u + key) + chop) * (1. - 0.14 * curl);
  float depth = (0.44 + 0.27 * sin(wallAngle)) * outside;
  float bore = (1.71 * taper + ripple + 0.059 * crest + 0.78 * chop) * rise;
  float face = (1. - cos(angle)) * bore * (1. - toe) + 0.069 * u + 0.24 * outside * rise;
  float finger = sin(58. * v + 13. * u - 9. * wind) + 0.47 * sin(85. * v + key - 21. * wind);
  float crestHeight = face + 0.22 * finger * curl * roll;

  // The lip leaves first. The rising face still feeds the crown behind it.
  // Drop each parcel along a parabola until it runs into the surface below.
  float release = 0.574 - 0.166 * smoothstep(0.448, 1., u) + 0.006 * finger + 0.03 * chop + 0.006 * sin(31. * v + key);
  float free = max(0., t - release);
  float flight = max(0., (t - 0.408) / (contact - 0.408));
  float drop = (54. + 12. * (1. - smoothstep(0.48, 0.69, u))) * free * free;
  float plunge = crestHeight - drop * (1. - curl) - crestHeight * flight * flight * curl;

  float wash = max(contact, t);
  float drive = 1.14 * wash + 0.39 * v + 0.07;
  float wall = draw - radius * sin(wallAngle + bend) - depth;
  float feed = smoothstep(0.092, 0.31, u) * (1. - smoothstep(0.5, 0.98, u));
  float push = 3.32 * feed * smoothstep(0.522, 0.801, t);
  float spread = smoothstep(0.672, 0.998, t);
  float run = 3.37 * u - 0.36 + (0.95 * u + 0.13) * spread;
  float pour = smoothstep(0.662 - 0.048 * curl, 0.817 - 0.016 * curl, t);
  float x = drive + (wall + push) * (1. - pour) + run * pour;

  // A second front of water springs up under the plunging jet. The
  // crest trails this splash and drives a wider, lower ridge behind it.
  float strike = contact + (1. - smoothstep(0.48, 1., u)) * (0.047 + 0.009 * finger);
  float pulse = min(1., max(0., (t - strike) / 0.17));
  float spray = 4. * pulse * (1. - pulse) * smoothstep(0.38, 0.9, u);
  float foam = spray * (0.69 + 0.139 * finger + 0.92 * chop + 0.089 * sin(21. * v - 16. * u + key));
  float bed = smoothstep(0.523, contact, t) * (0.19 * broken * (1. - spread) + 0.47 * tail * spread);
  float y = max(plunge, bed + foam);
  float shear = sin(15. * v + 3. * u - 7. * wash + key);
  float hit = 2. * contact / (1. + offset + sqrt((1. + offset) * (1. + offset) - 4. * contact * offset));
  float drift = max(hit, age);
  float travel = 1.82 * drift - 0.62 * smoothstep(0.42, 0.99, drift);
  float z = 3.8 * (v - 0.5) - travel - (0.21 * u + 0.091 * shear + 0.41 * chop + 0.083 * outside);
  washLevel = vec2(y, smoothstep(-0.27, 0.12, bed + foam - plunge));
  age=t;
  return vec3(x,y,z);
}
`
