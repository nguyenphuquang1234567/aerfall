import { Vector3 } from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
const { sin, cos, abs, PI, atan2, min, max } = Math
const rose = 0xf51b54,
  silver = 0x4bf5e6,
  ivory = 0xffda99
const braid = 6
// Lathed spindle with fluted ferrules on either side of a narrow waist.
export function bobbin() {
  return surface(80, 48, (u, v) => {
    const a = TAU * v,
      h = abs(2 * u - 1)
    const swell = smooth(0.21, 0.53, h) * (1 - smooth(0.53, 0.74, h))
    const groove = 0.095 * cos(8 * a + 3 * h)
    const radius =
      (0.233 + 0.283 * swell + 0.045 * cos(36 * h) * swell) * (1 - smooth(0.57, 1, h)) * (1 + groove)
    return [radius * cos(a), 1.68 * (2 * u - 1), radius * sin(a)]
  })
}
// Swept, ridged vanes open like a shuttle's split eye.
export function shuttle() {
  return surface(38, 12, (u, v) => {
    const a = TAU * v,
      k = sin(PI * u),
      s = u * 2 - 1
    const x = 0.31 + 0.68 * k + 0.15 * cos(2 * PI * s)
    return [x + 0.105 * k * cos(a), s * 1.47, 0.41 * sin(TAU * u) + 0.205 * k * sin(a)]
  })
}
export const silk = `
#ifdef BOBBIN
 float h=abs(local.y)/1.68;
 float flute=.5+.5*cos(50.26548*st.y+3.*h);
 float thread=.5+.5*sin(st.x*151.+st.y*6.283185);
 float trim=filament(h-.51,.032)+filament(h-.663,.014)+.65*filament(h-.284,.025);
 vec3 spool=vec3(.021,.002,.039)+col*(.08+.26*thread+.21*edge);
 c=mix(spool,vec3(.036,.009,.045)+gold*(.035+.128*flute+.135*glint),smoothstep(.25,.31,h));
 c+=gold*(.54*trim+.13*edge*edge)+col*smoothstep(.75,1.,h);
 float covered=1.-smoothstep(s.z-.035,s.z+.015,st.x);
 c+=vec3(.072,.89,.76)*covered*(.28+.51*thread)*(.29+.71*flute);
#endif
#ifdef SHUTTLE
 float q=abs(sin(st.y*6.283185));
 float side=.5+.5*cos(st.y*18.84956);
 vec2 flow=ink(vec2(st.x*.55-.25*time,st.y*.2),time*.51);
 vec2 uv=gl_FragCoord.xy/size;
 vec3 scene=texture2D(sceneColor,clamp(uv+.018*(mat3(viewMatrix)*N).xy*(1.-quiet),.001,.999)).rgb;
 c=vec3(.012,.004,.046)+.12*scene+side*col*(.21+.74*flow.r);
 c+=gold*(.54*filament(q-.23,.05)+.073*glint);
 c+=col*(edge*edge+.57*pow(max(.0001,q),11.))*s.y;
#endif
`
export function weaving(draw, boss, pipe, chips, seed) {
  const hand = new Vector3()
  const { stroke, spool, vane, shard } = draw
  return (a, f, quiet) => {
    const p = a.spindle,
      x = p.x,
      z = p.z,
      t = a.t,
      d = t - a.beats[0]
    const k = smooth(0, 0.41, t),
      fall = 1 - smooth(0.06, 0.57, d)
    const pinch = smooth(-0.22, -0.105, d) * (1 - smooth(-0.059, 0.025, d))
    const punch = smooth(-0.018, 0.052, d) * (1 - smooth(0.109, 0.49, d))
    const yank = smooth(-0.16, 0.02, d)
    const counter = p.reversed ? smooth(0, 0.21, t - p.reversed) : 0
    const hue = p.reversed ? silver : rose
    const heroX = a.fired && !p.reversed ? p.lastX : f.x,
      heroZ = a.fired && !p.reversed ? p.lastZ : f.z
    const victimX = p.reversed ? a.x : heroX,
      victimZ = p.reversed ? a.z : heroZ
    const y = 1.76 + 0.12 * sin(4 * t) + 0.19 * pinch
    const spin = 0.51 * t + p.angle * 1.37
    const tear = smooth(-0.023, 0.52, d)
    const lift = k * fall
    const charge = (1 - 0.64 * pinch) * lift
    const rotation = quiet ? 0.57 : 1
    spool(x, y, z, 0, spin, 0, lift * (1 - 0.41 * pinch), lift, lift, hue, charge, 1, p.progress)
    // Each finial springs away independently as the spindle breaks.
    for (let j = 0; j < 4; j++) {
      const theta = spin + (j * PI) / 2
      const gap = 0.24 * (1 - k) + 2.59 * tear * (0.61 + 0.48 * seed(j))
      const s = sin(theta),
        c = cos(theta)
      const r = k * (0.79 + 0.13 * cos(t * 3 + j * PI) - 0.48 * pinch)
      vane(
        x + c * gap,
        y + tear * (j % 2 ? 1 : -1),
        z - s * gap,
        tear * (j - 2),
        theta,
        tear * 3.6,
        r,
        lift,
        r,
        hue,
        charge,
        0.71 + punch,
      )
      shard(
        x + c * 0.52,
        y + 1.43 * k,
        z - s * 0.52,
        0,
        theta,
        0.17,
        r * 0.64,
        lift * 0.31,
        r * 0.63,
        ivory,
        charge,
        0.73,
      )
    }
    boss.bones.RightHand.getWorldPosition(hand)
    const hx = hand.x + f.ox,
      hz = hand.z + f.oz
    const alive = 1 - smooth(0.016, 0.24, d)
    // Threads follow the actual palm and Liora's current court position.
    const feed = k * alive,
      tension = (1 - yank) * 0.68
    const loose = feed * (1 - counter)
    stroke(
      braid,
      hue,
      0.91,
      feed,
      0.067 + 0.08 * counter,
      1,
      hx,
      hand.y,
      hz,
      hx + (x - hx) * 0.25,
      hand.y + 0.59 * tension,
      hz + (z - hz) * 0.36,
      x + (hx - x) * 0.4,
      y + tension,
      z + (hz - z) * 0.26,
      x,
      y + 0.31,
      z,
    )
    stroke(
      braid,
      rose,
      1.21,
      loose,
      0.112 + 0.059 * yank,
      0,
      heroX,
      1,
      heroZ,
      heroX + (x - heroX) * 0.32,
      1.22 - tension,
      heroZ + (z - heroZ) * 0.32,
      x + (heroX - x) * 0.36,
      y - tension,
      z + (heroZ - z) * 0.36,
      x,
      y - 0.14,
      z,
    )
    // The actual winding climbs the crystal waist as the player moves.
    for (let j = 0; j < 9; j++) {
      const q = min(1, max(0, 9 * p.progress - j))
      if (!q) break
      const h = spin + ((p.angle > 0 ? 1 : -1) * j * TAU) / 3
      const turn = ((p.angle > 0 ? 1 : -1) * q * TAU) / 3
      const r = 0.37 * lift
      const by = y - 0.56 + 0.128 * j
      stroke(
        braid,
        silver,
        1.1,
        charge,
        0.084,
        j,
        x + r * sin(h),
        by,
        z + r * cos(h),
        x + 1.42 * r * sin(h + turn * 0.26),
        by + 0.04,
        z + 1.42 * r * cos(h + turn * 0.26),
        x + 1.42 * r * sin(h + turn * 0.74),
        by + 0.09,
        z + 1.42 * r * cos(h + turn * 0.74),
        x + r * sin(h + turn),
        by + 0.128 * q,
        z + r * cos(h + turn),
      )
    }
    // Two short flights of raised chevrons indicate legal winding directions.
    // Once there's momentum, show only the direction that adds to it.
    const theta = atan2(heroX - x, heroZ - z)
    if (!p.reversed && d < 0)
      for (let sign = -1; sign <= 1; sign += 2) {
        if (p.progress > 0.075 && sign * p.angle < 0) continue
        for (let i = 0; i < 3; i++) {
          const h = theta + sign * (0.53 + i * 0.37)
          const cx = x + 1.96 * sin(h),
            cz = z + 1.96 * cos(h)
          const fwd = sign * 0.31,
            alpha = k * (0.7 + 0.26 * sin(7 * t * rotation - 1.72 * i))
          for (let v = -1; v <= 1; v += 2) {
            const ax = cx + v * 0.33 * sin(h),
              az = cz + v * 0.33 * cos(h)
            stroke(
              0,
              ivory,
              1.7,
              alpha,
              0.092,
              i,
              ax - fwd * cos(h),
              0.09,
              az + fwd * sin(h),
              ax,
              0.12,
              az,
              cx,
              0.12,
              cz,
              cx + fwd * cos(h),
              0.09,
              cz - fwd * sin(h),
              sin(h),
              0,
              cos(h),
            )
          }
        }
      }
    if (abs(d) > 0.95) return
    // The thread doubles back along the connected end. A compressed knot
    // opens into a spray of pleated ribbon at the same point as the hit.
    for (let i = 0; i < 7; i++) {
      const h = i * 2.399 + spin * 0.32
      const r = (0.33 + 1.85 * punch + 0.64 * tear) * (0.72 + 0.57 * seed(i))
      const dx = r * sin(h),
        dz = r * cos(h)
      const hot = (1 - smooth(0.17, 0.72, d)) * smooth(-0.13, 0.02, d)
      const height = 1.24 + (0.69 + seed(i) * 1.86) * punch
      stroke(
        1,
        i % 3 ? hue : ivory,
        1.46,
        hot,
        0.46 * hot,
        i,
        victimX,
        0.19,
        victimZ,
        victimX + dx * 0.39,
        0.69,
        victimZ + dz * 0.4,
        victimX + dx + dz * 0.7,
        height,
        victimZ + dz - dx * 0.7,
        victimX + dx,
        height * (1.08 + 0.24 * sin(i)),
        victimZ + dz,
        cos(h),
        0,
        -sin(h),
        1.29,
      )
    }
    stroke(
      0,
      hue,
      2.3,
      punch,
      0.49 * punch,
      1,
      x,
      y,
      z,
      x,
      y + 0.41,
      z,
      victimX,
      1.14,
      victimZ,
      victimX,
      0.42,
      victimZ,
    )
    chips(victimX, 0.91, victimZ, d, 2.62, 3.11, 29, hue)
    chips(x, y, z, d, 1.79, 2.07, 18, ivory)
    if (abs(d) < 0.29) pipe.focusImpact(victimX - f.ox, 0.98, victimZ - f.oz, d, 0.71, false)
  }
}
