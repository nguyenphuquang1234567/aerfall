import * as T from 'three'
import { depthGLSL } from './inlay'
import { rng, TAU } from '../mesh'
import { gate } from './actor'
import { smooth } from '../combat'
const { sin, cos, PI, abs, min, max, exp } = Math
// Periodic fractal dye and its perpendicular gradient form a single curl atlas.
function atlas() {
  const n = 256,
    d = new Float32Array(n * n),
    rgba = new Uint8Array(n * n * 4),
    random = rng(2929)
  for (let m = 4; m <= 128; m *= 2) {
    const r = Float32Array.from({ length: m * m }, random)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * m) / n,
          y = (j * m) / n,
          u = x | 0,
          v = y | 0,
          k = smooth(0, 1, x - u),
          h = smooth(0, 1, y - v)
        const a = u + v * m,
          b = ((u + 1) % m) + v * m
        d[i + j * n] +=
          ((r[a] * (1 - k) * (1 - h) +
            r[b] * k * (1 - h) +
            r[(a + m) % r.length] * (1 - k) * h +
            r[(b + m) % r.length] * k * h) *
            2) /
          m
      }
  }
  for (let i = 0; i < d.length; i++) {
    const a = i * 4
    rgba[a] = d[i] * 255
    rgba[a + 1] = min(
      255,
      max(0, 128 + (d[(i + n) % d.length] - d[(i + d.length - n) % d.length]) * 2850),
    )
    rgba[a + 2] = min(
      255,
      max(0, 128 + (d[i % 256 ? i - 1 : i + 255] - d[i % 256 === 255 ? i - 255 : i + 1]) * 2850),
    )
    rgba[a + 3] = random() * 255
  }
  const tex = new T.DataTexture(rgba, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}
const dye = `
 uniform sampler2D ink;
 uniform float clock;
 float swirl(vec2 p){
   vec2 v=texture2D(ink,p*.32).gb-.5;
   float t=fract(clock*.54),u=fract(t+.5);
   return mix(texture2D(ink,p+v*t*.31).r,texture2D(ink,p+v*u*.31).r,abs(2.*t-1.));
 }`
export function silks(group, pipe) {
  const tex = atlas(),
    clock = { value: 0 },
    common = { zBuffer: pipe.depth, pixels: pipe.size, ink: { value: tex }, clock }
  // Ribbons, inward streamlines and blade cuts use a swept
  // cross-section. Each strand has its own head, tail, tangent and roll.
  const u = {
    ...common,
    kind: { value: 0 },
    time: { value: 0 },
    power: { value: 0 },
    width: { value: 1 },
    stepAt: { value: 0 },
    side: { value: 1 },
  }
  const g = new T.PlaneGeometry(1, 1, pipe.touch ? 6 : 11, pipe.touch ? 56 : 93)
  const trail = new T.InstancedMesh(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      side: T.DoubleSide,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
 varying vec2 st;varying float seed;
 uniform int kind;
 uniform float time,power,width,clock,stepAt,side;
 void main(){
 float i=float(gl_InstanceID);
 float t=uv.y,x=2.*uv.x-1.,h=sin(3.14159*t),k=fract(.618*i);
 st=vec2(x,t);seed=k;
 vec3 p;
 if(kind==0){
   float r=width;
   if(stepAt<1.5){
     float side=mod(i,2.)*2.-1.;
     float track=side*(.21+.27*k+.12*h+x*.061*h);
     p=vec3(track,.088+.32*k+.57*t+.23*h*sin(i*8.+t*4.)+x*.085*h,t*width);
   }else{
     // The leading edge follows the sword. Peel off towards the perimeter
     // at contact, tightening into low streaks below the player's sightline.
     float wake=1.-t;
     float release=smoothstep(-.042,.067,time+.042*wake);
     float reach=smoothstep(-.093,.095,time);
     float a=.28-.14*i-wake*(.64+5.42*reach)+1.6*smoothstep(.051,.21,time);
     float cut=.09*sin(t*12.+i*9.)+.047*cos(t*29.+clock);
     float b=mix(2.63,r-.31*(2.-i),release)-.55*wake+cut+x*.16*h;
     float y=mix(1.44-5.1*time,.23,release)+.115*i+.41*wake+x*.1*h+cut;
     p=vec3(sin(a)*b,y,cos(a)*b);
   }
 }else if(kind==1){
   float a=i*2.4+t*3.+clock;
   float b=width*(.31+t)+.16*x;
   p=vec3(sin(a)*b, .08+h*(1.+k)+t+sin(a)*.22,cos(a)*b);
 }else if(kind==2){
   float a=t*5.71+i*2.4+clock*2.46+k;
   float b=1.13+(1.-t)*(1.-t)*(4.4+k*4.)+x*(.077+.23*h);
   p=vec3(sin(a)*b,2.39*t+.06+b*cos(a+.5)*.47+x*.54*h,cos(a)*b);
 }else{
   float f=mod(i,2.)*2.-1.;
   float b=.22+t*13.;
   float a=f*(.55+.057*floor(i*.5)+.042*sin(12.*t+clock*9.));
   p=vec3(sin(a)*b,.27+1.31*h+floor(i*.5)*.089+x*(.13+.25*h)+.23*sin(b+clock*4.),cos(a)*b);
 }
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `${depthGLSL}${dye}
 uniform int kind;uniform float time,power,side;
 varying vec2 st;varying float seed;
 void main(){
 float d=clearance();if(d<=0.)discard;
 float x=st.x,t=st.y;
 float fade=smoothstep(0.,.086,t)*(1.-smoothstep(.75,1.,t));
 float f=swirl(vec2(t*1.52+clock*.33+seed,x*.19+seed*.5));
 float e=abs(x+.71*(f-.49)),edge=1.-smoothstep(.67,1.,e);
 float hot=exp(-e*8.)+.55*exp(-abs(x-.73)*18.);
 float alpha=fade*edge*smoothstep(.25,.64,f+.14-.31*e);
 vec3 color=mix(vec3(.036,.002,.041),vec3(.98,.072,.12),f)+vec3(2.56,1.9,.87)*hot;
 if(kind==0){color+=exp(-abs(x-.18)*31.)*vec3(1.76,1.41,.85);alpha*=smoothstep(.0,.71,t);}
 if(kind==2)color=mix(vec3(.017,.001,.049),vec3(.53,.041,.32),f)+vec3(1.43,.16,.39)*hot;
 if(kind==3)color=mix(vec3(.01,.076,.39),vec3(.13,1.12,2.1),f)+vec3(1.82,1.69,.86)*hot;
 gl_FragColor=vec4(color,clamp(alpha*side*smoothstep(.0,.19,d),0.,1.));
 }`,
    }),
    28,
  )
  trail.material.forceSinglePass = true
  trail.frustumCulled = false
  trail.renderOrder = 3
  group.add(trail)
  const lens = new T.Mesh(
    new T.SphereGeometry(1, 64, 48),
    new T.ShaderMaterial({
      uniforms: { ...common, back: pipe.sceneColor },
      depthWrite: false,
      depthTest: false,
      transparent: true,
      vertexShader: `varying vec3 n,v;void main(){vec4 pos=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-pos.xyz;gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `${depthGLSL}${dye} uniform sampler2D back; varying vec3 n,v;
   void main(){
    float d=clearance();if(d<=0.)discard;
    vec3 N=normalize(n+vec3(.00001));
    float rr=dot(N,normalize(v+vec3(.00001)));
    float a=atan(N.x,N.y+.00001);
    float f=swirl(vec2(a*.317+rr*.73,rr-.38*clock));
    float r=rr+(f-.5)*.24;
    vec3 bg=texture2D(back,clamp(gl_FragCoord.xy/max(pixels,vec2(1.))+N.xy*rr*.136,.001,.999)).rgb;
    float fire=exp(-abs(r-.59)*17.)+.49*exp(-abs(r-.38)*33.);
    fire+=pow(max(.001,f),3.)*(1.-smoothstep(.38,.75,r))*2.31;
    vec3 c=mix(bg,vec3(.49,.012,.042)*f,smoothstep(.07,.55,r));
    c=mix(c,vec3(.004,.0,.009),smoothstep(.49,.61,r));
    c+=fire*(vec3(2.48,.39,.22)+f*f*vec3(1.1,1.35,.76));
    gl_FragColor=vec4(c,smoothstep(.0,.18,d)*smoothstep(0.,.16,rr));
   }`,
    }),
  )
  group.add(lens)
  lens.renderOrder = 4
  // A cutout on a curved, hinged wing surface, with scalloped margins,
  // radiating veins, spots along the costa and a second, smaller hindwing.
  const wings = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2, 14, 8),
    new T.ShaderMaterial({
      uniforms: common,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 st; varying float id;uniform float clock;
   void main(){st=position.xy;id=fract(float(gl_InstanceID)*.618);
    float a=.42+1.01*sin(21.*clock+id*56.);
    vec3 w=vec3(position.x*cos(a),position.y*.94,abs(position.x)*sin(a)+.21*position.y*position.y);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(w,1.);}`,
      fragmentShader: `${depthGLSL} varying vec2 st; varying float id;
   void main(){
    float d=clearance();if(d<.0)discard;
    vec2 p=vec2(abs(st.x),st.y);
    float a=atan(p.y,p.x+.0001),v=a*12.;
    float edge=min(length(vec2((p.x-.524)/.537,(p.y-p.x*.69-.09)/.42)),length(vec2((p.x-.383)/.427,(p.y+.355)/.54)));
    edge+=.035*cos(2.*v);float body=length(p*vec2(26.,2.1));
    if(min(edge,body)>1.)discard;
    float lace=smoothstep(.81,.87,edge)+.87*smoothstep(.935,.993,abs(sin(v)))+step(body,1.);
    vec3 c=mix(vec3(.053,.16,.69),vec3(.23,1.42,2.1),edge);
    if(id>.63)c=mix(vec3(.72,.084,.024),vec3(2.,1.48,.33),edge);
    c=mix(c,vec3(.014,.012,.064),min(lace,1.));
    if(edge>.84&&edge<.942&&cos(v*2.)>.66)c=vec3(2.04,1.7,.93);
    gl_FragColor=vec4(c,smoothstep(0.,.123,d));}`,
    }),
    pipe.touch ? 76 : 156,
  )
  wings.material.forceSinglePass = true
  wings.renderOrder = 4
  wings.frustumCulled = false
  group.add(wings)
  const tmp = new T.Object3D()
  return {
    tex,
    begin(t) {
      clock.value = t
      trail.visible = lens.visible = wings.visible = false
    },
    draw(kind, n, x, y, z, yaw, time, power, width, stepAt, opacity) {
      if (opacity < 0.002) return
      trail.visible = true
      trail.count = n
      trail.position.set(x, y, z)
      trail.rotation.y = yaw
      u.kind.value = kind
      u.time.value = time
      u.power.value = power
      u.width.value = width
      u.stepAt.value = stepAt
      u.side.value = opacity
    },
    vortex(scale) {
      lens.visible = scale > 0.01
      lens.scale.setScalar(scale)
      lens.position.set(0, 3.1, 0)
    },
    swarm(t, angle, burst, boss) {
      wings.visible = true
      const fade = gate(t, 0, 0.43, 3.64, 4.4)
      for (let j = 0; j < wings.count; j++) {
        const side = j % 2 ? 1 : -1,
          k = (j * 0.618) % 1,
          f = sin(j * 313 + t * 2.9),
          inner = j % 5 !== 0
        const theta = angle + side * (0.59 + (inner ? 0.41 : 2.25) * k + 0.09 * f)
        const r = 0.76 + k * 5.83 + burst * (4.35 + k * 4.72) + 0.68 * cos(j + 3 * t)
        const hand = j % 2 ? boss.right : boss.left
        const h = smooth(0.047, 0.81, t - 0.22 * k)
        tmp.position.set(
          hand.x * (1 - h) + h * r * sin(theta),
          hand.y * (1 - h) + h * (0.68 + 1.23 * k + 0.42 * f + 1.16 * abs(sin(j * 5.06 + t * 2))),
          hand.z * (1 - h) + h * r * cos(theta),
        )
        tmp.rotation.set(
          -0.62 + 0.42 * sin(t * 3 + j),
          theta * 0.54 + 0.65 * cos(j * 14 + t * 3),
          -0.25 * side + f,
        )
        tmp.scale.setScalar((0.135 + 0.34 * k * k) * fade * (inner ? 1 : 1.43))
        tmp.updateMatrix()
        wings.setMatrixAt(j, tmp.matrix)
      }
      wings.instanceMatrix.needsUpdate = true
    },
  }
}
