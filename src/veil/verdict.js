import { surface, TAU, sin, cos } from '../mesh'
import { smooth } from '../combat'
const { PI, abs, atan2, max, min } = Math
const fall = (a, b, t) => 1 - smooth(a, b, t)
const out = (t, span) => 1 - (1 - min(1, max(0, t / span))) ** 3

// The dark stone of the diadem has a bevel on the girdle and a pyramidal
// table. Its facets part along the four axes at the end of the verdict.
export function crownHeart() {
  return surface(32, 32, (u, v) => {
    const x = 2 * u - 1,
      y = 2 * v - 1
    const r = abs(x) + abs(y)
    const bevel = min(0.16, (1 - r) * 1.32)
    return [x, y, 0.49 * (1 - r) + bevel]
  })
}

// A paired, vaulted membrane. The leading spar bows forward, the four
// trailing cusps hang at different depths and unfurl after the root.
export function mourningWing(small) {
  return surface(small ? 52 : 100, small ? 13 : 24, (u, v) => {
    const curve = sin(PI * u)
    const scallop = abs(sin(4 * PI * u)) ** 0.54
    const breadth = curve ** 0.66 * (0.88 - 0.32 * scallop + 0.11 * sin(5 * PI * u))
    const h = 0.58 * u + 0.16 * sin(1.5 * PI * u) + 0.27 * u ** 4
    const top = h + 0.24 * curve + 0.09 * sin(PI * 2 * u)
    return [
      u - 0.11 * curve * v,
      top - v * breadth,
      -0.32 * u + 0.23 * curve - 0.24 * v * v + 0.12 * scallop * curve * v,
    ]
  })
}

// A contoured spire, concave towards the throne, with six hard ridges.
// The long hollow on one face catches a sliver of the reflected court.
export function blackSpire(small) {
  return surface(small ? 24 : 40, 24, (u, v) => {
    const a = TAU * v,
      waist = (1 - u) ** 0.68 * (1 + 0.16 * cos(9 * u) + 0.032 * sin(16 * u))
    const radius = waist * (0.81 + 0.18 * cos(a * 6))
    return [radius * cos(a), u, 0.64 * radius * sin(a) + 2.14 * u * u * (1.74 - u)]
  })
}
export const fracture = `
#ifdef MOURNING
 float t=signal.z, u=uv.x;
 float opened=smoothstep(.011,.28,t-.075*u);
 float molt=smoothstep(.41,1.1,t);
 p.y+=u*(.31*(1.-opened)+.23*molt);
 p.z+=sin(12.*u-7.*t)*.06*uv.y+.74*u*u*(1.-opened);
 p.x*=.46+.54*opened;
#endif
#ifdef REGENT
 float t=signal.z;
 float flight=smoothstep(.11,.69,t);
 p.z+=flight*.41*p.y;
 p.y+=.08*flight*p.y*p.y;
#endif
`
export const nightGlass = `
#if defined(MOURNING) || defined(REGENT) || defined(HEART)
 float t=s.z;
 float flash=(1.-smoothstep(.032,.116,t))*(1.-quiet*.77)*smoothstep(-.04,.0,t);
 float cool=smoothstep(.29,1.18,t);
 vec3 moon=mix(vec3(3.6,1.6,.93),vec3(1.69,3.,2.91),step(col.r,col.g));
 vec3 dusk=vec3(.006,.001,.022);
 vec2 offset=(mat3(viewMatrix)*N).xy*.039*(1.-quiet);
 vec3 reflected=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+offset,.001,.999)).rgb;
#endif
#ifdef HEART
 vec2 p=local.xy;
 float r=abs(p.x)+abs(p.y);
 vec2 cloud=ink(.28*p-vec2(0.,.17*t),t);
 float crack=abs(p.x*p.y);
 float star=.014/(.014+crack*21.);
 float side=abs(abs(p.x)-abs(p.y));
 float open=smoothstep(.23,.96,t);
 float f=fract(.1+side*.31+3.7*r+.2*cloud.r);
 float jewel=filament(r-.86,.018)+.51*filament(r-.68,.008);
 c=dusk+reflected*(.08+.14*f)+col*(.051*f+.25*exp(-abs(r-.74)*17.));
 c+=moon*star*(.87+1.3*flash)+col*exp(-r*4.)*1.24;
 c+=gold*jewel+moon*(filament(side,.01)*.27+filament(r-.97,.014));
 float split=crack*3.8-open*(.62+.39*cloud.r);
 c+=col*2.12*filament(split,.013);
 alpha*=1.-smoothstep(.98,1.,r);
 alpha*=mix(1.,smoothstep(-.03,.01,split),smoothstep(.26,.43,t));
#endif
#ifdef MOURNING
 float u=st.x,v=st.y;
 float ribs=abs(sin(12.56637*u));
 float vein=abs(sin(25.13274*u-.77*sin(4.*v)*ribs));
 vec2 ether=ink(vec2(.55*u-.56*t,.25*v+.14*ribs),t*.57);
 float lattice=abs(v-.45-.26*ribs);
 float inner=abs(v-.39+.22*ribs);
 float tip=1.-smoothstep(.0,.27,1.-u);
 float feather=.39*ether.g+.57*ether.r-.24*cool;
 float web=.12+.28*ribs+.55*smoothstep(.48,.96,v);
 float fray=1.-v+.41*(feather-.4)-cool*(.33+.57*u);
 float spine=exp(-9.*ribs)+exp(-11.*v);
 c=dusk+reflected*.041+vec3(.014,.003,.103)*web;
 c+=col*(.026*web+.23*spine+.22*tip+.46*flash);
 c+=col*(.18*filament(lattice,.009)+.113*filament(inner,.008)+.069*filament(vein,.014));
 c+=gold*(.51*filament(ribs,.043)+.33*filament(v-.071,.009));
 c+=moon*(.79*filament(v,.024)+.56*filament(fray-.02,.02)+.092*spine+.14*tip);
 alpha*=smoothstep(-.015,.02,fray)*smoothstep(.0,.026,1.-u);
#endif
#ifdef REGENT
 float u=st.x,v=st.y;
 float ridge=abs(sin(18.84956*v));
 float fold=sin(18.84956*v);
 float seam=abs(u-.49+.33*ridge);
 float ray=abs(u-.17-.53*ridge);
 vec2 grain2=ink(vec2(.42*u-t*.34,v*.72),t*.6);
 float facet=.11+.29*step(0.,fold)+.31*smoothstep(.36,.71,grain2.r);
 float gleam=pow(max(.001,1.-ridge),6.);
 float top=pow(max(.001,u),4.);
 float base=exp(-5.7*u);
 float root=base*(.94+grain2.g);
 float fray=1.-cool*1.66-.35*u+.48*(grain2.r-.5);
 c=dusk+reflected*(.031+.19*facet)+vec3(.034,.001,.065)*facet;
 c+=col*(.018*facet+.162*gleam+.41*root+.12*top+.17*flash);
 c+=gold*(.093*filament(seam,.006)+.08*filament(ray,.008)+.018*gleam);
 c+=moon*(.05*filament(ridge,.008)+.014*top+.15*flash+.46*filament(fray,.022));
 float fracture=abs(.63-ridge+.43*sin(5.*u)+.52*(grain2.r-.5));
 c+=col*(.043+.64*top+.38*root)*filament(fracture,.057);
 c+=vec3(.14,.004,.48)*facet*gleam;
 alpha*=smoothstep(-.032,.021,fray);
#endif
`

// One release drives the breaking stone, the answer or the punishment,
// and the late splinters. Coordinates are relative to the palace centre.
export function verdict(draw, pipe, seed) {
  return (f, camera, d, returned, reduced) => {
    if (d < -0.61 || d > 1.37) return
    const yaw = atan2(camera.position.x + f.ox, camera.position.z + f.oz)
    const dx = cos(yaw),
      dz = -sin(yaw)
    const tint = returned ? 0x37e8dd : 0xf51351
    const inhale = smooth(-0.61, -0.18, d) * fall(-0.136, -0.06, d)
    const kick = out(d + 0.029, 0.092) * fall(0.096, 0.35, d)
    const spread = out(d + 0.009, 0.32)
    const ascent = smooth(0.04, 1.05, d)
    const melt = fall(0.37, 1.13, d)
    const gem = inhale * 0.47 + out(d + 0.032, 0.132) * fall(0.4, 0.86, d)
    const y = returned ? 4.2 + 1.65 * ascent : 1.04 + 2.17 * spread - 0.66 * ascent
    const height = y + (5.78 - y) * fall(-0.13, 0.0, d)
    const size = gem * (1.43 + 0.53 * kick)
    if (gem)
      draw.heart(
        0,
        height,
        0,
        -0.19,
        yaw,
        0.046 * ascent,
        size,
        1.68 * size,
        size,
        tint,
        Math.min(1, gem * 1.7),
        1,
        d,
      )
    if (d < -0.02) return
    if (returned) {
      const rise = out(d + 0.01, 0.31)
      for (let j = -1; j <= 1; j += 2) {
        const half = j * 0.27
        draw.mourning(
          half * dx,
          y - 0.87,
          half * dz,
          0,
          yaw,
          j * (0.19 - 0.26 * rise + 0.21 * ascent),
          j * (12.64 + 1.21 * ascent) * rise,
          (8.02 + 0.52 * kick) * rise,
          6.32 * rise,
          tint,
          melt,
          0.94,
          d,
        )
      }
    } else {
      // Keep the low front clear. The central prongs spear the backdrop first.
      for (let i = -3; i <= 3; i++) {
        const j = abs(i),
          side = Math.sign(i)
        const age = d - 0.021 * j
        const rise = out(age + 0.014, 0.27)
        if (!rise) continue
        const x = i * 1.44 * rise,
          z = -1.7 - 1.29 * cos(i * 1.11)
        const h = j === 0 ? 9.92 : j === 1 ? 7.98 : j === 2 ? 8.76 : 5.84
        const flare = (j === 1 ? 0.16 : j === 2 ? 0.61 : 0.86) + 0.16 * ascent
        draw.regent(
          x * dx - dz * z,
          0.02,
          x * dz + dx * z,
          -0.22 + 0.055 * j,
          yaw + side * (0.63 - 0.44 * rise),
          -side * flare,
          (2.62 - 0.33 * j) * rise,
          h * rise,
          1.39 * rise,
          tint,
          melt,
          1,
          age,
        )
      }
    }
    // A low outbound shock on failure. When the curse rebounds the floor
    // drains into a pair of raised folds underneath the wings.
    const folds = returned ? 4 : 8
    for (let i = 0; i < folds; i++) {
      const angle = returned ? (i % 2 ? 1 : -1) * (i < 2 ? 1.79 : 1.25) : ((i + 0.5) * TAU) / 8
      const age = d - 0.018 * seed(i)
      const streak = out(age + 0.02, returned ? 0.36 : 0.3)
      const lift = out(age - 0.018, 0.46)
      const rise = returned
        ? i < 2
          ? 4.4
          : 2.65
        : (2.54 - 1.22 * cos(angle)) * (0.72 + 0.57 * seed(i + 2))
      const mask = fall(0.19, 0.91, age) * streak
      draw.mantle(
        0,
        0.06,
        0,
        returned ? -0.23 * lift : 0,
        yaw + angle,
        0,
        streak * (returned ? 6 : 10.78),
        0.022 + rise * lift,
        streak * (returned ? 9.94 : 11.8 + 0.97 * seed(i)),
        tint,
        mask,
        returned ? 0.58 : 1,
        age,
      )
    }
    // The gem catches a narrow cross of light for the first few frames.
    const peak = kick * (reduced ? 0.51 : 1)
    if (peak) {
      const r = (returned ? 8.5 : 6.8) * peak
      draw.stroke(
        0,
        tint,
        2.63,
        peak,
        0.34,
        1,
        -dx * r,
        y,
        dz * -r,
        -dx * 2,
        y + 0.14,
        -dz * 2,
        dx * 2,
        y - 0.14,
        dz * 2,
        dx * r,
        y,
        dz * r,
        0,
        1,
        0,
      )
      draw.stroke(
        0,
        tint,
        2.46,
        peak,
        0.48,
        3,
        0,
        0.04,
        0,
        0,
        2,
        0,
        0,
        6,
        0,
        0,
        y + 7.4 * peak,
        0,
        dx,
        0,
        dz,
      )
    }
    for (let i = 0; i < 38; i++) {
      const launch = d - 0.041 - 0.17 * seed(i)
      if (launch <= 0) continue
      const u = min(1, launch / (0.61 + 0.62 * seed(67 + i)))
      const h = i * 2.399
      const r = (2 + 9.3 * seed(i - 5)) * (1 - (1 - u) ** 2)
      const z = returned ? r * 0.42 * cos(h) : r * cos(h)
      const x = returned ? (i % 2 ? -1 : 1) * r : r * sin(h)
      const altitude = returned ? y + 6.5 * u - 1.97 * u * u : 0.28 + u * (16 + 11 * seed(i + 3) - 26 * u)
      const k = smooth(0, 0.08, u) * fall(0.34, 1, u) * fall(0.83, 1.3, d)
      if (altitude < 0.08 || !k) continue
      draw.shard(
        x * dx - dz * z,
        altitude,
        x * dz + dx * z,
        h + u * 4,
        u * 6 - h,
        u * 5,
        0.31 * k,
        (0.24 + 0.64 * seed(i - 9)) * k,
        0.84 * k,
        i % 4 ? tint : 0xffd28c,
        k,
        0.86,
      )
    }
    if (d < 0.5) pipe.focusImpact(-f.ox, y, -f.oz, d, 1.21, false)
  }
}

// The blast sweeps the long train of the robe out of the stone. Each pleat
// rolls over its own crest. The edges stretch and tear into ink at the lip.
export function mantle(small) {
  return surface(small ? 38 : 64, small ? 14 : 26, (u, v) => {
    const w = v * 2 - 1
    const keel = (1 - w * w) * (0.74 + 0.19 * sin(10 * w) + 0.08 * sin(21 * w))
    const lift = smooth(0.43, 1, u)
    const roll = lift * (1.92 + 0.42 * keel)
    const reach = 1 - (1 - u) ** 1.5
    return [
      reach * (w * 0.31 + 0.107 * sin(5 * u)) + 0.051 * keel * lift,
      keel * (u * u * 0.37 + 0.48 * (1 - cos(roll))) + 0.02 * u,
      reach * 0.83 + 0.147 * sin(roll) + 0.11 * lift * keel,
    ]
  })
}
export const billow = `
#ifdef MANTLE
 float t=signal.z;
 float u=uv.x;
 float twist=sin(14.*uv.y+u*8.-t*6.)+.36*sin(27.*uv.y-t*9.);
 p.x+=.033*twist*u*u;
 p.y*=1.+.24*twist;
 p.z+=.038*u*twist;
#endif
`
export const cinders = `
#ifdef MANTLE
 float t=s.z;
 float u=st.x,v=st.y*2.-1.;
 float wind=sin(8.*v+3.*u-7.*t)+.41*sin(19.*v-7.*u+8.*t);
 vec2 fabric=ink(vec2(.76*u-1.57*t+.077*wind, .29*v+.053*wind),t*.64);
 float fading=smoothstep(.18,.91,t);
 float flame=.6*fabric.r+.23*fabric.g+.16*wind+.19*(1.-v*v);
 float fringe=.54+flame*.82-u*.86-.55*abs(v)-.77*fading;
 float heat=.91*flame+.19*(1.-u)-.43*fading;
 float edgeFire=exp(-17.*abs(fringe));
 vec3 bright=mix(vec3(2.5,.52,.25),vec3(.66,1.95,2.28),step(col.r,col.g));
 float root=1.-smoothstep(.025,.18,gap);
 vec3 swirl=mix(vec3(.017,.002,.06),col*.12,smoothstep(.28,.46,heat));
 c=mix(swirl,col*.6,smoothstep(.52,.77,heat));
 c+=col*.24*root*(.24+max(.0,wind));
 c+=vec3(.22,.037,.74)*exp(-12.*abs(fringe-.11));
 c+=bright*(.77*edgeFire+.26*filament(heat-.71,.015)+.54*smoothstep(.71,.92,heat));
 c+=col*(.31*exp(-16.*abs(fringe-.14))+.14*exp(-15.*abs(heat-.633)));
 alpha*=smoothstep(.0,.07,fringe)*smoothstep(.0,.121,u)*(1.-smoothstep(.81,1.,abs(v)));
 alpha*=1.-smoothstep(.94,1.,u);
#endif
`
