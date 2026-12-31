// Each section of a bank runs its own clock. Evaluate the same profile
// on the GPU and at the instant a drop separates from the surface.
import { s } from './moves.js'

const lift = [-0.055, 0.34]
const roll = [0.14, 0.54]
const drop = [0.36, 0.69]
const wash = [0.51, 1.09]
const apex = 0.265
const contact = 0.62

// Bound |lead| below 1/4 so phase never runs backwards. The middle
// breaks first, with smaller tongues running ahead along either shoulder.
function lead(v, key) {
  const w = 2 * v - 1
  return (
    0.032 -
    0.168 * w * w +
    0.042 * Math.sin(12 * v + 6 * key) +
    0.021 * Math.sin(28 * v - 14 * key) +
    0.025 * w * (2 * key - 1)
  )
}

// Solve phase = t + 4*lead*t*(1-t) for the global time of the splash.
export function splashTime(v, key) {
  const a = 4 * lead(v, key)
  return (2 * contact) / (1 + a + Math.sqrt((1 + a) ** 2 - 4 * a * contact))
}

export function sampleBreaker(out, temp, attributes, j, age, key = 0) {
  const { uv, position, gather, barrel, impact, runout } = attributes
  const t = age + 4 * lead(uv.getY(j), key) * age * (1 - age) * (0.38 + 0.62 * s(0, 0.42, age))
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
  const launch = apex - 0.048 * lip
  const rise = s(-0.026, launch, t)
  const top = (1 - rise) * gather.getY(j) - 0.162 * lip * rise * position.getY(j)
  const flight = Math.min(1, Math.max(0, (t - launch) / (contact - launch)))
  const air = top + flight * flight * (impact.getY(j) - top)
  const tail = spread * (runout.getY(j) - impact.getY(j))
  const rebound = s(contact, 0.73, t) * (1 - s(0.73, 0.92, t))
  out.y += s(0.56, 0.96, u) * (position.getY(j) + air + tail - out.y)
  const crown = s(0.53, 0.76, u) * (1 - lip) * pitch * (1 - fall)
  out.y += 0.17 * position.getY(j) * crown + 0.38 * lip * rebound
  return out
}

export const breakerVertex = /*glsl*/ `
attribute vec3 gather;
attribute vec3 barrel;
attribute vec3 impact;
attribute vec3 runout;
vec3 breakWave(inout float age, float key) {
  float v=uv.y, w=2.*v-1.;
  float lead=.032-.168*w*w+.042*sin(12.*v+6.*key)+.021*sin(28.*v-14.*key)+.025*w*(2.*key-1.);
  age+=4.*lead*age*(1.-age)*(.38+.62*smoothstep(0.,.42,age));
  float pitch=smoothstep(${roll},age);
  float fall=smoothstep(${drop},age);
  float spread=smoothstep(${wash},age);
  vec3 p=position+gather*(1.-smoothstep(${lift},age))
        +barrel*(pitch-fall)+impact*(fall-spread)+runout*spread;
  float u=abs(uv.x);
  float lip=smoothstep(.74,1.,u);
  float launch=${apex}-.048*lip;
  float rise=smoothstep(-.026,launch,age);
  float top=(1.-rise)*gather.y-.162*lip*rise*position.y;
  float flight=clamp((age-launch)/(${contact}-launch),0.,1.);
  float air=mix(top,impact.y,flight*flight);
  float tail=spread*(runout.y-impact.y);
  float rebound=smoothstep(${contact},.73,age)*(1.-smoothstep(.73,.92,age));
  float crown=smoothstep(.53,.76,u)*(1.-lip)*pitch*(1.-fall);
  p.y=mix(p.y,position.y+air+tail,smoothstep(.56,.96,u));
  p.y+=.17*position.y*crown+.38*lip*rebound;
  return p;
}
`
