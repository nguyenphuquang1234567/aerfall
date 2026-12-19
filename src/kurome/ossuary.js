import * as T from 'three'
import { surface } from '../mesh'
import { smooth } from '../combat'
import { sentenceAt } from './kingdom'

// Behind the iron ranks an entire city appears in negative space.
// Three silhouette layers, coloured by the burial cloud.
const sky = `
 uniform float clock,quiet;
 uniform sampler2D grain;
 varying vec3 site;
 float cloud(vec2 st){
   vec2 bend=texture2D(grain,st*.62).gb;
   return dot(vec3(texture2D(grain,st+bend*.081).r,texture2D(grain,st*1.97).g,texture2D(grain,st*4.9).b),vec3(.63,.25,.12));
 }
 void main(){
  float v=site.y;
  float a=atan(site.x,-site.z+.0001);
  float h=exp(-a*a*1.7);
  float d=clock-${sentenceAt};
  float ceremony=smoothstep(6.63,8.31,clock);
  float crown=smoothstep(11.48,13.78,clock);
  float cut=(1.-smoothstep(.018,.35,abs(d)))*(1.-quiet);
  vec2 p=vec2(a*.64,v*.033);
  float n=cloud(p+vec2(clock*.014,-clock*.018));
  float r=cloud(p*vec2(.6,1.7)-vec2(.018*clock,.015*clock));
  float plume=smoothstep(-4.,8.,v)*exp(-abs(v-10.-n*5.)*.121);
  float mantle=smoothstep(.19,.78,.65*n+.31*r+.21*h);
  float light=(.27+.73*h)*plume*mantle;
  vec3 dusk=mix(vec3(.007,.003,.016),vec3(.064,.009,.039),n);
  vec3 col=dusk+vec3(.92,.021,.026)*light*(.61+.61*ceremony);
  col+=vec3(1.28,.42,.19)*light*h*smoothstep(.48,.84,n)*(.55*ceremony+.82*crown);
  col=mix(col,vec3(2.,1.6,1.24),cut*h*.76);
  for(int i=0;i<3;i++){
    float f=float(i),x=a*(23.-5.*f)+.39*f;
    float j=floor(x),id=fract(sin(j*17.2+35.42*f)*418.53);
    float y=v-3.2+f*1.36+9.*h*h;
    float k=abs(fract(x)-.5);
    float roof=id*8.5+.67*cos(j*3.4)+2.1;
    
    float gable=max(roof+(1.-k*2.)*1.67,roof+(.186-k)*36.);
    float tooth=step(.61,id)*step(k,.042);
    float ridge=max(gable,roof+tooth*8.);
    float arch=(1.-smoothstep(.011,.042,abs(k-.106)))*step(roof-2.5,y)*step(y,roof+.89-k*3.);
    vec3 ink=dusk*(.94-.34*f)+vec3(.164,.013,.022)*light*(2.-f)+arch*vec3(.38,.044,.025);
    col=mix(col,ink,1.-smoothstep(-.04,.04,y-ridge));
  }
  gl_FragColor=vec4(col,1.);
 }`
const stairs = `
 varying vec3 site;uniform float clock;uniform sampler2D grain;
 void main(){
  float a=atan(site.x,site.z+.0001);
  float r=length(site.xz);
  float f=fract(a*18.46197+.214*floor(site.y*1.67));
  float groove=smoothstep(.471,.5,abs(f-.5));
  float n=texture2D(grain,site.xz*.18).r;
  vec3 c=vec3(.012,.007,.017)*(.37+n);
  c+=vec3(.047,.024,.022)*smoothstep(.29,.53,fract((site.y+.21)*1.695))*.5;
  gl_FragColor=vec4(c*(1.-.68*groove)+vec3(.076,.004,.014)*n*n,1.);
 }`
export function ossuary(root, u) {
  function build(geo, fragmentShader, name) {
    const obj = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: u,
        side: T.DoubleSide,
        vertexShader: `
    varying vec3 site;
    void main(){site=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader,
      }),
    )
    obj.name = name
    root.add(obj)
    return obj
  }
  const city = build(
    surface(5, 168, (a, b) => [
      24.85 * Math.sin(6.283185 * b),
      a * 64 - 8,
      24.85 * Math.cos(6.283185 * b),
    ]),
    sky,
    'The open crypt',
  )
  const rows = [
    [14.04, -3],
    [14.04, 0.13],
  ]
  for (let i = 0; i < 3; i++) {
    const h = i * 1.18 + 0.13
    rows.push(
      [16.57 + i * 2.05, h],
      [16.61 + i * 2.05, h + 0.12],
      [16.71 + i * 2.05, h + 0.19],
      [16.77 + i * 2.05, h + 1.18],
    )
  }
  rows.push([25, 3.67])
  const bank = build(
    surface(rows.length - 1, 156, (_, v, i) => {
      const [r, y] = rows[i]
      return [r * Math.sin(v * 2 * Math.PI), y, r * Math.cos(v * 2 * Math.PI)]
    }),
    stairs,
    'Choir steps',
  )
  return (t) => {
    const fade = 1 - smooth(0.08, 1.66, t) + smooth(sentenceAt + 1.06, 16.6, t)
    city.position.y = -58 * fade
    bank.position.y = -6 * fade
  }
}
