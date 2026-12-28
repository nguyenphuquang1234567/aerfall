// All fire lives in local XYZ coordinates. A closed, outward-wound hull
// bounds the fragments to shade, including when the eye is inside the fire.
import * as T from 'three'
import { rng } from '../mesh'

// A periodic four-octave field, three displaced copies for domain warping
// and a fine octave. No image sequence, camera basis or runtime allocation.
export function turbulence(small) {
  const n = small ? 32 : 64
  const count = n ** 3
  const field = new Float32Array(count)
  const seed = rng(76121)
  const mix = (a,b,t) => a+(b-a)*t
  for (let period=4,amp=.54;period<=32;period*=2,amp*=.54) {
    const grid = Float32Array.from({length:period**3},seed)
    const ix = (x,y,z) => grid[(x%period)+period*((y%period)+period*(z%period))]
    const f = (t) => t*t*(3-2*t)
    let i=0
    for(let k=0;k<n;k++) {
      const Z=k*period/n,z=Z|0,v=f(Z-z)
      for(let j=0;j<n;j++){
        const Y=j*period/n,y=Y|0,u=f(Y-y)
        for(let h=0;h<n;h++){
          const X=h*period/n,x=X|0,t=f(X-x)
          const low=mix(mix(ix(x,y,z),ix(x+1,y,z),t),mix(ix(x,y+1,z),ix(x+1,y+1,z),t),u)
          const high=mix(mix(ix(x,y,z+1),ix(x+1,y,z+1),t),mix(ix(x,y+1,z+1),ix(x+1,y+1,z+1),t),u)
          field[i++]+=amp*(mix(low,high,v)-.5)
        }
      }
    }
  }
  const data=new Uint8Array(count*4)
  const pack=x=>Math.min(255,Math.max(0,Math.round((.5+x*1.22)*255)))
  for(let i=0;i<count;i++){
    const x=i%n,y=(i/n|0)%n,z=(i/(n*n))|0
    const sample=(x,y,z)=>pack(field[(x%n)+n*((y%n)+n*(z%n))])
    data[4*i]=pack(field[i])
    data[4*i+1]=sample(x+19,y+12,z+7)
    data[4*i+2]=sample(x+5,y+31,z+23)
    data[4*i+3]=sample(2*x+8,2*y+13,2*z+15)
  }
  const tex = new T.Data3DTexture(data,n,n,n)
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  tex.name='Witchfire · turbulence'
  return tex
}

export const orient = `
mat3 aroundY(vec3 direction){
  vec3 y=normalize(direction+vec3(.00001));
  vec3 x=vec3(1.,0.,0.)-(y+vec3(0.,1.,0.))*(y.x/max(.0001,1.+y.y));
  if(y.y<-.999)x=vec3(1.,0.,0.);
  vec3 z=normalize(cross(x,y)+vec3(.00001));
  return mat3(cross(y,z),y,z);
}
`

// eyeLocal and localPoint use unit ellipsoid coordinates. The integration
// length is measured in multiples of the narrow radius to retain a dark
// outline around the bright core even on small moving projectiles.
const varyings=`
varying vec3 localPoint,eyeLocal;
varying float pathScale;
`
export function volume(layer,name,limit,steps,placement,density) {
  return layer(name,limit,new T.IcosahedronGeometry(1,1),`
    mat3 basis=mat3(1.);
    vec3 center=at.xyz, radii=vec3(at.w);
    ${placement}
    radii=max(vec3(.0001),radii);
    pathScale=min(radii.x,min(radii.y,radii.z));
    localPoint=position*1.078;
    world=center+basis*(localPoint*radii);
    eyeLocal=transpose(basis)*(cameraPosition-center)/radii;
  `,`
    ${varyings}
    uniform highp sampler3D gasField;
    vec4 noiseAt(vec3 p){return textureLod(gasField,p,0.)-.5;}
    ${density}
    void main(){
      vec3 ray=localPoint-eyeLocal;
      float lengthRay=max(.00001,length(ray));
      vec3 direction=ray/lengthRay;
      // Project the exit point back to the closest point on the ray.
      // This avoids cancellation when a tiny wisp is far from the eye.
      float b=dot(localPoint,direction);
      vec3 closest=localPoint-b*direction;
      float chord=1.-dot(closest,closest);
      if(chord<=0.) discard;
      float span=sqrt(chord);
      float start=max(-span,b-lengthRay);
      // The opaque prepass clips the far end, never the front of a plume.
      float stop=min(span,b+separation()*gl_FragCoord.w*lengthRay);
      if(stop<=start)discard;
      float ds=(stop-start)/${steps}.;
      float optical=ds*length(world-cameraPosition)/max(.00001,lengthRay*pathScale);
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec3 p=closest+direction*(start+ds*(.29+.42*jitter));
      vec3 light=vec3(0.);
      float trans=1.;
      for(int i=0;i<${steps};++i){
        vec4 gas=medium(p);
        float absorb=1.-exp(-max(0.,gas.w)*optical);
        light+=trans*absorb*gas.rgb;
        trans*=1.-absorb;
        if(trans<.007)break;
        p+=direction*ds;
      }
      vec3 middle=mix(cameraPosition,world,1.+(.5*(stop+start)-b)/lengthRay);
      float fade=visibility(middle)*smoothstep(.15,.68,length(middle-cameraPosition));
      gl_FragColor=vec4(min(vec3(5.8),light),1.-trans)*fade;
    }
  `, {side:T.BackSide, declarations:varyings})
}

export function ghostFire(layer,small){
  return volume(layer,'ghost flames',12,small?14:24,`
    basis=aroundY(arc.xyz);
    center+=basis[1]*at.w*(.42+.14*params.z);
    radii*=vec3(.9,1.23+.32*params.z,.9);
  `,`
    float visibility(vec3 p) { return state.x*mix(1.,sightline(p),state.z); }
    vec4 medium(vec3 p){
      float seed=state.y,t=clockFire;
      float flight=state.z;
      float h=p.y+.34;
      float tail=smoothstep(-.23,.94,h);
      vec4 n=noiseAt(p*vec3(.53,.41,.53)+vec3(seed,-t*(.93+flight),seed*.37));
      vec2 flow=vec2(sin(6.6*h-9.*t+seed),cos(6.1*h-7.*t+seed))*.147+n.gb*.52;
      vec2 r=p.xz+tail*flow;
      float d=length(vec3(r,h*(h<0.?1.19:.47)))+.12*max(0.,h);
      d+=(n.r*.23+n.a*.12)*(.47+tail*1.94);
      float flame=1.-smoothstep(.403,.612,d);
      float hot=1.-smoothstep(.02,.371,d);
      float violet=1.-smoothstep(.23,.508,d);
      vec3 color=mix(vec3(.013,.001,.065),vec3(.25,.012,.82),violet);
      color+=vec3(1.7,.045,.92)*hot;
      color+=vec3(3.9,3.3,3.15)*(1.-smoothstep(.085,.221,d));
      color+=vec3(.44,.017,.84)*state.w*violet;
      float halo=exp(-4.62*d);
      float mass=flame*(2.1+hot*3.3)+.68*halo;
      color+=vec3(.47,.023,1.)*halo;
      return vec4(color,mass*(1.-smoothstep(.59,.98,dot(p,p))));
    }`)
}

// Palm light is also a participating medium. Occluding the back half with
// a finger keeps the front half of the light visible at a grazing angle.
export function palmLight(layer,small){
  return volume(layer,'palm light',2,small?8:14,`
    radii*=vec3(.76,.81,.76);
  `,`
    float visibility(vec3 p) {return state.x*(1.-.46*quiet);}
    vec4 medium(vec3 p){
      float r=length(p);
      float t=clockFire;
      vec3 n=noiseAt(p*.38+vec3(state.y,-.48*t,.15*t)).rgb;
      float core=1.-smoothstep(.05,.34,r+.19*n.x);
      float strand=1.-smoothstep(.012,.078,abs(n.y-.38*n.z));
      vec3 tint=vec3(.8,.076,1.76)+core*vec3(2.3,1.72,2.9)+strand*vec3(.77,.13,.84);
      return vec4(tint,(.14+.56*strand+core*2.7)*(1.-smoothstep(.22,.93,r)));
    }`)
}
