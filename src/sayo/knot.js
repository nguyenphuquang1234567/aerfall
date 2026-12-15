import { smooth } from '../combat'
import { TAU } from '../mesh'
import { rim } from '../rift/duel'
import { knotRadius, knotWidth } from '../rift/hard/score'

const { PI, sin, cos, hypot, atan2, sqrt, min } = Math
const red = [1.74, 0.017, 0.055],
  pearl = [2.3, 1.55, 1.1],
  soot = [0.09, 0.04, 0.15]
const span = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))

// A tied sash runs along local Z. The two other surfaces use the same
// triangular coordinates, one for the relief and one for the cutting edge.
export function knotForms(batch, mobile) {
  const sheet = (u, v) => [u, v, 0]
  return {
    sash: batch(15, 'Crimson brocade', sheet, mobile ? 48 : 82, 6, 12),
    stain: batch(16, 'Knot imprint', sheet, mobile ? 48 : 96, mobile ? 12 : 24, 6),
    shear: batch(17, 'Flight cuts', sheet, mobile ? 34 : 60, 8, 18),
  }
}
export const knotVertex = `
 #if KIND==15
   float u=uv.x,h=uv.y*2.-1.,slack=paint.x;
   float bow=sin(u*3.14159265);
   float phase=paint.y+8.*u-time*5.;
   float twist=.78+1.6*slack*cos(phase)+paint.y*.22;
   vec2 side=vec2(cos(twist),sin(twist));
   float width=(.13+.87*bow)*(.52+.48*slack);
   vec2 fold=side*h*width+vec2(-side.y,side.x)*(.14*h*h*width);
   p=vec3(fold+bow*slack*vec2(1.35*sin(phase),.82*cos(phase*1.45)+1.2),u);
   radial=(instanceMatrix*vec4(p,1.)).xyz;
 #elif KIND==16
   float r=mix(paint.x,paint.y,uv.y);
   float rise=sin(uv.y*3.14159265)*sin(uv.x*3.14159265);
   float ridge=pow(.5+.5*sin(uv.x*37.+uv.y*6.+paint.z*12.),3.);
   p=vec3((uv.x*2.-1.)*1.73205080757*r,rise*(.18+.82*ridge),-r);
   radial=(instanceMatrix*vec4(p,1.)).xyz;
 #elif KIND==17
   // Sweep three hooked calligraphic strokes per side. The centre stays open
   // throughout the second beat, even at the trailing edge of a stroke.
   float u=uv.x,v=uv.y, arch=sin(3.14159265*u);
   float w=paint.z;
   float along=mix(-1.,1.,u);
   float curve=sin(u*3.4+w*2.7)*.24+.15*cos(5.*u+w);
   float t=.5+.49*sin(1.44*w+curve*3.+(v-.5)*arch*.95-1.15);
   float r=mix(paint.x,paint.y,t);
   p=vec3(along*1.73205080757*r,arch*(.21+v*v+.27*sin(u*5.+w*2.)), -r);
   radial=(instanceMatrix*vec4(p,1.)).xyz;
 #endif
`
export const knotPigment = `
 #elif KIND>=15 && KIND<=17
   float rimDistance=${rim}-length(radial.xz+stageOffset);
   alpha*=smoothstep(-.015,.09,rimDistance);
   vec3 silkRed=vec3(1.34,.009,.045), gold=vec3(2.24,.79,.19), rice=vec3(3.4,2.55,1.96);
   #if KIND==15
    float tension=pigment.z;
    float width=abs(v-.5)*2.;
    vec2 dye=flow(vec2(u*.94-time*.53,v*.21),time*.47);
    float stitch=abs(fract(14.*u-time*.77)-.5);
    float goldLeaf=line(width*.63+stitch-.52,.022)*smoothstep(.12,.45,stitch);
    float spine=line(width-.8,.026)+.48*line(width-.62,.012);
    float gloss=pow(dye.x,3.)+pow(fresnel,2.);
    c=mix(ink,silkRed,(.14+.68*dye.x+.16*dye.y)*shade);
    c+=gold*(.41*goldLeaf+.64*spine)*(.35+gloss)+rice*(.095+.43*tension)*line(width-.96,.041);
    c+=silkRed*(.43*gloss+tension)+rice*(.32+tension)*pow(max(0.,cos(6.283*(u-time*1.56))),28.)*(.22+.65*width);
    alpha*=smoothstep(-.01,.14,sin(u*3.14159));
   #elif KIND==16
    float age=pigment.z;
    float dist=pigment.x>1.?v:1.-v;
    float flash=1.-smoothstep(.008,.19,age);
    vec2 dye=flow(vec2(2.7*u+.33*v,.66*dist-age*1.4),time*.51);
    float grain=dye.x+.28*dye.y;
    float crest=dist+.28*(grain-.6)-age*2.8;
    float quill=fract(9.*u+v*.86+.15*sin(v*5.)+.12*grain);
    float strand=line(quill-.57,.03);
    float hem=line(v-.99,.01)+step(1.,pigment.x)*line(v,.009);
    c=mix(ink,silkRed,(.045+.33*smoothstep(.44,.89,grain))*(.4+.61*flash));
    c+=silkRed*(strand*.36+.62*hem)+gold*.31*line(crest,.045);
    float fracture=smoothstep(.22,.73,dye.y);
    c+=rice*(.58*line(crest,.015)*fracture+hem*.31+flash*(.04+strand*.18)*grain);
    alpha*=1.-smoothstep(.16,.72,age*1.83+.32-grain);
   #else
    vec2 dye=flow(vec2(1.21*u-time*.71,.33*v),time*.33);
    float edge=v+.34*(dye.x-.5)*(1.-v);
    float stria=.5+.5*sin(51.*v+6.*dye.x+19.*u-17.*time);
    c=mix(ink,silkRed,smoothstep(.33,.89,edge)*(.51+.33*stria+.52*dye.y));
    c+=gold*line(edge-.78,.018)*dye.y+rice*line(edge-.95,.026)*(.32+.61*dye.y);
    c+=silkRed*.39*line(edge-.46,.021);
    alpha*=smoothstep(.05,.27,sin(3.14159*u))*smoothstep(.01,.51,edge+.12*stria);
   #endif
`

// The three wedges share their tips exactly. Keep the anchor in arena space
// as the player moves and the boss recentres the render origin.
export function scarletKnot(pool, seeds, mobile, pulse) {
  const { sash, stain, shear, feather, plume, bird, lance } = pool
  const dye = [0, 0, 0]
  function paint(x, y, z) {
    dye[0] = x
    dye[1] = y
    dye[2] = z
    return dye
  }
  function tie(x, y, z, dx, dy, dz, width, slack, phase, heat, opacity) {
    sash(
      x,
      y,
      z,
      width,
      width,
      hypot(dx, dy, dz),
      atan2(dx, dz),
      -atan2(dy, hypot(dx, dz)),
      0,
      paint(slack, phase, heat),
      opacity,
    )
  }
  return (f, boss, reduced) => {
    const a = f.cast
    for (let i = 0; i < 2; i++) {
      const mark = a.marks[i],
        age = a.t - mark.at
      if (a.t < (a.beats[i - 1] || 0) || age > 0.87) continue
      const x = mark.x - f.ox,
        z = mark.z - f.oz
      const hand = i ? boss.right : boss.left
      const lo = i ? knotRadius : 0,
        hi = i ? knotRadius + knotWidth : knotRadius
      const cinch = smooth(-0.39, -0.063, age)
      const heat = span(age, -0.25, -0.065, -0.014, 0.096)
      const snap = smooth(-0.088, 0.012, age)
      const opened = smooth(-0.055, 0.14, age)

      const hit = span(age, -0.057, -0.002, 0.082, 0.41)
      const print = span(age, -0.041, -0.003, 0.091, 0.51)
      const arrive = smooth(-1.18, -0.67, age)
      const slack = (1 - 0.93 * cinch) * (reduced ? 0.49 : 1)
      // Open the second loop out from the first instead of dragging it
      // across the untouched centre on impact.
      const r = i ? lo + knotWidth * arrive : hi
      const height = (0.54 + 0.53 * slack + 0.33 * cinch) * (1 - 0.93 * snap)

      for (let j = 0; j < 3; j++) {
        const yaw = mark.yaw + (TAU * j) / 3,
          sx = sin(yaw),
          cz = cos(yaw)
        const half = sqrt(3) * r,
          dx = half * cz,
          dz = -half * sx
        const bx = x - r * sx,
          bz = z - r * cz
        const tx = bx - dx,
          tz = bz - dz
        // The far end of this edge is the start of the preceding edge.
        const y0 = height + (0.24 + 0.19 * sin((j * TAU) / 3 + age * 6)) * (1 - snap),
          y1 = height + (0.24 + 0.19 * sin(((j + 2) * TAU) / 3 + age * 6)) * (1 - snap)
        const alive = smooth(-0.92, -0.62, age) * (1 - smooth(-0.09, 0.025, age))
        if (alive > 0) {
          tie(tx, y0, tz, 2 * dx, y1 - y0, 2 * dz, i ? 0.53 : 0.36, slack, j * 2.26, heat, alive)
          tie(
            bx + dx,
            y1,
            bz + dz,
            -2 * dx,
            y0 - y1,
            -2 * dz,
            0.14,
            slack * 1.44,
            j * 2.26 + 2.5,
            heat,
            0.86 * alive,
          )
        }
        const fly = smooth(-1.25 + j * 0.047, -0.77 + j * 0.047, age)
        const bind = span(age, -1.21, -0.94, -0.73, -0.49)
        const px = hand.x + (tx - hand.x) * fly,
          pz = hand.z + (tz - hand.z) * fly
        const py = hand.y + (y0 - hand.y) * fly + 1.19 * sin(PI * fly)
        if (bind > 0)
          tie(hand.x, hand.y, hand.z, px - hand.x, py - hand.y, pz - hand.z, 0.124, 1, j, 0.21, bind)
        // One bird carries each end. At the tug, it dives along the fold,
        // then sheds the black and scarlet coverts.
        const dive = smooth(-0.216, 0.017, age)
        const u = i ? 0.39 * dive : 0
        const shrink = i ? 1 : 1 - 0.84 * dive
        const ax = x + (px - x + 2 * dx * u) * shrink,
          az = z + (pz - z + 2 * dz * u) * shrink
        const ay = py + 0.13 + 0.42 * sin(PI * dive)
        // Loose tails pull off the anchor and travel with the bird.
        if (dive > 0)
          tie(
            tx,
            y0,
            tz,
            ax - tx,
            ay - y0,
            az - tz,
            0.27,
            1 - dive,
            j,
            heat,
            smooth(0, 0.38, dive) * (1 - smooth(-0.018, 0.118, age)),
          )
        const edge = 1 - smooth(rim - 1.06, rim + 0.15, hypot(ax + f.ox, az + f.oz))
        const flight = span(age, -1.23, -0.85, -0.06, 0.054) * edge
        if (flight > 0) {
          const scale = (0.31 + 0.58 * fly + 0.21 * cinch) * (1 - 0.48 * dive)
          bird(
            ax,
            ay,
            az,
            scale,
            scale,
            scale,
            yaw + (i ? PI / 2 : PI / 3) + 0.28 * sin(5 * age),
            0.39 * dive,
            0.28 * cos(8 * age + j),
            red,
            flight,
          )
          for (let k = 0; k < 5; k++) {
            const flap = 0.84 + 0.22 * cos(age * 7 + k)
            feather(
              ax,
              ay - 0.086,
              az,
              0.128,
              flap * scale,
              0.54,
              yaw + PI / 3,
              -1.13 + 0.11 * k,
              (k - 2) * 0.41,
              k % 2 ? red : soot,
              flight,
            )
          }
        }
        if (print > 0)
          stain(x, 0.047, z, 1, 0.24 + 0.32 * hit, 1, yaw, 0, 0, paint(lo, hi, age), print * 0.96)
        if (hit > 0) {
          for (let k = 0; k < 3; k++) {
            const sweep = i ? k - 1.15 + opened * 1.44 : k + 0.92 - opened * 1.78
            shear(
              x,
              0.09,
              z,
              1,
              (i ? 1.72 : 1.32) * (1.26 - 0.27 * k) * (0.34 + 0.66 * opened),
              1,
              yaw,
              0,
              0,
              paint(lo, hi, sweep),
              hit,
            )
          }
        }
        if (age < -0.061) continue
        const centre = (lo + hi) * 0.5
        if (!i && j === 0) pulse(x, 0.63, z, age, 0.78)
        if (i) pulse(x - sx * centre, 0.4, z - cz * centre, age, 0.53)
        // Cut paper silhouettes open into asymmetric wing fans. Keep the
        // roots on the struck side even as the tips peel away in the wind.
        for (let k = 0; k < (i ? 13 : 7); k++) {
          const q = k / (i ? 12 : 6),
            root = i ? lo + 0.55 + 0.34 * sin(q * 4) : 0.29
          const offset = (q * 2 - 1) * root * 1.46
          const life = span(age, -0.068, -0.007, 0.068 + 0.09 * q, 0.28 + 0.24 * q)
          const x0 = x - sx * root + cz * offset,
            z0 = z - cz * root - sx * offset
          if (life <= 0 || hypot(x0 + f.ox, z0 + f.oz) > rim) continue
          const size = (i ? 3.61 : 2.47) * (0.47 + 0.53 * sin(q * PI)) * (0.76 + 0.32 * seeds[k + j * 23])
          const pitch = -0.28 - opened * 0.81 - 0.23 * q
          const s = (0.46 + 0.54 * opened) * size
          feather(
            x0,
            0.09,
            z0,
            0.21 + 0.33 * life,
            s,
            0.82,
            yaw,
            pitch,
            0.91 - q * 1.16,
            k % 4 ? soot : red,
            life * 0.93,
          )
          if (k % 3 === 0)
            lance(x0, 0.14, z0, 0.06, s * 1.25, 0.066, yaw, pitch + 0.06, 0.93 - q * 1.14, pearl, hit)
        }
        if (age < 0) continue
        for (let k = 0; k < 26; k += mobile || reduced ? 2 : 1) {
          const n = j * 26 + k,
            q = seeds[n],
            v = seeds[n + 87]
          const t = min(1, age / (0.37 + 0.46 * v))
          const out = 1 - (1 - t) ** 3
          const distance = i ? lo + (0.12 + 0.81 * out * v) * knotWidth : hi * (0.16 + 0.81 * out)
          const offset = (2 * q - 1) * distance * 1.66
          const fx = x - sx * distance + cz * offset,
            fz = z - cz * distance - sx * offset
          if (t >= 1 || hypot(fx + f.ox, fz + f.oz) > rim) continue
          const h = 0.13 + 4 * t * (1 - t) * (0.45 + 2.86 * seeds[n + 213])
          const size = 0.28 + 0.58 * seeds[n + 305]
          const opacity = 1 - smooth(0.21, 0.97, t)
          if (k % 3 === 0)
            plume(
              fx,
              h,
              fz,
              size,
              size,
              size,
              yaw + q * 6,
              t * 7 + q,
              v * 8 + t * 6,
              k % 2 ? soot : red,
              opacity,
            )
          else
            lance(
              fx,
              h,
              fz,
              0.02,
              size * (1 - t),
              0.034,
              yaw,
              -0.58 - t * 1.8,
              1 - 2 * q,
              k % 4 ? red : pearl,
              opacity,
            )
        }
      }
    }
  }
}
