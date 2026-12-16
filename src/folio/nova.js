import { surface, TAU, sin, cos } from '../mesh'
import { rim } from '../rift/duel'
import { smooth, clamp } from '../combat'

const { PI, max, exp } = Math

// The Last Page. Co-ordinates are relative to the library centre. The base
// mesh is a circular sweep for the spill, and a lengthwise strip for a leaf.
export const novaVertex = `
 #if INK==13
   float age=paint.x;
   float a=uv.x*6.2831853;
   float r=uv.y;
   float travel=1.-pow(1.-smoothstep(-.102,.511,age),2.1);
   float curl=sin(7.*a+.53*sin(11.*a-age*7.)+3.*r);
   float crest=exp(-pow(abs((r-travel)*10.),2.));
   float splash=(.83+.42*curl+.26*sin(16.*a+1.5*curl)+.19*sin(37.*a-age*8.));
   float y=.039+crest*splash*1.88*(1.-smoothstep(.26,.76,age));
   p=vec3(sin(a)*r*${rim},y,cos(a)*r*${rim});
 #elif INK==14
   // Accelerating fountain lobes, each with its own curl and split tip.
   float age=paint.x, seed=paint.y, turn=paint.z;
   float h=uv.x, w=2.*uv.y-1.;
   float taper=sin(h*3.14159265);
   float r=h*(.53+.47*h);
   float width=(.17+.66*taper+.19*h)*w;
   float twist=h*(.83+turn*.35)+.26*sin(5.*h+seed*13.-age*3.);
   float flume=sin(5.*h+seed*8.+age*6.)*.11;
   p.x=turn*(.31*h*h+flume*taper)+width*cos(twist);
   p.y=h*(1.83-.83*h)+width*.31*sin(twist)+.074*w*w;
   p.z=r+.25*width*sin(twist)-.093*w*w*taper;
 #elif INK==15
   // Paper starts bound to the spine, then peels across the sky.
   float age=paint.x, id=paint.y, side=paint.z;
   float h=uv.x, w=uv.y*2.-1.;
   float fold=h*(1.03-age*.88+.14*cos(3.*id))-.09;
   float width=w*(.12+.83*sqrt(h)+.037*sin(h*4.71));
   float curl=sin(h*4.5+age*6.+id);
   p=vec3(width+.17*h*curl*side,.67*sin(fold)*h+.43*h-.061*width*width,
            h*(.33+.58*cos(fold))+.21*width*sin(fold)-.1*width*width+.041*curl*width);
 #elif INK==16
   // Four raised ridges on both sides of the star fold into a deep crystal.
   float age=paint.x;
   p.xy*=1.+.064*sin(9.*age+3.*uv.x)*uv.y;
 #elif INK==17
   // Fractured tapered streak with a triangular section, twisting on its way out.
   float a=uv.y*6.2831853+paint.y*4.+uv.x*2.2;
   float width=pow(max(.0,sin(uv.x*3.14159)),.68)*(1.-.92*uv.x);
   p=vec3(width*cos(a),width*sin(a),uv.x);
 #endif`

export const novaFragment = `
 #elif INK>=13 && INK<=17
   float age=dye.x;
   vec3 navy=vec3(.006,.002,.046), indigo=vec3(.084,.013,.27);
   vec3 dusk=vec3(.59,.032,.35), azure=vec3(.073,.39,1.24);
   vec3 gilt=vec3(1.63,.57,.095), sunlit=vec3(2.72,1.75,.67);
   vec3 ice=vec3(.51,1.94,2.55);
   #if INK==13
     float travel=1.-pow(1.-smoothstep(-.102,.511,age),2.1);
     float a=u*6.2831853;
     vec2 flowUV=local.xz*.057;
     vec2 f=flow(flowUV*(1.44-.33*age),age*.41);
     vec2 grain=flow(flowUV*2.2+f.r*.12-age*.056,age*.34);
     float teeth=.035*sin(a*17.+3.*f.x)+.017*sin(a*29.);
     float lip=v-travel+teeth+.099*(f.x-.53);
     float wave=exp(-abs(lip)*22.);
     float radial=sin(a*8.+.54*f.x+v*1.7);
     float fissure=line(radial,.019+.029*f.y)*smoothstep(.04,.34,v);
     float whitecap=smoothstep(.49,.96,grain.y*.55+.56*f.x+.25*wave);
     float burn=1.-smoothstep(-.014,.069,lip);
     float dry=smoothstep(.48,1.41,age+.29*(1.-v)+.32*f.x);
     c=mix(navy,indigo,.83*f.x+.32*f.y);
     c=mix(c,dusk,.24*grain.g+.13*radial);
     c+=azure*(.19*grain.r*grain.r+.19*whitecap);
     c+=gilt*(.82*fissure+.17*line(radial-.18,.01))*(.26+grain.x);
     c+=mix(ice,sunlit,whitecap)*wave*(.19+.34*whitecap);
     c+=sunlit*(.61*line(lip,.009)+.24*line(lip+.09,.006)+.13*line(v-.975,.003));
     alpha*=burn*(1.-dry)*(.91+.09*wave);
   #elif INK==14
     float k=dye.y;
     vec2 f=flow(vec2(u*.47-age*.41+k,.64*v+.067*sin(7.*u+k)),age*.42);
     vec2 g=flow(vec2(u*.92-age*.85,v*1.4)+.13*f,age*.3);
     float w=abs(2.*v-1.);
     float plume=1.-w-u*u*.64+(f.r-.46)*.88+.36*(g.r-.51);
     float head=1.-smoothstep(.63,1.,u+.17*f.g);
     float filament=sin(34.*v+7.*u+5.*f.x+3.*g.g);
     float gold=line(plume-.14,.026)+.36*line(filament-.72,.047);
     float fire=smoothstep(.27,.91,.42*f.y+.58*g.x+.22*plume);
     c=mix(navy,indigo,f.x+.19*fresnel);
     c+=mix(azure,dusk,k)*(.31+.75*fire+.23*filament);
     c=mix(c,mix(ice,sunlit,k),.76*fire*fire);
     c+=gilt*(gold+.19*fresnel);
     c+=sunlit*(1.-smoothstep(.04,.42,u))*1.53;
     alpha*=head*smoothstep(-.15,.19,plume)*(1.-smoothstep(.21,1.02,age+.37*(1.-u)+.19*g.x));
   #elif INK==15
     vec2 tex=flow(st*.74+dye.y*.16,age*.35);
     float e=min(min(u,1.-u),min(v,1.-v));
     float jag=tex.r*.17+.033*sin(v*46.+dye.y);
     float edge=line(e-.056,.008)+.39*line(e-.087,.004);
     float text=line(fract(22.*u)-.5,.071)*smoothstep(.103,.14,e)*step(.31,tex.g);
     vec2 q=abs(st-vec2(.69,.5))*vec2(2.6,1.3);
     float stamp=sqrt(q.x)+sqrt(q.y);
     float star=1.-smoothstep(.52,.56,stamp);
     float tear=1.-u-.14*jag-smoothstep(.33,1.29,age)*(.64+.97*tex.x);
     c=mix(indigo,vec3(.047,.12,.46),tex.y)*shading;
     c=mix(c,vec3(1.09,.68,.39),.17*text+.19*pow(u,4.));
     c+=gilt*(.53*edge+.58*line(stamp-.73,.024)+.66*star);
     c+=ice*(.07*fresnel+.15*line(e-.018,.004));
     c+=sunlit*(.54*line(tear,.024)+.42*line(u-age*.91,.012));
     alpha*=smoothstep(-.01,.029,tear)*smoothstep(.01,.25,u);
   #elif INK==17
     float speed=pow(max(0.,1.-u),3.);
     float split=abs(fract(3.*v)-.5);
     c=mix(mix(azure,dusk,dye.y),mix(ice,sunlit,dye.y),.06+speed+.23*shading);
     c+=sunlit*(.27*line(split-.43,.04)+.48*speed);
     alpha*=smoothstep(.01,.22,u)*(1.-smoothstep(.72,1.,u));
   #else
     float d=abs(fract(4.*u)-.5)*2.;
     float facet=.37+.39*shading+.24*step(.5,u);
     c=mix(vec3(.62,.085,.02),sunlit,facet*(1.-v*.91));
     c+=ice*(.51*line(v-.93,.016)+.08*fresnel);
     c+=vec3(2.,1.39,1.)*(1.-smoothstep(.0,.45,v));
     c=mix(c,indigo,.84*line(v-.77,.038)*smoothstep(.06,.39,d));
   #endif
`

// Loft triangular facets between the inner notch and successive points.
// Duplicate the back as a second surface so the star reads from behind.
function facet(u, v, i, j) {
  const a = (TAU * (i % 8)) / 8
  const side = j < 3 ? 1 : -1
  const r = [0.001, 0.58, 1, 1, 0.58, 0.001][j]
  const r0 = i % 2 ? 0.28 : 1
  return [r * sin(a) * r0, r * cos(a) * r0, side * 0.29 * (1 - r)]
}

export function novaGroups(group, mobile) {
  const grid = (u, v) => [u, 0, v]
  const crystal = surface(8, 5, facet)
  for (let i = 0; i < crystal.attributes.uv.count; i++)
    crystal.attributes.uv.setY(i, [0, 0.58, 1, 1, 0.58, 0][i % 6])
  return {
    beam: group('Star splinters', surface(20, 6, grid), 17, 48, false, 3),
    spill: group('Starfall tide', surface(mobile ? 128 : 240, mobile ? 32 : 64, grid), 13, 1, false, 0),
    jet: group('Ink eruption', surface(mobile ? 26 : 44, 12, grid), 14, 20, false, 2),
    folio: group('Illuminated leaves', surface(28, 10, grid), 15, 16, false, 3),
    jewel: group('First star', crystal, 16, 2, false, 4),
  }
}

const ivory = [2.48, 1.52, 0.67],
  sky = [0.26, 1.52, 2.45],
  indigo = [0.126, 0.023, 0.34]
export function detonation(pool, pipe, mobile, seed) {
  const ink = new Float32Array(3)
  return (a, f, t, reduced) => {
    if (t < -0.24 || t > 1.63) return
    const x = -f.ox,
      z = -f.oz
    const yaw = a.yaw
    if (t < 0.51) pipe.focusImpact(x, 1.1, z, t, 1.15, false)
    const squeeze = smooth(-0.24, -0.025, t)
    const rise = 1 - (1 - clamp((t + 0.021) / 0.45)) ** 3
    const fade = 1 - smooth(0.49, 1.17, t)
    const kick = exp(-Math.abs(t - 0.06) * 12)
    const size = (0.71 * squeeze + 2.41 * rise + 0.99 * kick) * fade
    ink[0] = t
    const height = 0.75 + rise * 3.78 + max(t, 0) * 1.34
    pool.jewel(x, height, z, yaw, -0.55, 0.26 * t, size * 1.32, size * 1.67, size, ink, squeeze * fade)
    pool.jewel(
      x,
      height,
      z,
      yaw + PI * 0.5,
      -0.45,
      -0.29 * t,
      size * 0.68,
      size * 0.95,
      size,
      ink,
      squeeze * fade,
    )
    if (t < 0) return
    if (t < 0.59) {
      for (let i = 0; i < (mobile ? 27 : 48); i++) {
        const q = seed[i + 106],
          h = seed[i + 318]
        const age = t + 0.011 - 0.034 * q
        if (age < 0) continue
        const push = 1 - (1 - clamp((age + 0.021) * 3.91)) ** 3
        const trail = smooth(0.063, 0.55, age)
        const angle = yaw + i * 2.39996 + q * 0.27
        const pitch = 0.04 + 1.24 * h * h
        const dist = (8.1 + q * 6.4) * push
        const reach = dist * trail
        const w = (0.075 + 0.27 * q * q) * (1 - trail)
        ink[0] = age
        ink[1] = seed[i]
        pool.beam(
          x + sin(angle) * reach * cos(pitch),
          0.63 + sin(pitch) * reach,
          z + cos(angle) * reach * cos(pitch),
          angle,
          -pitch,
          angle,
          w,
          w,
          dist - reach,
          ink,
          0.72 * (1 - trail),
        )
      }
    }
    ink[0] = t
    pool.spill(x, 0, z, yaw, 0, 0, 1, 1, 1, ink, 1 - smooth(0.65, 1.4, t))
    const count = mobile ? 12 : 18
    for (let i = 0; i < count; i++) {
      const q = seed[i],
        k = seed[58 + i],
        lag = t - 0.058 * q
      if (lag < 0 || lag > 1.04) continue
      const u = 1 - (1 - clamp(lag * 2.24)) ** 3
      const angle = yaw + (TAU * (i + 0.32 * q)) / count + 0.28 * u
      const lift = u * (i % 2 ? 2.77 : 5.89) * (1 + 0.91 * q) * (1 - smooth(0.43, 1.06, t))
      const radius = u * (i % 2 ? 11.2 : 6.52) * (1 + 0.19 * k)
      ink[0] = lag
      ink[1] = k
      ink[2] = i % 2 ? 1 : -1
      pool.jet(x, 0.19, z, angle, 0, 0, (2.25 + 1.62 * q) * u, lift, radius, ink, fade)
    }
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1
      const n = mobile ? 5 : 7
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1),
          lag = t - 0.089 * k
        if (lag < 0) continue
        const open = 1 - (1 - clamp(lag * 2.23)) ** 3
        const angle = yaw + side * (2.46 - 0.99 * k + 0.18 * (1 - open))
        const lift = open * (12.45 - 9.33 * k) * (1 - smooth(0.49, 1.39, lag))
        ink[0] = lag
        ink[1] = i
        ink[2] = side
        pool.folio(
          x,
          0.41,
          z,
          angle,
          0,
          -side * (0.08 + 0.41 * k),
          open * (1.45 - 0.48 * k),
          lift,
          open * (6.8 + 6.47 * k),
          ink,
          1 - smooth(0.52, 1.23, lag),
        )
      }
    }
    // Torn fragments start behind the shock front. Gravity wins after
    // the first beat and stars tumble through the falling book leaves.
    for (let i = 0; i < (mobile ? 57 : 117); i++) {
      const q = seed[i + 163],
        v = seed[i + 281],
        h = seed[i + 392]
      const age = t - 0.17 * q
      if (age < 0) continue
      const angle = i * 2.39996
      const travel = 1 - (1 - clamp(age * (0.81 + 0.79 * v))) ** 3
      const dist = (3.12 + 10.1 * q) * travel
      const y = 0.31 + age * (6.4 + 17.1 * h - 14.6 * age)
      if (y <= 0) continue
      const alpha = smooth(0, 0.067, age) * (1 - smooth(0.53, 1.35 + 0.19 * h, age)) * smooth(0, 0.61, y)
      const w = (0.07 + 0.24 * v) * alpha
      const spin = (reduced ? 1 : 4) * age
      const X = x + dist * sin(angle),
        Z = z + dist * cos(angle)
      if (i % 3 === 0)
        pool.page(
          X,
          y,
          Z,
          angle + spin,
          2 * spin + v,
          angle,
          w * 2.83,
          w * 2.07,
          w * 1.93,
          i % 2 ? ivory : indigo,
          alpha,
        )
      else
        pool.star(
          X,
          y,
          Z,
          angle + spin,
          -age,
          angle * 0.38 + spin,
          w,
          w * (1.36 + 3.7 * kick),
          w,
          i % 3 === 1 ? sky : ivory,
          alpha,
        )
    }
  }
}
