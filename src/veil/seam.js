import { surface } from '../mesh'
import { smooth } from '../combat'

const { PI, sin, cos, sqrt, abs, max } = Math
const fall = (a, b, t) => 1 - smooth(a, b, t)

// A hollowed ink stroke. The upper spine catches the light before the
// darker underside peels off. U follows the swipe, V wraps the cross-section.
export function crescent(small) {
  return surface(small ? 68 : 132, 12, (u, v) => {
    const a = v * 2 * PI,
      edge = 0.5 + 0.5 * cos(a)
    const chord = sin(PI * u) ** 0.84 * (1.78 - 1.23 * u + 0.07 * sin(10 * u))
    return [chord * (sin(a) * 0.143 + edge * edge * 0.27), chord * edge, 2 * u - 1]
  })
}

// Recurved points of obsidian. The shared spine connects the facets on
// both sides so a grazing view reads as a blade, even on the return cut.
export function hook(small) {
  return surface(small ? 14 : 22, 8, (u, v) => {
    const angle = v * 2 * PI,
      r = (1 - u) ** 0.94 * (0.52 + 0.56 * sin(u * PI))
    const ridge = cos(angle)
    return [
      0.24 * r * sin(angle) + 0.29 * sin(PI * u),
      u * (1.18 - 0.18 * u) + 0.093 * r * ridge,
      0.24 * u + 1.26 * u * u - 0.53 * ridge * r,
    ]
  })
}
export const sweep = `
#ifdef CRESCENT
 float t=signal.z,u=uv.x;
 float chord=sin(3.14159*u);
 float drift=smoothstep(.06,.44,t);
 float snap=smoothstep(-.053,.052,t);
 p.x+=chord*(.17-.24*snap+.23*drift);
 p.y=p.y*(.21+.79*snap)+chord*(.06+.56*drift);
 p.y+=.051*chord*sin(10.*u+1.43-4.*t);
#endif
#ifdef SPUR
 float u=uv.x;
 float swing=smoothstep(.02,.34,signal.z);
 p.z+=u*u*(.46*swing-.26);
 p.y+=.085*u*sin(signal.z*11.+u*2.2);
#endif
`
export const silver = `
#if defined(CRESCENT) || defined(SPUR)
 float t=s.z,u=st.x,v=.5+.5*cos(st.y*6.283185);
 float parry=step(col.r,col.g);
 vec3 hot=mix(vec3(4.52,1.86,1.53),vec3(1.63,3.34,3.27),parry);
 vec3 dusk=mix(vec3(.076,.009,.24),vec3(.008,.122,.19),parry);
 float dim=1.-quiet*.54;
 vec2 sampleAt=clamp(gl_FragCoord.xy/size+.027*(mat3(viewMatrix)*N).xy*(1.-quiet),.001,.999);
 vec3 mirror=texture2D(sceneColor,sampleAt).rgb;
 vec3 shade=vec3(.0018,.0004,.007)+mirror*(.011+.061*edge*edge);
 #ifdef CRESCENT
   float run=smoothstep(-.046,.038,t);
   float lift=smoothstep(.097,.4,t);
   float w=sin(3.14159*u);
   vec2 flow=ink(vec2(1.36*u-t*.82,v*.15+.053*sin(8.*u-t*3.)),.86*t);
   float fleck=.75*flow.y+.25*flow.x;
   float speed=exp(-15.*abs(u-((t+.014)*5.3)));
   float arch=abs(v-.937-.029*(fleck-.5));
   float pen=abs(v-.20-.23*sin(3.7*u+.71)+.14*(fleck-.5));
   float streak=exp(-16.*pen);
   float flash=exp(-14.*abs(t-.039));
   // A single polished cutting edge, opaque ink on one side of it,
   // and fine combed trails eroding in the direction of the hand snap.
   // The binding breaks once, at the aim point. The two slits run away
   // from that puncture, revealing a cold gold spine inside the black glass.
   float knot=s.y;
   float x=u-knot;
   float len=abs(x);
   float peel=smoothstep(-.018,.169,t);
   float split=abs(v-.585-.36*x+.071*sin(11.*x));
   float key=14.*len+split;
   float gem=filament(key-.266,.009)+.47*filament(key-.197,.009);
   float lash=abs(split-.218*exp(-9.*len));
   float thread=exp(-8.3*len)*smoothstep(.011,.024,len)*(1.-smoothstep(.0,.073,len-.32*peel));
   float bevel=filament(lash,.009)*thread;
   float slash=filament(split,.005)*exp(-8.*len)*(.54+.46*sin(96.*len-17.*t));
   float puncture=exp(-39.*len-7.7*split);
   float burst=exp(-17.*abs(t-.085))*dim;
   float nib=.005+.021*speed+.016*burst*exp(-15.*len);
   float shard=fract(u*9.+.64*v+.142*sin(37.*u)-.21*t)-.5;
   float point=.36+.21*sin(53.*u+2.*v-.7*t);
   float nick=abs(shard)*5.+v-point;
   float spike=abs(shard-.037)*5.1-1.5*(v-point+.12);
   float shine=smoothstep(.36,.71,v)*filament(spike,.029);
   float skin=exp(-14.*arch);
   c=shade+dusk*(.068+.17*streak+.21*fleck*fleck);
   c+=col*(.63*skin+.19*streak+.3*exp(-15.*v));
   c+=hot*(filament(arch,nib)+.138*exp(-24.*arch)+.085*filament(pen,.005));
   c+=col*(.54*filament(arch-.1,.005)+.28*shine+.46*filament(nick,.017))*(.22+.78*smoothstep(.066,.2,len));
   c+=hot*(.07+.33*flash)*filament(v,.011);
   c*=.87+(.42*flash+.97*speed)*dim;
   vec3 pearl=mix(vec3(1.95,.78,.35),vec3(.62,1.74,1.93),parry);
   c+=(pearl*(.68*gem+bevel+.34*slash)+hot*puncture*burst*1.03)*(1.-smoothstep(.16,.31,t));
   c+=col*exp(-14.*lash)*thread*(.67+burst);
   c+=hot*(.19+burst)*filament(x,.0011)*exp(-2.*split);
   // The white puncture lasts for the contact frames. Its centre then
   // falls into shadow, leaving only the interrupted gold edge.
   c*=1.-.94*(1.-smoothstep(.14,.19,key))*smoothstep(.078,.126,t);
   c+=pearl*filament(x,.0007)*exp(-10.*split);

   float fray=v+(.37-fleck)*.41+.09*sin(20.*u+v*4.)-lift*1.27;
   nick+=1.-smoothstep(.14,.19,len);
   alpha*=smoothstep(-.079,.068,min(fray,nick+.15))*smoothstep(.0,.087,w);
   alpha*=smoothstep(-.071,.073,run-u*.82);
 #else
   float edgeV=1.-v;
   float mark=abs(v-.71+.16*sin(3.14159*u)-.22*u);
   float pulse=exp(-11.*abs(t-.088))*dim;
   float wave=texture2D(grain,vec2(.47*u-.56*t,.088*v+col.b*.7)).r;
   float fall=smoothstep(.13,.46,t);
   c=shade+dusk*(.08+.51*step(.51,v)*wave);
   c+=col*(.007+.79*exp(-12.*edgeV)+.14*exp(-14.*v)+.14*exp(-24.*mark));
   c+=hot*(.64+.3*pulse)*(filament(edgeV,.031)+.16*filament(v,.008));
   c+=vec3(1.36,.59,.32)*filament(mark,.008)*smoothstep(.08,.43,u);
   c*=s.y;
   alpha*=smoothstep(-.07,.07,u+.62*(wave-.36)-1.32*fall);
 #endif
#endif
`

export function sever(draw, seed, small) {
  return (p, t, index, reflected, reduced) => {
    if (t < -0.68 || t > 0.65) return
    const lateral = p.x * p.c - p.z * p.s
    const half = reflected ? 4.35 : sqrt(max(0.01, 13.76 ** 2 - lateral * lateral))
    const x = reflected ? p.x : lateral * p.c,
      z = reflected ? p.z : -lateral * p.s
    // The pigment intensity channel doubles as the binding position.
    const anchor = reflected ? 0 : ((p.x * p.s + p.z * p.c) * 0.5) / half
    const hue = reflected ? 0x43eddc : index ? 0x8828ff : 0xdc083c
    const charge = smooth(-0.68, -0.27, t) * fall(-0.149, -0.064, t)
    const strike = smooth(-0.058, -0.009, t) * fall(0.162, 0.53, t)
    const kick = smooth(-0.022, 0.025, t) * fall(0.053, 0.28, t)
    // Two razor faces meet on the second cut. Rotating the second instance
    // half a revolution reverses the direction of its travelling highlight.
    if (strike)
      for (let j = 0; j <= index; j++) {
        const side = j ? -1 : 1
        const turn = reflected ? 0.35 : index ? -0.59 : 0.58
        const lean = turn * (1.31 - 0.66 * smooth(-0.05, 0.14, t))
        const spread = index ? side * 0.21 * (1 - smooth(-0.03, 0.051, t)) : 0
        draw.crescent(
          x + p.c * spread,
          reflected ? 0.86 : 0.019,
          z - p.s * spread,
          reflected ? 0.38 * side : 0,
          p.yaw + (j ? PI : 0) + (reflected ? side * (1.08 + 0.34 * kick) : 0),
          lean,
          p.w * 0.82,
          (reflected ? 1.5 : index ? 2.67 : 3.43) * (0.79 + 0.31 * kick) * strike,
          half,
          j && !reflected ? 0xcd0757 : hue,
          strike,
          0.5 + side * anchor,
          t,
        )
      }
    // One rake of curved quills tears towards the rim. The second snap
    // closes from both ends. The centre stays open to read the silver line.
    if (!reflected) {
      for (let j = 0; j < 10; j++) {
        const u = (j + 0.2 + 0.55 * seed(j + 33)) / 10
        const v = (2 * u - 1) * half
        const dir = index && v > 0 ? -1 : 1
        const side = j % 2 ? 1 : -1
        const age = t - 0.066 * (index ? 1 - abs(2 * u - 1) : u) - 0.019 * seed(j)
        const rise = smooth(-0.014, 0.093, age) * fall(0.158, 0.407, age)
        if (!rise) continue
        const k = seed(j + 9)
        const off = side * p.w * (0.108 + 0.12 * rise)
        const h = (0.96 + 1.76 * k + (j % 3 === 2 ? 1.04 : 0)) * rise
        draw.spur(
          x + p.s * v + p.c * off,
          -0.18,
          z + p.c * v - p.s * off,
          -0.11 - 0.28 * (1 - k),
          p.yaw + (dir < 0 ? PI : 0) + side * dir * 0.15,
          -side * dir * (0.21 + 0.31 * k),
          0.63 + 0.49 * k,
          h * (reduced ? 0.69 : 1),
          (0.9 + 1.13 * k) * rise,
          index && side < 0 ? 0xce0b48 : hue,
          rise,
          reduced ? 0.78 : 1.09,
          age,
        )
      }
    }
    const count = small ? 12 : 24
    for (let j = 0; j < count; j++) {
      const u = (j + 0.8 * seed(j + 4)) / count
      const v = (2 * u - 1) * half
      const side = j % 2 ? 1 : -1
      const age = t - 0.052 * (index ? abs(u - 0.5) : u)
      const drift = smooth(0, 0.41, age)
      const burst = smooth(-0.018, 0.038, age) * fall(0.12, 0.42 + 0.17 * seed(j), age)
      const k = charge * 0.58 + burst
      if (!k) continue
      const off =
        side * p.w * (charge * (0.83 - 0.6 * smooth(-0.61, -0.14, t)) + burst * (0.12 + 0.76 * drift))
      const r = 0.087 + 0.23 * seed(j + 1)
      const along = reflected ? v * (0.23 + 0.83 * drift) : v + (index ? -side : 1) * drift * 1.18
      const ax = x + along * p.s + off * p.c,
        az = z + along * p.c - off * p.s
      if (ax * ax + az * az > 13.63 ** 2) continue
      const lift = (0.61 + 1.83 * seed(j - 1)) * sin(PI * smooth(-0.01, 0.66, age))
      draw.shard(
        ax,
        0.14 + k * (charge * (0.36 + r) + lift),
        az,
        0.81 + drift * 3.5,
        p.yaw + j * 0.75 + drift * side * 4,
        side * (0.37 + drift),
        r * k,
        r * k * (1.17 + burst),
        r * k,
        j % 4 ? hue : 0xffe1b2,
        k,
        0.97,
      )
    }
  }
}
