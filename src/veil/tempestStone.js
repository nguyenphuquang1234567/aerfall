import * as T from 'three'
import { volume } from './witchfireVolume'

// Thin airborne dust over the actual foreground silhouette. A cut based
// only on the camera-to-player line punches through the sky between plumes.
export const stormSight = `
float stormSight(vec3 p){
  vec3 surface=world+(world-cameraPosition)*(separation()*gl_FragCoord.w);
  vec3 delta=surface-player;
  delta.y=max(0.,abs(delta.y)-.63);
  float hero=smoothstep(.34,.83,length(delta));
  return mix(.09,.83+.17*sightline(p),hero);
}
`

// Deform shared corners before computing the face normals. A smaller,
// faster-tumbling instance of the same basalt breaks away in the updraft.
function basalt(detail) {
  const rock = new T.IcosahedronGeometry(1, detail)
  const v = rock.getAttribute('position')
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const r = 0.95 + 0.095 * Math.sin(8 * x - 5 * z + 2 * y) + 0.076 * Math.sin(11 * y + 7 * z - 9 * x)
    v.setXYZ(i, r * x, r * y * 1.1, r * z * 0.94)
  }
  rock.computeVertexNormals()
  return rock
}

export function bombard(layer, small) {
  const crater = layer(
    'cooling crater',
    1,
    new T.CylinderGeometry(1, 0.97, 1, small ? 63 : 123, 1),
    `
    float r=length(position.xz);
    float a=atan(position.x,position.z+.00001);
    float lift=.11+.064*sin(27.*a)+.057*sin(43.*a);
    world.xz+=position.xz*at.w;
    world.y+=mix(-.1,.032+r*lift*(1.-smoothstep(.07,.91,params.y)),position.y+.5);
  `,
    `
    void main(){
      vec2 q=local.xz;
      float r=length(q);
      float a=atan(q.x,q.y+.00001);
      vec2 n=ink(q*1.1,.17*clockFire);
      float d=r+.21*(n.x-.5);
      float fault=abs(sin(11.*a+3.6*n.x+.42*sin(13.*r)));
      float heat=exp(-1.54*state.y);
      float cover=1.-smoothstep(.73,1.,d);
      vec3 col=vec3(.031,.014,.034)*(.31+n.r);
      col+=mix(purple,vec3(2.54,.39,.083),heat)*(.76*exp(-13.*fault)+exp(-91.*abs(n.x-.53))+.17*n.y)*(.19+heat);
      paint(col*cover,cover*1.06,state.x*(1.-smoothstep(13.57,13.72,length(world.xz+origin))));
    }`,
  )
  // Curl and break the tips of the ejecta plumes. A dense, unlit billow
  // against the luminous core makes the direction of the blast legible.
  const ash = volume(
    layer,
    'rolling ejecta',
    26,
    small ? 10 : 17,
    `
    basis=aroundY(arc.xyz);
    center+=.47*arc.xyz;
    radii=vec3(at.w,.64*length(arc.xyz)+.43*at.w,at.w);
    `,
    stormSight +
      `
    float visibility(vec3 p){return state.x*mix(stormSight(p),1.,state.w);}
    vec4 medium(vec3 p){
      float h=p.y*.5+.5;
      // Broaden the foot, then roll the leading edge back on itself.
      // Counterflow at the edges keeps the tips from reading like spikes.
      vec3 flow=vec3(state.y,-.57*clockFire,.14*clockFire);
      vec3 q=p*vec3(.66,1.06,.66);
      vec4 w=noiseAt(q+flow);
      q.y+=.38*dot(p.xz,p.xz);
      vec4 n=noiseAt(2.07*q+flow*1.42+w.yzw*.54);
      vec4 v=noiseAt(4.31*q+flow*1.94+n.gbr*.34);
      vec2 curl=p.xz+.27*w.zy+.14*n.rg;
      float r=length(curl);
      float grain=.53*w.x+.36*n.g+.22*v.b;
      float body=r+1.29*grain+.37*p.y*p.y-.12*cos(12.*h+.87*state.y);
      float dust=(1.-smoothstep(.41,.76,body))*(1.-smoothstep(.54,.995,dot(p,p)));
      float face=smoothstep(-.34,.69,w.y+.48*n.b+.29*v.r+.42*p.x-.31*p.z);
      float rim=smoothstep(.21,.77,body);
      vec3 c=mix(vec3(.006,.003,.017),vec3(.126,.064,.113),face*face);
      c+=vec3(.24,.116,.128)*rim*face*face;
      float glow=state.z*clamp(.76-h+.45*w.r+.31*n.g,0.,1.);
      c+=mix(vec3(.49,.097,.81),vec3(1.54,.32,.061),smoothstep(-.16,.26,w.g+n.r))*glow;
      return vec4(c,dust*3.14);
    }`,
  )
  // Each jet has a hot root, a rolling combustion front and a cooler cap.
  // The central jet burns amber. Only the sheared outer gas burns violet.
  const flame = volume(
    layer,
    'combustion front',
    23,
    small ? 14 : 24,
    `
    basis=aroundY(arc.xyz);
    float h=length(arc.xyz);
    center+=.56*arc.xyz;
    radii=vec3(at.w,h*.566+at.w*.38,at.w);
    `,
    stormSight +
      `
    float visibility(vec3 p){return state.x*mix(stormSight(p),1.,state.w);}
    vec4 medium(vec3 p){
      float seed=state.y,t=clockFire;
      float h=.5+.5*p.y;
      vec3 flow=vec3(seed,-1.92*t,seed*.29);
      vec4 w=noiseAt(p*vec3(.89,1.31,.89)+flow);
      vec4 n=noiseAt(p*vec3(1.47,1.95,1.47)+1.7*flow+.38*w.yzw);
      vec4 f=noiseAt(p*3.49+flow*2.53+n.yzw*.47);
      vec2 bend=w.yz*.44+n.bg*.33;
      float edge=length(p.xz+bend*(.76+h*.86))+.59*w.r+.42*n.g+.24*f.r;
      float d=edge+.34*h+.44*h*h;
      float cap=1.-smoothstep(.54,.986,dot(p,p));
      float hot=1.-smoothstep(.03,.47,d);
      float flame=1.-smoothstep(.33,.74,d);
      float body=1.-smoothstep(.42,.87,edge+.21*h);
      float ember=smoothstep(.21,.74,state.z+.73*w.b+.37*hot-.2*h);
      float ash=smoothstep(.48,.89,h+.68*w.r+.39*n.b);
      vec3 violet=mix(vec3(.113,.009,.496),vec3(1.14,.206,2.73),flame);
      vec3 amber=mix(vec3(.72,.063,.008),vec3(3.48,.42,.025),flame);
      vec3 fire=mix(violet,amber,ember);
      fire+=vec3(2.1,1.72,1.31)*hot;
      vec3 coal=mix(vec3(.006,.003,.016),vec3(.127,.056,.084),smoothstep(-.19,.48,w.g+n.x));
      coal+=vec3(.38,.031,.015)*flame*(1.-ash);
      vec3 c=mix(coal,fire,clamp(flame*(1.-ash)+.52*hot,0.,1.));
      c*=.57+.41*smoothstep(-.16,.12,f.r+n.b);
      return vec4(c,cap*(body*.56+2.94*flame));
    }`,
  )
  const rock = layer(
    'fractured basalt',
    312,
    basalt(0),
    `
    vec3 p=position*vec3(.86,params.z,.69);
    float a=params.y;
    p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
    p.xz=mat2(cos(a*1.72),sin(a*1.72),-sin(a*1.72),cos(a*1.72))*p.xz;
    world+=at.w*p;
  `,
    `
    void main(){
      vec3 n=normalize(cross(dFdx(world),dFdy(world))+vec3(.00001));
      float l=clamp(.38+.64*dot(n,vec3(-.51,.75,.4)),0.,1.);
      vec3 c=mix(vec3(.006,.003,.014),vec3(.154,.086,.115),l);
      float rim=smoothstep(.16,.84,-n.y+.24*n.z);
      c+=vec3(1.87,.289,.052)*state.w*rim*rim;
      c*=.44+.83*texture2D(grain,local.xy*.48+state.y*.017).r;
      paint(c,1.,state.x*sightline(world)*smoothstep(.69,2.3,length(cameraPosition-world)));
    }`,
    { solid: true },
  )
  const core = layer(
    'molten fault lines',
    1,
    basalt(small ? 3 : 6),
    `
    vec3 p=position;
    float a=clockFire*1.29;
    p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;
    p.xz=mat2(cos(a*.64),sin(a*.64),-sin(a*.64),cos(a*.64))*p.xz;
    world+=at.w*p;
    state.y=dot(p,arc.xyz);
  `,
    `
    uniform highp sampler3D gasField;
    void main(){
      vec3 n=normalize(cross(dFdx(world),dFdy(world))+vec3(.00001));
      vec3 view=normalize(cameraPosition-world+vec3(.00001));
      float flank=1.-abs(dot(n,view));
      vec4 v=texture(gasField,local*.45);
      vec4 s=texture(gasField,local*1.47+v.bra*.35);
      float r=abs(v.r-.47+.09*(s.g-.48));
      float molten=exp(-142.*r)+.25*exp(-64.*abs(v.b-.51))+.057*exp(-42.*r);
      float face=clamp(dot(n,vec3(-.63,.71,.14)),0.,1.);
      float lead=smoothstep(.41,1.19,-state.y+v.b*.19);
      vec3 c=mix(vec3(.006,.003,.013),vec3(.165,.101,.135),face)*(.46+.95*s.r);
      c+=mix(vec3(.103,.022,.308),vec3(3.78,.54,.137),.033+.967*lead)*(.48*flank*flank+2.42*molten+.12*lead);
      c+=vec3(2.76,1.04,.53)*lead*lead*(.16+flank*flank);
      c+=vec3(.57,.173,1.19)*flank*flank*(.49+v.b);
      paint(c,1.,state.x*mix(sightline(world),1.,state.w));
    }`,
    { solid: true },
  )
  return { rock, flame, ash, core, crater }
}
