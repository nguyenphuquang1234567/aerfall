import * as T from 'three'
import { brush, contact } from './filigree'

// Shared dynamic buffers. Only the leading active instances are submitted.
// 'at' and 'to' stay in rebased scene space, exactly like the hand sockets.
function pool(parent, uniforms, title, base, count, order, vertex, fragment, additive = false) {
  const geo = new T.InstancedBufferGeometry().copy(base)
  base.dispose()
  const data = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  const tip = data.clone(),
    style = data.clone()
  geo.setAttribute('at', data.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('to', tip.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('style', style.setUsage(T.DynamicDrawUsage))
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `
      attribute vec4 at,to,style;
      varying vec4 params;
      varying vec3 place;
      varying vec2 v;
      uniform float elapsed;
      void main(){
        params=style;
        v=uv;
        ${vertex}
        gl_Position=projectionMatrix*viewMatrix*vec4(place,1.);
      }`,
    fragmentShader: `
      ${contact}
      ${brush}
      uniform float elapsed,flash;
      uniform vec4 scar;
      uniform mat4 projectionMatrix;
      uniform vec2 axis;
      varying vec4 params;
      varying vec3 place;
      varying vec2 v;
      float safe(vec3 p){
        if(scar.w<.001)return 1.;
        vec2 q=p.xz-scar.xy;
        float dist=length(vec2(dot(q,axis),max(0.,abs(dot(q,vec2(axis.y,-axis.x)))-scar.z)));
        return mix(1.,smoothstep(1.81,2.22,dist),scar.w);
      }
      void main(){
        float depth=separation();
        if(depth<-.008) discard;
        float a=1.;
        vec3 c=vec3(0.);
        ${fragment}
        // The sky can fill the screen. Keep the boots and silhouette
        // readable even looking right along a ray or through several fires.
        vec4 hero=viewMatrix*vec4(player,1.);
        if(elapsed>7.29&&hero.z<-.1){
          vec2 delta=(gl_FragCoord.xy/size*2.-1.)*(-hero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-hero.xy;
          float open=smoothstep(.42,1.12,length(delta*vec2(1.,.46)));
          a*=.018+.982*open;
        }
        if(a<.002)discard;
        gl_FragColor=vec4(c,clamp(a,0.,1.));
      }`,
  })
  const o = new T.Mesh(geo, mat)
  o.frustumCulled = false
  o.name = 'Dark Flame · ' + title
  o.renderOrder = order
  parent.add(o)
  let n = 0
  return {
    begin() {
      n = 0
    },
    add(x, y, z, r, X, Y, Z, w, j, k, l, m) {
      if (n >= count) return
      data.setXYZW(n, x, y, z, r)
      tip.setXYZW(n, X, Y, Z, w)
      style.setXYZW(n, j, k, l, m)
      n++
    },
    end() {
      geo.instanceCount = n
      o.visible = n > 0
      if (n) data.needsUpdate = tip.needsUpdate = style.needsUpdate = true
    },
  }
}

const billboard = `
  v=position.xy;
  vec2 p=v*vec2(at.w,to.w);
  float s=sin(to.x), c=cos(to.x);
  vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
  vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
  place=at.xyz+right*(c*p.x-s*p.y)+up*(s*p.x+c*p.y);
`
const sparks = `
  float r=length(v);
  if(r>1.) discard;
  float arm=abs(v.x*v.y);
  float star=exp(-arm*173.)*(1.-smoothstep(.06,.86,r));
  float eye=exp(-6.7*r);
  c=mix(vec3(.63,.046,2.07),vec3(2.14,.331,.041),params.y);
  c+=vec3(3.1,1.76,2.54)*exp(-12.*r);
  a=params.x*(eye+params.z*star*.64+params.w*exp(-3.*r))*(1.-smoothstep(.71,1.,r));
  a*=smoothstep(-.01,.074,depth)*sightline(place);
`
const vapour = `
  vec2 q=v;
  float seed=params.z, age=params.w;
  vec2 flow=ink(q*vec2(.26,.163)+vec2(seed,-elapsed*.26),age*.71+seed);
  vec2 f=ink(q*vec2(.44,.29)+flow*.42+vec2(seed,-elapsed*.49),seed+elapsed*.75);
  float soot=.64*flow.x+.22*f.x+.14*f.y;
  float fire=params.y;
  q.x+=(flow.y-.51)*(.28+.41*fire);
  q.x*=1.+.49*fire*v.y;
  float density=1.-length(q)+.94*(soot-.53);
  float lip=exp(-13.*abs(density-.25));
  float plume=smoothstep(-.03,.49,density);
  float heat=smoothstep(.06,.89,density-.44*v.y+.3*(f.x-.5));
  // Smoke gets a cool rim from above and firelight from the foundation.
  c=mix(vec3(.012,.004,.025),vec3(.15,.086,.165),.27+.68*soot+.16*v.y);
  c+=vec3(.194,.023,.39)*(.29+flash)*(.6*lip+.49*heat);
  vec3 plasma=mix(vec3(.019,.002,.063),vec3(.24,.007,.69),smoothstep(.16,.52,heat));
  plasma+=vec3(.63,.093,1.14)*(heat*heat*.69+lip*.56)+vec3(.68,.23,1.01)*smoothstep(.79,.99,heat);
  c=mix(c,plasma,fire);
  a=plume*(1.-smoothstep(.74,1.,length(v)))*params.x;
  a*=smoothstep(-.012,.41,depth)*sightline(place)*safe(place);
`
// A narrowing pressure core surrounded by two ribbons of sheared, hot gas.
// The last vertex of every centreline lands on the footprint, even at the rim.
const shaft = `
  float k=style.w;
  float r=uv.x*6.2831853;
  float h=uv.y*to.w;
  vec3 dir=normalize(to.xyz-at.xyz+vec3(.00001));
  vec3 side=normalize(cross(dir,vec3(.89,.21,.34))+vec3(.00001));
  vec3 up=cross(side,dir);
  float drift=style.y+elapsed*6.-h*11.;
  float wave=sin(h*3.14159265);
  float twist=drift*.63+style.y*1.22;
  vec3 spiral=side*cos(twist)+up*sin(twist);
  float width=at.w*(.58+.61*h)*(.93+.19*sin(drift*3.7)+.084*sin(8.*r-drift));
  vec3 displacement=spiral*at.w*(.26+1.26*k)+side*.057*sin(h*11.+style.y+elapsed*7.);
  place=mix(at.xyz,to.xyz,h)+displacement*wave+width*(cos(r)*side+sin(r)*up);
  params.z=dot(normalize(cameraPosition-place+vec3(.0001)),side*cos(r)+up*sin(r));
  v.y=h;
`
const plasma = `
  if(params.z<-.024)discard;
  float key=params.y;
  float h=v.y;
  vec2 q=vec2(v.x+key+.15*sin(h*8.-elapsed*6.),h*1.7-elapsed*3.1);
  vec2 curl=ink(q,elapsed*1.21+key);
  vec2 grit=ink(q*vec2(3.,1.45)+.31*curl,elapsed*1.71);
  float ribbon=abs(sin(9.42*v.x+6.1*h-5.*elapsed+curl.x*3.2));
  float arc=.54*curl.x+.27*grit.x+.22*curl.y;
  float edge=1.-smoothstep(.22,.67,params.z);
  float core=smoothstep(.24,.94,params.z+.63*(arc-.5));
  float shred=smoothstep(.35,.57,arc+.13*ribbon-.19*edge);
  float inner=1.-params.w;
  c=mix(vec3(.152,.009,.34),vec3(.58,.068,1.77),shred);
  c+=vec3(1.75,.92,1.95)*inner*(core+.44*grit.y)*(.68+.7*arc);
  c+=vec3(.68,.14,1.23)*ribbon*arc;
  a=params.x*(.92-.29*params.w)*mix(shred,.91,inner*.86)*smoothstep(-.03,.4,params.z);
  a*=sightline(place)*smoothstep(-.01,.1,depth)*safe(place);
`
const rubble = `
  vec3 p=position*vec3(.63+to.x,.57+to.y,.33+to.z);
  float s=sin(to.w),c=cos(to.w);
  p.xz=mat2(c,-s,s,c)*p.xz;
  float u=sin(style.y),w=cos(style.y);
  p.yz=mat2(w,-u,u,w)*p.yz;
  place=at.xyz+p*at.w;
`
const rock = `
  vec3 n=normalize(cross(dFdx(place),dFdy(place))+vec3(.0000001));
  float side=abs(dot(n,vec3(.69,.61,.37)));
  c=mix(vec3(.015,.004,.025),vec3(.25,.119,.27),side*side);
  c+=vec3(1.13,.14,1.94)*params.z*smoothstep(.42,.96,side);
  c+=vec3(1.32,.31,.075)*params.w*side;
  a=params.x*sightline(place)*safe(place);
`
const bed = `
  place=at.xyz+vec3(position.x,0.,position.y)*at.w;
  v=position.xy;
`
const fault = `
  float r=length(v);
  if(r>1. || length(place.xz+origin)>13.72)discard;
  vec2 p=v+.002;
  float angle=atan(p.y,p.x);
  float d=params.y;
  vec2 f=ink(place.xz*.176,elapsed*.18);
  float tracks=sin(angle*6.+params.z+f.x*3.3+1.73*sin(13.*r));
  float split=filament(tracks,.057)*(1.-smoothstep(.4,1.,r));
  float cut=abs(r-.73+.24*(f.y-.49)+tracks*.04);
  float fire=exp(-5.4*d);
  float lava=1.-smoothstep(.25,.77,r+f.x*.31);
  c=vec3(.013,.002,.029)+vec3(.29,.014,.69)*(.72*lava+.73*exp(-18.*cut)+split);
  c+=vec3(1.24,.22,1.64)*(.47*split+.28*lava+.38*fire);
  a=params.x*(1.-smoothstep(.56,1.,r))*(.58+.36*f.x)*safe(place);
`
export function firestorm(parent, u, small) {
  const plane = () => new T.PlaneGeometry(2, 2)
  const gas = pool(parent, u, 'ash', plane(), small ? 156 : 286, 4, billboard, vapour)
  const stars = pool(parent, u, 'embers', plane(), small ? 480 : 980, 9, billboard, sparks, true)
  const lance = pool(
    parent,
    u,
    'lances',
    new T.PlaneGeometry(1, 1, small ? 10 : 18, small ? 22 : 40),
    28,
    6,
    shaft,
    plasma,
  )
  const blocks = pool(
    parent,
    u,
    'masonry',
    new T.IcosahedronGeometry(1),
    small ? 108 : 236,
    7,
    rubble,
    rock,
  )
  const ground = pool(parent, u, 'fractures', plane(), 32, 1, bed, fault)
  const all = [gas, stars, lance, blocks, ground]
  return {
    start() {
      for (const p of all) p.begin()
    },
    finish() {
      for (const p of all) p.end()
    },
    star(x, y, z, w, alpha, warm = 0, spike = 0, bloom = 0.25, h = w, roll = 0) {
      if (alpha > 0.003) stars.add(x, y, z, w, roll, 0, 0, h, alpha, warm, spike, bloom)
    },
    puff(x, y, z, w, h, alpha, fire, seed, t, roll) {
      if (alpha > 0.006) gas.add(x, y, z, w, roll, 0, 0, h, alpha, fire, seed, t)
    },
    ray(from, to, r, head, power, seed) {
      if (power < 0.003 || head < 0.001) return
      lance.add(from.x, from.y, from.z, r * 2.41, to.x, to.y, to.z, head, power, seed, 0, 1)
      lance.add(from.x, from.y, from.z, r * 0.74, to.x, to.y, to.z, head, power, seed, 0, 0)
    },
    blocks,
    ground,
  }
}

// The seventh strike sets the court alight. March in world coordinates so
// depth, the arena rim and the entire capsule carve the same sheet of fire.
export function conflagration(group, u, small) {
  const geo = new T.BoxGeometry(27.5, 5.6, 27.5).translate(0, 2.8, 0)
  const material = new T.ShaderMaterial({
    uniforms: { ...u, age: { value: -1 } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: T.BackSide,
    vertexShader: `
      varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
    `,
    fragmentShader: `
      ${contact}
      uniform mat4 projectionMatrix;
      uniform float age;
      uniform sampler2D grain;
      uniform vec4 scar;
      uniform vec2 axis;
      varying vec3 world;
      void main(){
        vec3 dir=normalize(world-cameraPosition+vec3(.00001));
        vec2 uv=gl_FragCoord.xy/size;
        float z=10.8/max(.001,180.-179.94*texture2D(depthMap,uv).r);
        float lengthToBox=length(world-cameraPosition);
        float ground=min(lengthToBox,z*lengthToBox*gl_FragCoord.w);
        float start=max(.0,(cameraPosition.y-5.6)/max(.01,-dir.y));
        if(start>=ground)discard;
        const int steps=${small ? 11 : 20};
        float ds=(ground-start)/float(steps);
        float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec3 p=cameraPosition+dir*(start+(.21+.58*phase)*ds);
        float pressure=smoothstep(.0,.093,age)*(1.-smoothstep(.135,.345,age));
        vec3 scatter=vec3(0.);
        float transmission=1.;
        for(int i=0;i<steps;i++,p+=ds*dir){
          vec2 q=p.xz+origin;
          if(dot(q,q)>188.45||p.y<0.)continue;
          vec2 line=p.xz-scar.xy;
          float gap=length(vec2(dot(line,axis),max(.0,abs(dot(line,vec2(axis.y,-axis.x)))-scar.z)))-1.82;
          if(gap<.0)continue;
          // Fuel wells up on the banks of the scar. Split broad fronts
          // into sharper tongues moving faster at their tips.
          float up=p.y-age*6.;
          vec2 st=q*.097+vec2(.051,.017)*up;
          vec4 n=texture2D(grain,st);
          vec2 drift=(n.ba-.5)*.23;
          vec2 f=texture2D(grain,2.31*st+drift-vec2(.026,.107)*up).rg;
          float fine=texture2D(grain,st.yx*4.73+drift*2.92+f*.11).r;
          float wave=.58*n.x+.31*f.x+.18*fine;
          float rim=exp(-gap*2.);
          float height=pressure*(.24+4.37*smoothstep(.42,.76,wave)+.84*rim);
          float heat=height-p.y+1.34*(f.y-.5);
          float gas=smoothstep(-.23,.52,heat)*smoothstep(.0,.34,gap);
          float bright=smoothstep(.05,1.76,heat);
          float curl=exp(-6.*abs(heat-.37));
          vec3 col=mix(vec3(.021,.003,.051),vec3(.25,.013,.62),.76*bright+.12*fine);
          col+=vec3(.39,.063,.88)*(curl+rim+.29*f.y);
          col+=vec3(1.18,.32,1.36)*bright*smoothstep(.56,.75,wave);
          float alpha=1.-exp(-ds*gas*(1.43+wave));
          scatter+=transmission*alpha*col;
          transmission*=1.-alpha;
          if(transmission<.025)break;
        }
        float alpha=1.-transmission;
        vec4 hero=viewMatrix*vec4(player,1.);
        vec2 delta=(uv*2.-1.)*(-hero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-hero.xy;
        float clear=smoothstep(.36,1.13,length(delta*vec2(1.,.51)));
        gl_FragColor=vec4(scatter/max(.001,alpha),alpha*clear*min(1.,pressure*2.4)*(.89-.19*quiet));
      }
    `,
  })
  const o = new T.Mesh(geo, material)
  o.name = 'Dark Flame · field'
  o.renderOrder = 5
  group.add(o)
  return (f, age) => {
    o.visible = age >= 0 && age < 0.345
    if (!o.visible) return
    o.position.set(-f.ox, 0, -f.oz)
    material.uniforms.age.value = age
  }
}
