import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'

// The engraved seals split along eight compass bearings. Each bearing has
// a long, folded tongue of fire and a shorter barb peeling off its spine.
// Span, rise and bank are independent, so the far side can climb past
// Veyra while the near side tears along the floor under the camera.
export function brokenSeals(layer, small, random) {
  const tongue = layer(
    'eight torn seals',
    16,
    surface(small ? 26 : 48, small ? 8 : 16, (u, v) => [u, 2 * v - 1, 0]),
    `
      float u=position.x,v=position.y,seed=params.z,age=params.y;
      float lobe=max(0.,sin(3.141593*u));
      float bend=sin(5.3*u+seed+age*5.)+.37*sin(11.*u+2.*seed-age*9.);
      float a=arc.x+arc.w*(.31*u-.19*lobe)+.046*bend*lobe;
      vec2 axis=vec2(sin(a),cos(a)),tangent=vec2(axis.y,-axis.x);
      float radius=arc.y*(.042+u*(1.32-.32*u));
      float y=arc.z*u*(.41+.59*u);
      float width=at.w*pow(max(.0001,lobe),.75)*(.94-.14*u+.19*bend);
      float bank=arc.w*(.94-.72*u+.29*bend);
      float ridge=width*(.41*(1.-v*v)+.11*bend);
      world.xz+=axis*(radius-.56*ridge-v*width*sin(bank)*.59)+tangent*v*width*cos(bank);
      world.y+=y+ridge+v*width*sin(bank);
    `,
    `
    void main(){
      float u=local.x,v=local.y,seed=state.z,age=state.y;
      vec2 uv=vec2(.23*v+.029*sin(9.*u+seed)+seed,.53*u-1.51*age);
      vec2 n=ink(uv,.73*age+seed);
      vec2 f=ink(uv*vec2(4.9,1.67)+n*.19-vec2(.0,.72*age),1.91*age);
      float bend=.33*(n.x-.5)+.19*(f.r-.5);
      float x=v+bend;
      float fray=1.03*n.g+.75*f.y-.89;
      float rip=abs(x)-.31*fray+.092*sin(7.*v+seed+u*11.);
      float breakUp=smoothstep(.092,.53,age);
      float front=u-.15*fray+.28*rip;
      float mask=(1.-smoothstep(.52,.92,rip))*(1.-smoothstep(.83,1.06,front));
      float burn=u+.51*fray+.16*n.r+.12*cos(13.*v+9.*u+seed);
      float body=smoothstep(breakUp*1.42-.27,breakUp*1.42+.03,burn);
      float spine=exp(-39.*abs(x))+.51*exp(-54.*abs(x-.36*n.r));
      float fork=filament(x-.41*sin(3.14*u+.4*seed),.017)*smoothstep(.37,.61,f.g);
      float fringe=exp(-34.*abs(rip-.53));
      float plume=smoothstep(.37,.94,n.g+.59*f.x-.49*rip);
      float core=spine*(.38+.79*plume)+.45*fork;
      float heat=(1.-smoothstep(.06,.81,u+.29*fray))*(1.-smoothstep(.04,.23,age));
      vec3 c=mix(vec3(.009,.002,.036),vec3(.19,.023,.88),plume*plume);
      c+=vec3(.34,.079,.88)*plume*plume*plume+vec3(.91,.47,1.63)*fringe;
      c+=mix(vec3(.95,.53,2.61),vec3(2.74,.67,2.11),state.w)*(core+.77*heat*plume);
      c+=vec3(.93,1.04,1.35)*core*core;
      float cover=sightline(world)*smoothstep(2.1,5.6,length(cameraPosition-world));
      if(activeShelters>0){
        float rim=length(world.xz+origin-shelters[0].xy)-bounds[0].x;
        float cut=smoothstep(-.39,1.09,rim+.63*fray);
        cover*=mix(cut,1.,smoothstep(1.36,4.7,world.y));
      }
      float fade=state.x*body*mask*cover*(1.-.52*quiet);
      paint(c,.91,fade);
    }`,
    { side: T.DoubleSide },
  )
  return (at, yaw, age) => {
    if (age < 0 || age >= 0.57) return
    for (let i = 0; i < 8; i++) {
      const a = (TAU * (i + 0.5)) / 8
      const back = 0.5 - 0.5 * Math.cos(a)
      const bank = i < 4 ? 1 : -1
      const height = (0.67 + back * 10.46) * (0.76 + random[i + 78] * 0.57)
      for (let j = 0; j < 2; j++) {
        const t = age - 0.017 * random[512 + i] - 0.033 * j
        if (t <= 0) continue
        const grow = 1 - Math.exp(-27 * t)
        const rise = 1 - Math.exp(-14.1 * t)
        const reach = (9.41 + random[311 + i] * 3.66) * grow + 5.91 * t
        const width = (1.23 + random[i + 15] * 1.07) * grow
        tongue(
          at.x,
          0.19 + t * (0.4 + 3.89 * back),
          at.z,
          width * (j ? 0.53 : 1),
          (1 - smooth(0.21, 0.52, t)) * (j ? 0.76 : 0.93) * (0.61 + 0.56 * back),
          t,
          7.24 * i + j,
          j ? 1 : 0.13,
          yaw + a + bank * (0.12 * j - 0.19 * rise),
          reach * (j ? 0.67 : 1),
          height * rise * (j ? 1.28 : 0.87),
          bank * (j ? -0.97 : 1),
        )
      }
    }
  }
}
