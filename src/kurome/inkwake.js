import * as T from 'three'
import { mesh } from '../mesh'
import { smooth } from '../combat'
export const haze = `
 uniform sampler2D depthMap,grain,sceneColor;
 uniform vec2 viewport;
 uniform vec3 heroView;
 uniform float clock,quiet;
 varying vec3 view,P;
 const vec3 coal=vec3(.008,.003,.017),ox=vec3(.246,.004,.033),red=vec3(1.82,.029,.087),milk=vec3(3.,1.38,.92);
 float lin(float z){return 10.8/max(.001,180.-179.94*z);}
 float gap(){return lin(texture2D(depthMap,gl_FragCoord.xy/viewport).x)-lin(gl_FragCoord.z);}
 float noise(vec2 q){return .71*texture2D(grain,q).r+.29*texture2D(grain,q*2.81).g;}
 float clearSight(){
   vec2 off=view.xy*heroView.z/min(-.01,view.z)-heroView.xy;
   return max(smoothstep(.12,.89,length(off*vec2(1.,.62))),smoothstep(-.2,.28,heroView.z-view.z));
 }
`
export function layer(root, g, u, frag, extra = '', body = '') {
  const m = mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      uniforms: u,
      vertexShader: `
      varying vec3 view,P;
      ${extra}
      void main(){P=position;view=(modelViewMatrix*vec4(P,1.)).xyz;
      gl_Position=projectionMatrix*vec4(view,1.);${body}}`,
      fragmentShader: frag,
    }),
    root,
  )
  m.material.forceSinglePass = true
  m.frustumCulled = false
  return m
}
// Copy the bone palette at three distinct instants. The live animator is
// never rewound and the sword, sheath, grip and fringe travel with the pose.
// One shared silhouette includes all rigid fittings. Reserve a palette slot
// for each fitting, so the three trails cost three draws in total.
export function silhouette(boss) {
  const skin = boss.root.getObjectByProperty('isSkinnedMesh', true)
  const skeleton = skin.skeleton,
    rigid = [],
    positions = [],
    normals = [],
    ids = [],
    weights = [],
    indices = []
  boss.root.traverse((o) => {
    if (!o.isMesh) return
    const geo = o.geometry,
      { position, normal, skinIndex, skinWeight } = geo.attributes
    const start = positions.length / 3,
      slot = skeleton.bones.length + rigid.length
    if (!o.isSkinnedMesh) rigid.push(o)
    for (let j = 0; j < position.count; j++) {
      positions.push(position.getX(j), position.getY(j), position.getZ(j))
      normals.push(normal.getX(j), normal.getY(j), normal.getZ(j))
      if (o.isSkinnedMesh) {
        for (let k = 0; k < 4; k++) {
          ids.push(skinIndex.getComponent(j, k))
          weights.push(skinWeight.getComponent(j, k))
        }
      } else {
        ids.push(slot, 0, 0, 0)
        weights.push(1, 0, 0, 0)
      }
    }
    if (geo.index) for (const j of geo.index.array) indices.push(start + j)
    else for (let j = 0; j < position.count; j++) indices.push(start + j)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('links', new T.Float32BufferAttribute(ids, 4))
  g.setAttribute('mass', new T.Float32BufferAttribute(weights, 4))
  g.setIndex(indices)
  return { skin, rigid, g }
}
export function exposure(root, skin, rigid, g, grain, lifetime = 0.535, opacity = 1) {
  const bones = Array.from({ length: skin.skeleton.bones.length + rigid.length }, () => new T.Matrix4())
  const u = {
    bones: { value: bones },
    grain: { value: grain },
    opacity: { value: opacity },
    age: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 links,mass;
      uniform mat4 bones[${bones.length}];
      varying vec3 pt,N;
      void main(){
        mat4 m=bones[int(links.x)]*mass.x+bones[int(links.y)]*mass.y+
          bones[int(links.z)]*mass.z+bones[int(links.w)]*mass.w;
        pt=(m*vec4(position,1.)).xyz;
        N=normalMatrix*mat3(m)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
      }`,
    fragmentShader: `
      varying vec3 pt,N;
      uniform sampler2D grain;
      uniform float age, opacity;
      void main(){
        float n=texture2D(grain,pt.xy*.39+pt.z*.14).r;
        float keep=.99-age*1.19+n*.58-.33*pt.y;
        if(keep<=0.||!gl_FrontFacing)discard;
        float rim=pow(max(.0001,1.-min(1.,abs(normalize(N+vec3(.00001)).z))),2.);
        vec3 col=mix(vec3(.029,.002,.025),vec3(2.39,.046,.103),min(1.,rim+.43*(1.-smoothstep(.0,.08,keep))));
        gl_FragColor=vec4(col,(1.-age)*.84*opacity);
      }`,
  })
  mat.forceSinglePass = true
  const group = mesh(g, mat, root)
  group.frustumCulled = false
  group.name = 'Yatsufusa • negative'
  let born = -1
  return {
    group,
    reset() {
      born = -1
      group.visible = false
    },
    update(f, time) {
      if (born < 0 && time >= 0 && time < 0.051) {
        born = f.cast.t
        group.position.set(f.ox, 0, f.oz)
        for (let j = 0; j < skin.skeleton.bones.length; j++)
          bones[j]
            .multiplyMatrices(skin.skeleton.bones[j].matrixWorld, skin.skeleton.boneInverses[j])
            .multiply(skin.bindMatrix)
        for (let j = 0; j < rigid.length; j++)
          bones[skin.skeleton.bones.length + j].copy(rigid[j].matrixWorld)
      }
      const age = smooth(0.03, lifetime, f.cast.t - born)
      group.visible = born > 0 && age < 1
      u.age.value = age
      return group.visible ? age : -1
    },
  }
}
