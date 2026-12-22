import * as T from 'three'
import { mesh, surface } from '../mesh'
import { advection } from '../rift/lacquer'
import { rim } from '../rift/duel'
import { crease, feather, first, second, execution, unfold, reverse, refuge } from './alibi'

// Unsigned edge distance plus parity. Mirror the stencil across the body
// without drawing a false boundary down its centre.
const bird = feather
  .slice(1)
  .map(
    ([x, y], i) =>
      'edge(p,vec2(' +
      feather[i].map((n) => n.toFixed(3)) +
      '),vec2(' +
      x.toFixed(3) +
      ',' +
      y.toFixed(3) +
      '),d,side);',
  )
  .join('\n')

export const soften = `
  uniform vec2 size; uniform vec3 heroView;
  uniform sampler2D depthMap;
  uniform mat4 projectionMatrix;
  varying vec3 eye;
  float distanceToScene() {
    return 10.8/max(.001,180.-179.94*texture2D(depthMap,gl_FragCoord.xy/max(size,vec2(1.))).r)-eye.z;
  }
  float clearActor() {
    vec2 screen=gl_FragCoord.xy/max(size,vec2(1.));
    vec2 delta=(screen*2.-1.)*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
    return mix(.04+.96*smoothstep(.5,1.36,length(delta*vec2(1.,.64))),1.,smoothstep(.36,1.83,eye.z+heroView.z));
  }
`

export const rule = `
  float hinge(float v){return ${crease.width}+${crease.slope}*abs(v-${crease.apex.toFixed(2)});}
`
export function stencilBird(parent, fx, U) {
  const stage = mesh(
    new T.CircleGeometry(rim, 160).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec2 point;
      void main(){
        point=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform float time,hand;
      varying vec2 point;
      ${advection}
      ${rule}
      void edge(vec2 p,vec2 a,vec2 b,inout float d,inout float side){
        vec2 e=b-a;
        vec2 q=p-a;
        vec2 r=q-e*clamp(dot(q,e)/max(.001,dot(e,e)),0.,1.);
        d=min(d,dot(r,r));
        if((p.y>a.y)!=(p.y>b.y) && p.x < a.x+e.x*q.y/e.y) side=-side;
      }
      float sdBird(vec2 p) {
        p.x=abs(p.x);
        float side=1.,d=900.;
        ${bird}
        return sqrt(max(0.,d))*side;
      }
      float line(float x,float width){
        return 1.-smoothstep(width,width+max(.012,fwidth(x)),abs(x));
      }
      void main(){
        bool back=time>=${reverse};
        bool finalFold=time>=${refuge};
        float age=time-(finalFold ? ${execution} : back ? ${second} : ${first});
        float start=finalFold ? ${refuge} : back ? ${reverse} : ${unfold};
        float alpha=smoothstep(-.04,.12,time-start)*(1.-smoothstep(.021,finalFold?.85:.176,age));
        if(alpha<.001)discard;
        float side=hand*(back?-1.:1.);
        float x=point.x, v=point.y;
        float sd=finalFold?sdBird(point):hinge(v)-side*x;
        float level=1.-smoothstep(.12,2.,-age);
        float risk=smoothstep(-.028,.028,sd);
        vec2 dye=flow(point*.068,time*.32);
        vec2 brush=flow(point*vec2(.036,.49),time*.21);
        float grain=(dye.y-.5)*.36+(brush.x-.5)*.47;
        float rim=line(sd,.039)+.38*line(sd+.19,.009);
        float vein=line(sd+.35,.016);
        float vane=abs(x)*.37+v;
        float edge=abs(sd);
        float stamp=fract((v+.4*abs(x))*.34);
        float gold=.31*line(stamp-.22,.009)+.14*line(stamp-.27,.006);
        float torn=exp(-1.86*edge)*(.47+.55*dye.y);
        float wash=smoothstep(.28,.86,brush.x+.21*dye.x);
        vec3 rouge=mix(vec3(.17,.004,.016),vec3(.74,.022,.014),.27+level*.31+grain*.59);
        vec3 silver=vec3(.063,.32,.42);
        if(finalFold){
          float ridge=abs(abs(x)-.29*v);
          float wing=line(vane-3.8,.021)*smoothstep(1.,2.,abs(x));
          silver=vec3(.004,.006,.019)+vec3(.009,.026,.046)*wash;
          silver+=vec3(.19,.33,.46)*(.48*line(ridge,.027)+wing+.42*line(vane-2.37,.024));
          silver+=vec3(.032,.17,.24)*torn;
          rouge*=1.14;
        }
        vec3 tint=mix(silver,rouge,risk)+vec3(.21,.042,.012)*(gold+.43*wash)*risk;
        tint+=vec3(.16,.098,.05)*torn;
        float incise=smoothstep(-.38,-.014,age)*(1.-smoothstep(.03,.19,age));
        tint+=vec3(.47,1.14,1.46)*(rim+.31*vein)*(1.+.45*incise);
        tint+=vec3(1.95,.74,.19)*incise*risk*exp(-abs(sd)*.73)*(.43+wash);
        float coverage=mix(finalFold?.98:.51,.53+.25*level,risk);
        gl_FragColor=vec4(tint,alpha*clamp(coverage+.84*rim+.12*torn+.24*incise,0.,1.));
      }`,
    }),
    parent,
  )
  stage.name = 'Negative space · nightjar'
  stage.position.y = 0.021

  // Accordion of real paper. The inside lip of the last leaf arrives at
  // the collision boundary at the instant the entire structure flattens.
  const fold = mesh(
    surface(24, 54, (u, v) => [u, 0, v]),
    new T.ShaderMaterial({
      uniforms: U,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      uniform float time,hand,reduced;
      varying vec3 eye,p;
      varying vec2 st;
      varying float opacity;
      ${rule}
      void main(){
        float age=time-(time<5.4 ? ${first} : ${second});
        float side=hand*(time<5.4?1.:-1.);
        float v=uv.y*28.-14.;
        float fly=smoothstep(-.68,-.028,age);
        float snap=1.-smoothstep(-.192,0.,age);
        float width=16.+hinge(v);
        float pleat=1.-abs(fract(6.*uv.x)*2.-1.);
        float x=side*((hinge(v)-width*uv.x)*fly-16.*(1.-fly));
        float y=.041+(1.-.44*reduced)*snap*(.05+pleat*2.63+.66*uv.x);
        p=vec3(x,y,v);
        opacity=smoothstep(-.74,-.38,age)*(1.-smoothstep(.02,.24,age));
        vec4 q=modelViewMatrix*vec4(p,1.);
        eye=-q.xyz;
        st=uv;
        gl_Position=projectionMatrix*q;
      }`,
      fragmentShader: `
      varying vec2 st; varying vec3 p;
      varying float opacity;
      uniform sampler2D picture;
      ${soften}
      void main(){
        float gap=distanceToScene();
        if(gap<=0. || length(p.xz)>${rim})discard;
        float l=fract(st.x*12.);
        float trim=1.-smoothstep(.012,.039,min(l,1.-l));
        float lip=1.-smoothstep(.013,.029,st.x);
        float face=mod(floor(st.x*12.),2.);
        vec3 c=texture2D(picture,st.yx).rgb*vec3(1.02,.17,.17)*(.45+.62*face);
        c+=vec3(1.53,.55,.12)*(.46*trim+lip);
        c+=vec3(.84,.29,.07)*(1.-smoothstep(0.,.24,gap))*(.27+trim);
        gl_FragColor=vec4(c,opacity*clearActor()*smoothstep(0.,.046,gap)*(.7+.18*lip));
      }`,
    }),
    fx,
  )
  fold.name = 'First and second impression'
  fold.frustumCulled = false
  // Pull pigment straight off the painted plum. The end control point
  // is the edge of the raised crescent, including its wrist rotation.
  const brush = mesh(
    surface(54, 10, (u, v) => [u, v, 0]),
    new T.ShaderMaterial({
      uniforms: U,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      uniform vec3 nib; uniform float time,hand;
      varying vec2 st; varying float age;
      varying vec3 eye;
      void main(){
        float side=(time<5.63?-1.:1.)*hand;
        age=time-(time<5.63?${first}:${second});
        float gather=smoothstep(-1.17,-.23,age);
        float rush=smoothstep(-.27,.0,age);
        float u=uv.x*gather,v=uv.y-.5;
        float edge=sin(u*3.141592);
        vec3 p1=vec3(side*11.3,5.81,-13.82);
        vec3 p2=vec3(side*(13.4-6.5*rush),11.5-10.81*rush,-10.);
        vec3 p=mix(mix(nib,p2,u),mix(p2,p1,u),u);
        float w=edge*v*(1.8+1.5*gather);
        p.xy+=vec2(side*.42,1.)*w;
        p.z+=edge*(1.24*sin(5.*u+age*3.6)+v*.97);
        st=vec2(u,uv.y);
        vec4 q=modelViewMatrix*vec4(p,1.);
        eye=-q.xyz;
        gl_Position=projectionMatrix*q;
      }`,
      fragmentShader: `
      varying vec2 st; varying float age;
      ${soften}
      ${advection}
      void main(){
        vec2 fibers=flow(vec2(st.x*.31+age*.41,st.y*1.41),age*.67);
        float ink=.28-abs(st.y-.5)+.48*(fibers.x-.47);
        float gold=1.-smoothstep(.005,.026,abs(ink-.081));
        float k=smoothstep(-1.23,-.77,age)*(1.-smoothstep(-.018,.17,age));
        vec3 c=mix(vec3(.007,.002,.009),vec3(.61,.006,.017),.59*fibers.y*smoothstep(.47,.91,st.y));
        c+=vec3(1.31,.48,.073)*gold*fibers.y;
        gl_FragColor=vec4(c,k*clearActor()*smoothstep(0.,.19,distanceToScene())*smoothstep(.0,.072,ink));
      }`,
    }),
    fx,
  )
  brush.frustumCulled = false
  brush.name = 'Ink lifted by the wrist'
  return (t) => {
    brush.visible = (t > first - 1.17 && t < first + 0.17) || (t > second - 1.17 && t < second + 0.17)
    stage.visible = (t >= unfold && t < second + 0.19) || (t >= refuge && t < execution + 0.88)
    fold.visible = Math.abs(t - first + 0.25) < 0.51 || Math.abs(t - second + 0.25) < 0.51
  }
}
