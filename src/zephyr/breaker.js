// Each section of a bank runs its own clock. Evaluate the same profile
// on the GPU and at the instant a drop separates from the surface.
import { s } from './moves.js'

const lift = [-0.016, 0.305]
const roll = [0.12, 0.51]
const drop = [0.37, 0.703]
const wash = [0.52, 1.045]
const apex = 0.292
const contact = 0.62

// +V is the near end of the cut. The barrel unzips towards -V.
// |lead| <= .222, so even the last section always moves forward.
function lead(v, key) {
  return (
    0.19 * (2 * s(0.055, 0.945, v) - 1) +
    0.021 * Math.sin(11 * v + 6 * key) +
    0.011 * Math.sin(23 * v - 14 * key)
  )
}

// Solve phase = t + 4*lead*t*(1-t) for the global time of the splash.
export function splashTime(v, key) {
  const a = 4 * lead(v, key)
  return (2 * contact) / (1 + a + Math.sqrt((1 + a) ** 2 - 4 * a * contact))
}

export function sampleBreaker(out, temp, attributes, j, age, key = 0) {
  const { uv, position, gather, barrel, impact, runout } = attributes
  const v = uv.getY(j)
  const phase = age + 4 * lead(v, key) * age * (1 - age)
  // Give the impulse time to push the foot out first. Rejoin the
  // section clock before the tip enters free fall.
  const t = phase * (0.62 + 0.38 * s(0, 0.26, phase))
  const pitch = s(roll[0], roll[1], t)
  const fall = s(drop[0], drop[1], t)
  const spread = s(wash[0], wash[1], t)
  out
    .fromBufferAttribute(position, j)
    .addScaledVector(temp.fromBufferAttribute(gather, j), 1 - s(lift[0], lift[1], t))
    .addScaledVector(temp.fromBufferAttribute(barrel, j), pitch - fall)
    .addScaledVector(temp.fromBufferAttribute(impact, j), fall - spread)
    .addScaledVector(temp.fromBufferAttribute(runout, j), spread)

  // The overhang falls freely until it hits. The back of the wave
  // stays high a little longer, then feeds the low foaming bore.
  const u = Math.abs(uv.getX(j))
  const lip = s(0.74, 1, u)
  const launch = apex - 0.032 * lip
  const rise = s(0.015, launch, t)
  const top = (1 - rise) * gather.getY(j) - 0.137 * lip * rise * position.getY(j)
  const flight = Math.min(1, Math.max(0, (t - launch) / (contact - launch)))
  const air = top + flight * flight * (impact.getY(j) - top)
  const tail = spread * (runout.getY(j) - impact.getY(j))
  const rebound = s(contact, 0.73, t) * (1 - s(0.73, 0.92, t))
  out.y += s(0.56, 0.96, u) * (position.getY(j) + air + tail - out.y)
  // Carry water down the cut as it curls. Pin the base of the hollow,
  // accelerate the tip over it, then let the crown feed the runout.
  // Use absolute U on both sides of the welded shoulder.
  const curl = s(0.35, 0.75, u) * (1 - lip) * pitch * (1 - fall)
  const ripple = Math.sin(19 * v + 9 * key - 12 * t)
  out.x += 0.53 * t + 0.38 * lip * pitch - 0.51 * curl
  out.y *= 1 - 0.48 * s(0.51, 0.99, v)
  out.y += (0.12 + 0.055 * ripple) * position.getY(j) * curl + 0.32 * lip * rebound
  const shear = Math.sin(14 * v - 6 * t + 5 * u + key) * s(0.16, 0.73, u)
  out.z += 0.12 * curl * ripple - 2.14 * age - (0.52 * u * u + 0.18 * shear) * rise
  return out
}

export const breakerVertex = /*glsl*/ `
attribute vec3 gather;
attribute vec3 barrel;
attribute vec3 impact;
attribute vec3 runout;
vec3 breakWave(inout float age, float key) {
  float v=uv.y, travel=age;
  float lead=.19*(2.*smoothstep(.055,.945,v)-1.)+.021*sin(11.*v+6.*key)+.011*sin(23.*v-14.*key);
  age+=4.*lead*age*(1.-age);
  age*=.62+.38*smoothstep(0.,.26,age);
  float pitch=smoothstep(${roll},age);
  float fall=smoothstep(${drop},age);
  float spread=smoothstep(${wash},age);
  vec3 p=position+gather*(1.-smoothstep(${lift},age))
        +barrel*(pitch-fall)+impact*(fall-spread)+runout*spread;
  float u=abs(uv.x);
  float lip=smoothstep(.74,1.,u);
  float launch=${apex}-.032*lip;
  float rise=smoothstep(.015,launch,age);
  float top=(1.-rise)*gather.y-.137*lip*rise*position.y;
  float flight=clamp((age-launch)/(${contact}-launch),0.,1.);
  float air=mix(top,impact.y,flight*flight);
  float tail=spread*(runout.y-impact.y);
  float rebound=smoothstep(${contact},.73,age)*(1.-smoothstep(.73,.92,age));
  float curl=smoothstep(.35,.75,u)*(1.-lip)*pitch*(1.-fall);
  p.y=mix(p.y,position.y+air+tail,smoothstep(.56,.96,u));
  float ripple=sin(19.*v+9.*key-12.*age);
  p.x+=.53*age+.38*lip*pitch-.51*curl;
  p.y*=1.-.48*smoothstep(.51,.99,v);
  p.y+=(.12+.055*ripple)*position.y*curl+.32*lip*rebound;
  float shear=sin(14.*v-6.*age+5.*u+key)*smoothstep(.16,.73,u);
  p.z+=.12*curl*ripple-2.14*travel-(.52*u*u+.18*shear)*rise;
  return p;
}
`
