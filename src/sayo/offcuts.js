import * as T from 'three'
import { buffer, rng } from '../mesh'
import { first, second, execution } from './alibi'
import { soften, rule } from './pattern'
import { advection } from '../rift/lacquer'

// Ballistic leaf fragments and wet flecks lift from the actual two seams.
// At the execution the launch line runs through the cut in the backdrop.
export function offcuts(parent, U, touch) {
  const random = rng(57134)
  const count = touch ? 174 : 362
  const geo = buffer(
    [-0.45, 0, -0.5, 0.41, 0.06, -0.46, 0.33, 0.04, 0.51, -0.57, -0.12, 0.23, 0, 0.16, 0],
    [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
    [0, 0, 1, 0, 1, 1, 0, 0.73, 0.45, 0.5],
  )
  geo.setAttribute(
    'randoms',
    new T.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, random), 4),
  )
  const bits = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
      uniform float time,hand,reduced;
      ${rule}
      attribute vec4 randoms;
      varying vec3 eye;
      varying vec4 seed;
      varying vec2 st;
      varying float fade,fin;
      mat2 spin(float x){return mat2(cos(x),sin(x),-sin(x),cos(x));}
      void main(){
        vec4 s=randoms;
        seed=s;st=uv;
        float idx=float(gl_InstanceID);
        bool end=time>9.71;
        fin=end?1.:0.;
        bool turn=time>5.78;
        float age=time-(end?${execution}:turn?${second}:${first});
        float side=hand*(turn?-1.:1.);
        float flight=max(0.,age-(end?.21:.092)*s.y);
        float lift=1.-exp(-flight*3.);
        float gust=1.-reduced*.69;
        vec3 p;
        float span=.064+.26*s.x;
        if(end){
          float x=41.*s.x-20.5;
          bool rear=mod(idx,3.)<1.;
          p=rear?vec3(x,8.62+x*.155,-12.75):vec3(x*.63,.08,19.*s.w-8.);
          p.x+=gust*(s.z-.34)*lift*9.;
          p.y+=flight*(rear?(s.y-.5)*9.:5.+10.*s.y)-7.45*flight*flight;
          p.z+=lift*(rear?13.:6.)*s.w*gust;
          span=(.034+.26*s.z*s.z)*(rear?1.81:1.);
          fade=smoothstep(.0,.031,flight)*(1.-smoothstep(.62,1.8,flight));
        }else{
          float v=(s.x-.5)*26.;
          p=vec3(side*hinge(v),.04,v);
          p.x+=gust*side*lift*(s.z- .64)*9.;
          p.y+=flight*(3.+8.*s.y)-12.1*flight*flight;
          p.z+=lift*(s.w-.5)*7.;
          fade=smoothstep(.0,.025,flight)*(1.-smoothstep(.26,1.01,flight));
        }
        p.x+=span*lift*sin(8.*flight+s.x*15.);
        vec3 curl=position*span;
        curl.x*=.18+.54*s.w;
        curl.z*=.29+1.34*s.z;
        curl.xy=spin(s.y*33.+flight*(5.+7.*s.z))*curl.xy;
        curl.yz=spin(s.x*8.+flight*6.)*curl.yz;
        curl.xz=spin(s.z*4.+flight*2.)*curl.xz;
        p.y=max(.043,p.y);
        vec4 q=modelViewMatrix*vec4(p+curl,1.);
        eye=-q.xyz;
        gl_Position=projectionMatrix*q;
      }`,
      fragmentShader: `
      varying vec2 st;
      varying float fade,fin;
      varying vec4 seed;
      ${soften}
      void main(){
        float gap=distanceToScene();
        if(gap<=0.)discard;
        vec3 n=normalize(cross(dFdx(eye),dFdy(eye))+vec3(.00001));
        float light=abs(n.y);
        float gilt=step(.73,seed.w);
        vec3 c=mix(vec3(.012,.002,.013),vec3(.57,.016,.012),step(.61,seed.w));
        c=mix(c,vec3(1.28,.59,.146),gilt);
        c+=gilt*vec3(2.31,1.52,.74)*smoothstep(.94,.999,light);
        c*=.52+.65*light;
        float alpha=fade*clearActor()*smoothstep(.0,.12,gap)*smoothstep(.94,3.,eye.z);
        gl_FragColor=vec4(c,alpha);
      }`,
    }),
    count,
  )
  bits.frustumCulled = false
  bits.name = 'Lacquer and torn foil'
  parent.add(bits)
  // Twisted sheets along the open cut. Two phases of the existing velocity
  // atlas eat into the trailing edge. No camera-facing sprite walls.
  const strips = new T.PlaneGeometry(1, 1, 84, 12)
  const wake = new T.InstancedMesh(
    strips,
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      uniform float time,reduced;
      varying vec2 st; varying float age,id; varying vec3 eye;
      void main(){
        id=float(gl_InstanceID);
        float x=uv.x*2.-1.;
        st=uv;
        age=time-${execution}-.061*x;
        float burst=1.-exp(-5.*max(0.,age));
        float y=(uv.y-.5)*sin(uv.x*3.14159);
        float top=mod(id,2.)*2.-1.;
        float k=top*(id+1.)*.13;
        vec3 p=vec3(x*24.,8.62+x*3.72,-13.41);
        p.y+=y*(.17+burst*2.16)+burst*k*(3.+1.57*sin(x*5.1+id));
        p.z+=burst*(1.4+1.9*cos(x*2.+id))*(1.-.64*reduced)+1.6*y;
        p.x+=k*burst*3.1;
        vec4 q=modelViewMatrix*vec4(p,1.);
        eye=-q.xyz;
        gl_Position=projectionMatrix*q;
      }`,
      fragmentShader: `
      varying vec2 st;
      varying float age,id;
      ${soften}
      ${advection}
      void main(){
        if(age<0.)discard;
        float gap=distanceToScene();
        vec2 dye=flow(vec2(st.x*1.24+id*.64-age*.63,st.y*.27),age*.55);
        float rag=abs(st.y-.5+(dye.x-.5)*.51);
        float b=.44-rag+.13*(dye.y-.77)-.52*smoothstep(.088,.53,age);
        float e=1.-smoothstep(.012,.051,abs(b-.041));
        vec3 c=mix(vec3(.004,.003,.012),vec3(.71,.013,.012),mod(id,2.)*.8*dye.x);
        c+=vec3(1.63,.51,.13)*e*dye.y;
        c+=vec3(3.1,2.37,1.3)*exp(-age*13.)*(1.-smoothstep(.0,.19,rag));
        gl_FragColor=vec4(c,smoothstep(0.,.093,b)*smoothstep(0.,.18,gap)*clearActor());
      }`,
    }),
    touch ? 2 : 3,
  )
  wake.name = 'Wet ink peeling from the cut'
  wake.frustumCulled = false
  parent.add(wake)
  return (t) => {
    const last = t >= execution - 0.08
    bits.visible = last || (t >= first && t < first + 1.1) || (t >= second && t < second + 1.1)
    bits.count = last ? count : Math.floor(count * 0.36)
    wake.visible = last && t < execution + 1.2
  }
}
