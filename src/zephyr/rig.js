import * as T from 'three'
import { bakedPose } from '../undertow/rig.js'
import { s } from './moves.js'

// The handle is rigid. Only the six secondary vanes fan away from the
// blade. Local coordinates are shared with the ghost swords in the FX pass.
export const unfurl = `
vec3 hinged(vec3 v,float wing,float opening){
  float k=floor(wing*4.);
  float a=opening*sign(v.x)*(.77-.15*k)*step(.5,k);
  float c=cos(a),b=sin(a);
  v.y-=.146;
  v.xy=mat2(c,b,-b,c)*v.xy;
  v.y+=.146;
  return v;
}`
export function makeGlass(asset, clips, nodes, twin, skin) {
  const { apply } = bakedPose(clips, nodes, skin)
  const blade = asset.scene.getObjectByName('Aster')
  const charge = { value: 0 },
    opening = { value: 0 }
  const grip = new T.Vector3(),
    tip = grip.clone(),
    gem = grip.clone(),
    hand = grip.clone(),
    face = grip.clone()
  blade.material.dispose()
  blade.material = new T.ShaderMaterial({
    uniforms: { charge, opening },
    vertexColors: true,
    vertexShader:
      unfurl +
      `
   uniform float opening;
   varying vec3 tint,N,V,P;
   varying float facet;
   void main(){
     vec3 p=hinged(position,uv.y,opening);
     tint=color.rgb;
     N=normalMatrix*normal;
     V=-(modelViewMatrix*vec4(p,1.)).xyz;
     facet=floor(uv.x*16.);
     P=p;
     gl_Position=projectionMatrix*vec4(-V,1.);
   }`,
    fragmentShader: `
   varying vec3 tint,N,V,P; varying float facet; uniform float charge;
   void main(){
     vec3 eye=normalize(V+1e-5), n=normalize(N+1e-5), r=reflect(-eye,n);
     float h=r.y+.27*r.x+.16*sin(7.*r.z+P.y*5.);
     float env=.19+.92*smoothstep(-.13,.12,h)+.37*smoothstep(.5,.85,h);
     float spec=exp(-42.*abs(h+.225))+.9*exp(-18.*abs(h-.6));
     float gold=step(6.5,facet)*step(facet,9.5);
     float pearl=step(9.5,facet)*step(facet,10.5);
     float blade=step(1.5,facet)*step(facet,6.5);
     float light=exp(-16.*abs(P.y-charge*1.7));
     vec3 glint=mix(vec3(.64,.87,1.12),vec3(1.35,.88,.38),gold);
     vec3 rgb=tint*(.26+env)+glint*spec*(.1+1.27*sqrt(max(.001,tint.g)));
     rgb+=glint*(.08+.41*charge)*blade*(.45+.42*sin(14.*P.y+5.*r.x));
     rgb+=vec3(.12,.98,1.54)*(pearl*(.61+charge)+light*blade*.85*charge);
     gl_FragColor=vec4(rgb,1.);
   }`,
  })
  blade.frustumCulled = false
  blade.castShadow = true
  twin.right.socket.add(blade)
  return {
    blade,
    charge,
    opening,
    grip,
    tip,
    gem,
    hand,
    face,
    pose(g, dt, run) {
      const on = (blade.visible = g.glass && !g.field?.down && !g.field?.lift)
      apply(g, dt, run, on)
      if (!on) return
      twin.right.socket.visible = true
      const a = g.action,
        f = (a?.t ?? 0) * 60
      const load =
        a?.id === 'r'
          ? s(12, 93, f) - s(242, 284, f)
          : a && a.id !== 'dash'
            ? s(1, 10, f) * (1 - s(a.move.hit.at(-1) * 60, a.move.length * 60, f))
            : 0
      opening.value = load
      charge.value = g.bare ? 0 : load
    },
    update() {
      if (!blade.visible) return
      grip.setFromMatrixPosition(blade.matrixWorld)
      gem.set(0, 0.151, 0).applyMatrix4(blade.matrixWorld)
      tip.set(0, 1.346, 0).applyMatrix4(blade.matrixWorld)
      face.setFromMatrixPosition(nodes.Head.matrixWorld)
      face.y += 0.092
      hand.setFromMatrixPosition(twin.left.socket.matrixWorld)
    },
    dispose() {
      blade.removeFromParent()
      blade.material.dispose()
      blade.geometry.dispose()
    },
  }
}
