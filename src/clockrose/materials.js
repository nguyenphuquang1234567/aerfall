import { wishInk, wishWarp } from './wish'
import { memoryInk } from './keepsake'
import * as T from 'three'
import { surface, TAU } from '../mesh'
import { brocade, advection } from '../rift/lacquer'
const { sin, cos, PI, abs, max, pow } = Math
// A butterfly is two folded, scalloped wings. The veins move with the folds.
const butterfly = (u, v) => {
  const d = 2 * u - 1,
    x = abs(d),
    w = pow(max(0, sin(PI * x)), 0.46)
  const tail = w * (0.29 + 0.74 * pow(max(0, sin(x * PI * 1.53)), 2))
  const upper = w * (0.19 + 1.61 * x)
  return [
    d * (0.72 + 0.28 * v + 0.176 * cos(TAU * v)),
    v * upper - (1 - v) * tail + 0.54 * x * x + 0.046 * cos(8 * PI * x) * x,
    0.14 * w + 0.24 * x * x + 0.1 * sin(PI * v),
  ]
}
// Cast brass escapement. Each tooth has a flat top and two sloping
// shoulders. Sweep a beveled section around the entire rim.
const brass = (u, v) => {
  const a = u * TAU
  const tooth = Math.min(1, max(0, 2.06 * cos(24 * a) + 0.47))
  const outer = 0.89 + 0.11 * tooth
  const [r, h] = [
    [0.684, -0.035],
    [0.71, -0.061],
    [outer - 0.03, -0.061],
    [outer, -0.038],
    [outer, 0.038],
    [outer - 0.03, 0.061],
    [0.71, 0.061],
    [0.684, 0.035],
    [0.684, -0.035],
  ][Math.round(v * 8)]
  return [sin(a) * r, h, cos(a) * r]
}
const petal = (u, v) => {
  const w = pow(max(0, sin(u * PI)), 0.56),
    d = v * 2 - 1
  return [
    d * w * (0.19 + 0.39 * u),
    u - 0.061 * u ** 5 * w * exp2(-d * d * 18) + 0.043 * sin(18 * v) * u ** 3 * w,
    0.36 * sin(PI * u) + 0.29 * d * d * w - 0.41 * u * u * u,
  ]
}
function exp2(x) {
  return Math.pow(2, x)
}
const thorn = (u, v) => {
  const a = TAU * (0.59 * u + v),
    b = u * 5.81
  const r = (1 - u) * (0.096 + 0.087 * pow(max(0, cos(43 * u)), 6)) + 0.002
  return [r * cos(a) + 0.23 * sin(b) * u, u, r * sin(a) + 0.22 * sin(PI * u) + 0.49 * u ** 4]
}
const gem = (u, v) => {
  const a = v * TAU,
    r = 0.24 * pow(max(0, sin(u * PI)), 0.71) * (0.28 + 0.85 * u)
  return [r * cos(a), u, r * sin(a)]
}
const sash = (u, v) => [(v - 0.5) * sin(PI * u), 0.24 * sin(u * PI) + 0.074 * sin(v * TAU + u * 13), u]
const needle = (u, v) => {
  const s = sin(PI * u),
    t = (v - 0.5) * 2
  const r =
    s *
    (0.11 +
      0.16 * sin(u * PI * 4) ** 2 +
      0.84 * pow(max(0, sin(PI * u)), 6) +
      2.6 * pow(max(0, 1 - abs(u - 0.84) * 7), 2))
  return [t * r, 0.21 * (1 - abs(t)) * s, u]
}
const husk = (u, v) => {
  const a = TAU * v,
    r = pow(max(0, sin(PI * u)), 0.66) * (0.52 + 0.18 * sin(a * 8 + u * 8))
  return [r * sin(a), u, r * cos(a)]
}
const sculpt = (u, v) => {
  const a = TAU * u,
    b = v * PI
  const w = sin(b) * (0.76 + 0.23 * sin(7 * a + 3 * b))
  return [sin(a) * w, 0.59 + 0.53 * cos(b), cos(a) * w]
}
const edgeClip = `
 #if KIND>=9 && KIND<=12
   uniform vec2 offset;
   varying vec2 markPoint;
 #endif`
const vertex = `
${edgeClip}
attribute vec4 paint;
uniform float time;
varying vec3 eye;
varying vec2 st;
varying vec4 color;
void main(){
 st=uv;color=paint;
 vec3 p=position;
 #if KIND==0
 float x=abs(uv.x*2.-1.);
 float freq=length(instanceMatrix[0].xyz)>2.?2.5:14.;
 float hinge=.52*sin(time*freq+instanceMatrix[3].y*.7);
 p.z+=abs(p.x)*sin(hinge);p.x*=cos(hinge);
 #elif KIND==1
 p.z+=uv.x*uv.x*.081*sin(6.*time+8.*uv.y);
 #elif KIND==4
 p.xy+=vec2(.11,.13)*sin(3.14159*uv.x)*sin(uv.x*12.-time*9.+uv.y);
 #elif KIND==7
 p.xz*=.92+.08*sin(p.y*9.+time*3.3+p.x*5.);
 #elif KIND==8
 float phase=time*sign(paint.g-.53)*.47+instanceMatrix[3].y*.12;
 p.xz=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*p.xz;
 #endif
 ${wishWarp}
 #if KIND>=9 && KIND<=12
   markPoint=(instanceMatrix*vec4(p,1.)).xz+offset;
 #endif
 vec4 q=modelViewMatrix*instanceMatrix*vec4(p,1.);
 eye=-q.xyz;gl_Position=projectionMatrix*q;
}`
const fragment = `
${edgeClip}
uniform sampler2D depthMap;uniform vec2 size;
uniform vec3 heroView;uniform mat4 projectionMatrix;uniform float time;
varying vec3 eye;varying vec2 st;varying vec4 color;
${advection}
float line(float f,float w){return 1.-smoothstep(w,w+max(.001,fwidth(f)),abs(f));}
void main(){
 float depth=10.8/max(.001,180.-179.94*texture2D(depthMap,gl_FragCoord.xy/size).r);
 float gap=depth-eye.z;
 float alpha=color.a*smoothstep(0.,.12,gap)*smoothstep(.66,1.58,eye.z);
 vec2 screen=gl_FragCoord.xy/size*2.-1.;
 vec2 delta=screen*(-heroView.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1])-heroView.xy;
 float hole=smoothstep(.63,1.39,length(delta*vec2(1.,.65)));
 alpha*=mix(.04+.96*hole,1.,smoothstep(.51,1.87,eye.z+heroView.z));
 #if KIND>=9 && KIND<=12
   alpha*=1.-smoothstep(13.44,13.5,length(markPoint));
 #endif
 if(alpha<.001)discard;
 float u=st.x,v=st.y;
 vec3 base=color.rgb;
 vec3 dark=vec3(.045,.003,.056);
 vec3 hot=vec3(2.46,1.3,.54);
 vec2 f=flow(st*vec2(.8,.34)-vec2(time*.16,.0),time*.47);
 vec3 col;
 vec3 N=normalize(cross(dFdx(eye),dFdy(eye))+vec3(.000001));
 float edge=1.-abs(dot(N,normalize(eye+vec3(.00001))));
 float fresnel=pow(max(.0001,edge),2.);
 float light=.43+.49*abs(dot(N,vec3(-.42,.87,.26)))+.27*fresnel;
 #if KIND==0
  float x=abs(2.*u-1.);
  float t=v+.27*x+.052*sin(x*10.);
  float cells=abs(fract(t*6.)-.5);
  float border=min(min(1.-v,v),1.-x);
  vec2 ellipse=(vec2(x,v)-vec2(.72,.73))*vec2(1.,1.29);
  float detail=length(ellipse);
  float bronze=line(border-.04,.012)+.46*line(border-.107,.005)+line(detail-.142,.007);
  float vein=line(cells-.475,.018)*smoothstep(.135,.16,detail);
  float dust=smoothstep(.76,.96,f.y)*line(border-.138,.029);
  col=mix(vec3(.009,.002,.056),base,smoothstep(.01,.54,border+.17*f.x)*(.31+.51*x));
  col=mix(col,vec3(.028,.49,.57),1.-smoothstep(.042,.126,detail));
  col+=hot*(.42*bronze+.64*dust+line(x,.015)+.081*vein);
  col+=vec3(.42,.98,1.5)*(.4*line(detail-.076,.008)+.28*fresnel);
  col*=light;
  alpha*=.85+.15*min(1.,bronze+f.x);
 #elif KIND==1
  float outline=line(v-.041,.008)+line(v-.959,.008)+line(u-.925,.006);
  float veins=.088*sin(34.*v+6.*u)+.15*line(v-.5,.017);
  col=mix(dark,base*.64,smoothstep(.14,1.09,u+veins+.16*f.x))*light;
  col+=outline*vec3(.62,.28,.13)+.11*base*f.y+fresnel*vec3(.57,.24,.18);
  alpha*=smoothstep(0.,.16,u)*(.76+.19*f.x);
 #elif KIND==2
  float curl=abs(fract(v*3.-u*1.6+.14*f.x)-.5);
  col=mix(dark,base,.23+.49*curl+.28*f.x)+hot*(line(curl-.42,.023)*.47+smoothstep(.83,.985,u));
 #elif KIND==3
  float side=fract(6.*v);
  float strands=line(side-.1,.03)+.48*line(u-.79,.027);
  col=mix(dark,base,.19+.31*step(.5,sin(floor(v*6.)*7.+1.)))*light+hot*(.24*strands+smoothstep(.9,1.,u));
 #elif KIND==4
  float d=abs(v-.5-.23*(f.x-.5));
  col=mix(dark,base,.42+.54*f.y)+hot*(line(d,.039)+line(d-.29,.014));
  alpha*=smoothstep(.01,.19,sin(3.14159*u))*smoothstep(.03,.26,.51-d-.13*f.x);
 #elif KIND==5
  float ridge=abs(v-.5);
  float facets=abs(fract(9.*u)-.5)+ridge;
  float gold=line(ridge-.431,.017)+line(ridge,.019)+.59*line(facets-.37,.024);
  col=mix(vec3(.018,.012,.069),base,.25+.4*f.x+.32*ridge);
  col+=hot*(gold*.44+.7*line(u-fract(time*1.3),.014));
 #elif KIND==6
  float ribs=abs(fract(v*8.)-.5);
  float seams=line(ribs-.46,.018)+line(abs(fract(u*5.+.43*ribs)-.5)-.46,.026);
  col=mix(dark,base,.19+.46*f.x)+seams*vec3(.73,.95,1.29);
  alpha*=.46+.21*seams+.11*f.y;
 #elif KIND==8
  float band=abs(v-.5);
  float lace=abs(fract(u*24.)-.5);
  float rim=line(band-.129,.009)+line(band-.253,.008);
  float bevel=1.-smoothstep(.04,.061,abs(band-.19));
  float jewels=abs(fract(u*12.+.5)-.5)+abs(band-.193)*2.6;
  float glint=pow(max(0.,cos(12.56637*u+time*3.)),14.);
  col=mix(base*.28,dark,.67)*(light+.3);
  col+=hot*(.074+rim*.26+.12*bevel+.055*line(lace-.21,.016))*(.46+light);
  col=mix(col,base*(.49+.41*light),1.-smoothstep(.095,.112,jewels));
  col+=hot*(.28*line(jewels-.125,.009)+glint*(.11+.51*bevel+.25*rim));
 ${memoryInk}
 ${wishInk}
 #else
  col=mix(vec3(.038,.011,.091),base,.33+.34*f.x);
  alpha*=smoothstep(.31,.78,f.x+.1*f.y)*smoothstep(0.,.26,v)*(1.-smoothstep(.58,1.,v));
 #endif
 #if KIND!=15 && KIND!=9
 col+=vec3(.39,.19,.07)*(1.-smoothstep(.07,.36,gap));
 #endif
 gl_FragColor=vec4(min(max(col,vec3(0.)),vec3(4.8)),clamp(alpha,0.,1.));
}`
export function workshop(effects, pipe, mobile) {
  const U = {
    offset: { value: new T.Vector2() },
    cloth: { value: brocade(mobile) },
    depthMap: pipe.depth,
    size: pipe.size,
    heroView: pipe.heroView,
    time: { value: 0 },
  }
  const list = [],
    pen = new T.Object3D()
  function make(kind, capacity, name, geometry, add = false, order = null) {
    const paint = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
      T.DynamicDrawUsage,
    )
    geometry.setAttribute('paint', paint)
    const mat = new T.ShaderMaterial({
      uniforms: U,
      defines: { KIND: kind },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
    })
    const o = new T.InstancedMesh(geometry, mat, capacity)
    o.renderOrder = order ?? (kind === 7 ? 0 : add ? 3 : kind === 0 ? 2 : 1)
    o.name = 'RiftFX.Clockrose.' + name
    o.count = 0
    o.visible = false
    o.frustumCulled = false
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    list.push(o)
    effects.add(o)
    return (x, y, z, w, h, d, yaw, tilt, roll, rgb, alpha) => {
      if (!(alpha > 0.002) || o.count >= capacity) return
      pen.position.set(x, y, z)
      pen.rotation.set(tilt, yaw, roll, 'YXZ')
      pen.scale.set(w, h, d)
      pen.updateMatrix()
      o.setMatrixAt(o.count, pen.matrix)
      paint.setXYZW(o.count++, rgb[0], rgb[1], rgb[2], alpha)
    }
  }
  return {
    make,
    wing: make(0, 77, 'Swallowtail', surface(36, 16, butterfly)),
    flower: make(1, 268, 'Rose', surface(12, 7, petal)),
    fleck: make(1, 238, 'Confetti', surface(5, 3, petal)),
    thorn: make(2, 76, 'Bramble', surface(31, 7, thorn)),
    shard: make(3, 167, 'Crystal', surface(5, 6, gem)),
    ribbon: make(4, 44, 'Satin', surface(39, 7, sash), true),
    hand: make(5, 20, 'Escapement', surface(64, 10, needle)),
    shell: make(6, 4, 'Chrysalis', surface(24, 64, husk)),
    mist: make(7, 34, 'Haze', surface(16, 8, sculpt)),
    gear: make(8, 16, 'Clockwork', surface(192, 8, brass)),
    begin(t, x, z) {
      U.offset.value.set(x, z)
      for (const o of list) o.count = 0
      U.time.value = t
    },
    end() {
      for (const o of list) {
        o.visible = o.count > 0
        if (o.visible) o.instanceMatrix.needsUpdate = o.geometry.attributes.paint.needsUpdate = true
      }
    },
    dispose() {
      for (const o of list) {
        effects.remove(o)
        o.geometry.dispose()
        o.material.dispose()
        o.dispose()
      }
      U.cloth.value.dispose()
    },
  }
}
