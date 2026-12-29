import * as T from 'three'
import { smooth } from '../combat'
import { surface, TAU } from '../mesh'
import { volume } from './witchfireVolume'
import { pillarOffset, pillarDuration, pillarWidth } from './tempest'

// The seal stands in the casting plane. Its carved edge stays in world
// space when the player moves the camera. Only the star at its heart fires.
export function starPillar(layer, small, random, glint) {
  const seal = layer(
    'star and celestial script',
    1,
    new T.RingGeometry(0, 1.96, small ? 74 : 128, 1),
    `
      world+=at.w*vec3(local.x*arc.x,local.y,-local.x*arc.y);
    `,
    `
    // A different set of incisions per cell along the curved band.
    float letter(vec2 p, float seed){
      vec3 bit=step(vec3(.5),fract(seed*vec3(.179,.371,.613)));
      p.x*=1.-2.*bit.x;
      float stem=abs(p.x+.18-.14*p.y);
      float hook=abs(p.x-.28*abs(p.y+.15)-.016);
      float crossbar=abs(p.y+.46*p.x-.19);
      float serif=abs(p.y-.64*p.x+.26);
      float d=min(stem,max(hook,p.y-.34-bit.z*.48));
      d=min(d,max(crossbar,abs(p.x)-.26));
      d=min(d,max(serif,max(abs(p.x)-.21,.3-bit.y)));
      return (1.-smoothstep(.032,.13,d))*(1.-smoothstep(.31,.47,abs(p.y)));
    }
    void main(){
      float age=state.y;
      vec2 p=local.xy;
      float r=length(p);
      float a=atan(p.y,p.x+.00001);
      float u=fract(a*.15915494+.5-.011*age)*92.;
      vec2 n=ink(p*.67+vec2(-.04,.11)*age,.45*age);
      float grain=n.r+.44*n.g;
      float d=abs(r-1.);
      float script=letter(vec2(fract(u)-.5,(r-.967)*23.),floor(u));
      float rails=filament(d,.0037)+.56*filament(r-.939,.0018);
      rails+=.21*filament(r-.824,.0012)+.13*filament(r-.759,.0009)+.1*filament(r-.687,.0009);
      float glow=exp(-43.*d)+.43*exp(-9.*d);
      float dust=exp(-13.*d)*smoothstep(.92,1.18,grain);
      float dissolve=1.-smoothstep(.38,.68,age+.37*(grain-.67));
      float ring=state.x*dissolve*(.54+.53*grain);
      vec3 color=vec3(.27,.056,.97)*(.47*glow+1.34*dust);
      color+=vec3(1.63,.81,2.45)*(.88*rails+.62*script);
      color*=ring;
      // The star blooms across the inscription for two frames. Its
      // inner rays stretch along the two principal axes before the break.
      float light=state.z;
      float size=.11+.192*light;
      float star=exp(-2.8*r*r/(size*size));
      float axis=exp(-113.*min(abs(p.x),abs(p.y))/(.43+light));
      float fan=exp(-6.6*abs(sin(4.*a))*r/(.13+light));
      float sparks=exp(-8.6*abs(sin(8.*a))*r/(.14+light));
      float streak=(1.64*axis+.71*fan+.22*sparks)*exp(-r*2.7);
      color+=vec3(3.53,2.51,3.74)*light*(star+streak);
      color+=vec3(.64,.26,1.18)*light*exp(-2.48*r);
      float shock=abs(r-(.27+age*8.73)+.18*(n.r-.5));
      float vapor=exp(-14.*shock)*smoothstep(.01,.05,age)*(1.-smoothstep(.12,.19,age))*grain;
      color+=vec3(.58,.39,.92)*vapor;
      float cover=.39*rails*ring+.08*glow*ring+.39*vapor+.53*star*light;
      paint(color,cover,(1.-.52*quiet)*(1.-smoothstep(1.67,1.94,r)));
    }`,
    { side: T.DoubleSide },
  )

  // March a tall volume well beyond the top of the view. Its density
  // depends on distance from a rippling vertical spine, not the bounding
  // ellipsoid. Shrinking that hull preserves the samples in the last thread.
  const beam = volume(
    layer,
    'violet pillar',
    1,
    small ? 16 : 27,
    `
      center.y+=11.;
      radii=vec3(at.w,26.,at.w);
    `,
    `
    float visibility(vec3 p){return state.x*(1.-.39*quiet)*mix(.38,1.,sightline(p));}
    vec4 medium(vec3 p){
      float t=state.y, h=11.+26.*p.y;
      vec3 flow=vec3(1.06*p.x,.086*h-1.22*t,1.06*p.z);
      vec4 n=noiseAt(flow+vec3(.48,.16,.81));
      vec4 q=noiseAt(flow*vec3(2.3,1.72,2.3)+n.yzw*.21+vec3(0.,-.66*t,.31));
      vec4 f=noiseAt(flow*vec3(6.9,2.01,6.9)+.23*q.rgb+vec3(.21,-1.61*t,.18));
      float root=exp(-max(0.,h)*1.16);
      vec2 bend=.13*n.xz+.062*q.zy;
      float r=length(p.xz+bend)/(.89+.59*root+.074*sin(1.97*h-17.4*t+n.y*3.));
      float d=r+.19*n.g+.091*q.g+.039*f.a;
      float marrow=1.-smoothstep(.065,.184,d);
      float shell=1.-smoothstep(.16,.42,d+.39*q.x+.14*f.g);
      float plume=1.-smoothstep(.14,.71,r+.55*n.w+.38*q.b+.29*f.r);
      float mist=exp(-2.97*r);
      float filament=smoothstep(.14,.46,f.r+.55*q.z)*plume;
      float density=marrow*13.+shell*.69+plume*.28+filament*2.23+mist*.57;
      density*=1.-smoothstep(.71,.997,dot(p,p));
      vec3 body=mix(vec3(.094,.024,.63),vec3(.87,.24,1.37),.39+.71*n.r+.54*q.x);
      body+=vec3(.48,.16,.68)*plume+vec3(1.16,.54,.77)*shell;
      body+=vec3(1.71,1.19,1.21)*filament;
      vec3 c=mix(body,vec3(3.61,2.83,4.16),marrow);
      c+=vec3(.93,.47,1.08)*root*plume;
      return vec4(c,density);
    }`,
  )

  // Unequal slivers race up the sides, then break loose in the air.
  // Signed radial distance keeps the narrower hot lane inside each sliver.
  const shards = layer(
    'rising glass',
    224,
    surface(small ? 5 : 9, 6, (u, v) => [Math.cos(TAU * v), 2 * u - 1, Math.sin(TAU * v)]),
    `
      float h=position.y;
      float taper=max(0.,1.-h*h);
      vec3 p=position*vec3(at.w*taper,params.z,at.w*taper);
      vec3 eye=cameraPosition-at.xyz;
      if(params.w<.5){
        float kink=sin(h*3.3+params.y*96.+clockFire*6.);
        p.xz+=arc.xy*(h+.31*kink);
        world+=p;
      }else{
        mat3 basis=aroundY(arc.xyz);
        world+=basis*p;
        eye=transpose(basis)*eye;
      }
      local.x=dot(position.xz,normalize(vec2(-eye.z,eye.x)+vec2(.00001)));
    `,
    `
    void main(){
      float r=local.x*local.x+local.y*local.y;
      float tip=exp(-10.8*r);
      float edge=exp(-3.62*r)*(1.-smoothstep(.56,.97,r));
      vec2 n=ink(vec2(.21*local.x+state.y,.26*local.y-.76*clockFire),clockFire*.73);
      float shard=mix(.17+1.57*n.x,.13+1.56*n.y,state.w);
      vec3 c=mix(vec3(.27,.057,.96),vec3(1.38,.36,.87),state.y);
      paint(c*edge+vec3(1.41,1.07,1.91)*tip,.22*edge,shard*state.x*(1.-.57*quiet)*smoothstep(1.,3.,length(world-cameraPosition)));
    }`,
    { side: T.DoubleSide },
  )

  // Low rolling mist is left behind by the fast pressure front. Its lit
  // edge stays close to the floor while the top eddies rise and disperse.
  const mist = volume(
    layer,
    'pillar ground mist',
    16,
    small ? 8 : 13,
    `
    radii*=vec3(1.,params.z,.84);
  `,
    `
    float visibility(vec3 p){return state.x*sightline(p)*clearFloor(p);}
    vec4 medium(vec3 p){
      vec3 flow=vec3(.09*clockFire,-.26*clockFire,state.y);
      vec4 n=noiseAt(p*vec3(.68,.39,.67)+flow);
      vec4 f=noiseAt(p*1.47+.47*n.gbr+1.8*flow);
      float d=dot(p,p)+.99*n.r+.69*f.g+.18*p.y;
      float density=(1.-smoothstep(.02,.65,d))*(1.-smoothstep(.58,.99,dot(p,p)));
      float light=smoothstep(-.52,.61,.43*p.y+n.b+.47*f.a);
      vec3 c=mix(vec3(.014,.009,.04),vec3(.37,.251,.48),light*light);
      c+=state.w*vec3(.68,.28,.89)*(.49+n.g);
      return vec4(c,density*1.37);
    }`,
  )

  return (yaw, age, quiet) => {
    if (age < -0.87 || age >= pillarDuration + 0.58) return
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    const x = -s * pillarOffset,
      z = -c * pillarOffset
    if (age < 0.87) {
      const summon = smooth(-0.87, -0.34, age)
      const star = smooth(-0.62, -0.19, age) * (1 - smooth(0, 0.113, age))
      const flash = Math.exp(-(((age + 0.022) / 0.062) ** 2))
      seal(x, 7.43, z, 6.52 * (0.87 + 0.13 * summon), summon, age, 0.67 * star + 1.51 * flash, 0, c, s, 0)
    }
    if (age < 0) return
    const width = pillarWidth(age)
    if (age < pillarDuration) {
      const kick = 1 + 0.22 * Math.exp(-age * 15) + 0.046 * Math.sin(16 * age)
      beam(x, 0, z, 3.53 * width * kick, 1, age, 0, 0)
      const power =
        (1 - smooth(pillarDuration - 0.55, pillarDuration - 0.018, age)) * smooth(0, 0.07, age)
      for (let i = 0; i < (small ? 49 : 112); i++) {
        const phase = (random[i + 55] + age * (0.58 + 0.96 * random[i + 206])) % 1
        const a = i * 2.4 + 0.36 * age
        const r = (0.64 + 1.97 * random[i + 370] ** 2) * (0.86 + 0.39 * phase) * width
        const y = phase * (14.2 + 8.2 * random[i + 620])
        const length = 0.43 + 2.04 * random[i + 797] ** 2
        const alpha = power * Math.sin(Math.PI * phase) * (0.19 + 0.61 * random[i + 212])
        shards(
          x + r * Math.sin(a),
          y,
          z + r * Math.cos(a),
          0.081 + 0.37 * random[i + 123] ** 2,
          alpha,
          random[i + 459],
          length,
          0,
          0.06 * Math.sin(a),
          0.089 * Math.cos(a),
        )
      }
    }
    if (age < 1.33)
      for (let i = 0; i < (small ? 43 : 110); i++) {
        const t = age - 0.18 * random[1200 + i]
        if (t < 0) continue
        const a = i * 2.4,
          u = Math.sin(a),
          v = Math.cos(a)
        const reach = (1 - Math.exp(-2.4 * t)) * (8.81 + random[71 + i] * 9.8)
        const forward = (random[i + 239] - 0.16) * reach * 0.72
        const drift = 7.3 + reach * 0.54 * v
        const fade = smooth(0, 0.12, t) * (1 - smooth(0.54, 1.15, t)) * (0.09 + 0.39 * random[i + 738])
        shards(
          x + u * c * reach + s * forward,
          drift,
          z - u * s * reach + c * forward,
          0.029 + 0.104 * random[i + 62],
          fade,
          0.01,
          0.12 + random[317 + i] * 0.49,
          1,
          u * c + s * 0.41,
          0.54 * v,
          -u * s + c * 0.41,
        )
      }
    const wake = smooth(0.006, 0.18, age) * (1 - smooth(1.23, pillarDuration + 0.25, age))
    for (let i = 0; i < (small ? 8 : 16); i++) {
      const a = i * 2.4 + yaw,
        r = (1 - Math.exp(-4.9 * age)) * (2.21 + random[1702 + i] * 7.41) + age * (0.67 + random[i + 64])
      const w = 1.85 + 2.32 * random[i + 37] + 0.26 * age
      const side = smooth(0.02, 0.71, Math.abs(Math.sin(a - yaw)))
      const h = (0.18 + 0.41 * age) * (0.16 + 1.48 * random[176 + i])
      mist(
        x + r * Math.sin(a),
        h,
        z + r * Math.cos(a),
        w,
        wake * (0.08 + 0.61 * side),
        i * 2.76,
        0.22 + 0.17 * age + 0.14 * random[i + 516],
        Math.exp(-0.39 * r),
      )
    }
    // Carry glints up and out past the collapse without restarting the cast.
    const cloud =
      smooth(0.02, 0.43, age) * (1 - smooth(pillarDuration - 0.02, pillarDuration + 0.58, age))
    const shed = smooth(pillarDuration - 0.67, pillarDuration + 0.12, age)
    for (let i = 0; i < (small ? 114 : 284); i++) {
      const u = (random[990 + i] + age * (0.31 + 0.32 * random[i + 1413])) % 1
      const a = i * 2.4 + age * 0.21
      const r = 0.51 + (0.84 + random[i + 1872] * 3.4) * (u + 0.68 * shed)
      const h = 0.19 + u * (9.3 + 6.1 * random[i + 1239])
      const w = 0.013 + 0.037 * random[533 + i] ** 2
      const light = cloud * Math.sin(Math.PI * u) * (0.47 + 1.32 * shed) * (quiet ? 0.52 : 1)
      glint(
        x + Math.sin(a) * r,
        h,
        z + Math.cos(a) * r,
        w,
        light,
        -0.17,
        2.48,
        -0.39,
        0.4 * Math.sin(a),
        1,
        0.4 * Math.cos(a),
      )
    }
  }
}
