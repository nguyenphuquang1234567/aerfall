import { CylinderGeometry, OctahedronGeometry } from 'three'
import { clamp, smooth } from '../combat'
import { rng } from '../mesh'
import { volume } from './witchfireVolume'

const { sin, cos, PI, exp }=Math
const tau=2*PI

// A closed relief extruded out of the pavement. The dark facets lift
// from the break and settle as the violet heat leaves the surface.
// Derive its boundary from the gameplay radius, in court metres.
function ground(layer,small){
  return layer('blast sites',12,new CylinderGeometry(1,1,1,small?44:72,1,false),`
    float radius=length(position.xz);
    float az=atan(position.z,position.x+.00001);
    float peak=.5+.5*cos(13.*az+params.y);
    float heave=smoothstep(0.,.106,params.x)*(1.-smoothstep(.129,.68,params.x));
    float lift=.026+heave*(.04+.137*peak)+.02*params.z;
    world.xz+=at.w*position.xz;
    world.y+=mix(-.04,lift*(.4+.6*radius),position.y+.5);
    local=vec3(position.x,radius,position.z);
  `,`
  void main(){
    float age=state.x,k=state.y,p=state.z;
    float edge=1.-smoothstep(13.62,13.73,length(world.xz+origin));
    if(edge<=.001||separation()<-.003)discard;
    vec2 q=local.xz;
    float r=length(q),d=1.-r;
    float a=atan(q.y,q.x+.00001);
    vec2 e=ink(q*.51+vec2(k,0.),.29*age);
    vec3 col; float cover;
    if(age<0.){
      float line=filament(d,.031);
      float fuse=filament(r-max(.0,1.-p),.011);
      float tooth=abs(fract(a*1.90986+.5)-.5);
      float teeth=filament(d-.094+.23*tooth,.014)*smoothstep(.3,.46,tooth);
      float star=max(.0,.18-r*(.51+abs(sin(2.*a+.37))));
      float corona=exp(-13.*abs(d));
      float urgency=smoothstep(.21,.97,p);
      float beat=smoothstep(-.26,-.06,age);
      col=vec3(.12,.001,.026)*(.32+e.x+.63*urgency);
      col+=vec3(1.21,.041,.083)*(.096*corona+.52*teeth+.26*fuse+.39*line);
      col+=vec3(1.39,.34,.09)*(line*.72+star*2.8)*(.62+.56*urgency);
      col+=vec3(1.1,.031,.026)*beat*(.13+.17*e.x);
      cover=.49+.89*line+.32*teeth;
    }else{
      float flash=(1.-smoothstep(.014,.084,age))*(1.-.63*quiet);
      float split=exp(-39.*abs(e.x-.474));
      float core=1.-smoothstep(.07,.73,r+.64*(.47-.64*e.x-.36*e.y));
      float soot=1.-smoothstep(.68,1.09,r+.57*(.46-e.x));
      float heat=1.-smoothstep(.06,.96,age);
      float fissure=filament(sin(7.*a+.86*e.y+1.8*e.x)+.17,.035);
      col=vec3(.019,.004,.036)*soot;
      col+=purple*(.64*split+.73*core+.47*fissure)*heat*soot;
      col+=vec3(.82,.12,1.9)*core*(.54+.75*split)*heat;
      col+=vec3(1.3,.76,3.5)*flash*soot*(.093+.95*core);
      cover=.93*soot;
    }
    gl_FragColor=vec4(col,min(cover,1.))*edge*state.w;
  }`)
}

// One three-dimensional combustion field per landing. The same warped
// sample drives density, emissive heat, the rolling smoke cap and its shaded
// underside. The ground cuts the ray as the fire mushrooms over the rim.
function pyre(layer,small){
  return volume(layer,'rolling fire',12,small?15:28,`
    float d=params.x;
    float rise=1.-exp(-10.*d);
    float spread=.46+.59*rise+.23*d;
    center.y+=at.w*(.12+.36*rise+.55*d);
    radii*=vec3(spread,.37+.65*rise+.36*d,spread);
  `,`
    float visibility(vec3 p){return state.w*sightline(p)*clearFloor(p);}
    vec4 medium(vec3 p){
      float d=state.x, seed=state.y;
      float wave=state.z;
      float radial=length(p.xz);
      vec3 base=vec3(p.x,p.y*.82,p.z);
      vec3 drift=vec3(.18,-.88,.081)*d;
      vec4 swirl=noiseAt(base*.68+drift+vec3(seed,.19,seed*.37));
      vec3 bent=base+swirl.yzx*.285;
      bent.xz+=vec2(p.z,-p.x)*(.27*swirl.w+.16*p.y);
      vec4 curl=noiseAt(bent*1.31+drift*1.42+vec3(.3,seed,.17));
      vec4 fringe=noiseAt(2.67*bent+curl.gbr*.41+drift*1.97);
      float grain=swirl.x+.78*curl.r+.35*curl.w+.34*fringe.w;
      float plume=length(vec3(bent.x,bent.y+.19,bent.z));
      // Fold the cap back inwards around a rising cup of hot gas.
      float cap=length(vec2(radial-.46+.22*swirl.g,p.y-.12+.3*swirl.b));
      float shape=min(plume-.61,cap-.275)+.46*grain;
      float flame=plume+.93*grain+.27*p.y+.17*swirl.w;
      float ember=1.-smoothstep(.16,.74,d);
      float fuel=1.-smoothstep(.25,.82,d);
      float hot=(1.-smoothstep(.205,.473,flame+.33*d))*fuel;
      float edge=1.-smoothstep(-.093,.014,shape);
      float cloud=1.-smoothstep(.32,.99,d);
      float soot=smoothstep(.047,.24,d)*cloud;
      vec3 shadow=mix(vec3(.012,.004,.032),vec3(.119,.101,.181),
        smoothstep(-.35,.7,p.y*.57+swirl.y+.37*grain));
      shadow+=vec3(.17,.021,.42)*ember*max(0.,.17-p.y);
      vec3 violet=mix(vec3(.12,.001,.43),vec3(.58,.036,2.27),smoothstep(.05,.74,hot));
      violet+=vec3(.97,.183,1.55)*smoothstep(.69,.996,hot);
      violet+=vec3(2.48,1.91,2.46)*(1.-smoothstep(.015,.276,flame+.44*d))*ember;
      vec3 color=mix(shadow,violet,smoothstep(.06,.82,hot));
      float ignition=wave*(1.-smoothstep(.3,.88,radial));
      color+=vec3(2.1,1.27,4.22)*ignition*(1.-.52*quiet);
      float mass=(3.28*soot+5.46*hot+ignition*2.4)*edge;
      color+=vec3(.26,.036,.91)*max(0.,.76-fringe.b)*hot;
      return vec4(color,mass*(1.-smoothstep(.63,.98,dot(p,p))));
    }`)
}

// Each finger of the initial burst has its own tilted ellipsoid and
// local flow. The column pinches, the tip detaches, then cools in flight.
function flares(layer,small){
  return volume(layer,'cinder jets',12*(small?5:8),small?10:17,`
    float len=length(arc.xyz);
    basis=aroundY(arc.xyz);
    center+=arc.xyz*.47;
    radii=vec3(at.w,.61*len+.28*at.w,at.w);
  `,`
    float visibility(vec3 p){return state.w*sightline(p)*clearFloor(p);}
    vec4 medium(vec3 p){
      float t=state.x,seed=state.y;
      float h=.5+.5*p.y;
      vec4 n=noiseAt(p*vec3(.736,1.05,.736)+vec3(.37*seed,seed-1.44*t,seed*.067));
      vec2 twist=vec2(sin(h*9.+seed-t*6.8),cos(h*7.+seed+t*3.52));
      vec4 flick=noiseAt(1.82*p+.42*n.rgb-vec3(0.,t*2.8,seed));
      vec2 q=p.xz+twist*(.098+.136*h)+n.bg*.61+flick.ga*.34;
      float radius=.69-.611*h+.083*sin(6.4*h+seed+t*7.);
      float r=length(q)+.48*n.r+.29*n.w+.27*flick.b;
      float body=1.-smoothstep(radius-.087,radius+.03,r);
      float heat=1.-smoothstep(.025,.55,r+.12*h+.078*t);
      vec3 col=mix(vec3(.033,.001,.233),vec3(.82,.12,2.36),heat);
      col+=vec3(2.12,.86,2.14)*smoothstep(.59,.87,heat);
      col+=vec3(2.7,1.63,2.78)*state.z*heat*(1.-.64*quiet);
      return vec4(col,(2.11+3.82*heat)*body*(1.-smoothstep(.57,.994,dot(p,p))));
    }`)
}

function fragments(layer,small){
  return layer('ejecta',12*(small?16:32),new OctahedronGeometry(1),`
    float theta=arc.w;
    mat3 frame=aroundY(arc.xyz);
    vec3 p=position;
    p.xz=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*p.xz;
    p.y*=params.z;
    p.z*=.72;
    world+=at.w*frame*p;
    local=frame*normal;
  `,`
    void main(){
      float h=state.y;
      vec3 rock=vec3(.018,.008,.043)+max(.0,local.y)*vec3(.127,.055,.23);
      vec3 col=rock+mix(vec3(1.73,.59,4.2),vec3(.71,.109,2.73),state.w)*h;
      paint(col,1.,state.x*clearFloor(world)*sightline(world));
    }`)
}

export function explosions(layer,small){
  const site=ground(layer,small)
  const fire=pyre(layer,small)
  const jet=flares(layer,small)
  const fleck=fragments(layer,small)
  const seed=Float32Array.from({length:2048},rng(27043))
  return (id,p,x,z,d,tell,hit,t)=>{
    const k=seed[id]*7
    const burn=(1-smooth(.61,1.08,d))*(1-smooth(3.88,4.23,t))
    if(!burn)return
    const progress=clamp((t-tell)/(hit-tell))
    if(t>=tell)site(x,.009,z,p.w,d,k,progress,burn*smooth(tell,tell+.13,t))
    if(d<0)return
    const hot=1-smooth(.012,.087,d)
    const shock=1-exp(-31*d)
    fire(x,.012,z,p.w,d,k,hot,burn)
    const n=small?5:8
    if(d<.54)for(let j=0;j<n;j++){
      const q=79*id+j
      const phi=k+((j+seed[q]*.48)*tau)/n
      const age=d/(.285+.253*seed[q+154])
      if(age>=1)continue
      const h=(1.28+1.94*seed[q+821])*shock
      const r=(.81+seed[q+909]*1.16)*shock
      const a=sin(phi)*r,b=cos(phi)*r
      const pull=.53*age*age
      const w=(.43+.56*seed[q+32])*(1-.69*age)
      jet(x+a*pull,.03+h*pull,z+b*pull,w,age,q*.84,hot,1-smooth(.44,1,age),a*(1-pull),h*(1-pull),b*(1-pull))
    }
    for(let j=0;j<(small?16:32);j++){
      const q=113*id+j
      const rock=j%5===0
      const phi=j*2.399+k
      const v=3.1+seed[q+142]*7.24
      const vel=1.26+seed[q+63]*4.8
      const h=d*(v-11.7*d)
      if(h<0)continue
      const dx=vel*sin(phi),dz=vel*cos(phi)
      const w=(rock?.104:.021)*(.46+seed[q+135])
      fleck(x+dx*d,h+.12,z+dz*d,w,burn*(1-smooth(.53,.84,d)),rock?.22*hot:.96,rock?1.93:4.75,+(j%5<2),
        dx,v-d*23.4,dz,q+d*13.)
    }
  }
}
