import * as T from 'three'
import { surface, mesh, TAU } from '../mesh'
import { smooth } from '../combat'
import { atelier } from './porcelain'

const { sin, cos, PI } = Math

// The view through the last arch. The lancets and thorns are raised
// above the individual panes, with a full metre of parallax between
// the closest branches and the blue wall behind the stained glass.
export function vespers(ritual) {
  const room = new T.Group()
  ritual.add(room)
  room.name = 'The unspoken vow'
  room.rotation.y = 1.864
  const time = { value: 0 },
    sun = { value: 0 },
    mercy = { value: 0 }
  const fade = { value: 0 }
  const uniforms = { time, sun, mercy, fade }
  const y0 = 1.22
  const iron = atelier()
  const gild = 0xc49662,
    jet = 0x150b20
  function arch(x, y, d = 0) {
    const rad = 5.61 - d
    return [rad * sin(x / 5.61), y + y0, -rad * cos(x / 5.61)]
  }
  const glass = mesh(
    surface(160, 12, (u, v) => arch(29 * (u - 0.5), 16 * v - 8)),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `varying vec2 glass;void main(){
       glass=(uv-.5)*vec2(29.,16.);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `
      uniform float time,sun,mercy,fade;
      varying vec2 glass;
      float lead(float x,float w){return 1.-smoothstep(w,w+max(.001,fwidth(x)),abs(x));}
      void main(){
        float r=length(glass);
        float theta=atan(glass.y,glass.x+.00001);
        float cell=theta*1.9098593+.5;
        float sector=floor(cell);
        float k=abs(fract(cell)-.5)*2.;
        float flare=sin(glass.x*126.+sin(54.*glass.y))*sin(42.*glass.y+sin(glass.x*36.))*.031;
        float a=r+.69*k*k;
        float b=r-.54*k*k;
        float facet=floor(a*2.73)+floor(b*1.72)*8.+sector*7.;
        float ripple=.41+.39*sin(53.28*facet)+.17*flare;
        float score=lead(fract(a*2.73)-.5,.011)+lead(fract(b*1.72)-.5,.012);
        float petal=abs(r-2.16)+.52*k*k;
        float cusp=abs(a-2.91);
        float circ=length(vec2(r-2.43,k*.586));
        float flower=abs(circ-.291+.075*cos(atan(r-2.43,k*.586+.001)*5.));
        float line=lead(a-2.97,.013)+lead(petal-.78,.019)+lead(circ-.408,.016)+lead(flower,.015);
        float structure=lead(r-3.53,.029)+lead(r-3.33,.011)+lead(r-3.14,.043);

        float hue=exp(-abs(r-2.86)*1.7);
        float glassTone=.74+.27*ripple-.22*score+flare;
        vec3 navy=vec3(.009,.004,.028);
        vec3 wine=vec3(.64,.009,.065);
        vec3 sapphire=vec3(.031,.174,.647);
        vec3 copper=vec3(1.55,.389,.105);
        vec3 sky=mix(wine,sapphire,mercy);
        vec3 noon=mix(copper,vec3(1.66,1.21,.743),mercy);
        vec3 body=mix(navy,sky,.24+.42*hue);
        body=mix(body,wine,.43*step(cusp,.34)+.49*step(.66,ripple));
        body=mix(body,noon,.31*step(circ,.414)+.27*step(flower,.084));
        if(r>3.53){
           float x=abs(glass.x),z=fract(.51*x)-.5;
           float side=abs(z)*2.;
           float lancet=glass.y+1.23*side*side-2.55;
           float spire=lead(lancet,.032)+lead(lancet+.169,.024);
           body=navy+sky*.22*exp(-abs(z*3.))*(1.-step(0.,lancet));
           line=spire+lead(side-.83,.031);
        }
        float star=exp(-.594*r*r);
        float clouds=sin(theta*19.+.49*time)+.46*sin(39.*theta-.031*time);
        float ray=(.49+.25*clouds)*exp(-r*.64);
        body=mix(body,noon,.57*star);
        body+=noon*(.09+sun*.59)*(star+.62*ray);

        body*=glassTone*(.44+.56*sun);
        body=mix(body,navy,clamp(.86*line+structure,0.,1.));
        body+=noon*(.19*lead(r-3.38,.018)+.21*lead(flower-.036,.006)+.17*lead(a-3.03,.008));
        body+=noon*sun*(.46*star+.11*ray);
        body*=1.-smoothstep(1.47,4.67,r)*.86;
        float part=smoothstep(34.86,35.42,time);
        float dusk=.74*part*smoothstep(.46,1.99,r);
        body=mix(body,sky*.156,dusk);
        body+=sky*.21*step(.04,cusp)*hue*glassTone;
        body*=1.-.51*part;
        gl_FragColor=vec4(min(body,vec3(3.21)),fade);
      }`,
    }),
    room,
  )
  glass.frustumCulled = false
  glass.renderOrder = -2
  function loop(R, w, tint, depth) {
    const path = []
    for (let j = 0; j <= 72; j++) {
      const h = (TAU * j) / 72
      path.push(arch(R * cos(h), R * sin(h), depth))
    }
    iron.stem(path, w, tint, 1, 108)
  }
  loop(3.163, 0.084, jet, 0.123)
  loop(3.216, 0.016, gild, 0.227)
  loop(3.52, 0.09, jet, 0.16)
  loop(3.456, 0.013, gild, 0.21)
  for (let i = 0; i < 12; i++) {
    const h = (i * PI) / 6
    function radial(r, delta, d) {
      return arch(r * cos(h + delta), r * sin(h + delta), d)
    }
    for (const s of [-1, 1]) {
      const main = [
        radial(0.39, 0, 0.16),
        radial(1.19, s * 0.117, 0.19),
        radial(2.29, s * 0.246, 0.15),
        radial(2.87, s * 0.15, 0.113),
        radial(3.17, 0, 0.17),
      ]
      iron.stem(main, 0.057, jet, 0.71, 28)
      iron.stem(
        main.map(([x, y, z]) => [x, y, z + 0.043]),
        0.014,
        gild,
        0.94,
        28,
      )
      iron.stem(
        [
          radial(1.38, s * 0.165, 0.14),
          radial(2.08, s * 0.075, 0.129),
          radial(2.46, s * 0.16, 0.12),
          radial(2.69, s * 0.099, 0.21),
          radial(2.51, 0, 0.16),
        ],
        0.025,
        jet,
        0.22,
        21,
      )
    }
    iron.gem(...radial(3.15, 0, 0.25), 0.072, 0.13, 0xdb9e57)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = 2.05 + i * 0.61,
        low = -2.41 - i * 0.32
      const top = -0.42 + 0.619 * i
      iron.stem(
        [
          arch(x * s, low, 1.27),
          arch(s * (x + 0.34), -0.67, 1.21),
          arch(s * (x + 0.52), top - 0.22, 1.06),
          arch(s * (x + 0.63), top, 1),
        ],
        0.122,
        jet,
        0.012,
        22,
      )
      for (let j = 0; j < 4; j++) {
        const k = j * 0.108
        iron.stem(
          [
            arch(s * (x + 0.35 + k), top - 0.51 + k, 1.12),
            arch(s * (x + 0.18 + k), top - 0.46 + k, 1.12),
            arch(s * (x + 0.149 + k), top - 0.312 + k, 1.06),
          ],
          0.058,
          0x361025,
          0.012,
          9,
        )
      }
    }
  }
  const frame = mesh(
    iron.finish(),
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      depthWrite: false,
    }),
    room,
  )
  frame.renderOrder = -1
  return (a, still) => {
    const t = a.t
    room.visible = still ? t >= 33.67 && t < 36.01 : t > 33.23 && t < 36.18
    if (!room.visible) return
    time.value = t
    mercy.value = a.freed === 3 ? 1 : 0
    sun.value =
      0.19 +
      0.81 * smooth(33.66, 34.74, t) -
      0.41 * smooth(34.82, 35.16, t) +
      0.42 * smooth(35.16, 35.53, t) -
      0.96 * smooth(35.56, 36.16, t)
    fade.value = still ? 1 : smooth(33.23, 33.62, t) - smooth(35.99, 36.18, t)
    frame.material.opacity = fade.value
  }
}
