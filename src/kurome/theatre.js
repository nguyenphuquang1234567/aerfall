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
  const dummy = new T.Object3D()
  // The carved facade stays outside the playable stage.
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
    const c = phaseOf(f),
      q = f.cast?.id === 'ball',
      t0 = f.cast?.t || 0
    velvet.value = q ? smooth(14.86, 18.72, t0) * (1 - smooth(19.38, 21.09, t0)) : 0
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
