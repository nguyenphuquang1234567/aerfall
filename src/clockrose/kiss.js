import { surface, TAU } from '../mesh'
import { smooth, clamp } from '../combat'
import { lungeRadius, lungeProgress } from './garden'
import { rim } from '../rift/duel'
const { PI, sin, cos, max, min, sqrt, hypot } = Math

// Two open-work lobes form the wind-up bow. The gilded cross section
// follows the tangent all the way around the cutout.
function bow(u, v) {
  const a = TAU * u,
    b = TAU * v
  const x = 0.97 - 0.91 * cos(a),
    y = 0.65 * sin(a) * (1 - 0.41 * cos(a))
  const dx = 0.91 * sin(a),
    dy = 0.65 * (cos(a) - 0.41 * cos(2 * a))
  const r = (0.094 + 0.034 * cos(3 * a) + 0.018 * cos(13 * a)) * (1 + 0.09 * cos(4 * b))
  const width = (r * cos(b)) / hypot(dx, dy)
  return [x + width * dy, y - width * dx, 0.15 * sin(2 * a) + r * sin(b)]
}
function feather(u, v) {
  const s = 2 * v - 1,
    curl = sin(PI * u)
  const w = max(0, curl) ** 0.66 * (0.24 + 0.31 * u)
  return [s * w, u, 0.31 * curl + 0.12 * w * s * s - 0.09 * u * u]
}
// Radius is fixed in world units, including the two semicircular ends.
// Rows 0..32 and 33..65 are the caps. The two middle rows span the lane.
function imprint(u, v, i) {
  const tip = i > 32,
    a = (PI * (tip ? i - 33 : i - 32)) / 64
  return [lungeRadius * (v * 2 - 1) * cos(a), tip ? 1 : 0, lungeRadius * sin(a)]
}

export const kissWarp = `
 #if KIND==20
   p=vec3(p.x,.041,p.z+paint.x*p.y);
   st=p.xz;
 #elif KIND==22
   // The long thread tightens into a spring before it snaps forward.
   float s=uv.x, v=2.*uv.y-1.;
   float age=paint.y;
   float unwind=smoothstep(-.29,.0,age);
   float phase=paint.z+6.2831853*s*(.81+.16*unwind)-age*10.;
   float loose=smoothstep(.015,.49,age);
   float w=sin(3.14159*s);
   float radial=mix(1.03+.13*w,(1.06+.19*loose)*(.54+.46*w),unwind)+.11*v;
   float h=1.05+.22*sin(7.*s-3.*age)-.62*loose;
   float ringY=h+(.59+.26*w)*sin(phase)+.17*v*cos(phase);
   float wind=1.-unwind;
   p=vec3(radial*cos(phase),ringY+.42*wind,paint.x*s-1.14*wind);
 #elif KIND==23
   // The two ends of the sash trace a heart, from its point to the cleft.
   float age=paint.x;
   float advance=smoothstep(-.166,.049,age);
   float fall=smoothstep(.13,.69,age);
   float s=uv.x*(.025+.975*advance);
   float v=uv.y*2.-1.;
   float t=s*3.14159265;
   float x=pow(max(.0,sin(t)),3.);
   float y=(-13.*cos(t)-5.*cos(2.*t)+2.*cos(3.*t)-cos(4.*t)+17.)/29.;
   // The stitched edge stays visible through the twist.
   vec2 tangent=normalize(vec2(4.6*sin(t)*sin(t)*cos(t),1.3*sin(t)+sin(2.*t)-.6*sin(3.*t)+.4*sin(4.*t)) + vec2(0.,.0001));
   vec2 normal=vec2(tangent.y,-tangent.x);
   float twist=3.*t-age*5.;
   float w=(.135+.11*sin(t)+.048*cos(5.*t+age*6.))*smoothstep(.0,.19,t);
   float hem=v*w;
   p.x=x*(1.53+.22*fall)+hem*normal.x;
   p.y=y*(3.01+.12*sin(8.*age))+hem*normal.y+fall*(.72*s-.1);
   p.z=.23*sin(3.*t)+.1*cos(twist)+hem*.91*sin(twist)+.033*sin(13.*uv.y+8.*t)+.51*fall;
 #elif KIND==24
   p.x+=.12*uv.x*uv.x*sin(9.*time+paint.y*2.);
 #endif`

export const kissInk = `
 #elif KIND>=20 && KIND<=24
   vec3 ruby=vec3(.72,.004,.126), cherry=vec3(1.36,.061,.22);
   vec3 brass=vec3(1.74,.77,.135), pearl=vec3(2.31,1.72,.89);
   vec3 midnight=vec3(.035,.004,.045);
   float glint=pow(max(.001,abs(dot(N,normalize(vec3(.41,.73,.59))))),12.);
   #if KIND==20
     float along=v;
     float crosswise=u/${lungeRadius};
     float cap=along-clamp(along,0.,color.x);
     float radius=length(vec2(u,cap))/${lungeRadius};
     float track=line(radius-.927,.015)+.37*line(radius-.81,.009);
     float lattice=abs(fract(along*.78)-.5)+abs(crosswise)*.93;
     float stitch=line(lattice-.66,.013)+.4*line(lattice-.59,.008);
     float jet=1.-smoothstep(.025,.45,abs(crosswise));
     col=mix(midnight,ruby,.18+.36*f.x+.33*jet);
     col+=brass*(.62*track+.4*stitch+.25*jet)+pearl*.72*line(crosswise,.022);
     // Clock divisions count down along both sides of the warning.
     float tick=abs(fract((along/color.x)*24.+.5)-.5);
     float dial=line(tick,.048)*line(abs(crosswise)-.71,.076)*step(.0,along)*step(along,color.x);
     float pulse=exp(-pow(abs(along-color.x*color.z*color.z)*1.54,2.));
     float pre=1.-smoothstep(.55,1.,color.y);
     col=mix(col,brass+pearl*pulse,pre);
     alpha*=mix(.91,.72*dial+.34*track+.12*stitch,pre);
   #elif KIND==21
     float stripe=abs(fract(3.*v)-.5);
     float stamp=abs(fract(18.*u)-.5)+stripe;
     col=mix(vec3(.19,.038,.014),brass,.19+.6*light);
     col=mix(col,vec3(.012,.067,.096),.86*line(stripe,.24));
     col+=pearl*(.49*line(stamp-.27,.034)+.53*glint+.28*line(stripe-.33,.021));
     col+=vec3(.17,1.01,.92)*.81*line(stamp,.127);
   #elif KIND==22
     float hemDist=abs(v-.5);
     float streak=sin(11.*v+4.*f.y+u*6.-color.y*12.);
     col=mix(midnight,ruby,.39+.32*f.x+.24*streak);
     col+=cherry*(.24*glint+.21*streak)+brass*line(hemDist-.394,.023);
     col+=pearl*(.27*line(hemDist-.17,.009)+.12*fresnel);
     alpha*=smoothstep(.0,.11,u)*(1.-smoothstep(.82,1.,u));
   #elif KIND==23
     float age=color.r;
     float hemDist=abs(v-.5);
     float silk=.5+.5*sin(13.*v+2.14*f.x+u*12.-age*8.);
     float band=line(hemDist-.453,.024)+.57*line(hemDist-.36,.01);
     vec2 cell=vec2(fract(12.*u-.6*age)-.5,v-.5);
     float petals=length(cell)-.19-.071*cos(5.*atan(cell.y,cell.x+.00001));
     float rose=line(petals,.013)+line(length(cell)-.045,.012);
     col=mix(midnight,ruby,.23+.63*silk+.14*f.x);
     col+=cherry*(.34*glint+.28*silk*silk+.084*f.y);
     col=mix(col,brass*(.8+.37*glint),clamp(band+.72*rose,0.,1.));
     col+=vec3(1.35,.16,.44)*line(hemDist,.066)+pearl*(.16*fresnel+.48*line(u-fract(.94+age*2.9),.017));
     float dissolve=smoothstep(.22,.64,age+.11*(1.-u));
     alpha*=smoothstep(dissolve-.18,dissolve+.04,.73*f.x+.27*f.y);
   #else
     float ridge=abs(v-.5);
     float barbs=fract(17.*u-6.*ridge+.23*f.x);
     float vane=line(ridge,.016)+line(ridge-.45,.011);
     float tip=smoothstep(.39,.98,u+.06*f.y);
     col=mix(vec3(.012,.006,.064),vec3(.36,.017,.17),.051+.22*f.x+.17*light);
     col=mix(col,vec3(.08,.66,.72)*(.41+.62*light),tip);
     col+=brass*(.54*vane+.05*line(barbs-.5,.057)+.34*line(u-.83+.24*ridge,.012));
     col+=pearl*(.29*glint+.07*fresnel);
     alpha*=1.-smoothstep(.54,.95,u)*line(barbs-.5,.018)*.76;
   #endif
`

const gold = [1.79, 0.86, 0.26],
  pink = [1.68, 0.041, 0.19],
  pearl = [1.56, 0.79, 0.58],
  jade = [0.07, 1.5, 1.19]
// Pull the knot inside the rim without shortening the imprint.
export function knotReach(a) {
  const s = sin(a.yaw),
    c = cos(a.yaw)
  const offset = a.x * c - a.z * s
  const available = sqrt(max(0, rim ** 2 - offset ** 2)) - (a.x * s + a.z * c)
  return min(a.reach, max(0, available - 0.65))
}

export function windUp(shop, mobile, seeds) {
  const floor = shop.make(20, 1, 'Kiss imprint', surface(65, 8, imprint), false, 0)
  const loop = shop.make(21, 2, 'Winding bow', surface(84, 12, bow), false, 2)
  const grid = (u, v) => [u, 0, v]
  const spring = shop.make(22, 2, 'Mainspring', surface(96, 9, grid), false, 2)
  const heart = shop.make(23, 2, 'Love knot', surface(mobile ? 66 : 108, 14, grid), false, 4)
  const plume = shop.make(24, 16, 'Lovebird', surface(22, 7, feather), false, 3)
  const params = new Float32Array(3)
  return (a, f, b, reduced) => {
    const t = a.t,
      d = t - a.beats[0],
      yaw = a.yaw,
      s = sin(yaw),
      c = cos(yaw)
    const x = a.x - f.ox,
      z = a.z - f.oz
    const charge = smooth(0.03, 0.49, t),
      launch = lungeProgress(a)
    const hold = charge * (1 - smooth(0.9, 1.16, t))
    // Each half-turn ends in a short catch. Both loops turn about the
    // same pivot behind Mirelle, aligned with the cast, never the camera.
    if (hold > 0) {
      const crank = smooth(0.06, 0.38, t) + smooth(0.39, 0.64, t) + smooth(0.64, 0.81, t)
      const roll = PI * (reduced ? 0.34 : 1) * crank - 0.36 + 0.31 * smooth(0.81, 0.92, t)
      const span = (0.47 + 0.59 * charge) * (1 - 0.82 * launch)
      const depth = 0.59 + 0.33 * charge
      for (let k = -1; k <= 1; k += 2) {
        loop(
          x - depth * s,
          1.73,
          z - depth * c,
          span,
          span,
          span,
          yaw,
          -0.23,
          roll + (k < 0 ? PI : 0),
          gold,
          hold,
        )
        const across = k * span * 1.17 * cos(roll),
          lift = k * span * 1.17 * sin(roll)
        const back = depth + 0.228 * lift
        shop.shard(
          x - back * s + across * c,
          1.73 + 0.974 * lift - 0.39 * span,
          z - back * c - across * s,
          1.69 * span,
          0.78 * span,
          1.69 * span,
          yaw + t * 4,
          0,
          0,
          jade,
          hold,
        )
      }
      shop.gear(
        x - depth * s,
        1.73,
        z - depth * c,
        0.83 * span,
        0.81,
        0.83 * span,
        yaw,
        PI * 0.5 - 0.23,
        -roll,
        gold,
        hold,
      )
      const tip = b.tip
      for (let j = 0; j < 16; j++) {
        const h = (j + 0.5) / 16,
          phase = h * TAU + roll,
          radius = 0.39 * charge * (1 - h)
        const r = 0.041 + 0.072 * h
        shop.shard(
          tip.x + radius * cos(phase) * c,
          tip.y + radius * sin(phase),
          tip.z - radius * cos(phase) * s,
          r,
          r * 1.83,
          r,
          yaw,
          h * PI,
          phase,
          j % 3 ? gold : jade,
          hold,
        )
      }
    }
    if (d < -0.77 || d > 0.78) return
    const fade = 1 - smooth(0.082, 0.44, d)
    params[0] = a.reach
    params[1] = launch
    params[2] = smooth(0.42, 1.08, t)
    floor(x, 0, z, 1, 1, 1, yaw, 0, 0, params, smooth(0.41, 0.86, t) * fade)
    const length = a.reach * launch
    params[0] = length + 1.66 * (1 - launch)
    params[1] = d
    for (let k = 0; k < 2; k++) {
      params[2] = k * PI + 0.55
      spring(x, 0, z, 1, 1, 1, yaw, 0, 0, params, charge * fade * smooth(0.42, 0.84, t))
    }
    const crest = 1 - smooth(0.19, 0.64, d)
    const grow = smooth(-0.141, 0.049, d)
    const spread = grow * (1 + 0.105 * sin(18 * d) * crest)
    const y = 0.15 + 0.32 * smooth(0.05, 0.58, d)
    const end = min(length, knotReach(a))
    const tipX = x + s * end,
      tipZ = z + c * end
    params[0] = d
    for (let k = -1; k <= 1; k += 2) {
      heart(tipX, y, tipZ, k * spread, spread, spread, yaw, -0.75, 0, params, crest * grow)
      // Primaries sweep backwards along the marked lane. The longer
      // feathers lag behind the coverts before folding into the trail.
      for (let i = 0; i < 8; i++) {
        const p = i / 7,
          flutter = smooth(-0.113, 0.076, d - 0.038 * p)
        const back = end * (0.29 + 0.49 * p)
        const height = flutter * (1.06 + 2.38 * (1 - p)) * (1 - smooth(0.16, 0.57, d))
        const side = k * (0.78 + 0.17 * flutter)
        params[1] = i
        plume(
          tipX + side * c - back * s,
          0.49,
          tipZ - side * s - back * c,
          0.77,
          height,
          0.81,
          yaw,
          -0.22 - 0.64 * p - 0.53 * smooth(0.09, 0.47, d),
          -k * (0.21 + 1.2 * p) * flutter,
          params,
          flutter * crest,
        )
      }
    }
    // A rosette opens at the centre of the knot, then disintegrates.
    const bloom = smooth(-0.016, 0.125, d) * (1 - smooth(0.18, 0.49, d))
    if (bloom > 0) {
      for (let i = 0; i < 16; i++) {
        const angle = i * 2.4 + 2 * d
        const h = (0.28 + (0.35 * i) / 16) * bloom
        shop.flower(
          tipX - 1.1 * s,
          1.19,
          tipZ - 1.1 * c,
          h,
          h,
          h,
          yaw,
          -0.57,
          angle,
          i % 3 ? pink : pearl,
          crest,
        )
      }
    }
    for (let i = 0; i < (mobile ? 37 : 68); i++) {
      const [p, q, w, l] = seeds[i]
      const age = d + 0.096 * (1 - p) - q * 0.082
      if (age <= 0) continue
      const fwd = clamp(p * length + (1.24 + l) * age, 0, a.reach)
      const side = (w - 0.5) * 2.52
      const h = age * (4.6 + q * 7.2 - 14 * age)
      if (h < 0.01) continue
      const size = (0.08 + 0.31 * l) * smooth(0, 0.067, age) * (1 - smooth(0.27, 0.77, age))
      shop.fleck(
        x + s * fwd + c * side,
        h,
        z + c * fwd - s * side,
        size,
        size * 1.59,
        size,
        yaw + age * 6,
        age * 9 + p,
        w * TAU + age * 5,
        i % 4 ? pink : gold,
        crest,
      )
    }
  }
}
