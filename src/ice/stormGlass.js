// Three cuts of the same ice. The roots grow out of the lake, the curved
// plates travel with the eye, and the branches open behind the landing.
import { atelier, enamel, exhibit } from './enamel'
import { TAU } from '../mesh'
const { PI, sin, cos, min, max } = Math

function prism(grid, id, foot, tip, width, kind = 5) {
  const [x, y, z] = foot
  const [dx, dy, dz] = tip
  // An off-centre spine with a short chisel face opposite a long point.
  const phi = Math.atan2(dx - x, dy - y)
  grid(
    7,
    7,
    0x3388bb,
    kind,
    (u, a, c, b) => {
      const r = width * min(1, u * 5.2, (1 - u) * (1.56 + 0.56 * c)) * (1 + 0.12 * sin(id + a * 3))
      const q = u + 0.21 * r * b
      const across = r * c + 0.17 * width * sin(PI * u)
      return [
        x + (dx - x) * q + across * cos(phi),
        y + (dy - y) * q - across * sin(phi),
        z + (dz - z) * q + r * (0.63 * b + 0.17 * c),
      ]
    },
    id,
  )
}

function roots(ctx) {
  const { grid, finish } = atelier(ctx.pipe.touch)
  const { noise } = ctx
  // A split crest on each side, with a clear opening towards the player.
  for (const sign of [-1, 1]) {
    const seed = sign === 1 ? 0 : 31
    const high = sign === 1 ? 4.63 : 3.71
    prism(grid, seed, [sign * 2.14, -0.29, 0.35], [sign * 4.69, high, -0.12], 0.48)
    prism(grid, seed + 1, [sign * 1.97, -0.21, -0.28], [sign * 3.53, high * 0.77, -0.89], 0.34)
    prism(grid, seed + 2, [sign * 2.59, -0.14, 0.46], [sign * 4.26, high * 0.51, 1.29], 0.29)
    for (let i = 3; i < (ctx.pipe.touch ? 14 : 24); i++) {
      const k = seed * 6 + i * 5 + 600
      const x = 1.02 + 2.14 * noise[k],
        z = 0.63 + 1.38 * noise[k + 1]
      const h = (0.18 + 1.64 * noise[k + 2] ** 2) * min(1, x * 0.51)
      prism(
        grid,
        seed + i,
        [x * sign, -0.12, z],
        [(x + h * (0.16 + 0.76 * noise[k + 3])) * sign, h, z + 0.48 * noise[k + 4]],
        0.11 + 0.14 * h,
      )
    }
  }
  return finish()
}

// Keep the section index and its launch direction on the same joint
// channel. A small margin avoids rounding into the neighbouring index.
function cut(id, angle) {
  const turns = angle / TAU
  return id + 0.01 + 0.98 * (turns - Math.floor(turns))
}

function plates(ctx) {
  const { grid, finish } = atelier(ctx.pipe.touch)
  // Split the sweep into interlocking lengths before animating it. Each
  // fracture takes its own tangent when released, without stretching.
  for (let j = 0; j < 5; j++) {
    const count = j < 3 ? 10 : 6
    const along = (v) => (j < 3 ? 0.024 + 0.074 * j + 0.78 * v : 0.52 + 0.13 * (j - 3) + 0.32 * v)
    const angle = (v, h) =>
      TAU * (j < 3 ? 1.73 * h + j / 3 + 0.032 * sin(7 * h + j) : 1.32 * v + j * 0.47)
    for (let i = 0; i < count; i++) {
      const mid = (i + 0.5) / count
      const normal = angle(mid, along(mid))
      const section = cut(12 * j + i, normal)
      grid(
        14,
        10,
        0x398be2,
        4,
        (u, a, c, b) => {
          const v = (i + u + 0.064 * b + 0.049 * c) / count
          const h = along(v)
          const theta = angle(v, h)
          const taper = Math.sqrt(max(0, sin(PI * v)))
          const width = (j < 3 ? 0.58 + 0.37 * h : 0.23 + 0.17 * v) * taper
          const r =
            1.55 + 1.37 * h + 2.21 * h ** 3 + 0.13 * sin(3 * theta) + width * (0.58 * b + 0.13 * c)
          const y = 0.22 + 9.61 * h + width * c + 0.19 * cos(theta * 2 + j)
          return [sin(theta) * r, y, cos(theta) * r]
        },
        section,
      )
    }
  }
  // Lance-shaped struts burst through the frozen layers at different heights.
  for (let j = 0; j < 10; j++) {
    const a = (TAU * j) / 10,
      r = 3.4 + 0.68 * cos(7 * j)
    const y = 1.1 + 2.95 * ctx.noise[j + 534]
    prism(
      grid,
      cut(71 + j, a),
      [1.19 * sin(a), y, 0.94 * cos(a)],
      [r * sin(a + 0.46), y + 3.11 + 2 * ctx.noise[j + 431], r * cos(a + 0.46)],
      0.29 + 0.17 * sin(j) ** 2,
      6,
    )
  }
  return finish()
}

function branches(ctx) {
  const { grid, finish } = atelier(ctx.pipe.touch)
  for (let i = 0; i < 6; i++) {
    const angle = (i * TAU) / 6
    const axis = (x, y, z) => [x * cos(angle) + y * sin(angle), y * cos(angle) - x * sin(angle), z]
    const tip = i === 0 ? 2.22 : 2.02
    prism(grid, i, axis(0, 0.08, 0), axis(0, tip, 0), 0.09, 7)
    for (const side of [-1, 1]) {
      prism(grid, i + 6, axis(0, 0.38, 0), axis(side * 0.45, 0.89, 0.04), 0.079, 7)
      prism(grid, i + 12, axis(side * 0.445, 0.887, 0.04), axis(0, 1.33, 0), 0.051, 7)
      prism(grid, i + 18, axis(0, 0.98, 0), axis(side * 0.41, 1.48, 0.07), 0.073, 7)
      prism(grid, i + 24, axis(0, 1.39, 0), axis(side * 0.18, 1.69, 0.02), 0.058, 7)
      prism(grid, i + 30, axis(side * 0.18, 1.69, 0.02), axis(0, tip, 0), 0.045, 7)
    }
  }
  return finish()
}

const grow = `
    float seed=fract(sin(band.y*39.431+1.72)*231.03);
    if(band.x>6.5){
      float h=length(p.xy);
      float opening=smoothstep(13.23,13.73,play-.08*h);
      float thaw=smoothstep(14.46,14.95,play-.021*seed);
      p.xy*=.43+.57*opening+.13*thaw;
      p.z+=.26*(1.-opening)*h;
      band.y=opening-thaw;
    }else if(band.x>4.5 && band.x<5.5){
      float t=play-.23*seed;
      float rise=smoothstep(2.36,3.19,t);
      float melt=smoothstep(3.78,4.48,t);
      float h=max(0.,p.y);
      p.x*=.8+.2*rise+.13*melt;
      p.y*=.13+.87*rise;
      p.y-=.74*(1.-rise)+melt*(.68+.84*h);
      band.y=rise-melt;
    }else{
      if(band.x<4.5)band.z=(mod(floor(band.y),12.)+band.z)/(band.y<36.?10.:6.);
      float height=.097*p.y;
      float open=smoothstep(10.04,10.56,play-.43*height);
      float t=max(0.,play-11.53);
      float pinch=smoothstep(11.14,11.46,play)*(1.-smoothstep(11.52,11.66,play));
      p.xz*=.85+.15*open-.083*pinch;
      float a=(fract(band.y)-.01)*(6.283185/.98);
      a+=.48+.35*seed;
      p.xz+=vec2(sin(a),cos(a))*t*(4.3+9.3*seed);
      p.y+=t*(1.41+6.5*seed-9.1*t);
      band.y=open;
    }
`
const glass = `
    vec3 normalCut=normalize(cross(dFdx(wp),dFdy(wp))+vec3(.000001));
    vec3 rim=reflect(-v,normalCut);
    bool shell=band.x<4.5;
    bool base=band.x>4.5 && band.x<5.5;
    bool seal=band.x>6.5;
    vec2 st=shell ? vec2(9.*band.z,band.w+.88*band.z) : model.xy*.39+model.z*.19;
    vec4 tint=texture2D(snowMap,st);
    vec4 inclusions=texture2D(snowMap,st*vec2(2.7,1.8)+.22*tint.rb);
    float split=base||seal ? 0. : smoothstep(11.56,11.98,play);
    float front=band.y*1.17-.08-.18*tint.g;
    if(seal)front=band.y*1.28-length(model.xy)*.52-.08*inclusions.b;
    if(front<0. || split>tint.g*.76+inclusions.b*.19)discard;
    float serration=.42*tint.b+.36*inclusions.r+.24*flake.b;
    float facet=smoothstep(.27,.83,.77*serration+.19*rim.y+.27*key);
    float vein=exp(-abs(fract(st.x*.38+st.y*2.81+.34*tint.g+.18*inclusions.r)-.5)*34.);
    float bevel=pow(max(.0001,abs(cos(band.w*6.283185))),18.);
    float streak=exp(-abs(fract(st.x*.43-.53*play+.31*R.x)-.5)*28.);
    float lamp=smoothstep(.76,.99,abs(rim.y*.56-rim.x*.67+rim.z*.46));
    vec3 sky=texture2D(sceneMap,clamp(uv+.042*rim.xy,.001,.999)).rgb;
    vec3 edgeIce=vec3(.67,1.09,1.44);
    vec3 blue=mix(vec3(.003,.022,.115),vec3(.036,.33,.74),facet);
    float frost=smoothstep(.35,.96,serration+.24*strand);
    float sharp=.21*fres+.24*bevel+.28*lamp+.18*streak+.11*vein+.18*sheen;
    if(!shell)sharp+=.23*pow(max(.0001,band.z),4.)+.13*strand;
    c=blue*(.49+.57*frost)+.21*min(vec3(1.1),sky)+edgeIce*(sharp*(.52+.6*frost)+.69*spec);
    c+=edgeIce*(exp(-20.*front)+.37*split+.11*inclusions.r*lamp);
    if(base) c+=vec3(.17,.29,.42)*(1.-smoothstep(.0,.78,wp.y))*(frost+.26);
    if(shell){
      float skyLight=smoothstep(.17,.91,.41*tint.b+.37*frost+.36*abs(rim.y));
      c+=vec3(.024,.158,.344)*(.53+skyLight);
      c+=vec3(.42,.46,.49)*pow(skyLight,4.);
    }
    if(seal)c+=edgeIce*(.22+.39*frost+.36*bevel);
    if(!base && !seal){
      // Let her read through the foreground of the glass at the apex.
      vec4 eye=viewMatrix*vec4(queenFace,1.);
      vec2 pixel=(uv*2.-1.)*(-eye.z)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      float hole=1.-smoothstep(.31,1.24,length((pixel-eye.xy+vec2(0.,.59))*vec2(1.,.63)));
      if(z<-eye.z && abs(depth+eye.z)<1.5)c=mix(c,texture2D(sceneMap,uv).rgb,hole*.96);
      c*=.52+.48*smoothstep(1.3,4.35,z);
    }
`

export function stormGlass(ctx, cloud) {
  const material = enamel(
    ctx,
    { snowMap: { value: cloud }, queenFace: { value: ctx.boss.face } },
    'uniform float play;',
    grow,
    glass,
    'uniform sampler2D snowMap; uniform vec3 queenFace;',
  )
  const foot = exhibit(ctx, 'Tornado · split crest', roots(ctx), material)
  const shell = exhibit(ctx, 'Tornado · frozen wind', plates(ctx), material)
  const seal = exhibit(ctx, 'Tornado · snow flower', branches(ctx), material)
  return (a, f, turn = 0) => {
    const t = a?.id === 'palace' ? a.t : 0
    foot.visible = t > 2.36 && t < 4.72
    shell.visible = t > 10.04 && t < 11.98
    seal.visible = t > 13.23 && t < 14.99
    if (foot.visible) {
      foot.position.set(a.x, 0, a.z)
      foot.rotation.y = a.yaw
    }
    if (shell.visible) {
      shell.position.set(f.ox, 0, f.oz)
      shell.rotation.y = TAU * turn
    }
    if (seal.visible) {
      seal.position.set(f.ox - 1.26 * sin(f.yaw), 1.72, f.oz - 1.26 * cos(f.yaw))
      seal.rotation.set(0, f.yaw, 0.035 * sin(3 * t), 'YXZ')
    }
  }
}
