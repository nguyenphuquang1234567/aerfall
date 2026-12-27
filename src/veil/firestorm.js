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
      varying vec3 flight;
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
      varying vec3 flight;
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
// The narrow point and its peeling wake share a curved path through the world.
// Sample the path more densely at the travelling tip. The last sample cannot
// wander off a locked target, even when the camera looks along the flight.
const shaft = `
  float layer=style.w;
  bool hand=layer>=2.;
  float h=to.w*(hand?uv.y*uv.y:uv.y*(2.-uv.y));
  vec3 d=to.xyz-at.xyz;
  float len=max(.001,length(d));
  vec3 tangent=d/len;
  vec3 right=normalize(cross(tangent,cameraPosition-at.xyz)+vec3(1.e-5));
  vec3 normal=cross(right,tangent);
  vec3 axis=normalize(cross(tangent,vec3(.19,.37,.89))+vec3(.00001));
  vec3 crossAxis=cross(tangent,axis);
  float key=style.y;
  float s=h*len;
  float spin=key*2.37+s*1.16-elapsed*8.3;
  float flutter=sin(1.71*spin+.81*sin(spin+key));
  float span=4.*h*(1.-h);
  float back=(to.w-h)*len;
  float scale=at.w;
  vec3 centre=at.xyz+h*d;
  if(hand){
    // The palm is a pinched nozzle. As the jet expands, two sheets of
    // flame split away in depth, shear against the wind and break up.
    float branch=layer-3.;
    float spread=.074+3.37*h;
    float open=1.-exp(-s*1.12);
    float fan=branch*(.52+.23*sin(spin*2.31+branch)+.13*flutter)+.1*flutter;
    centre+=open*spread*(right*fan+normal*branch*(.58+.22*cos(spin)));
    scale*=spread*(layer==3.?1.18:.81);
    scale*=.91+.12*flutter+.061*sin(spin*4.);
  }else{
    float bend=span*(.064+.083*sin(key*4.12));
    centre+=bend*(axis*cos(key*6.)+crossAxis*sin(key*6.));
    centre+=span*(.025*flutter*axis+.032*cos(spin)*crossAxis);
    scale*=min(1.,.017+back*1.31);
    if(layer>.5){
      float split=smoothstep(.015,.22,back)*(.16+.84*span);
      centre+=split*scale*(.16*sin(spin)*axis+.14*cos(spin)*crossAxis);
    }
  }
  // The sheet banks in depth, keeping the tail distinct on oblique views.
  float side=2.*uv.x-1.;
  place=centre+scale*side*(right+normal*(.21*sin(spin)+.15*side));
  v=vec2(side,h);
  flight=vec3(to.w,back,len);
`

// White at the compressed leading edge only. Violet strands stretch down
// the velocity field, exposing the sky through gaps in their indigo skirts.
const plasma = `
  float seed=params.y, age=params.z, layer=params.w;
  float h=v.y, back=flight.y, s=h*flight.z;
  float x=v.x;
  bool hand=layer>=2.;
  float travel=s-elapsed*(hand?4.3:14.8);
  vec2 uv=vec2((hand?.228:.068)*travel+seed,.63*x+.031*travel);
  vec2 flow=ink(uv*.71,elapsed*.83+seed);
  vec2 fleck=ink(uv*vec2(2.47,1.53)+.19*flow,elapsed*1.31);
  // The atlas' green channel has long fibres parallel to the motion.
  float fibre=texture2D(grain,uv*vec2(1.18,.65)+.13*flow).g;
  float fuel=.48*flow.x+.28*fleck.x+.24*fibre;
  float wind=.57*(flow.x-.5)+.19*(fleck.y-.5);
  float tube=abs(x);
  float strength=params.x;
  if(hand){
    float branch=abs(layer-3.);
    float fan=1.-exp(-s*1.54);
    float front=1.-smoothstep(.72,.997,h/max(.001,flight.x));
    float fade=1.-smoothstep(.04,.26,age+.074-.046*s);
    float burn=.57*fuel+.43*flow.y;
    float fold=sin(4.6*x+travel*1.42+6.9*flow.x+seed);
    float drift=wind+.087*fold+.21*(fleck.x-.5);
    float d=abs(x-drift*(.32+1.17*fan));
    float thick=(.28+.11*fan)*(.56+.79*burn);
    float cut=d-thick+(.48+.114*fan-burn)*(.78+1.24*fan);
    float fray=1.-smoothstep(-.16,.12,cut);
    float edge=exp(-20.*abs(cut+.068));
    float pulse=smoothstep(.28,.61,burn+.1*fold-.102*fan);
    float hot=exp(-d*(5.3+2.8*branch))*(.51+.86*pulse);
    hot*=max(.0,1.-.76*fan-.29*branch)*(1.-.84*fan*(1.-fray));
    float sparks=pow(max(.0001,smoothstep(.48,.77,fibre)),2.)*fray;
    c=mix(vec3(.031,.007,.19),vec3(.39,.085,1.61),.72*fray);
    c+=vec3(.67,.21,1.35)*(edge*.42+pulse*.44+sparks*.49);
    c+=vec3(3.2,1.86,2.41)*hot+vec3(.65,.27,.56)*sparks;
    a=(.06*exp(-2.07*tube)+fray*(.37+.49*pulse)+.74*hot)*front*fade;
    a*=1.-.18*branch;
  }else{
    float k=back/max(.74,min(1.53,flight.z*.094));
    float widening=smoothstep(0.,.14,k);
    float head=widening*exp(-1.76*k);
    float tail=exp(-.53*k);
    float wick=smoothstep(.02,.12,k);
    float wave=sin(7.52*flow.x+1.62*travel+seed);
    float d=abs(x-(wind+.037*wave)*smoothstep(.03,.62,k));
    float flare=.065*wick+.21*tail*wick+.176*head;
    float shred=(fuel-.49)*(.43+.34*wick);
    float point=1.-smoothstep(.0,.18,k);
    float gap=d-flare-shred*widening+.098*point;
    float fringe=1.-smoothstep(-.07,.093,gap);
    float lip=exp(-31.*abs(gap+.034));
    float wake=smoothstep(.23,.65,fuel+.13*wave);
    float focus=exp(-d*(8.6-5.1*head));
    float spark=exp(-2.5*k)*smoothstep(.0,.038,k);
    float disperse=smoothstep(-.012,.119,age+.026*back);
    if(layer<.5){
      float hot=focus*(.21+2.94*head+.78*spark)*(.79+.44*wake);
      float glow=.65*tail+.35*wake;
      c=vec3(.18,.034,.7)+vec3(.62,.14,1.57)*glow;
      c+=vec3(2.72,1.89,2.22)*hot+vec3(1.1,.38,1.2)*lip*.46;
      a=fringe*(.14+.89*tail+.39*wake)+hot;
      a*=1.-.79*disperse;
    }else{
      // Edge wisps peel off the incandescent point and evaporate first.
      float strands=exp(-18.*abs(d-(.28+.24*wave+wind)*wick));
      float flame=fringe*(.14+.49*wake)+.46*lip+.71*strands*wake;
      c=vec3(.071,.009,.34)+vec3(.4,.09,1.34)*(flame+.33*tail);
      c+=vec3(.84,.37,.96)*strands*(.79+head);
      a=wick*(flame*.86+.31*tail*exp(-4.1*tube))*(1.-disperse*.57);
    }
    // After impact the tail implodes down the same path, thinning from
    // the far end first. No bright connection lingers to the seal.
    a*=smoothstep(.0,.019,k)*(1.-smoothstep(.041,.19,age+.144*(1.-h)));
    a*=smoothstep(.0,.035,h)*(.26+.74*exp(-.39*k)+.36*wake);
  }
  a*=strength*(1.-smoothstep(.72,.99,tube))*sightline(place)*safe(place);
  a*=smoothstep(-.01,.08,depth);
`
// Narrow tongues of rebound fire. Their tips accelerate radially while
// the roots stay planted in the fracture, then break off and cool.
const recoil = `
  float age=style.y;
  float k=uv.y;
  float tip=1.-exp(-age*21.);
  float h=tip*k;
  vec3 d=to.xyz-at.xyz;
  vec3 across=normalize(cross(d,cameraPosition-at.xyz)+vec3(.00001));
  float bend=h*h*age*age;
  float rake=sin(h*6.8+style.z-21.*age)*.158*h;
  float w=at.w*(1.-.98*h)*(.82+.18*sin(h*6.1+style.z));
  place=at.xyz+d*h;
  place.xz+=d.xz*(h*h*.47+age*h);
  place.y-=8.9*bend;
  place+=across*(rake+w*(2.*uv.x-1.));
  v=vec2(uv.x*2.-1.,k);
`
const cinder = `
  float age=params.y;
  vec2 f=ink(vec2(.39*v.x+params.z,.27*v.y-age*1.23),age*2.+params.z);
  float fire=.73*f.x+.27*f.y;
  float edge=abs(v.x+.44*(f.y-.5))-.37+1.33*(.48-fire);
  float body=1.-smoothstep(-.16,.18,edge);
  float blaze=exp(-10.*age);
  float split=exp(-10.*abs(edge+.19));
  c=mix(vec3(.054,.008,.23),vec3(.41,.06,1.59),fire+.3*body);
  c+=vec3(1.17,.34,1.6)*(.66*split+.26*fire);
  c+=vec3(2.15,1.27,1.69)*body*(blaze+.19)*(.82-.57*v.y);
  a=params.x*(body+.41*split)*(1.-smoothstep(.76,1.,abs(v.x)));
  a*=(1.-smoothstep(.44,1.,v.y+.29*(.57-f.y)))*smoothstep(-.01,.1,depth)*safe(place)*sightline(place);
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
  const gas = pool(parent, u, 'ash', plane(), small ? 76 : 124, 4, billboard, vapour)
  const tongues = pool(
    parent,
    u,
    'backfire',
    new T.PlaneGeometry(1, 1, 1, small ? 6 : 11),
    small ? 56 : 100,
    6,
    recoil,
    cinder,
  )
  const stars = pool(parent, u, 'embers', plane(), small ? 480 : 980, 9, billboard, sparks, true)
  const lance = pool(
    parent,
    u,
    'lances',
    new T.PlaneGeometry(1, 1, small ? 2 : 4, small ? 36 : 72),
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
  const all = [gas, stars, lance, tongues, blocks, ground]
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
    ray(from, to, r, head, power, seed, age, hand = false) {
      if (power < 0.003 || head < 0.001) return
      if (hand) {
        for (let j = 2; j <= 4; j++)
          lance.add(from.x, from.y, from.z, r, to.x, to.y, to.z, head, power, seed, age, j)
      } else {
        lance.add(from.x, from.y, from.z, r * 1.76, to.x, to.y, to.z, head, power, seed, age, 1)
        lance.add(from.x, from.y, from.z, r, to.x, to.y, to.z, head, power, seed, age, 0)
      }
    },
    blocks,
    ground,
    tongues,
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
          vec2 lift=texture2D(grain,q*.082).ba-.5;
          vec2 st=q*.109+(.025+.11*lift)*up;
          vec4 n=texture2D(grain,st);
          vec2 drift=(n.ba-.5)*.23;
          vec2 f=texture2D(grain,2.31*st+drift-vec2(.026,.107)*up).rg;
          float fine=texture2D(grain,st.yx*4.73+drift*2.92+f*.11).r;
          float wave=.58*n.x+.31*f.x+.18*fine;
          float rim=exp(-gap*2.);
          float height=pressure*(.18+2.8*smoothstep(.54,.82,wave)+.48*rim);
          float heat=height-p.y+.92*(f.y-.5);
          float gas=smoothstep(-.12,.39,heat)*smoothstep(.0,.28,gap);
          float bright=smoothstep(.13,1.03,heat);
          float curl=exp(-9.*abs(heat-.19));
          vec3 col=mix(vec3(.016,.004,.063),vec3(.19,.024,.67),.73*bright+.12*fine);
          col+=vec3(.59,.113,1.29)*(curl+.68*rim+.15*f.y);
          col+=vec3(1.53,.61,1.94)*bright*smoothstep(.63,.82,wave);
          float alpha=1.-exp(-ds*gas*(.67+.72*wave));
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
