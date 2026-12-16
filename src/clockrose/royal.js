import { surface, TAU } from '../mesh'
import { clamp, smooth } from '../combat'
import { rim } from '../rift/duel'
import { pendulumHalfWidth } from '../rift/hard/score'
import { sealPower } from './garden'
const { sin, cos, PI, max, min, sqrt, exp, abs } = Math
const gold = [1.78, 0.68, 0.13],
  ruby = [1.49, 0.023, 0.19],
  pearl = [1.85, 1.3, 0.68]

// Double-sided watch. Loft both enamel dials, the gold bezel and the
// scalloped band in one closed section. UVs stay continuous at the equator.
const section = [
  [0, 0.52],
  [0.16, 0.49],
  [0.26, 0.4],
  [0.68, 0.33],
  [0.77, 0.35],
  [0.82, 0.41],
  [0.88, 0.41],
  [0.92, 0.32],
  [0.99, 0.24],
  [1, 0.16],
  [0.98, 0],
]
function watch(u, v, i, j) {
  const a = u * TAU
  const [r, h] = section[min(j, 20 - j)]
  const d = r * (1 + (0.036 * cos(12 * a) + 0.018 * cos(24 * a)) * smooth(0.73, 0.94, r))
  return [d * sin(a), d * cos(a), j < 10 ? h : -h]
}
function suspension(u, v) {
  const a = v * TAU
  const r = 0.048 + 0.027 * (1 + cos(11 * u)) + 0.085 * (0.5 + 0.5 * cos(9 * PI * u)) ** 8
  return [r * cos(a), 7.5 * u, r * sin(a)]
}
// An outer whorl folds back at its lip, the inner whorl meets at the crown.
function pane(u, v) {
  const w = 2 * v - 1
  const a = 0.422 * w + 0.36 * u
  const r = (0.21 + 0.88 * sin(PI * u) ** 0.73 - 0.2 * u) * (1 - 0.067 * w * w)
  return [r * sin(a), u, r * cos(a)]
}
export const watchVarying = `
 #if KIND==25
   varying float watchDepth;
 #endif`
export const royalWarp = `
 #if KIND==25
   st=p.xy;watchDepth=p.z;
   float twist=paint.z*(.28+.65*paint.x);
   p.xz=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*p.xz;
 #elif KIND==27
   // Reconstruct the recent arc of the weight, not a camera-facing trail.
   float lag=uv.x, side=paint.z, age=paint.x-.31*lag;
   float swing=paint.y*1.27*sin(1.570796*clamp(age/.72,-1.,1.));
   float span=sin(3.14159*lag);
   float arm=7.5+(.31+.68*uv.y)*(1.-lag)+.16*span*sin(10.*lag+side);
   p=vec3(side*(.69+.38*uv.y+.52*span),9.12-arm*cos(swing),arm*sin(swing));
 #elif KIND==28
   float h=uv.x, w=uv.y*2.-1.;
   float spread=paint.y;
   float lip=h*h*h;
   p.xz*=1.+.037*sin(7.*h+time*2.)*h;
   p.z+=spread*lip*(1.-.24*w*w);
   p.x+=spread*lip*w*.45;
   p.y-=lip*(.13*w*w+.095*spread+.037*cos(w*6.283));
   p.y+=.026*lip*sin(time*2.8+instanceMatrix[0].x);
 #endif
`

export const royalInk = `
 #elif KIND==25
   if(gl_FrontFacing)discard;
   float r=length(st), a=atan(u,v+.00001);
   float dial=abs(fract(a*1.90986+.5)-.5);
   float hand=abs(sin(a-color.x*6.28318))*r;
   float shortHand=abs(sin(a+color.x*1.58-1.37))*r;
   float hands=line(hand,.021)*step(.0,cos(a-color.x*6.28318))*step(r,.72)
       +line(shortHand,.035)*step(.0,cos(a+color.x*1.58-1.37))*step(r,.45);
   float glint=pow(max(0.,sin(13.*r+5.*a-6.*time)),10.);
   float setting=abs(r-.64)*4.+dial*2.;
   float petals=.38+.119*cos(6.*a);
   float frame=line(r-.765,.012)+line(r-.85,.038)+line(r-.938,.012);
   float inlay=line(r-petals,.009)+.63*line(r-petals*.69,.007);
   float ticks=line(dial,.032)*smoothstep(.47,.63,r)+line(sin(30.*a),.045)*smoothstep(.71,.75,r);
   vec3 brass=vec3(.95,.35,.055)*(.26+light*.62)+hot*(.32*glint+.61*frame+.24*fresnel);
   vec3 velvet=mix(vec3(.012,.003,.055),vec3(.46,.006,.103),.16+.73*f.x+.24*cos(12.*a));
   col=mix(velvet,brass,smoothstep(.746,.77,r));
   col+=hot*(.38*inlay+.61*min(1.,ticks)*step(r,.77)+.86*min(1.,hands)+.87*line(r-.179,.018));
   col+=vec3(1.25,1.61,1.88)*(.82*(1.-smoothstep(.19,.3,setting))+.35*glint*step(r,.69));
   col=mix(col,vec3(.017,.81,1.31)*(.48+light+glint),1.-smoothstep(.12,.16,r));
   float depthBand=abs(watchDepth);
   float cut=depthBand*3.7+dial;
   vec3 side=mix(vec3(.091,.003,.049),vec3(.44,.012,.059),light*.76);
   side+=hot*(line(cut-.49,.019)*.54+line(depthBand-.172,.014)*.86+.16*glint);
   side=mix(side,vec3(.017,.68,.91)*(.72+glint),1.-smoothstep(.22,.28,cut));
   col=mix(side,col,smoothstep(.19,.238,depthBand));
   col*=.53;
   col+=vec3(1.,.34,.14)*color.y*(.17+.34*fresnel);
 #elif KIND==26
   float band=abs(fract(u*4.5+.5)-.5);
   col=mix(vec3(.113,.012,.045),vec3(1.02,.42,.081),light*.69);
   col+=hot*.43*(line(band-.12,.027)*.65+.44*line(fract(v*3.+u)-.52,.094)+.37*fresnel);
 #elif KIND==27
   float l=v+.12*(f.x-.5)+.11*sin(u*7.+color.b);
   float vein=line(l-.81,.021)+.34*line(l-.33,.008);
   col=mix(vec3(.23,.001,.073),vec3(1.53,.067,.21),l*.71+f.x*.47);
   col+=hot*(vein+.61*smoothstep(.76,.97,l));
   alpha*=smoothstep(.01,.17,v)*(1.-smoothstep(.93,1.,v))*(1.-smoothstep(.27,.99,u+.2*f.y));
 #elif KIND==28
   float x=abs(v*2.-1.);
   float pulse=color.r, loss=color.b;
   // Darken the return faces so their tracery cannot bleach the front.
   if(!gl_FrontFacing && color.g<.34)discard;
   float goldEdge=line(x-.957,.018)+.42*line(x-.845,.008);
   float head=u+.19*x*x;
   float curl=abs(x-.72*sin(3.14159*clamp((u-.06)*1.21,0.,1.)));
   float eye=length(vec2(x*1.46,(u-.731)*4.7));
   float arc=line(curl,.014)*smoothstep(.22,.44,u);
   float tip=line(head-.957,.008)+.46*line(head-.915,.004);
   float gems=1.-smoothstep(.22,.31,eye);
   float rib=line(eye-.335,.018)+.46*line(eye-.428,.009);
   float facet=abs(sin(atan(v-.5,(u-.731)*2.+.00001)*5.));
   float shine=pow(max(.0,cos(14.*u+3.1*v-2.7*time+1.6*f.y)),18.);
   float facing=1.-smoothstep(.1,.73,fresnel);
   float glass=smoothstep(.06,.39,u)*(1.-smoothstep(.59,.96,u))*facing;
   vec3 body=mix(vec3(.104,.001,.059),vec3(.94,.017,.149),.28+.42*f.x+.25*x);
   body=mix(body,vec3(.044,.036,.34),smoothstep(.23,.77,u)*(.96-.38*x));
   col=body*(.61+.48*light)+vec3(.93,.17,.26)*pow(x,6.)*.58;
   col+=vec3(.29,.48,.94)*(.49*fresnel+.18*shine+.14*f.y);
   col=mix(col,vec3(.005,.9,1.1)*(.36+.74*facet+.61*shine),gems);
   float filigree=min(1.3,goldEdge+.72*tip+rib+.46*arc);
   // Stagger fissures as the player depletes the seal.
   float split=abs(fract(3.*u+1.36*x+.19*abs(sin(14.*x+11.*u))+.09*abs(sin(27.*x+7.*u)))-.5);
   float crack=line(split-.48,.012)*smoothstep(.0,.27,loss-.69*(.5+.5*sin(8.*v+7.*u)));
   col+=hot*((.146+.12*light+.17*shine)*filigree+.078*shine+.17*pow(u,12.));
   col*=vec3(.45,.48,.6);
   col+=vec3(.79,.47,.053)*line(x-.956,.009)*(.39+.46*shine);
   if(!gl_FrontFacing){col*=.61;alpha*=.79;}
   col+=vec3(1.41,.81,.31)*pulse*(.046+.31*filigree+.32*gems);
   col+=vec3(.33,.89,1.24)*crack;
   alpha*=clamp(.79-.66*glass+.19*fresnel+.54*filigree+.21*shine+crack+gems,.0,1.);
 #elif KIND==29
   float x=abs(v-.5)*2.;
   float strand=abs(fract(v*5.+u*.3)-.5);
   col=mix(vec3(.28,.003,.047),base,.25+.48*f.x+.24*u)*light;
   col+=hot*(.31*line(x-.927,.022)+.12*line(strand-.46,.019)+.57*pow(u,5.));
   col*=.47;
   alpha*=smoothstep(0.,.22,u);
`

// Sheaves of cut foil split off along each side of the dial's track.
function foil(u, v) {
  const w = 2 * v - 1
  const r = sin(PI * u) ** 0.68
  return [w * r * (0.35 + 0.43 * u), u - 0.12 * w * w * r, 0.34 * r + 0.22 * w * w * r - 0.65 * u ** 3]
}
export function royal(shop, mobile, seeds) {
  const bob = shop.make(25, 2, 'Rose watch', surface(mobile ? 96 : 168, 20, watch), false, 4)
  const rod = shop.make(26, 6, 'Gold suspension', surface(90, 9, suspension), false, 2)
  const train = shop.make(
    27,
    4,
    'Waltz silk',
    surface(48, 9, (u, v) => [u, v, 0]),
    false,
    1,
  )
  const glass = shop.make(
    28,
    24,
    'Rose lantern',
    surface(mobile ? 17 : 30, mobile ? 12 : 24, pane),
    false,
    3,
  )
  const blade = shop.make(29, 128, 'Gilded leaves', surface(16, 7, foil), false, 2)

  function waltz(a, f, reduced) {
    for (const [i, m] of a.marks.entries()) {
      const age = a.t - m.at,
        sign = i ? -1 : 1
      const alpha = smooth(-1.19, -0.77, age) * (1 - smooth(0.24, 0.63, age))
      if (!alpha) continue
      const s = sin(m.yaw),
        c = cos(m.yaw)
      const x = m.x - f.ox,
        z = m.z - f.oz
      const theta = sign * 1.27 * sin(PI * 0.5 * clamp(age / 0.72, -1, 1))
      const arc = 7.5 * sin(theta),
        y = 9.12 - 7.5 * cos(theta)
      const bx = x + arc * s,
        bz = z + arc * c
      const flash = exp(-abs(age) * 10)
      const size = 1.39 + 0.07 * flash
      bob(bx, y, bz, size, size, size, m.yaw, -theta, 0, [age, flash, sign], alpha)
      for (let j = -1; j <= 1; j++) {
        const dx = j * 0.216,
          r = j ? 0.56 : 1
        rod(bx + c * dx, y, bz - s * dx, r, 1, r, m.yaw, -theta, 0, gold, alpha)
        if (j)
          train(x, 0, z, 1, 1, 1, m.yaw, 0, 0, [age, sign, j], alpha * smooth(-0.7, -0.24, age) * 0.89)
      }
      // Locked stage coordinates, even if the player runs to the other edge.
      const axis = m.x * c - m.z * s,
        along = m.x * s + m.z * c
      const count = mobile || reduced ? 17 : 30
      for (let j = 0; j < count * 2; j++) {
        const side = j % 2 ? 1 : -1,
          [u, v, w, k] = seeds[j]
        const dx = side * (pendulumHalfWidth - 0.46 - 0.68 * w)
        const end = sqrt(max(0, (rim - 0.43) ** 2 - (axis + dx) ** 2))
        if (!end) continue
        const dz = (((Math.floor(j / 2) + u) / count) * 2 - 1) * end
        const p = clamp((age + 0.037 - 0.044 * v) / (0.32 + 0.24 * k))
        if (!p || p >= 1) continue
        const px = (axis + dx) * c + dz * s - f.ox,
          pz = dz * c - (axis + dx) * s - f.oz
        const up = sin(PI * p) ** 0.72
        const height = (0.22 + 1.75 * w * w + 1.09 * exp(-0.2 * abs(dz - along))) * up
        blade(
          px,
          0.045,
          pz,
          0.17 + v * 0.4,
          height,
          0.27,
          m.yaw,
          -(0.25 + 0.86 * k) * sign,
          side * (0.11 + 0.21 * w),
          w > 0.63 ? ruby : pearl,
          up,
        )
        shop.shard(
          px,
          height * (0.85 + u),
          pz,
          0.53,
          0.34 + 0.72 * v,
          0.53,
          m.yaw,
          4 * p,
          side * 1.6 * p,
          j % 3 ? gold : ruby,
          up,
        )
      }
    }
  }

  function chrysalis(a, x, z, unfurl, swell, collapse, reduced) {
    const t = a.t,
      stay = unfurl * (1 - collapse)
    if (stay < 0.002) return
    const loss = 1 - clamp((a.seal ?? sealPower) / sealPower)
    const charge = a.broken ? 0 : smooth(5.42, 6.44, t)
    let pulse = charge
    for (const [at, key] of a.prep) if (key === 'watch' && t >= at) pulse += exp(-9 * (t - at))
    const yaw = a.yaw + 0.127 * sin(t * 1.75)
    const scale = unfurl * (1 - (a.broken ? 0.13 : 0.94) * collapse)
    const height = (6.46 + 0.52 * swell + 0.23 * pulse) * scale
    const radius = (2.03 + 0.31 * swell + 0.086 * pulse - 0.22 * charge) * scale
    // Three tiers grow on staggered hinges. A break opens them outwards
    // instead of pulling the crown into the star at the centre.
    for (let tier = 0; tier < 3; tier++) {
      const outer = tier === 2
      for (let i = 0; i < 8; i++) {
        const q = yaw + ((i + 0.5 * tier) * TAU) / 8 + 0.1 * tier * sin(1.76 * t + i)
        const bud = smooth(0.08 + 0.17 * tier, 1.71 + 0.18 * tier + 0.17 * sin(i * 4), t)
        const fold = outer
          ? 1.37 + 0.14 * sin(t * 1.67 + i) - 0.43 * charge
          : tier
            ? 0.81 - 0.27 * swell - 0.23 * charge
            : 0.18 * (1 - bud)
        const spread = fold + (1 - bud) * 0.8 + (a.broken ? collapse * 1.77 : 0) + 0.064 * loss
        const w = radius * (1 + 0.13 * tier)
        const h = height * (outer ? 0.55 : tier ? 0.8 : 1) * (0.61 + 0.39 * bud)
        glass(x, 0.076, z, w, h, w, q, 0, 0, [pulse, spread, loss], stay * bud * (outer ? 0.92 : 0.85))
      }
    }
    // Winding gold sepals flare away from the plinth. No planar halo.
    for (let i = 0; i < 16; i++) {
      const q = yaw + (i * TAU) / 16
      const reach = stay * (i % 2 ? 2.7 : 3.64 + 0.74 * swell)
      blade(
        x,
        0.11,
        z,
        stay * 1.26,
        reach,
        0.94 * stay,
        q,
        1.14 + 0.12 * cos(2 * t + i * PI),
        0,
        i % 2 ? ruby : gold,
        stay,
      )
    }
    const count = mobile || reduced ? 9 : 14
    for (let j = 0; j < count; j++) {
      const [u, v, w] = seeds[j]
      const flight = (t * 0.19 + v) % 1
      const q = TAU * u + flight * 2.71 + 0.48 * t
      const r = scale * (3.75 + 1.55 * w + 0.74 * sin(PI * flight)) * (1 - 0.69 * charge)
      const py = 0.26 + flight * (5.9 + w) * scale
      const h = (0.25 + 0.32 * w) * stay * sin(PI * flight)
      // A short dust trail follows the butterfly's actual spiral, accelerating
      // into the blossom on the last chime.
      for (let j = 1; j <= (mobile || reduced ? 3 : 7); j++) {
        const lag = j * 0.012
        const u0 = flight - lag
        if (u0 < 0) break
        const theta = q - lag * (2.71 + 0.48 / 0.19)
        const rad = r + 0.19 * sin(13 * j + u * 7) - 0.19 * charge * j
        const d = h * (1.12 - 0.12 * j)
        shop.shard(
          x + sin(theta) * rad,
          py - lag * 6 * scale,
          z + cos(theta) * rad,
          d,
          d * 0.82,
          d,
          q,
          j,
          t * 3 + j,
          j % 3 ? gold : pearl,
          stay * 0.83,
        )
      }
      shop.wing(
        x + sin(q) * r,
        py,
        z + cos(q) * r,
        h,
        h,
        h,
        q + 1.2,
        -0.25,
        sin(2 * t + j) * 0.64,
        j % 3 ? gold : ruby,
        stay,
      )
    }
  }
  return { waltz, chrysalis }
}
