import * as T from 'three'
import { surface } from '../mesh'
import { smooth } from '../combat'
import { arch, porcelain } from './porcelain'
const { sin, cos, PI } = Math
// The riverside theatre folds up around a lacquer floor, exposing a second
// chamber of velvet galleries above the water during each performance.
export function gallery(parent) {
  const bone = porcelain()
  const velvet = { value: 0 }
  const arcades = new T.InstancedMesh(arch(), bone, 16)
  arcades.frustumCulled = false
  parent.add(arcades)
  const time = { value: 0 },
    night = { value: 0 },
    climax = { value: 0 },
    cold = { value: 0 }
  const curtains = new T.InstancedMesh(
    surface(24, 28, (u, v) => [v, u, 0]),
    new T.ShaderMaterial({
      uniforms: { time, night, climax, cold },
      side: T.DoubleSide,
      vertexShader: `
  uniform float time,night,climax; varying vec2 v;varying float folds;
  void main(){
   v=uv;float u=v.x,s=v.y-.5;
   float sway=.47*sin(2.8*u-time*1.7+instanceMatrix[3].x)*u;
   float h=(.37+.16*night)*sin(43.*s+sway)+.15*cos(21.*s-2.*sway);
   folds=h; float seam=abs(s)*2.;
   vec3 q=vec3(s*9.3,16.2-u*(4.1+5.2*seam*seam-.6*h-3.3*climax),h-.76+sway);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(q,1.);
  }`,
      fragmentShader: `
   varying vec2 v;varying float folds;uniform float night,climax,cold;
   void main(){
    float edge=smoothstep(.977,.985,v.x)+step(.966,v.x)*step(v.x,.971);
    float b=.39+folds*.47;
    vec3 silk=mix(vec3(.186,.009,.038),vec3(.038,.019,.071),cold);
    vec3 gold=vec3(.72,.324,.117);
    vec3 color=mix(silk,gold,edge*.72)*b*(.85+climax);
    color+=vec3(.044,.016,.044)*(1.-night*.74);
    gl_FragColor=vec4(color,1.);
   }`,
    }),
    16,
  )
  curtains.frustumCulled = false
  parent.add(curtains)
  // A recessed, curved window. The tracery is cut through the glass,
  // with an unlit niche in the middle to keep the face in silhouette.
  const opening = { value: 0 }
  const vault = new T.Mesh(
    surface(48, 72, (u, v) => {
      const x = (v - 0.5) * 37,
        y = 24 * u
      return [x, y, -27.3 + x * x * 0.015]
    }),
    new T.ShaderMaterial({
      uniforms: { opening, climax, time },
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;void main(){
      p=position.xy-vec2(0.,11.72);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `
    varying vec2 p;
    uniform float opening,climax,time;
    float pen(float x,float w){float fw=max(fwidth(x)*.65,.009);return 1.-smoothstep(w-fw,w+fw,abs(x));}
    void main(){

      vec2 q=p;
      float x=abs(q.x);
      float height=1.32*x-10.7;
      float radius=length(q);
      float hoop=abs(radius-9.5);
      float a=atan(q.y,q.x+.0001);
      float f=abs(fract((a+1.570796)*2.546479+.5)-.5);
      float lobe=length(vec2((radius-8.1)*.64,f*2.1));
      float rib=abs(radius-7.64)*.38+f*2.08;
      float lancet=abs(x-12.31)*1.31+q.y-4.61;
      float glass=min(max(rib-1.09,5.11-radius),max(lancet,abs(x-12.31)-3.39));
      float lead=max(pen(glass,.072),pen(lobe-.74,.039)*step(radius,10.));
      lead+=pen(hoop-.25,.051)+pen(hoop,.024);
      float ripple=.034*sin(11.*a+time*1.7)*sin(p.y*3.1)+.06*cos(3.6*p.x+sin(p.y)*3.2);
      float open=opening;
      float shaft=pow(max(.0001,.49+.49*cos(16.*a)),4.)*smoothstep(3.71,9.,radius);
      vec3 bevel=mix(vec3(.19,.045,.038),vec3(.84,.36,.131),opening);
      vec3 col=vec3(.017,.002,.017)+vec3(.21,.006,.022)*exp(-abs(radius-6.5)*.45)*opening;
      col+=vec3(.79,.017,.052)*(.48+.27*shaft+ripple)*step(glass,0.)*opening;
      col+=bevel*lead*(.52+.37*climax);
      float frame=max(min(10.01-radius,11.75-abs(p.y)), -max(lancet-.04,abs(x-12.31)-3.42));
      if(frame<0.||q.y< -10.8||open<.001)discard;
      gl_FragColor=vec4(col*max(.0,open),1.);
    }`,
    }),
  )
  parent.add(vault)
  const dummy = new T.Object3D()
  // Move the proscenium outside all combat cameras and let the wings part
  // behind the saint. The carved facade survives on either side.
  const stained = new T.InstancedMesh(
    surface(32, 20, (u, v) => {
      const y = u,
        w = 4.47 * (1 - Math.pow(u, 5))
      return [(2 * v - 1) * w, 2 + y * 14, -0.51 - 0.78 * Math.cos(v * 3.14159)]
    }),
    new T.ShaderMaterial({
      uniforms: { night, cold, time, climax, velvet },
      side: T.DoubleSide,
      vertexShader: `varying vec2 st;void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `
    varying vec2 st;uniform float night,cold,time,climax,velvet;
    void main(){
      vec2 p=vec2(abs(st.y-.5)*2.,st.x);
      float rib=abs(fract(p.x*2.5)-.5);
      float gem=abs(p.y-.52)*3.+p.x;
      float lead=smoothstep(.015,.038,min(abs(gem-.65),abs(rib-.45)));
      float pool=.4+.35*pow(max(.001,1.-p.x),2.)+.17*sin(st.y*7.+time*.81);
      vec3 glass=mix(vec3(.128,.017,.018),vec3(.17,.008,.038),cold);
      vec3 col=mix(glass*.33,glass,pool)+vec3(.21,.122,.054)*smoothstep(.3,.7,pool)*step(gem,.65);
      gl_FragColor=vec4(col*(.19+lead*.81)*night*(.77+.48*climax)*(1.-.81*velvet),1.);
    }`,
    }),
    16,
  )
  stained.frustumCulled = false
  parent.add(stained)
  const panes = stained.instanceMatrix
  const tint = new T.Color()
  bone.color = tint
  const phaseOf = (f) => f.cast?.view || 0
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8
    dummy.position.set(31.8 * sin(a), -1.37, 31.8 * cos(a))
    dummy.rotation.y = PI + a
    dummy.scale.set(1.397, 1.4, 1.397)
    dummy.updateMatrix()
    arcades.setMatrixAt(j, dummy.matrix)
    curtains.setMatrixAt(j, dummy.matrix)
  }
  return (f, u, pulse) => {
    time.value = f.clock
    night.value = u
    climax.value = pulse
    cold.value = f.cast?.id === 'ninth' ? u : 0
    const t = f.cast?.id === 'ninth' ? f.cast.t : 0
    const c = phaseOf(f),
      q = f.cast?.id === 'ball',
      t0 = f.cast?.t || 0
    opening.value =
      smooth(0.69, 2.47, t) * (0.28 + 0.18 * smooth(16.86, 20.84, t)) * (1 - smooth(21.34, 21.82, t))
    vault.visible = opening.value > 0.001
    vault.rotation.y = c
    vault.scale.set(1, 0.82 + 0.18 * smooth(0.69, 2.47, t), 1)
    const eclipse = smooth(16.56, 19.98, t) * (1 - smooth(21.38, 23.97, t))
    velvet.value = q ? smooth(14.86, 18.72, t0) * (1 - smooth(19.38, 21.09, t0)) : eclipse
    tint.setScalar(1 - 0.6 * u - 0.25 * velvet.value)
    stained.visible = u > 0.001
    for (let j = 0; j < 16; j++) {
      const ang = (j * PI) / 8
      dummy.position.set(
        31.8 * sin(ang),
        -1.37 - 5 + 4.7 * u - 20 * cold.value * smooth(0.64, 0.98, -cos(ang - c)),
        31.8 * cos(ang),
      )
      dummy.rotation.y = ang + PI
      dummy.updateMatrix()
      stained.setMatrixAt(j, dummy.matrix)
    }
    panes.needsUpdate = true
    arcades.position.y = -5 + u * 4.7
    curtains.position.y = -8 + u * 7.7
  }
}
