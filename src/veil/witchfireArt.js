import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { brush, contact } from './filigree'
import { orient,volume } from './witchfireVolume'

// Only the final projection uses the view transform. The moving vertices
// themselves are in court space, including all radial sections of each wake.
const common = `
uniform float clockFire;
varying vec3 local,world;
varying vec4 state;
`
const vertex = `
attribute vec4 at, params, arc;
${common}
${orient}
`
const fragment = `
${common}
${brush}
${contact}
const vec3 purple=vec3(.38,.034,1.35), pink=vec3(2.1,.073,1.15), white=vec3(4.4,2.65,4.1);
void paint(vec3 light,float cover,float fade){
  float gap=separation();
  float vis=fade*smoothstep(-.006,.036,gap)*smoothstep(.28,.74,1./gl_FragCoord.w);
  if(vis<.002)discard;
  gl_FragColor=vec4(clamp(light,0.,5.8)*vis,clamp(cover*vis,0.,1.));
}
`
export function batches(group,uniforms){
  const list=[]
  function layer(name, capacity, shape, place, shade, options={}) {
    const geometry = new T.InstancedBufferGeometry().copy(shape)
    shape.dispose()
    const arrays = ['at','params','arc'].map(key=>{
      const a = new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
      geometry.setAttribute(key,a)
      return a
    })
    const material=new T.ShaderMaterial({
      uniforms,transparent:true,depthTest:!!options.solid,depthWrite:!!options.solid,
      side:options.side??T.FrontSide,forceSinglePass:true,
      blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      vertexShader:vertex+(options.declarations??'')+`
      void main(){
        local=position;
        world=at.xyz;
        state=params;
        ${place}
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:fragment+shade,
    })
    const o=new T.Mesh(geometry,material)
    o.name=(group.name==='Witchfire Volley'?'Witchfire':group.name)+' · '+name
    o.frustumCulled=false
    o.renderOrder=3+list.length
    group.add(o)
    list.push(o)
    geometry.instanceCount=0
    return (x,y,z,w,a,b,c,d,X=0,Y=0,Z=0,W=0)=>{
      const i=geometry.instanceCount++
      arrays[0].setXYZW(i,x,y,z,w)
      arrays[1].setXYZW(i,a,b,c,d)
      arrays[2].setXYZW(i,X,Y,Z,W)
    }
  }
  return {
    layer,
    begin(){ for(const o of list)o.geometry.instanceCount=0 },
    end(){
      for(const o of list){
        const g=o.geometry
        o.visible=g.instanceCount>0
        if(!o.visible)continue
        const count=g.instanceCount*4
        for(const attr of [g.attributes.at,g.attributes.params,g.attributes.arc]){
          attr.clearUpdateRanges()
          attr.addUpdateRange(0,count)
          attr.needsUpdate=true
        }
      }
    },
    dispose(){
      for(const o of list){
        o.geometry.dispose()
        o.material.dispose()
      }
    },
  }
}

// A filigree cage fits round each palm. Closed rails, raised facets and
// crossing metalwork have a deep side profile, including on the back.
function filigree(small) {
  const parts=[]
  const count=small?40:72
  function add(g,key){
    g.setAttribute('part', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(key),1))
    parts.push(g)
  }
  function rail(r,w,z,tilt,twist){
    const g=new T.TorusGeometry(r,w,small?4:6,count)
    g.rotateX(tilt).rotateZ(twist).translate(0,0,z)
    add(g,1)
  }
  rail(.95,.014,-.044,0,0)
  rail(.948,.008,.045,0,0)
  rail(.811,.011,.128,0,0)
  rail(.759,.009,-.125,0,0)
  for(let j=0;j<2;j++)rail(.868,.008,0,.33,j*Math.PI/2)
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0)
  const quat=new T.Quaternion()
  function bar(radius,key) {
    axis.subVectors(b,a)
    const g=new T.CylinderGeometry(radius,radius,axis.length(),4)
    g.applyQuaternion(quat.setFromUnitVectors(up,axis.normalize()))
    g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
    add(g,key)
  }
  for(let j=0;j<8;j++){
    const t=j*Math.PI*.25,z=j%2?.09:-.07
    a.set(.745*Math.cos(t),.745*Math.sin(t),z)
    b.set(-.745*Math.sin(t),.745*Math.cos(t),z)
    bar(.009,2)
    const star=new T.OctahedronGeometry(1).scale(.082,.029,.063).translate(.962,0,0).rotateZ(t)
    add(star,3)
    a.set(.837*Math.cos(t),.837*Math.sin(t),-.137)
    b.set(.932*Math.cos(t),.932*Math.sin(t),.089)
    bar(.013,2)
  }
  // Enamel runes, inclined on alternating bevels along the outer band.
  for(let j=0;j<32;j++){
    const t=j*Math.PI/16, k=(j*13)%5
    const cs=Math.cos(t),sn=Math.sin(t)
    a.set(.846*cs,.846*sn,.043)
    b.set(.91*cs-.038*sn,.91*sn+.038*cs,.018)
    bar(.009,4)
    a.set(.893*cs+.029*sn,.893*sn-.029*cs,.055)
    if(k%2)b.set(.857*cs-.03*sn,.857*sn+.03*cs,.021)
    bar(.009,4)
  }
  const ready=parts.map(g=>g.index?g.toNonIndexed():g)
  return mergeGeometries(ready)
}
const socket=`
  float a=arc.x, tilt=params.z*(.14+.04*sin(3.*clockFire));
  mat3 turn=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
  turn*=mat3(1.,0.,0.,0.,cos(tilt),sin(tilt),0.,-sin(tilt),cos(tilt));
`
export function seals(layer,small){
  const glass=layer('palm seals',2,new T.SphereGeometry(1,small?20:36,small?12:22), socket+`
    vec3 p=position*vec3(.923,.923,.39);
    world+=at.w*(turn*p);
  `,`
  void main(){
    float t=clockFire;
    vec3 p=normalize(local+vec3(.00001));
    float v=dot(p,normalize(vec3(.34,.76,.59)));
    vec2 n=ink(vec2(p.x+.41*p.z,p.y-.56*p.z)*.35+vec2(.11*t,state.z),.65*t);
    float fracture=filament(n.r-.53+.028*sin(9.*p.z+t),.004)*smoothstep(.3,.7,n.g);
    float shell=pow(max(.001,1.-abs(p.z)),3.);
    vec3 color=vec3(.057,.015,.148)*(.4+n.r);
    color+=vec3(.44,.13,1.14)*(.31*fracture+.53*shell+.069*smoothstep(.6,1.,v));
    float power=.95+state.y*(1.-quiet*.63);
    paint(color*power,.12+.16*shell+.21*fracture,state.x);
  }`)
  const metal=layer('seal lattice',2,filigree(small),socket+`
    float a2=params.z*(.14*clockFire+.14*params.y)*(part==2.?-1.7:1.);
    vec3 p=position;
    p.xy=mat2(cos(a2),sin(a2),-sin(a2),cos(a2))*p.xy;
    p.z*=.88+.36*params.y;
    state.w=part;
    local=normal;
    world+=at.w*turn*p;
  `,`
  void main(){
    float edge=.45+.54*abs(dot(normalize(local+vec3(.00001)),vec3(-.38,.64,.65)));
    float pulse=.78+.22*sin(clockFire*5.+dot(world,vec3(9.,7.,3.)));
    vec3 lilac=vec3(.75,.34,1.43),pale=vec3(1.73,1.12,2.67);
    vec3 col=state.w>2.5?pale:lilac;
    col*=edge*pulse*(1.+.76*state.y*(1.-.55*quiet));
    paint(col,.47,state.x*(state.w==2.?.68:1.));
  }`,{declarations:'attribute float part;'})
  return (x,y,z,r,fade,energy,side,yaw)=>{
    glass(x,y,z,r,fade,energy,side,0,yaw)
    metal(x,y,z,r,fade,energy,side,0,yaw)
  }
}

// Cut crystals catch the moving charge on different triangular facets.
export function glimmers(layer){
  return layer('amethyst motes',44,new T.OctahedronGeometry(1),`
    float a=params.z+clockFire*4.52;
    vec3 p=position*vec3(.43,1.14,.42);
    p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
    p.xz=mat2(cos(a*.7),sin(a*.7),-sin(a*.7),cos(a*.7))*p.xz;
    world+=p*at.w;
    local=normal;
  `,`
  void main(){
    float edge=.46+.5*abs(dot(local,vec3(.5,.72,-.46)));
    paint(mix(purple,white,edge)*1.2,.68,state.x*(1.-.5*quiet));
  }`)
}

// The two endpoints define the integration hull in the flight frame.
// Inside it the quadratic bends by bend * delta^2 * u * (1-u) away from
// the straight chord. Sampling the field there gives each wake a soft end.
export function trails(layer,small){
  const body=volume(layer,'comet wakes',12,small?9:16,`
    float head=params.x, delta=min(head,params.z), end=head-delta;
    vec3 bend=vec3(params.w,arc.w,params.y);
    vec3 nose=mix(at.xyz,arc.xyz,head)+bend*head*(1.-head);
    vec3 tail=mix(at.xyz,arc.xyz,end)+bend*end*(1.-end);
    basis=aroundY(tail-nose);
    center=.5*(nose+tail);
    vec3 sag=transpose(basis)*bend*delta*delta;
    float thickness=at.w+length(sag.xz)*.21;
    float len=length(tail-nose);
    radii=vec3(thickness,.66*len+.21*at.w,thickness);
    local=vec3(sag.xz/max(.001,thickness),radii.y/max(.001,len));
    state=vec4(dot(at.xyz,vec3(7.2,1.9,3.2)),delta,head,at.w/max(.001,thickness));
  `,`
    float visibility(vec3 p){
      return sightline(p)*smoothstep(.0,.045,state.y)*smoothstep(.67,1.25,length(p-cameraPosition));
    }
    vec4 medium(vec3 p){
      float u=clamp(.5+p.y*local.z,0.,1.);
      float t=clockFire, seed=state.x;
      vec2 q=p.xz-local.xy*u*(1.-u);
      vec4 flow=noiseAt(vec3(q.x*.52,1.41*u-3.25*t,q.y*.52+seed));
      float a=u*11.-t*12.+seed;
      q+=flow.rb*(.21+.37*u)+.096*vec2(cos(a),sin(a));
      float dist=length(q)+(.19+.36*u)*flow.g+.17*flow.w;
      float r=state.w*(.49-.335*u+.083*sin(3.3*a));
      float heat=1.-smoothstep(.0,.49,dist+.19*u);
      vec3 col=mix(vec3(.018,.001,.113),vec3(.127,.024,.94),heat);
      col+=vec3(.29,.078,1.21)*smoothstep(.64,.94,heat);
      col+=vec3(.85,.068,.91)*exp(-6.*u)*heat;
      float mass=(1.-smoothstep(r-.16,r+.09,dist))*(2.94+.84*heat);
      mass*=smoothstep(.0,.13,u)*(1.-smoothstep(.48,.99,u));
      return vec4(col,mass*(1.-smoothstep(.61,.97,dot(p,p))));
    }`)
  // Two tapering curls of plasma orbit the curved axis on closed sections.
  const thread=layer('streamers',24,new T.CylinderGeometry(1,1,1,5,small?13:24,false),`
    float along=position.y+.5;
    float width=abs(at.w);
    float u=max(0.,params.x-along*params.z);
    vec3 bend=vec3(params.w,arc.w,params.y);
    vec3 axis=at.xyz-arc.xyz-bend*(1.-2.*u);
    mat3 frame=aroundY(axis);
    vec3 center=mix(at.xyz,arc.xyz,u)+bend*u*(1.-u);
    float phase=dot(at.xyz,vec3(7.2,1.9,3.2))+clockFire*9.;
    float wave=along*11.4-phase;
    vec3 spin=vec3(cos(wave),0.,sin(wave));
    float r=width*(1.-.77*along)*smoothstep(.0,.043,u);
    vec3 offset=position*vec3(1.,0.,1.)*(.062+.027*sin(wave*2.4));
    offset+=spin*sign(at.w)*(.514+.147*sin(wave*1.45)+.098*cos(4.21*wave));
    world=center+frame*(r*offset);
    local=vec3(position.x,along,position.z);
    state=vec4(u,phase,wave,r);
  `,`
  void main(){
    float y=local.y;
    float flame=sin(1.72*state.z)+.33*cos(state.z*5.31);
    float v=smoothstep(-.74,.68,flame);
    vec3 c=mix(vec3(.24,.054,.78),vec3(.71,.21,2.12),v);
    float live=(1.-smoothstep(.32,.976,y))*smoothstep(.0,.03,state.x);
    live*=smoothstep(.012,.113,y)*v;
    paint(c,.52,live*sightline(world)*smoothstep(.55,1.44,1./gl_FragCoord.w));
  }`)
  return (x,y,z,r,t,bz,span,bx,X,Y,Z,by)=>{
    body(x,y,z,r,t,bz,span,bx,X,Y,Z,by)
    thread(x,y,z,r,t,bz,span,bx,X,Y,Z,by)
    thread(x,y,z,-r,t,bz,span,bx,X,Y,Z,by)
  }
}
