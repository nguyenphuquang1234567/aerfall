import * as T from 'three'
import { surface, mesh } from '../mesh'
import { smooth } from '../combat'
import { atelier } from './porcelain'

const { sin, cos, abs, PI } = Math
// A smaller, private chapel inside the nave. Fixed to the sisters' axis,
// not the camera. The camera sees different bays as it passes the shoulder.
export function vespers(ritual) {
  const room = new T.Group()
  ritual.add(room)
  room.name = 'The unspoken vow'
  room.rotation.y = 1.92
  const u = { time: { value: 0 }, mercy: { value: 0 }, light: { value: 0 } }
  const lead = atelier()
  const span = 0.39
  function at(x, y, relief = 0) {
    const r = 5.15 - relief
    return [r * sin(x * span), y, -r * cos(x * span)]
  }
  // Recessed glass behind a separate layer of iron mullions and gold tendrils.
  const glass = mesh(
    surface(162, 24, (x, y) => at(9 * x - 4.5, 6 * y - 1)),
    new T.ShaderMaterial({
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: `varying vec2 bay;
     void main(){bay=vec2(9.*uv.x-4.5,6.*uv.y-1.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
       varying vec2 bay;uniform float time,mercy,light;
       float edge(float a,float b){return 1.-smoothstep(.004,.025,abs(a-b));}
       void main(){
         float col=floor(bay.x+.5),x=abs(bay.x-col)*2.,y=bay.y;
         float alt=mod(col,2.);
         float tip=y+.98*x*x-3.57+.36*alt;
         float tracery=abs(fract(y*.68+1.08*x)-.5);
         float flutes=smoothstep(.035,.23,tracery);
         float iron=abs(fract(y*.62-.8*x)-.5);
         float arch=length(vec2((x-.48)*1.25,(y-1.32)*.56));
         float veins=edge(tracery,.05)+edge(iron,.05)+edge(arch,.53)+edge(arch,.58);
         float fig=atan(y-1.3199,x-.479)*4.;
         float iris=abs(arch-.34-.118*cos(fig));
         float tile=sin(floor((y*.68+1.08*x))*19.+floor(y*.62-.8*x)*9.+col);
         
         float fleck=sin(93.*x+3.*sin(33.*y))*sin(49.*y+8.*x)*.024;
         float ribs=edge(.91,x)+edge(.83,x)*.55+edge(tip,0.);
         float lily=abs(x-.47)*2.;
         if(tip>.12)discard;
         float pane=1.-smoothstep(-.19,-.16,tip);
         float foil=edge(lily,.72+.14*cos(y*4.));
         float band=smoothstep(.02,.22,lily)*(.83+.16*flutes);
         float sun=exp(-.33*bay.x*bay.x-1.48*(y-1.91)*(y-1.91));
         float ray=.5+.5*sin(bay.x*7.4+y*2.+time*.44);
         vec3 dye=mix(vec3(.104,.002,.027),vec3(.46,.024,.064),band);
         vec3 ember=mix(vec3(1.,.22,.047),vec3(1.,.66,.28),mercy);
         dye+=ember*sun*(.18+1.03*light)*(.42+.31*band+.27*ray);
         dye*=.78+.13*flutes+fleck+.132*tile;
         dye*=1.-min(.66,.35*veins+.52*edge(iris,.023));
         dye+=ember*(.18*edge(iris,.066)+.15*edge(arch,.51));
         dye+=ember*light*.33*sun;
         
         dye*=pane*(1.-.85*ribs)*(1.-.51*foil);
         dye+=vec3(.02,.003,.018)+ember*(ribs*.23+foil*.146)*pane;
         dye*=.21+.79*smoothstep(.13,1.15,y);
         gl_FragColor=vec4(dye,1.);
       }`,
    }),
    room,
  )
  glass.frustumCulled = false
  for (let i = -4; i <= 4; i++) {
    const h = 3.57 - 0.36 * (abs(i) % 2)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const d = s * (0.49 - 0.039 * j)
        lead.stem(
          [
            at(i + d, -0.2, 0.13),
            at(i + d, h - 0.92, 0.13),
            at(i + d * 0.72, h - 0.33, 0.18),
            at(i, h - 0.094 * j, 0.23),
          ],
          [0.089, 0.037, 0.018][j],
          [0x1e0c1b, 0x6e342a, 0xf4b665][j],
          0.68,
          24,
          6,
        )
      }
      const x = i + s * 0.46
      for (let j = 0; j < 2; j++) {
        const k = 0.23 + j * 0.54
        lead.stem(
          [
            at(x, k, 0.25),
            at(x - s * 0.09, k + 0.66, 0.28),
            at(x - s * 0.28, k + 1.32, 0.3),
            at(x - s * 0.19, k + 1.91, 0.41),
          ],
          0.033 - j * 0.011,
          j ? 0xcb803e : 0x2d101e,
          0.07,
          18,
        )
      }
      lead.stem(
        [
          at(x, 0.08, 0.31),
          at(x - s * 0.22, 0.72, 0.46),
          at(x - s * 0.38, 0.98, 0.64),
          at(x - s * 0.41, 1.31, 0.63),
        ],
        0.082,
        0x1b0815,
        0.014,
        13,
      )
      lead.gem(...at(x - s * 0.02, 1.47, 0.36), 0.061, 0.35, 0x9c5028)
      const core = i + s * 0.235
      for (let n = 0; n < 6; n++) {
        const angle = (2 * PI * n) / 6
        const arc = []
        for (let v = 0; v <= 12; v++) {
          const h = (2 * PI * v) / 12
          const radius = 0.105 - 0.083 * cos(h)
          const x = core + radius * cos(angle) - 0.064 * sin(angle) * sin(h)
          const y = 1.44 + 1.83 * (radius * sin(angle) + 0.064 * cos(angle) * sin(h))
          arc.push(at(x, y, 0.15))
        }
        lead.stem(arc, 0.012, 0x71312a, 1, 14, 5)
      }
    }
    lead.stem([at(i, 0, 0.08), at(i, 0.89, 0.16), at(i, h, 0.16)], 0.022, 0x681722, 0.7)
  }
  mesh(lead.finish(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), room)
  // Raked light in the dust between panes and actors. Soft-sided cones
  // with no depth writes. Their points end behind the embracing pair.
  const light = mesh(
    surface(9, 24, (x, y) => {
      const a = 2 * PI * y,
        r = 0.132 + 0.42 * x
      return [r * cos(a), 4.3 * x, r * sin(a)]
    }),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      uniforms: u,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 eye,n;varying vec2 p;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;p=uv;eye=v.xyz;gl_Position=projectionMatrix*v;
    }`,
      fragmentShader: `varying vec3 eye,n; varying vec2 p;uniform float light,mercy;
    void main(){
      float angle=abs(dot(normalize(n+vec3(.00001)),normalize(eye+vec3(.00001))));
      float fall=sin(3.14159*p.x);
      gl_FragColor=vec4(1.,.32+.21*mercy,.12,light*.14*angle*angle*fall);
    }`,
    }),
    room,
  )
  for (let i = -3; i <= 3; i++) {
    const beam = i === 0 ? light : light.clone()
    if (i) room.add(beam)
    beam.position.set(0.88 * i - 0.31, -0.41, -1.75 + 0.087 * abs(i))
    beam.rotation.set(-0.42, 0.02 * i, -0.32 - 0.05 * sin(i * 14))
    beam.scale.x = 0.51 + 0.46 * cos(i * 3.33)
  }
  return (a, still) => {
    const t = a.t
    room.visible = still ? t >= 33.67 && t < 36.01 : t > 33.34 && t < 36.25
    if (!room.visible) return
    u.time.value = t
    u.mercy.value = a.freed === 3 ? 1 : 0
    u.light.value = smooth(33.04, 34.72, t) - 0.84 * smooth(35.16, 36.05, t)
    room.position.y = -4 * (1 - smooth(33.34, 33.64, t) + smooth(36.01, 36.23, t))
  }
}
