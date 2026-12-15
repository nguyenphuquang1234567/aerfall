import { tideVertex, tideFragment, tideGroups } from './tide'
import * as T from 'three'
import { surface } from '../mesh'
import { brocade, advection } from '../rift/lacquer'
import { star } from './craft'
import { whale, quill, rabbit, castle, marker, sheet, loop, stream, swell, ward } from './illustrations'

// Solid illustrations participate in scene depth. Soft inks sample that depth
// in the subsequent HDR pass. All particles share one advected curl texture.
const vertexShader = `
 attribute vec4 paint;
 uniform float time;
 varying vec3 eye,local;
 varying vec2 st;
 varying vec4 dye;
 void main(){
  vec3 p=position;
  st=uv;dye=paint;
  #ifdef USE_COLOR
   dye.rgb*=color;
  #endif
  #if INK==1
    float tail=1.-smoothstep(-6.,.61,p.z);
    float swim=time*5.2+p.z*.57;
    p.y+=tail*1.23*sin(swim)+smoothstep(1.82,4.3,abs(p.x))*.69*cos(swim);
    p.x+=tail*.61*cos(swim);
  #elif INK==2
    p.x+=.18*sin(time*9.+p.y)*p.y*.27;
  #elif INK==3
    p.y+=.56*sin(uv.x*5.+time*5.+instanceMatrix[3].x+uv.y*6.)*uv.x*uv.x;
  #elif INK==4
    p.x+=.05*sin(p.y*8.+time*6.);
  #elif INK==5
    p.y*=1.+.135*sin(uv.x*75.+time*14.);
  #elif INK==6
    p.y+=.031*sin(uv.x*34.+time*4.);
  #elif INK==7
    p.y+=.13*sin(uv.x*17.+time*8.+uv.y*5.);
  #elif INK==8
    p.xz*=1.+.016*sin(7.*uv.x*6.283+time*6.+uv.y*6.);
  ${tideVertex}
  local=p;
  vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);
  eye=-q.xyz;
  gl_Position=projectionMatrix*q;
 }`
const fragmentShader = `
 varying vec3 eye,local;
 varying vec2 st;
 varying vec4 dye;
 uniform float time;
 uniform vec2 size;
 uniform vec3 heroView;
 uniform mat4 projectionMatrix;
 #ifndef SOLID
 uniform sampler2D depthMap;
 #endif
 ${advection}
 float line(float x,float r){return 1.-smoothstep(r,r+max(.0001,fwidth(x)),abs(x));}
 void main(){
 vec2 loc=gl_FragCoord.xy/size;
 float alpha=dye.a*smoothstep(.2,1.08,eye.z);
 #ifndef SOLID
   float depth=10.8/max(.001,180.-179.94*texture2D(depthMap,loc).r);
   alpha*=smoothstep(0.,.13,depth-eye.z);
 #endif
 vec2 center=(loc*2.-1.)*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
 float hole=smoothstep(.49,1.41,length(center*vec2(1.,.58)));
 alpha*=mix(.003+.997*hole,1.,smoothstep(-.02,.81,eye.z+heroView.z));
 vec3 n=normalize(cross(dFdx(eye),dFdy(eye))+vec3(.0000001));
 float fresnel=pow(1.-min(1.,abs(dot(n,normalize(eye)))),2.);
 float shading=.62+.49*abs(dot(n,vec3(.33,.84,.42)));
 vec3 c=dye.rgb;
 float u=st.x,v=st.y;
 #if INK==1
   vec2 field=flow(local.zy*.068+vec2(.05*time,0.),time*.42);
   c*=.7*shading+.63*field.r;
   c+=vec3(.076,.82,1.41)*(fresnel+.47*smoothstep(.73,.99,field.r)*field.g);
   c+=vec3(1.6,1.07,.66)*pow(field.g,14.)*pow(field.x,4.);
 #elif INK==3 || INK==12
   #if INK==12
     c=dye.z>0.?vec3(.94,.68,.38):vec3(.24,.108,.59);
   #endif
   vec2 tex=flow(st*.81,time*.37);
   float edge=min(min(u,1.-u),min(v,1.-v));
   float borders=line(edge-.058,.006)+line(edge-.083,.003);
   float baseline=line(fract(15.*v)-.5,.071);
   float writing=step(.15,edge)*step(.23,tex.x)*baseline;
   vec2 uv=abs(st-.5);
   float foil=1.-smoothstep(.13,.138,sqrt(uv.x)+sqrt(uv.y)*.71-.36);
   c=mix(c*shading*(.81+.29*tex.r),vec3(.096,.063,.238),.68*writing+.22*foil);
   c+=vec3(1.6,.646,.193)*(borders+line(edge-.017,.009)+.39*foil);
 #elif INK==5
   vec2 tex=flow(vec2(u*3.,v*.46-time*.74),time*.67);
   float lip=v+.58*tex.x+.083*tex.y;
   alpha*=smoothstep(.034,.3,v)*(1.-smoothstep(.97,1.36,lip))*(.23+.77*tex.x);
   c*=.47+tex.y*.39+fresnel;
   c+=vec3(.81,1.12,1.35)*smoothstep(.86,1.18,lip);
 #elif INK==6
   vec2 tex=flow(vec2(u*2.-time*.83,v*.24),time*.91);
   alpha*=sin(3.14159*u)*smoothstep(.0,.13,v)*(1.-smoothstep(.62,.99,v+.16*tex.x));
   c*=.43+.96*tex.x+tex.y*.17;
   c+=vec3(.92,.63,.48)*line(v-.21-.11*tex.r,.061);
 #elif INK==7
   vec2 tex=flow(vec2(u-time*.66,v*.4),time*.59);
   float d=abs(v-.5-.066*sin(21.*u)-.06*tex.r);
   alpha*=smoothstep(.0,.09,u)*(1.-smoothstep(.9,1.,u))*(1.-smoothstep(.32,.48,d+.064*tex.g));
   c*=.4+.87*tex.r;
   c+=vec3(1.8,.71,.47)*(line(d-.36,.009)+.44*line(d-.023,.018));
 #elif INK==8
   vec2 tex=flow(st*1.45,time*.46);
   float latt=line(cos(50.264*u)+cos(34.55*v),.045);
   alpha*=.12+.69*fresnel+.24*latt+.14*tex.y;
   c*=.47+fresnel+.42*tex.r;
   c+=vec3(.69,.57,.22)*latt;
 ${tideFragment}
 #else
   c*=shading+.16;
   c+=vec3(.44,.256,.22)*fresnel;
 #endif
 #ifdef SOLID
   if(alpha<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
   alpha=1.;
 #endif
 if(alpha<.004)discard;
 gl_FragColor=vec4(c,alpha);
 }`
export function inks(scene, effects, pipe, mobile) {
  const pen = new T.Object3D(),
    rows = []
  const uniforms = {
    size: pipe.size,
    depthMap: pipe.depth,
    heroView: pipe.heroView,
    cloth: { value: brocade(mobile) },
    time: { value: 0 },
  }
  function group(name, geo, kind, limit, solid = false, order = 2) {
    const paint = new T.InstancedBufferAttribute(new Float32Array(4 * limit), 4).setUsage(
      T.DynamicDrawUsage,
    )
    geo.setAttribute('paint', paint)
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      defines: solid ? { INK: kind, SOLID: 1 } : { INK: kind },
      vertexColors: !!geo.attributes.color,
      transparent: !solid,
      depthWrite: solid,
      depthTest: solid,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
    const obj = new T.InstancedMesh(geo, material, limit)
    obj.name = 'RiftFX.Nemi.' + name
    obj.count = 0
    obj.frustumCulled = false
    obj.renderOrder = order
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    rows.push(obj)
    ;(solid ? scene : effects).add(obj)
    return (x, y, z, yaw, pitch, roll, sx, sy, sz, color, alpha = 1) => {
      if (alpha <= 0.002 || obj.count >= limit || Math.abs(sy) < 0.00001) return
      pen.position.set(x, y, z)
      pen.rotation.set(pitch, yaw, roll, 'YXZ')
      pen.scale.set(sx, sy, sz)
      pen.updateMatrix()
      paint.setXYZW(obj.count, color[0], color[1], color[2], alpha)
      obj.setMatrixAt(obj.count++, pen.matrix)
    }
  }
  return {
    begin(time) {
      uniforms.time.value = time
      for (const obj of rows) obj.count = 0
    },
    end() {
      for (const o of rows) {
        o.visible = o.count > 0
        if (!o.visible) continue
        o.instanceMatrix.needsUpdate = true
        o.geometry.attributes.paint.needsUpdate = true
      }
    },
    ...tideGroups(group, mobile),
    rabbit: group('Margin', rabbit(), 0, 3, true),
    whale: group('Leviathan', whale(), 1, 2, true),
    quill: group('Quill', quill(), 2, 3, true),
    tower: group('Keep', castle(), 0, 28, true),
    beacon: group('Bookmark', marker(), 4, 2, true),
    page: group('Leaves', surface(mobile ? 7 : 13, 6, sheet), 3, 94, false, 1),
    crest: group('Surf', surface(mobile ? 52 : 108, 11, swell), 5, 8),
    trail: group('Thread', surface(mobile ? 36 : 68, 5, loop), 6, 21),
    slash: group('Ink', surface(64, 12, stream), 7, 9),
    globe: group('Ward', surface(44, 27, ward), 8, 5, false, 1),
    star: group('Gilt', star(), 0, 148, false, 4),
    sun: group('Endpaper', star(8), 0, 2, true),
  }
}
