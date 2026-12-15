import { TAU } from '../mesh'
import { smooth } from '../combat'
const { sin, cos, PI, abs, max, min, exp } = Math
const inOut = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const garnet = [1.83, 0.025, 0.051],
  amber = [1.91, 0.44, 0.088],
  indigo = [0.16, 0.098, 0.37],
  moonlight = [0.58, 1.29, 2.48],
  milk = [1.79, 1.52, 1.24],
  blood = [0.68, 0.007, 0.037]
const mirror = [-1, 1]

// Each flight feather has a folded vane and a hooked, split tip.
// The shoulder, middle fan and long primaries have separate pivots.
function pinion(u, v) {
  const h = 2 * v - 1,
    w = sin(PI * u) ** 0.64
  const split = 0.18 * max(0, sin(u * 48)) ** 6 * abs(h) ** 3
  return [
    h * w * (0.75 - 0.21 * u) * (1 - split) + 0.58 * u ** 3,
    u - 0.043 * h * h * w,
    0.24 * w * (1 - h * h) - 0.24 * u ** 3 + 0.14 * h * u,
  ]
}
function satellite(u, v) {
  const phi = TAU * u,
    theta = v * PI
  const r = sin(theta) * (1 + 0.006 * sin(phi * 24 + theta * 11) * sin(theta * 14))
  return [r * sin(phi), cos(theta), r * cos(phi)]
}
function lance(u, v) {
  const h = 2 * v - 1,
    w = sin(PI * u) ** 0.57 * (1 - 0.83 * u)
  return [h * w, u, 0.63 * w * (1 - abs(h))]
}
function veil(u, v) {
  const h = sin(PI * u)
  return [
    h * (0.22 * sin(u * 5.1) + (v - 0.5) * 0.87),
    h * (0.68 - 0.77 * v + 0.27 * sin(u * 6) + v * 0.16 * cos(u * 19)),
    u,
  ]
}
function aurora(u, v) {
  const theta = (u - 0.5) * 4.4,
    r = 1 + (v - 0.47) * 0.29 * sin(PI * u)
  return [sin(theta) * r, 0.27 * cos(3 * theta) + 0.23 * sin(theta * 2) + 0.075 * v, cos(theta) * r]
}
function flame(u, v) {
  const h = 2 * v - 1,
    t = sin(u * PI) ** 0.76
  return [h * t + 0.39 * u ** 2, u, t * (0.3 + 0.53 * h * h) + 1.63 * u ** 3]
}
export function forms(batch) {
  return {
    feather: batch(9, 'Scapular', pinion, 29, 6, 108),
    orb: batch(10, 'Eclipsed moon', satellite, 112, 72, 2),
    lance: batch(11, 'Vermilion star', lance, 8, 4, 262),
    veil: batch(12, 'Undercurrent', veil, 55, 8, 42),
    halo: batch(13, 'Corona', aurora, 96, 8, 18),
    flame: batch(14, 'Cinder', flame, 21, 6, 100),
  }
}
export const vertexDetails = `
 #if KIND==9
  float beat=sin(time*4.5+instanceMatrix[3].x*.65);
  p.z+=uv.x*uv.x*(.16*beat+.054*sin(time*7.+uv.x*9.));
 #elif KIND==10
  radial=normalize(p);
 #elif KIND==12
  p.xy+=vec2(.17,.14)*sin(3.14159*uv.x)*sin(uv.x*15.-time*8.+uv.y*3.);
 #elif KIND==13
  p.y+=.057*sin(time*8.+uv.x*12.);
 #elif KIND==14
  p.x+=.46*uv.x*uv.x*sin(7.*time+instanceMatrix[3].x+uv.x*4.);
 #endif
`
export const pigments = `
 #elif KIND==9
   float barbs=sin(145.*u-19.*abs(v-.5)+.3*sin(12.*u));
   float shaft=line(v-.5,.009);
   float tip=smoothstep(.51,1.,u);
   float border=line(v-.023,.021)+line(v-.974,.017);
   float vane=.21+.27*barbs+.33*shade;
   float cut=abs(u-.68-.18*abs(v-.5));
   vec3 velour=mix(vec3(.008,.006,.028),vec3(.075,.043,.153),clamp(vane,0.,1.));
   c=mix(velour,c,tip*tip*.65)+c*(.061*barbs+.12+line(cut,.017)*.38)*(.37+tip);
   c+=vec3(1.46,.68,.19)*(.23*shaft+.34*line(cut-.032,.004));
   c+=ice*border*(.021+.21*tip)+c*.23*fresnel;
   alpha*=1.-smoothstep(.31,.492,abs(v-.5))*smoothstep(.49,.93,-barbs)*.82;
 #elif KIND==10
   // Spherical volume with a hot limb, slowly advecting mares and a
   // forked fault. Its terminator is independent of the camera.
   vec3 q=normalize(radial);
   vec2 n0=flow(vec2(q.x+.22*q.z,q.y)*.58+vec2(-time*.039,.0),time*.19);
   vec2 n1=flow(q.xy*1.94+q.z*.11+vec2(.0,-time*.08),time*.34);
   float phase=q.x+.34*q.y-.12*q.z;
   float seam=phase+.087*(n0.x-.5)+.023*(n1.x-.5)+.018*sin(29.*q.y);
   float fault=line(seam,.008)+.49*line(seam+.11*q.y-.14*abs(q.y),.003);
   float penumbra=smoothstep(.37,.99,-q.x+.32*q.y+n0.x*.37);
   float rim=pow(max(fresnel,.0001),.79);
   vec3 ash=vec3(.004,.002,.016)+vec3(.081,.031,.083)*n0.x*n1.x;
   c=ash+c*(.31*penumbra*n0.x+rim*(.56+.92*n1.y)+fault*.97);
   c+=vec3(2.95,1.72,.68)*(smoothstep(.36,.87,rim)+.36*fault+.28*exp(-49.*abs(seam)));
   c+=ice*.51*rim*max(0.,q.y);
 #elif KIND==11
   c*=.46+.71*shade+2.2*line(v-.5,.077);
   c+=vec3(1.83,1.39,.74)*pow(1.-u,2.);
   alpha*=smoothstep(0.,.074,u)*(1.-smoothstep(.41,1.,u));
 #elif KIND==12
   vec2 dye=flow(vec2(u-time*.69,v*.36),time*.62);
   float t=v+.42*(dye.x-.55);
   c=mix(ink,c,smoothstep(.37,.92,t)*(.74+.55*dye.y));
   c+=ice*line(t-.842,.012)+vec3(1.28,.31,.14)*line(t-.39,.019);
   alpha*=smoothstep(.07,.33,t)*(1.-smoothstep(.88,1.,t))*smoothstep(.03,.36,sin(3.14159*u));
 #elif KIND==13
   vec2 dust=flow(vec2(1.67*u-time*.36,v*.43-time*.12),time*.43);
   float w=abs(v-.41+.24*(dust.x-.5));
   float stream=exp(-8.*w)+.44*line(w-.224,.012)*dust.y;
   c=c*(.48+.74*dust.y+1.3*stream)+vec3(1.6,.82,.56)*line(w,.031);
   alpha*=sin(3.14159*u)*smoothstep(.16,.58,dust.x)*min(1.,stream*2.28);
 #elif KIND==14
   vec2 liquid=flow(vec2(u*.7-time*.43,v*.29+.087*time),time*.66);
   float q=abs(v-.5+.28*(liquid.x-.5));
   float spark=line(q-.22,.017)*liquid.y;
   float vein=abs(v-.5+.12*(liquid.y-.5));
   c=mix(ink,c,.025+.43*liquid.x+.24*vein)+ice*(spark*.52+.18*fresnel)+vec3(1.68,.41,.27)*pow(1.-u,3.);
   c+=line(vein-.34,.019)*c*1.68;
   alpha*=smoothstep(.03,.31,liquid.x+1.-u)*(1.-smoothstep(.33,.51,q));
`
export function omens(pool, pipe, mobile, seeds) {
  const { feather, orb, lance, veil, halo, flame, haze } = pool
  function flash(x, y, z, age, yaw, r, color) {
    if (age < -0.105 || age > 0.57) return
    const spread = smooth(-0.028, 0.11, age)
    const fade = 1 - smooth(0.015, 0.43, age)
    const strength = inOut(age, -0.102, -0.054, 0.021, 0.31)
    pipe.focusImpact(x, y, z, age, Math.min(1.27, 0.54 + r * 0.14) * strength, false)
    for (const s of mirror) {
      const len = r * (0.14 + spread * 1.19) * strength
      lance(x, y, z, 0.049 * r, len, 0.02 * r, yaw, 0.05, s * PI * 0.5 + 0.27, milk, strength)
      lance(x, y, z, 0.014 * r, len * 0.83, 0.018 * r, yaw, 0, s * PI * 0.5 - 0.87, color, strength)
    }
    if (age < 0) return
    for (let j = 0; j < (mobile ? 17 : 30); j++) {
      const theta = j * 2.4,
        k = seeds[j + 39]
      const tilt = 0.45 + 0.93 * k,
        l = spread * (0.22 + seeds[j] * 0.58) * r
      lance(
        x + sin(theta) * l,
        y + age * (2.2 + 3 * k),
        z + cos(theta) * l,
        0.016 + 0.049 * k,
        (0.24 + seeds[78 + j] * 0.81) * r * fade,
        0.046,
        theta,
        tilt,
        0.12,
        j % 5 ? color : milk,
        fade * 0.87,
      )
    }
  }
  function wings(t, yaw, y, weight, fold, scale = 1) {
    if (weight <= 0) return
    const s = sin(yaw),
      c = cos(yaw)
    for (const sign of mirror) {
      for (let row = 0; row < 3; row++) {
        const n = [16, 12, 9][row]
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1)
          const extension = smooth(0.04, 0.86, weight - 0.17 * u + 0.09 * row)
          const shoulder = (0.32 + (1 - u) * (2.01 - 0.35 * row)) * sign * scale
          const rise = (0.09 + (1 - u) * 1.16 - 0.16 * row) * scale
          const depth = (-0.87 - 0.44 * u + 0.31 * row) * scale
          const angle = 0.56 + 1.78 * u - 0.083 * row + 0.095 * sin(4 * t - u * 2)
          const length = (5.89 - 1.48 * row - 2.28 * u + 0.39 * cos(i * 2.75)) * scale
          const size = 0.55 * scale * (1.15 - 0.21 * row)
          feather(
            c * shoulder + s * depth,
            y + rise,
            c * depth - s * shoulder,
            sign * size * extension,
            length * extension,
            size * 1.76,
            yaw - sign * 0.16,
            fold + 0.08 * cos(u * 5 + t * 4) - 0.31 * u,
            -sign * (angle + 0.53 * (1 - extension)),
            row === 0 ? garnet : row === 1 ? indigo : blood,
            weight,
          )
        }
      }
      const r = scale * (3.01 + 2.57 * weight)
      halo(
        0,
        y + 0.36,
        0,
        r,
        0.91,
        r,
        yaw + sign * 1.53 + t * 0.44,
        sign * 0.23,
        0.42 * sign,
        sign > 0 ? amber : garnet,
        weight * 0.91,
      )
    }
  }
  function fall(x, z, age, yaw, second) {
    const theta = yaw + (second ? -0.31 : 0.22)
    const k = inOut(age, -3.14, -1.89, -0.075, 0.16),
      plunge = smooth(-0.33, 0.043, age)
    const strain = smooth(-1.36, -0.72, age)
    const r = 2.56 * k * (1 + 0.046 * sin(6 * age)) * (1 - 0.55 * plunge)
    const height = 5.63 - 0.35 * strain - 4.71 * plunge
    const color = second ? garnet : amber
    if (k > 0.01) {
      orb(
        x,
        height,
        z,
        r,
        r * (1 + 0.43 * plunge),
        r,
        theta + min(-0.76, age) * 0.18,
        0.09,
        0.12,
        color,
        k,
      )
      for (let j = 0; j < 5; j++) {
        const b = j * 2.4,
          l = r * (1.09 + 0.069 * j)
        halo(
          x,
          height,
          z,
          l,
          l * 0.34,
          l,
          b + age * 0.47,
          -1.24 + 0.26 * cos(b),
          0.66 * sin(b),
          j === 2 ? moonlight : color,
          k,
        )
      }
      for (let j = 0; j < (mobile ? 24 : 44); j++) {
        const a = j * 2.4,
          h = sin(a),
          b = cos(a)
        const l = r * (1 + 0.071 * sin(7 * a + age))
        const pace = 0.96 + seeds[j + 91] * 2.88
        const u =
          (1 - smooth(-0.77, -0.51, age)) * (0.61 + 0.39 * sin(age * pace + 3 * j)) + 0.64 * strain
        const w = 0.05 + 0.21 * seeds[j]
        flame(
          x + cos(theta) * h * l,
          height + b * l,
          z - sin(theta) * h * l,
          w,
          (0.28 + seeds[j + 28] * 1.81) * u,
          w,
          theta,
          0.21,
          -a,
          j % 6 ? color : moonlight,
          0.79 * k,
        )
      }
      haze(x, height - r * 1.29, z, r * 1.43, r * 2.72, r * 1.43, theta + age, 0, 0, blood, k * 0.67)
    }
    flash(x, 0.84, z, age, theta, 5.42, color)
    const release = inOut(age, -0.049, 0.024, 0.22, 1.19)
    if (release > 0) {
      const burst = smooth(-0.04, 0.21, age)
      for (let i = 0; i < (mobile ? 16 : 26); i++) {
        const b = i * 2.4,
          l = (0.63 + seeds[i + 77] * 2.41) * burst
        const lift = burst * (1 - smooth(0.15, 0.99, age))
        const s = 0.34 + 0.41 * seeds[i]
        flame(
          x + l * sin(b),
          0.066,
          z + l * cos(b),
          s,
          (2 + seeds[i + 19] * 6.11) * lift + 0.04,
          s * 0.78,
          b,
          0.21 + seeds[i] * 0.86,
          0.21 * sin(i),
          i % 4 ? color : moonlight,
          0.89 * release,
        )
      }
      for (let i = 0; i < 4; i++) {
        const l = (1.93 + i * 0.58) * burst + max(age, 0) * 3.38
        halo(
          x,
          0.37 + i * 0.54 * release,
          z,
          l,
          1.41,
          l,
          i * 1.9 + age * 4,
          0.21,
          0.27 * cos(i),
          i % 2 ? garnet : milk,
          release,
        )
      }
    }
  }
  function seam(x, z, yaw, length, d, scale = 1) {
    const strength = inOut(d, -0.36, -0.11, 0.06, 0.58)
    const p = smooth(-0.32, 0.03, d)
    if (strength <= 0) return
    for (const s of mirror) {
      for (let i = 0; i < 3; i++) {
        const u = s * (0.14 + i * 0.36) * scale
        veil(
          x + cos(yaw) * u,
          0.34 + 0.51 * i,
          z - sin(yaw) * u,
          scale * (0.92 + i * 0.27),
          scale * (1.67 - 0.09 * i),
          length * p,
          yaw,
          -0.019,
          s * (0.31 + i * 0.43),
          i === 2 ? moonlight : i ? blood : garnet,
          strength,
        )
      }
      for (let i = 0; i < 13; i++) {
        const u = s * 0.58 * scale,
          v = (length * i) / 13
        const fade = inOut(d - (0.194 * i) / 13, -0.24, -0.14, 0.0, 0.42)
        flame(
          x + cos(yaw) * u + sin(yaw) * v,
          0.03,
          z - sin(yaw) * u + cos(yaw) * v,
          0.17 * scale,
          scale * fade * (1.21 + seeds[i] * 2.15),
          0.49,
          yaw,
          -0.81,
          -s * 0.44,
          i % 4 ? blood : moonlight,
          fade,
        )
      }
    }
  }
  return { wings, fall, seam, flash }
}
