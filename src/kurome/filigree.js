// Both scores use the same deck-space brush. One indexed draw for the strands,
// coruscating specks and glints, including the close-up at centimetre scale.
import * as T from 'three'
import { V, rng } from '../mesh'
import { haze, layer } from './inkwake'
const { sin, cos, PI } = Math
export const ruby = 0,
  honey = 1,
  thread = 2,
  porcelain = 3,
  silk = 4
export const enamels = `
 vec3 enamel(float i){
   return i<.5?vec3(2.52,.008,.075):i<1.5?vec3(2.7,.83,.081):
          i<2.5?vec3(1.56,.008,.047):vec3(1.26,.072,.108);
 }
 vec3 metal(float i){
   return i<.5?vec3(4.8,1.83,.97):i<1.5?vec3(4.8,3.44,1.37):
          i<2.5?vec3(3.6,1.68,1.43):vec3(4.1,3.39,3.03);
 }
`
const brush =
  haze +
  enamels +
  `
 varying vec4 brush;
 varying vec2 info;
 void main(){
   float z=gap();
   if(z<0.||view.z>-.083||P.y<.002)discard;
   vec3 dye=enamel(brush.z),hot=metal(brush.z);
   vec2 p=brush.xy;
   float a=brush.w;
   vec3 c;
   if(info.x<0.){
     vec2 q=abs(p);
     float r=dot(q,q),g=exp(-r*6.);
     float star=1.-smoothstep(.29,1.,54.*q.x*q.y+r);
     float glow=exp(-r*74.);
     c=dye*(.094*g+.34*glow)+hot*(.46*star+glow);
     a*=max(star,.54*g);
   }else if(brush.z>3.5){
     // A strip of red funeral silk. The loose end separates along the
     // weave as it lifts, leaving one bright filament on the fold.
     float x=p.x;
     float n=noise(vec2(x*.32-clock*.29,info.y+p.y*.73));
     float fold=p.y+.17*sin(8.*x+info.y-clock*4.)+.09*(n-.5);
     float cut=abs(fold)+.47*x+.59*(.45-n);
     float seam=1.-smoothstep(.018,.115,abs(fold-.37));
     c=mix(vec3(.051,.002,.011),vec3(1.15,.013,.042),smoothstep(-.56,.29,fold+.27*(n-.5)));
     c+=hot*(seam*info.x+.14*smoothstep(.49,.77,abs(fold)));
     a*=smoothstep(.0,.085,x)*(1.-smoothstep(.59,1.,x))*(1.-smoothstep(.69,.96,cut));
   }else if(brush.z>1.5 && brush.z<2.5){
     // A red cord holds its width at both knots. One highlight runs
     // down the twist when the puppeteer tightens her grip.
     float x=p.x,y=abs(p.y);
     float width=clamp(.5*fwidth(y),.045,.62);
     float line=1.-smoothstep(.27-width,.38+width,y);
     float pulse=1.-smoothstep(.0,.118,abs(x-info.x));
     float twist=.5+.5*sin(44.*x-12.*clock+3.*p.y);
     c=mix(vec3(.185,.003,.016),dye,line*(.56+.44*twist))+hot*pulse*line;
     a*=1.-smoothstep(.53-width,.78+width,y);
   }else{
     float x=p.x,y=abs(p.y);
     float n=noise(vec2(x*.58-clock*.57,info.y+p.y*.42));
     float scrape=noise(vec2(.28*x-clock*.31,1.34*p.y+n*.16));
     float dry=smoothstep(.24,.71,.47*n+.65*scrape);
     float edge=abs(p.y-.57+.18*n);
     float aa=clamp(fwidth(p.y)*.43,.006,.32);
     float ridge=1.-smoothstep(.012,.067+aa,edge);
     float core=1.-smoothstep(.043,.118+aa,y);
     float silk=1.-smoothstep(.11,.73,y+.25*(.5-n));
     float breadth=1.-smoothstep(.43,.97,y+.36*(.43-scrape));
     c=mix(coal,dye,.086+.36*silk*dry);
     c+=dye*(.62*ridge*dry+.73*core)+hot*info.x*(core+.16*ridge*dry);
     a*=max(core,max(ridge*dry,breadth*(.47+.53*dry)))*smoothstep(.0,.06,min(x,1.-x));
   }
   float sight=clearSight();
   if(brush.z>3.5 || (brush.z>1.5 && brush.z<2.5))
     a*=mix(1.,.51*sight*sight,smoothstep(.5,2.75,view.z-heroView.z));
   a*=smoothstep(.0,mix(.006,.13,smoothstep(1.3,4.,-view.z)),z)*(.28+.72*sight);
   if(a<.005)discard;
   gl_FragColor=vec4(min(vec3(5.),c),min(1.,a));
 }`

export function filigree(root, u, touch) {
  const cap = touch ? 4100 : 8200,
    steps = touch ? 16 : 26
  const g = new T.BufferGeometry()
  function attrib(key, n) {
    const attr = new T.BufferAttribute(new Float32Array(n * cap), n).setUsage(T.DynamicDrawUsage)
    g.setAttribute(key, attr)
    return attr
  }
  const pos = attrib('position', 3),
    data = attrib('stroke', 4),
    glint = attrib('detail', 2)
  const ids = new Uint16Array(cap * 3)
  const idx = new T.BufferAttribute(ids, 1).setUsage(T.DynamicDrawUsage)
  g.setIndex(idx)
  const art = layer(
    root,
    g,
    u,
    brush,
    'attribute vec4 stroke; attribute vec2 detail; varying vec4 brush; varying vec2 info;',
    'brush=stroke;info=detail;',
  )
  art.name = 'Kurome · metallic threads'
  art.renderOrder = 9
  const right = new V(),
    up = new V(),
    eye = new V(),
    tangent = new V(),
    side = new V(),
    o = new V(),
    v = new V()
  const random = rng(371906)
  const seed = Float32Array.from({ length: 1024 }, () => random())
  let count = 0,
    n = 0
  function begin(camera) {
    count = n = 0
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    eye.setFromMatrixColumn(camera.matrixWorld, 2)
  }
  function put(x, y, color, a, h, s) {
    pos.setXYZ(n, v.x, v.y, v.z)
    data.setXYZW(n, x, y, color, a)
    glint.setXY(n, h, s)
    n++
  }
  function quad(j) {
    ids[count++] = j
    ids[count++] = j + 1
    ids[count++] = j + 2
    ids[count++] = j + 1
    ids[count++] = j + 3
    ids[count++] = j + 2
  }
  // The tangent is the derivative of the cubic. Bank towards the viewer
  // without projecting the centreline out of the world.
  function stroke(A, B, C, D, width, color, a, heat = 0.75, rough = 0, trim = 1, tail = 0) {
    if (width < 0.00001 || a < 0.006 || trim <= tail || n + 2 * (steps + 1) > cap) return
    const s = B.x + C.y
    const salt = (color * 61 + Math.floor(heat * 107)) % 997
    for (let j = 0; j <= steps; j++) {
      const f = j / steps,
        t = tail + (trim - tail) * f,
        b = 1 - t
      o.copy(A)
        .multiplyScalar(b * b * b)
        .addScaledVector(B, 3 * b * b * t)
        .addScaledVector(C, 3 * b * t * t)
        .addScaledVector(D, t * t * t)
      tangent
        .copy(A)
        .multiplyScalar(-b * b)
        .addScaledVector(B, b * (b - 2 * t))
        .addScaledVector(C, t * (2 * b - t))
        .addScaledVector(D, t * t)
      side.crossVectors(eye, tangent).normalize()
      const taper = sin(f * PI)
      const bank = color === thread ? width : width * taper * (1.36 - 0.72 * f)
      const split = rough * (seed[(j + salt) % 997] - 0.5) * taper
      for (let i = -1; i <= 1; i += 2) {
        v.copy(o)
          .addScaledVector(side, i * bank + split)
          .addScaledVector(eye, i * bank * 0.37 * sin(5 * f + s))
        put(f, i, color, a, heat, s)
      }
      if (j) quad(n - 4)
    }
  }
  function star(origin, w, h, color, a, roll = 0) {
    if (a < 0.005 || w < 0.00001 || n + 4 > cap) return
    const c = cos(roll),
      s = sin(roll)
    for (let j = -1; j <= 1; j += 2)
      for (let i = -1; i <= 1; i += 2) {
        v.copy(origin)
          .addScaledVector(right, i * w * c - j * h * s)
          .addScaledVector(up, i * w * s + j * h * c)
        put(i, j, color, a, -1, 0)
      }
    quad(n - 4)
  }
  function finish() {
    g.setDrawRange(0, count)
    art.visible = count > 0
    if (!count) return
    pos.needsUpdate = data.needsUpdate = glint.needsUpdate = idx.needsUpdate = true
  }
  return { begin, stroke, star, finish, up, right, eye, seed }
}

// One draw for an entire flock / flower bed. instanceColor carries the
// growth phase, seed, and opacity, independent of the instance transform.
export function cluster(root, name, geometry, u, vertex, fragment, capacity, order) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: u,
    vertexShader: `
      uniform float clock,quiet;
      varying vec3 view,P,phase;
      ${vertex}
      void main(){
        phase=instanceColor;
        P=(instanceMatrix*vec4(deform(position),1.)).xyz;
        view=(modelViewMatrix*vec4(P,1.)).xyz;
        gl_Position=projectionMatrix*vec4(view,1.);
      }`,
    fragmentShader: haze + enamels + 'varying vec3 phase;\n' + fragment,
  })
  const m = new T.InstancedMesh(geometry, mat, capacity)
  m.name = name
  m.frustumCulled = false
  m.renderOrder = order
  root.add(m)
  m.setColorAt(0, new T.Color())
  m.instanceColor.setUsage(T.DynamicDrawUsage)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const node = new T.Object3D()
  function place(point, r, rx, ry, rz, x, y, z) {
    if (z < 0.005 || r < 0.00001 || m.count >= capacity) return
    node.position.copy(point)
    node.scale.setScalar(r)
    node.rotation.set(rx, ry, rz, 'YXZ')
    node.updateMatrix()
    m.setMatrixAt(m.count, node.matrix)
    m.instanceColor.setXYZ(m.count++, x, y, z)
    return node.matrix
  }
  return {
    mesh: m,
    place,
    begin() {
      m.count = 0
    },
    finish() {
      m.visible = m.count > 0
      if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true
    },
  }
}
