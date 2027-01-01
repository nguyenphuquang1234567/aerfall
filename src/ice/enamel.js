// A shared loft for cast metal, enamel, carved ice, petals and the wyrm.
// Curves use a parallel transported frame, including through vertical tangents.
// Band and joint identify material and moving parts within one indexed draw.
import * as T from 'three'
import { TAU } from '../mesh'
import { shared } from './lake'

const { sin, cos, PI, max } = Math
export function atelier(small) {
  const pos = [],
    idx = [],
    paint = [],
    tag = [],
    color = new T.Color()
  function grid(n, m, col, band, fn, joint = 0, loop = true) {
    n = Math.max(2, Math.round(n * (small ? 0.7 : 1)))
    m = Math.max(3, Math.round(m * (small ? 0.74 : 1)))
    const start = pos.length / 3,
      count = loop ? m : m + 1
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < count; j++) {
        const a = (j * TAU) / m
        const [x, y, z, c, id, section] = fn(i / n, a, cos(a), sin(a), j / m)
        pos.push(x, y, z)
        color.set(c ?? col)
        paint.push(color.r, color.g, color.b)
        tag.push(id ?? band, section ?? joint, i / n, j / m)
        if (i && j < m) {
          const k = start + i * count + j,
            l = start + i * count + ((j + 1) % count)
          idx.push(k - count, l - count, k, l - count, l, k)
        }
      }
  }
  function oval(x, y, z, w, h, d, col, band = 0, n = 9, joint = 0) {
    grid(
      n,
      n * 2,
      col,
      band,
      (u, a, c, b) => [x + c * w * sin(u * PI), y + h * cos(u * PI), z + d * b * sin(u * PI)],
      joint,
    )
  }
  // [x, y, z, radius, optional thickness]. Continuous centreline and taper.
  function plume(points, col, band = 0, n = 12, m = 7, joint = 0, side = [0, 1, 0]) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(p[0], p[1], p[2])),
      false,
      'catmullrom',
      0.47,
    )
    const normal = new T.Vector3(...side),
      cross = new T.Vector3()
    let centre, w, h
    grid(
      n,
      m,
      col,
      band,
      (u, a, c, b, v) => {
        if (v === 0) {
          const tangent = curve.getTangent(u)
          centre = curve.getPoint(u)
          if (Math.abs(normal.dot(tangent)) > 0.999) normal.set(1, 0, 0)
          if (Math.abs(normal.dot(tangent)) > 0.999) normal.set(0, 0, 1)
          cross.crossVectors(tangent, normal).normalize()
          normal.crossVectors(cross, tangent).normalize()
          const j = u * (points.length - 1),
            i = Math.min(points.length - 2, Math.floor(j)),
            k = j - i
          const A = points[i],
            B = points[i + 1]
          w = A[3] + (B[3] - A[3]) * k
          h = (A[4] ?? A[3]) * (1 - k) + (B[4] ?? B[3]) * k
        }
        return [
          centre.x + w * c * normal.x + h * b * cross.x,
          centre.y + w * c * normal.y + h * b * cross.y,
          centre.z + w * c * normal.z + h * b * cross.z,
        ]
      },
      joint,
    )
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setIndex(idx)
    for (const [key, data, size] of [
      ['position', pos, 3],
      ['color', paint, 3],
      ['carve', tag, 4],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(data, size))
    g.computeVertexNormals()
    return g
  }
  return { grid, plume, oval, finish }
}

// All solid summons share the effects depth buffer. The first pass contains
// the lake and actors only. Read it for contact, refraction and occlusion.
export function enamel(
  ctx,
  uniforms = {},
  declarations = '',
  deformation = '',
  details = '',
  fragmentUniforms = '',
) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: {
      ...ctx.u,
      depthMap: ctx.pipe.depth,
      sceneMap: ctx.pipe.sceneColor,
      size: ctx.pipe.size,
      ...uniforms,
    },
    vertexShader: `
    attribute vec4 carve;
    varying vec3 wp,normalW,albedo,model;
    varying vec4 band;
    ${declarations}
    void main(){
      vec3 p=position,n=normal;
      band=carve; albedo=color; model=p;
      ${deformation}
      #ifdef USE_INSTANCING
        n=mat3(instanceMatrix)*(n/max(vec3(.000001),vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));
        p=(instanceMatrix*vec4(p,1.)).xyz;
      #endif
      wp=(modelMatrix*vec4(p,1.)).xyz;
      normalW=mat3(modelMatrix)*n;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:
      shared +
      `
    varying vec3 wp,normalW,albedo,model;
    varying vec4 band;
    uniform sampler2D sceneMap,depthMap;
    uniform vec2 size,offset;
    uniform vec3 player;
    uniform mat4 projectionMatrix;
    uniform float play;
    ${fragmentUniforms}
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      float depth=10.8/max(.001,180.-texture2D(depthMap,uv).r*179.94);
      float z=1./max(gl_FragCoord.w,.00001);
      float gap=depth-z;
      if(gap<-.018||wp.y<-.015)discard;
      vec3 v=normalize(cameraPosition-wp+vec3(1.e-5));
      vec3 n=normalize(normalW+vec3(.00001));
      if(dot(n,v)<0.) n=-n;
      vec3 R=reflect(-v,n);
      float fres=sq(1.-max(0.,dot(v,n)));
      float key=max(.0,dot(n,vec3(-.53,.71,.46)));
      float light=.18+.51*key+.27*(n.y*.5+.5);
      vec2 tex=model.xy+model.z*vec2(.53,.75);
      vec4 flake=texture2D(frost,tex*.178);
      float sheen=smoothstep(.68,.97,R.y*.75-R.x*.51+R.z*.42);
      float spec=pow(max(.0001,dot(R,vec3(-.54,.66,.52))),43.);
      float strand=sq(1.-abs(sin(R.y*7.+R.z*1.3+R.x*2.)));
      vec3 edge=vec3(.36,.92,1.09);
      vec3 c=albedo*(light+.21*strand+.15*flake.b)+vec3(.009,.015,.052);
      c+=edge*(.36*fres+.15*sheen+1.5*spec);
      if(band.x>0.5 && band.x<1.5){
        // Hammered gilt, with a cool reflected horizon under the bevel.
        c=albedo*(.23+.54*key+.46*strand+sheen*.47)+vec3(.21,.19,.42)*fres;
        c+=vec3(1.7,1.36,.72)*(spec+.32*pow(max(.0001,strand),5.));
      }else if(band.x>1.5 && band.x<2.5){
        c=albedo*(1.22+.7*key+.19*sin(play*6.+model.y*3.))+fres*edge;
      }else if(band.x>2.5 && band.x<3.5){
        c=albedo*(.61+.44*light)+vec3(.01,.003,.021)+fres*.053;
      }else if(band.x>3.5 && band.x<4.5){
        vec3 base=texture2D(sceneMap,clamp(uv+R.xy*.02,.001,.999)).rgb;
        c+=.14*min(base,vec3(1.2))+.31*edge*fres;
        c+=edge*(.24*pow(max(.0001,1.-flake.r),5.)+.27*strand);
      }
      float coverage=1.;
      ${details}
      c+=edge*(.36+.3*flare)*(1.-smoothstep(.0,.17,gap));
      // Only reveal an actual foreground actor through a blocking summon.
      vec4 hero=viewMatrix*vec4(player,1.);
      if(hero.z<-.1 && depth>-hero.z-1.3 && depth<-hero.z+1.4){
        vec2 ray=(uv*2.-1.)*(-hero.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        float dist=length((ray-hero.xy)*vec2(1.,.55));
        c=mix(c,texture2D(sceneMap,uv).rgb,.97*(1.-smoothstep(.43,.96,dist)));
      }
      gl_FragColor=vec4(clamp(c,vec3(.0),vec3(4.6)),clamp(coverage,0.,1.));
    }`,
  })
}

export function exhibit(ctx, name, geo, mat, count = 0) {
  const o = count ? new T.InstancedMesh(geo, mat, count) : new T.Mesh(geo, mat)
  o.frustumCulled = o.visible = false
  o.name = name
  if (count) o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  ctx.root.add(o)
  return o
}
