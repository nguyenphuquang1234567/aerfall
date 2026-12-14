import * as T from 'three'
import { surface, TAU } from '../mesh'
const { PI, sin, cos, pow, abs } = Math

// One periodic field shared by silk, surf, smoke and the star. GB encodes the
// perpendicular of the scalar field's gradient, so the two phases curl together.
export function brocade(touch) {
  const n = touch ? 128 : 256,
    vel = new Float32Array(n * n),
    pixels = new Uint8Array(n * n * 4)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i * TAU) / n,
        y = (j * TAU) / n
      let v = 0
      for (let f = 1; f < 32; f *= 2)
        v +=
          (sin((2 * x + y) * f + cos(y * f * 3)) * cos((y * 2 - x) * f + sin(x * f * 2))) /
          Math.pow(f, 0.78)
      vel[i + j * n] = v
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        x = ((i + 1) % n) + j * n,
        y = i + ((j + 1) % n) * n
      pixels[k * 4] = 128 + 120 * Math.tanh(vel[k])
      pixels[k * 4 + 1] = 128 + 126 * Math.tanh((vel[y] - vel[k]) * n * 0.058)
      pixels[k * 4 + 2] = 128 + 126 * Math.tanh((vel[k] - vel[x]) * n * 0.058)
      pixels[k * 4 + 3] = 128 + 126 * sin(vel[k] * 17 + (6 * TAU * i) / n)
    }
  const tex = new T.DataTexture(pixels, n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export const advection = `
 uniform sampler2D cloth;
 vec2 flow(vec2 uv,float t){
   vec2 velocity=(texture2D(cloth,uv*.62).gb-.5)*.28;
   float k=fract(t);
   return mix(texture2D(cloth,uv-velocity*k).ra,texture2D(cloth,uv-velocity*fract(k+.5)).ra,abs(k*2.-1.));
 }
`
export const pigments = `
  #elif FORM==6
    // A split flight feather. The black shaft survives without bloom.
    float shaft=abs(v-.48-.065*sin(u*3.14));
    float vein=fract(12.*u-2.6*shaft+.13*sin(5.*u+13.*v));
    float barb=1.-smoothstep(.1,.3,vein);
    float trim=line(shaft-.43,.016)+.68*line(shaft,.017);
    vec2 ink=flow(vec2(u*.47-time*.36,v*.17),time*.74);
    alpha*=smoothstep(.025,.15,u)*(1.-barb*smoothstep(.22,.47,shaft));
    c=mix(vec3(.022,.006,.055),dye.rgb*.76,smoothstep(.19,.985,u+.24*ink.x-.31*barb));
    c+=vec3(.98,.43,.13)*(trim+.64*smoothstep(.75,.97,u)*ink.y);
  #elif FORM==7
    // Longitudinal strands on a rolling wall of water. UV.v follows the breaking lip.
    vec2 ink=flow(vec2(5.*u+.1*time,v*.66-.29*time),time*.51);
    float froth=smoothstep(.47,.89,v+.39*ink.x-.18);
    float veins=line(v+.21*ink.x-.86,.027)+line(v+.17*ink.y-.72,.014);
    c=mix(vec3(.003,.015,.099),c,.22*ink.y+smoothstep(.02,.84,v)*.63);
    c=mix(c,vec3(.83,1.34,1.55),froth*.79)+vec3(.53,1.23,1.46)*veins;
    alpha*=smoothstep(.03,.28,v)*(.72+froth*.28)*smoothstep(.08,.36,1.-v+.59*ink.x);
  #elif FORM==8
    // Smoky relief dust. Closed, lobed volumes with a soft eroding edge.
    vec2 q=vec2(localP.x+localP.z*.55,localP.y+.26*localP.z);
    vec2 ink=flow(.18*q-vec2(.041,.088)*time,time*.42);
    float fray=ink.x*.71+ink.y*.13+.15;
    c=mix(vec3(.051,.018,.067),c,fray);
    alpha*=smoothstep(.23,.53,fray)*(.77+.21*ink.y)*smoothstep(0.,.23,v)*(1.-smoothstep(.67,.99,v));
  #elif FORM==9
    // Deep lacquer body, chased gold borders, rose-window foil.
    float flutes=abs(fract(12.*u)-.5);
    float bevel=line(flutes-.47,.014);
    float gold=bevel*.35+line(v-.25,.009)+line(v-.31,.006)+line(v-.74,.012);
    float peak=.56+.14*cos(37.699*u);
    gold+=line(peak-v,.012)+line(abs(v-.48)+flutes*.32-.139,.007);
    float chisel=.69+.29*sin(6.283*u*12.);
    c=mix(vec3(.027,.008,.044),c,chisel*.31+.11*sin(6.*v));
    c+=vec3(1.18,.54,.17)*(gold+.31*line(v-.34-.23*sin(6.283*u+time*2.),.02));
  #elif FORM==10
    vec2 dyeFlow=flow(vec2(1.21*u-.41*time,.4*v),time*.8);
    float edge=abs(v-.55-.047*sin(17.*u+time*9.));
    float slit=line(edge,.037)+.42*line(edge-.27,.013);
    c=mix(vec3(.056,.004,.065),c,smoothstep(.02,.86,dyeFlow.x+.62*u-edge));
    c+=vec3(1.74,.7,.19)*slit;
    alpha*=smoothstep(0.,.37,bell)*smoothstep(.02,.16,.43-edge+.23*dyeFlow.y);
  #elif FORM==11
    float wick=1.-smoothstep(.04,.45,abs(v-.5));
    c=mix(vec3(.018,.002,.026),c,wick)+vec3(1.86,.71,.22)*line(v-.5,.06);
    alpha*=smoothstep(0.,.21,bell);
  #elif FORM==12
    // Tapered, vaulted panels with cathedral tracery and stained glass.
    float x=abs(2.*u-1.);
    float arch=abs(v-.71+.16*x*x);
    float margin=line(x-.88,.022)+line(arch,.009);
    vec2 rosette=vec2(u-.5,2.86*(v-.35));
    float glass=length(rosette)-.21-.047*cos(6.*atan(rosette.x,rosette.y+.0001));
    float gold=margin+line(glass,.011)+line(abs(v-.46)+.21*x-.29,.009);
    vec2 ink=flow(vec2(.46*u,v-time*.19),time*.26);
    c=mix(vec3(.012,.003,.061),c,ink.x*.45+.04);
    c+=vec3(1.49,.76,.31)*gold;
    alpha*=.72+min(.28,gold*.61)+.1*ink.y;
  #elif FORM==13
    vec2 f=flow(vec2(.92*u+.36*time,v*.37-.58*time),time*.61);
    float ember=f.x*.56+f.y*.17+bell*.37-.68*v;
    alpha*=smoothstep(-.03,.24,ember);
    c=mix(vec3(.041,.002,.024),c,smoothstep(.05,.59,ember));
    c+=vec3(2.,.84,.16)*(line(ember-.11,.04)+.44*line(ember-.67,.056));
`
// Each shape has a consistent local axis. The instance supplies the choreography.
export function plumage(u, v) {
  const w = pow(Math.max(0, sin(PI * u)), 0.76) * (1 - 0.47 * u),
    r = v - 0.5
  return [r * w * 0.48 + 0.38 * u * u, u, 0.44 * sin(PI * u) + 0.13 * w * (1 - 2 * abs(r)) - 0.092 * u]
}
export function curl(u, v) {
  const a = u * TAU,
    b = 1.55 + v * 3.82
  const s = 1 + 0.29 * cos(7 * a) + 0.17 * sin(13 * a + 0.61) + 0.071 * sin(31 * a)
  // Radius is supplied separately in the vertex shader to keep a metre-scale lip at any distance.
  return [sin(a), s * (0.13 + v + 0.31 * sin(b - 2.38)), cos(a)]
}
export function relief(u, v) {
  const a = u * TAU,
    r = sin(v * PI) * (1 + 0.09 * sin(6 * a + v * 9) + 0.13 * cos(a * 3 + v * 2))
  return [r * cos(a), v * 1.53 - 0.21 + 0.13 * sin(a * 3.1) * r, r * sin(a)]
}
export function profile(pairs, n = 32) {
  return surface(n, pairs.length - 1, (u, v, i, j) => {
    const [r, y] = pairs[j],
      a = u * TAU
    return [r * cos(a), y, r * sin(a)]
  })
}
export function fault(u, v) {
  const x = u * 15,
    k = Math.floor(x),
    t = x - k
  const n = 0.22 * (sin(17 * k) + 0.65 * cos(13 * k))
  const m = 0.22 * (sin(17 * (k + 1)) + 0.65 * cos(13 * (k + 1)))
  return [n + (m - n) * t + (v - 0.5) * 0.44 * (1 - u * 0.83), 0.031 + 0.031 * sin(PI * v), u]
}
export function canopy(u, v) {
  const r = (0.907 + 0.093 * cos(9 * TAU * u)) * v
  return [
    r * sin(TAU * u),
    1 - 0.26 * v * v + 0.072 * v * cos(9 * TAU * u) + 0.06 * sin(v * PI * 2),
    r * cos(TAU * u),
  ]
}
export function cathedral(u, v) {
  const w = 1 - 0.94 * pow(v, 4),
    x = (u - 0.5) * w
  return [x, v, 0.084 * cos(TAU * u) * w - 0.27 * v * v]
}
export function inferno(u, v) {
  const w = (1 - v * 0.9) * (u - 0.5)
  return [
    w + 0.21 * v * v + 0.08 * v * sin(9 * v),
    v * (1 - 0.37 * abs(w)),
    0.23 * sin(TAU * u) * (0.4 + v) + 0.58 * v * v,
  ]
}
