import * as T from 'three'
import { V } from '../mesh.js'

// Shared batches for the solid brass, silk and the foam. Second-scene
// materials read the opaque depth, never their own attachment.
const vertexShader = `
attribute vec4 tint;
varying vec4 dye;
varying vec2 st;
varying float z;
varying vec3 viewPoint;
void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  viewPoint=p.xyz;
  dye=tint; st=uv; z=-p.z;
}`
const fragmentShader = `
uniform sampler2D atlas,sceneZ;
uniform vec2 size;
uniform vec3 heroView;
uniform float clock;
varying vec4 dye;
varying vec2 st;
varying float z;
varying vec3 viewPoint;
float line(float x,float w){return 1.-smoothstep(w,w+max(.0001,fwidth(x)),abs(x));}
void main(){
  float z0=texture2D(sceneZ,gl_FragCoord.xy/max(vec2(1.),size)).r;
  float d=10.8/max(.0001,180.-179.94*z0)-z;
  if(d<0.)discard;
  vec3 c=dye.rgb;
  float a=dye.a;
  #ifdef BREAKER
    // Fade only foam crossing Liora's opaque depth. Fading the entire
    // column would punch a moving window through the distant wave.
    vec2 delta=(viewPoint.xy*(-heroView.z/max(.06,z))-heroView.xy)*vec2(1.18,.81);
    float cover=(1.-smoothstep(.43,.89,abs(z+d+heroView.z)))*(1.-smoothstep(.81,1.35,length(delta)));
    a*=1.-.97*cover;
    float t=clock-3.66;
    float v=st.y, u=st.x;
    vec2 p=vec2(u*2.41,v*.71-t*.53);
    vec2 flow=texture2D(atlas,p*vec2(.55,.82)).ba-.5;
    float w=fract(t*.87);
    vec2 n=mix(texture2D(atlas,p+flow*w*.29).rg,
               texture2D(atlas,p+flow*fract(w+.5)*.29).rg,abs(2.*w-1.));
    float ridge=u*10.+n.x*1.18+.51*sin(v*6.+u*14.-t*2.)-.97*v;
    float comb=fract(ridge);
    float v1=v+.28*(n.x-.5)+.11*(n.y-.5)+.035*sin(14.*ridge);
    float current=fract(2.48*ridge+.13*n.y);
    float surf=smoothstep(.0,.74,v1);
    vec3 lapis=mix(vec3(.002,.013,.07),vec3(.008,.102,.296),smoothstep(.16,.85,comb));
    vec3 cyan=mix(vec3(.009,.25,.41),vec3(.026,.75,.81),smoothstep(.64,.84,v1));
    c=mix(lapis,cyan,surf);
    c+=vec3(.07,.39,.49)*(.6*line(comb-.32,.015)+.31*line(current-.11,.031))*smoothstep(.06,.46,v1);
    float edge=v1-.78+.095*cos(5.*ridge)+.028*sin(ridge*21.);
    float wash=texture2D(atlas,p*vec2(1.74,3.1)+.12*flow).r;
    float lace=max(smoothstep(-.02,.017,edge),smoothstep(.68,.8,wash)*smoothstep(.27,.85,v1));
    c=mix(c,vec3(.17,.68,.82),smoothstep(-.08,-.059,edge));
    c=mix(c,mix(vec3(.39,.77,.9),vec3(1.38,1.09,.71),smoothstep(.66,1.04,v1)),lace);
    c*=.52+.6*smoothstep(.23,.76,wash);
    c+=vec3(.49,.48,.31)*line(edge,.007);
    c+=vec3(.99,.54,.091)*line(comb-.912,.019)*smoothstep(.44,.86,v1);
    float spray=st.y+.14*(n.g-.5)+.083*(wash-.5);
    c=mix(c,vec3(.17,.69,.79),1.-smoothstep(.09,.21,spray));
    c=mix(c,vec3(.87,1.05,1.09),1.-smoothstep(.021,.098,spray));
    c+=vec3(.87,.62,.24)*line(spray-.141,.01);
    c+=vec3(.34,.93,1.36)*(1.-smoothstep(.0,.19,d));
    a*=smoothstep(.0,.069,d)*smoothstep(-.015,.076,v+.036*(wash-.5))*(1.-smoothstep(.906,1.007,v+.3*(wash-.46)+.11*(n.x-.5)));
  #elif defined(SEA)
    // Leave the steering silhouette readable behind the near breaker.
    vec2 delta=(viewPoint.xy*(-heroView.z/max(.06,z))-heroView.xy)*vec2(1.41,.84);
    a*=mix(.13,1.,smoothstep(.46,1.51,length(delta)));
    vec2 p=vec2(st.x*1.73,st.y*.73);
    vec2 flow=texture2D(atlas,p*.76).ba-.5;
    float u=fract(clock*.87);
    vec2 n=mix(texture2D(atlas,p+flow*u*.38).rg,
               texture2D(atlas,p+flow*fract(u+.5)*.38).rg,abs(2.*u-1.));
    float v=st.y+.32*(n.r-.5)+.17*(n.g-.5);
    float foam=smoothstep(.67,.76,v+.07*sin(27.*v+n.g*6.+2.*clock)+n.r*.06);
    float flecks=texture2D(atlas,p*vec2(4.,2.)+flow*.31).g;
    foam=max(foam,smoothstep(.73,.83,flecks)*smoothstep(.34,.62,v));
    c*=.51+.82*n.g;
    c+=vec3(.016,.74,.81)*smoothstep(.24,.8,v);
    c=mix(c,vec3(.52,1.05,1.08),foam);
    c+=vec3(.65,.71,.57)*(line(v-.87,.02)+line(v-.42,.008));
    c+=vec3(.49,1.,1.22)*(1.-smoothstep(.0,.28,d));
    a*=.87*smoothstep(.0,.1,d)*smoothstep(.0,.25,v)*(1.-smoothstep(.83,1.01,v+.12*(flecks-.5)));
  #elif defined(SAIL)
    float x=st.x, y=st.y;
    float hem=min(min(x,1.-x),min(y,1.-y));
    float rib=abs(fract(7.*x)-.5);
    float thin=line(rib-.47,.007);
    vec2 p=(st-vec2(.51,.47))*vec2(1.,1.4);
    float compass=abs(p.x*p.y)*8.+.29*abs(p.x)+.22*abs(p.y);
    float s=abs(1.47*abs(p.x)-abs(p.y));
    float crest=line(compass-.102,.012)+line(s,.009)*(1.-smoothstep(.0,.32,length(p)));
    c*=.76+.41*rib+.12*cos(22.*x+6.*y-clock*6.);
    c=mix(vec3(.009,.027,.101),c,smoothstep(.04,.068,hem));
    c=mix(c,vec3(1.93,1.27,.45),clamp(line(hem-.026,.009)+.6*thin+crest,0.,1.));
    c+=vec3(1.55,1.32,.61)*(1.-smoothstep(.045,.06,compass));
    c+=vec3(1.38,.53,.13)*line(hem-.068,.006);
    a*=smoothstep(0.,.037,d);
  #else
    c+=vec3(.18,.24,.34)*(1.-smoothstep(0.,.062,d));
    a*=smoothstep(.0,.014,d);
  #endif
  gl_FragColor=vec4(clamp(c,0.,5.),clamp(a,0.,1.));
}`
export const navy = [0.006, 0.024, 0.093],
  blue = [0.016, 0.24, 0.52],
  aqua = [0.061, 1.11, 1.32],
  pearl = [0.88, 1.13, 1.03],
  copper = [0.81, 0.137, 0.021],
  amber = [1.81, 0.65, 0.084],
  hot = [3.35, 2.65, 1.27],
  gold = [1.21, 0.677, 0.184],
  white = [2.3, 3.8, 4.1]

export function batch(root, pipe, name, mode, order, limit, shader = fragmentShader, family = 'Vela') {
  const g = new T.BufferGeometry()
  function attr(name, n) {
    const a = new T.BufferAttribute(new Float32Array(limit * n), n).setUsage(T.DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  }
  const pos = attr('position', 3),
    uv = attr('uv', 2),
    ink = attr('tint', 4)
  const material = new T.ShaderMaterial({
    uniforms: {
      atlas: { value: pipe.staffAtlas },
      sceneZ: pipe.depth,
      heroView: pipe.heroView,
      size: pipe.size,
      clock: { value: 0 },
    },
    vertexShader,
    fragmentShader: shader,
    defines: { [mode]: 1 },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    depthTest: true,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(g, material)
  mesh.name = family + ' • ' + name
  mesh.renderOrder = order
  mesh.frustumCulled = false
  mesh.visible = false
  root.add(mesh)
  let n = 0
  const edge = new V(),
    v0 = new V(),
    v1 = new V(),
    v2 = new V(),
    v3 = new V(),
    normal = new V(),
    diff = new V()
  const eye = new V()
  function vertex(p, c, a, u = 0, v = 0) {
    pos.setXYZ(n, p.x, p.y, p.z)
    ink.setXYZW(n, c[0], c[1], c[2], a)
    uv.setXY(n++, u, v)
  }
  function quad(p, q, r, s, c0, c1, a, b, u = 0, v = 0, x = 1, y = 1) {
    vertex(p, c0, a, u, v)
    vertex(q, c1, b, u, y)
    vertex(r, c0, a, x, v)
    vertex(q, c1, b, u, y)
    vertex(s, c1, b, x, y)
    vertex(r, c0, a, x, v)
  }
  function wire(p, q, w, h, c, a = 1) {
    edge.subVectors(q, p).cross(normal.subVectors(eye, p)).normalize()
    v0.copy(p).addScaledVector(edge, -w)
    v1.copy(p).addScaledVector(edge, w)
    v2.copy(q).addScaledVector(edge, -h)
    v3.copy(q).addScaledVector(edge, h)
    quad(v0, v1, v2, v3, c, c, a, a)
  }
  function point(p, q, r, c, bright, a = 1) {
    // Double-ended, four-bevelled spearhead, or a strand of the rigging.
    diff.subVectors(q, p).normalize()
    edge.set(-diff.z, 0, diff.x)
    if (edge.lengthSq() < 0.0001) edge.set(1, 0, 0)
    edge.normalize().multiplyScalar(r)
    normal.crossVectors(diff, edge)
    v0.lerpVectors(p, q, 0.37).add(edge)
    v1.lerpVectors(p, q, 0.37).add(normal)
    v2.lerpVectors(p, q, 0.37).sub(edge)
    v3.lerpVectors(p, q, 0.37).sub(normal)
    quad(p, v0, v1, q, c, bright, a, a)
    quad(p, v2, v1, q, c, bright, a, a)
    quad(p, v0, v3, q, navy, c, a, a)
    quad(p, v2, v3, q, navy, c, a, a)
  }
  return {
    mesh,
    quad,
    vertex,
    point,
    wire,
    begin(t) {
      eye.setFromMatrixPosition(pipe.staffAxes)
      material.uniforms.clock.value = t
      n = 0
      mesh.visible = false
    },
    end() {
      if (!n) return
      g.setDrawRange(0, n)
      for (const k in g.attributes) {
        const a = g.attributes[k]
        a.clearUpdateRanges()
        a.addUpdateRange(0, n * a.itemSize)
        a.needsUpdate = true
      }
      mesh.visible = true
    },
    dispose() {
      g.dispose()
      material.dispose()
    },
  }
}
