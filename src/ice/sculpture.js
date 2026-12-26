import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth as s } from '../combat'
import { shared } from './lake'
const { cos, sin, PI, pow } = Math

export function carving() {
  const vertices = [],
    faces = [],
    colors = [],
    tint = new T.Color()
  function loft(n, m, color, fn) {
    const base = vertices.length / 3
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const u = i / n,
          v = j / m,
          a = TAU * v
        const [x, y, z, c] = fn(u, a, cos(a), sin(a))
        vertices.push(x, y, z)
        tint.set(c ?? color)
        colors.push(tint.r, tint.g, tint.b)
        const k = base + i * (m + 1) + j
        if (i * j) faces.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1)
      }
  }
  function jewel(x, y, z, w, h, d, color, steps = 6) {
    loft(steps, steps * 2, color, (u, a, c, b) => {
      const r = sin(PI * u)
      return [x + w * r * c, y + h * cos(u * PI), z + d * r * b]
    })
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    return g
  }
  return { loft, jewel, finish }
}
const pearl = 0xcafaff,
  blue = 0x3189d8,
  deep = 0x15368c,
  mint = 0x63f5ec,
  amber = 0xffc161
export function blade() {
  const { loft, finish } = carving()
  // Extruded as a barbed ceremonial lance along local Y.
  loft(12, 6, mint, (u, a, c, b) => {
    const r = (0.074 + 0.13 * s(0.59, 0.78, u)) * (1 - s(0.78, 1, u))
    return [r * c, u * 3.64, r * b, u < 0.61 ? blue : u > 0.79 ? pearl : mint]
  })
  for (let i = 0; i < 4; i++) {
    const turn = (TAU * i) / 4
    for (const tip of [false, true])
      loft(11, 5, tip ? amber : pearl, (u, a, c, b) => {
        const r = 0.037 + (0.4 + 0.09 * sin(PI * u)) * u + 0.087 * c * sin(PI * u)
        return [
          cos(turn) * r - sin(turn) * b * 0.052,
          (tip ? 2.84 : 1.11) - u * (tip ? 0.65 : 1.22),
          sin(turn) * r + cos(turn) * b * 0.052,
        ]
      })
  }
  return finish()
}
export function petal() {
  return surface(16, 14, (u, v) => {
    const a = TAU * v,
      x = cos(a),
      r = sin(PI * pow(u, 1.54)) ** 0.61
    return [0.42 * r * x, u, 0.07 * r * sin(a) + 0.39 * u * u + 0.19 * x * x * r]
  })
}
export function fang() {
  return surface(12, 8, (u, v) => {
    const r = (1 - u) ** 0.68
    return [0.24 * r * cos(v * TAU), u, 0.2 * r * sin(v * TAU) + 0.29 * u * u]
  })
}
export function monolith() {
  return surface(5, 6, (u, v, i, j) => {
    const r = [0.71, 0.96, 1, 0.87, 0.63, 0.018][i],
      a = TAU * v
    return [cos(a) * r, u + 0.048 * sin(6 * a + u) + 0.11 * r * cos(a), sin(a) * r + 0.27 * u * u]
  })
}
// Directional two-tone transmission + facet and polished edge lobes. The
// internal fracture texture travels with the ice as the silhouette rotates.
export function iceMaterial(u, kind) {
  const painted = kind !== 'ice'
  return new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    vertexColors: painted,
    vertexShader: `
 varying vec3 wp,albedo,local,n;
 void main(){
 vec3 P=position;local=P;n=normal;
 albedo=${painted ? 'color' : 'instanceColor'};
 vec4 w=modelMatrix*instanceMatrix*vec4(P,1.);
 wp=w.xyz;
 n=mat3(modelMatrix)*mat3(instanceMatrix)*n;
 gl_Position=projectionMatrix*viewMatrix*w;
 }`,
    fragmentShader:
      shared +
      `
 varying vec3 wp,albedo,local,n;
 uniform vec3 player;

 void main(){
 vec3 V=normalize(cameraPosition-wp+vec3(1.e-5));
 vec3 N=normalize(cross(dFdx(wp),dFdy(wp))+vec3(1.e-12));
 vec3 smoothN=normalize(n+vec3(.000001));
 if(dot(smoothN,N)<0.)smoothN=-smoothN;
 N=normalize(mix(N,smoothN,.14));
 if(dot(V,N)<0.)N=-N;
 vec3 toPlayer=player-wp;
 float behind=dot(toPlayer,V);
 float hole=length((toPlayer-behind*V)*vec3(1.,.55,1.));
 if(behind<.08 && hole<.58+.25*h(gl_FragCoord.xy))discard;
 float rim=pow(max(.0001,1.-abs(dot(V,N))),2.35);
 vec2 uv=local.xy*.31+local.z*vec2(.17,.26);
 vec4 r=texture2D(frost,uv*.58);
 vec4 thin=texture2D(frost,uv*1.24+r.a*.007);
 float cracks=pow(max(.0001,1.-r.x),6.)*(.12+.56*r.y)+pow(max(.0001,1.-thin.r),7.)*.17;
 vec3 H=normalize(V+vec3(-.5,.84,.56));
 float spec=pow(max(.0001,dot(N,H)),31.);
 vec3 R=reflect(-V,N);
 float l=.5+.5*dot(N,normalize(vec3(-.86,1.,.49)));
 float strip=smoothstep(.7,.91,sin(8.*R.x+3.*R.z));
 vec3 tint=mix(vec3(.011,.024,.155),albedo,.21+.59*l+.26*r.b);
 vec3 c=tint*(.24+l*.7+strip*.29+r.y*.32);
 float ice=pow(max(.0001,1.-abs(sin(7.*local.y+17.*local.x+1.88*thin.b+7.*local.z))),7.);
 c+=vec3(.032,.14,.18)*ice*(r.a+.32)*l;
 c+=vec3(.01,.38,.51)*cracks+albedo*(.38+.56*l)*sq(r.b)*.53;
 c+=vec3(.49,1.44,1.78)*(rim*.88+2.35*spec+.096*strip);
 if(albedo.r>albedo.b*1.5)c+=vec3(1.1,.39,.07);
 c+=flare*vec3(.26,.62,1.13)*(.32+rim);
 ${
   kind === 'spear'
     ? 'c=c*.64+albedo*.16;'
     : kind === 'feather'
       ? `
    float spine=pow(max(.0001,1.-abs(local.x*14.)),4.);
    c=c*.78+albedo*(.2+rim*.28)+vec3(.08,.25,.44)*spine;
    c+=vec3(.78,.85,1.5)*smoothstep(.68,.98,local.y)*(.67+.33*sin(local.y*28.+hour*5.));
 `
       : kind === 'bladeIce'
         ? `
    c=c*.39+albedo*vec3(.016,.084,.19)+vec3(.16,.091,.27)*rim;
    c+=vec3(.28,.48,.67)*smoothstep(.77,.99,local.y);
 `
         : kind === 'palace'
           ? `
    float lit=step(albedo.b*1.32,albedo.r);
    c=mix(c*.47+albedo*.19, vec3(2.04,.7,.13)*(.7+.3*r.b),lit);
    c+=albedo*pow(max(.0001,albedo.g),3.)*.52;
 `
           : ''
 }
 gl_FragColor=vec4(c,1.);
 }`,
  })
}

// Mirror a summon through the lake, projecting back to the plane for depth
// testing. Share its instance transforms, deformation, and cut-off at y=0.
export function reflection(material, u) {
  const mirror = new T.ShaderMaterial({
    uniforms: u,
    vertexColors: material.vertexColors,
    side: T.FrontSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: material.vertexShader.replace(
      'wp=w.xyz;',
      `
     wp=w.xyz;
     vec3 below=vec3(w.x,-max(0.,w.y),w.z);
     w.xyz=mix(cameraPosition,below,(cameraPosition.y-.014)/max(.001,cameraPosition.y-below.y));`,
    ),
    fragmentShader: `
    varying vec3 wp,albedo,local,n;
    uniform float hour;
    uniform sampler2D frost;
    void main(){
      if(wp.y<.001)discard;
      vec2 uv=wp.xz*.12;
      float grain=texture2D(frost,uv+wp.y*.018).a;
      float opacity=exp(-wp.y*.39)*(.052+.13*grain);
      gl_FragColor=vec4(albedo,opacity);
    }`,
  })
  return mirror
}
