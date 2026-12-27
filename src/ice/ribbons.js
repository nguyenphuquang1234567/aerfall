import * as T from 'three'
import { atelier, enamel, exhibit } from './enamel'
import { skateAt } from './track'

// Two tails peel off the shoulders, and one silver edge skips along the
// boot track. Each section samples the skater at an earlier *cast* time.
export function ribbons(ctx) {
  const { grid, finish } = atelier(ctx.pipe.touch)
  for (let j = 0; j < 3; j++) grid(46, 4, 0xffffff, 5, (u, a, c, b, v) => [u, v - 0.5, j], 0, false)
  const geo = finish()
  // The preceding two tails can still be fading as the final three start.
  const capacity = 5
  const stroke = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  stroke.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('stroke', stroke)
  const mat = enamel(
    ctx,
    {},
    'attribute vec4 stroke;',
    `
    float u=p.x, v=p.y, side=p.z-1.;
    float extent=stroke.w;
    float l=mix(stroke.y,stroke.z,u);
    float stepBack=abs(l-stroke.y);
    float turn=sin(u*5.1+stroke.x*11.+extent);
    float fly=smoothstep(0.,.39,stepBack);
    float arc=sin(u*3.14159);
    float width=(1.-u)*(.124+arc*.092);
    float across=side*(.29+.46*arc+.19*turn)+.13*turn;
    float up=1.05-.52*u+.41*turn*fly+side*.27*arc;
    if(side==0.){
      up=.075+arc*.19;
      across=.0;
      width*=.33;
    }
    float tilt=side*1.37+5.*u;
    p=vec3(stroke.x*l*l+across+cos(tilt)*v*width,up+sin(tilt)*v*width,l);
    n=vec3(-sin(tilt),cos(tilt),.02);
    albedo=instanceColor;
  `,
    `
    if(length(wp.xz+offset)>13.5)discard;
    float along=model.x;
    float border=abs(model.y)*2.;
    float strandLight=exp(-abs(border-.86)*19.)+.26*exp(-abs(border-.43)*32.);
    float weave=smoothstep(.52,.98,flake.g)*.56+.15;
    float opacity=(1.-smoothstep(.0,.95,along))*(.34+strandLight+.38*weave);
    vec3 tint=mix(vec3(.16,.72,1.1),vec3(.43,.39,1.04),albedo.r);
    if(albedo.r>1.5)tint=vec3(.71,1.,1.34);
    c=tint*(.28+.39*weave+.72*strandLight)+vec3(.33,.46,.6)*strandLight;
    if(model.z==1.)c+=tint*(.64+.48*strandLight);
    coverage=opacity*albedo.g*smoothstep(-.02,.095,gap);
  `,
  )
  mat.transparent = true
  mat.forceSinglePass = true
  mat.depthWrite = false
  const mesh = exhibit(ctx, 'Polar night · skate silks', geo, mat, capacity)
  const pose = new T.Object3D(),
    tint = new T.Color()
  mesh.setColorAt(0, tint)
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  mesh.count = 0
  return {
    reset() {
      mesh.count = 0
      mesh.visible = false
    },
    stream(m, t, scale) {
      const head = skateAt(m, t),
        tail = skateAt(m, t - 0.39)
      if (mesh.count >= capacity || Math.abs(head - tail) < 0.04 || scale < 0.005) return
      const i = mesh.count++
      pose.position.set(m.x, 0, m.z)
      pose.rotation.y = m.yaw
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, tint.setRGB(m.hand, scale, 0))
      stroke.setXYZW(i, m.bend, head, tail, t * 5)
      mesh.visible = true
      mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = stroke.needsUpdate = true
    },
  }
}
