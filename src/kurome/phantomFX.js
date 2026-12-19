import * as T from 'three'
import { surface, V } from '../mesh'
import { smooth } from '../combat'
import { haze, layer } from './inkwake'
import { appear, disappear } from './phantom'
const { sin, cos, abs, max, min, PI } = Math

// A pointed section of the floor loses its reflection. Only one cut is
// live. The short second notch announces which shoulder to watch next.
const tell =
  haze +
  `
uniform vec4 target[2],shape[2];
uniform vec2 origin;
void main(){
 if(length(P.xz)>13.88||gap()<-.018) discard;
 vec3 col=coal; float alpha=0.;
 vec2 local=P.xz-origin;
 float load=smoothstep(.01,.21,clock)*(1.-smoothstep(.38,.442,clock));
 if(load>0.){
   float r=length(local*vec2(1.,1.16));
   float ink=noise(local*.31+local/max(.001,r)*clock*.28);
   alpha=load*.94*(1.-smoothstep(.25,.9,r*(.65+clock*2.3)+ink*.23));
   col=mix(coal,ox,ink*.26);
 }
 for(int i=1;i>=0;--i){
   vec4 b=shape[i];
   if(b.z<=0.)continue;
   vec2 d=P.xz-target[i].xy,dir=target[i].zw;
   float along=dot(d,dir), across=dot(d,vec2(dir.y,-dir.x));
   float x=abs(across), y=along+b.x, len=b.x+b.y;
   float dist=min(b.z-x,min(y,len-y)-x*.56);
   if(dist<-.016)continue;
   float age=b.w, hot=smoothstep(-.215,-.038,age);
   float live=i==0?1.:0.;
   float stroke=1.-smoothstep(.003,.048,dist);
   float foil=1.-smoothstep(.004,.017,abs(dist-.086));
   float reveal=smoothstep(-.73,-.58,age);
   float head=len*clamp(1.+age/(len>6.?.66:.374),0.,1.);
   float fold=abs(y-head);
   float glint=(1.-smoothstep(.0,.35,fold))*live;
   float hatch=noise(vec2(across*.88,y*.055-.31*clock));
   float steel=1.-smoothstep(.007,.044,x);
   float lead=1.-smoothstep(.48,1.21,y);
   float fiber=noise(vec2(across*1.64,y*.044-.32*clock));
   float nib=smoothstep(.23,.78,fiber)*(1.-smoothstep(.0,.56,abs(dist-.24)));
   float quill=smoothstep(.04,.23,dist)*(1.-smoothstep(.21,.54,dist))*smoothstep(.34,.85,hatch);
   vec3 tone=mix(coal,ox,.11+.21*hatch+.26*hot+.66*quill);
   tone+=red*(stroke*(.19+.36*live)+.045*foil+.075*steel+.17*glint+.15*nib);
   tone+=milk*(.15*stroke+.06*foil+.26*steel)*(glint+hot);
   // The entry point resembles the open ends of a split brush stroke.
   float nibTip=1.-smoothstep(.03,.22,abs(y-.12-x*.76));
   tone+=mix(red*.49,milk*.64,live)*lead*(nibTip*.81+stroke*.36+quill*.5);
   col=mix(col,tone,reveal);
   alpha=max(alpha,reveal*mix(.095+.64*lead,.33+.53*stroke+.09*hot+.49*nib+.19*steel,live));
 }
 if(alpha<.005)discard;
 gl_FragColor=vec4(col,alpha);
}`

// Freeze a posed skeleton and the rigid fittings in the same coordinate
// frame. Re-basing the duel on the live sword must not move the negatives.
function negative(root, shared, { skin, rigid, g }, i) {
  const bones = Array.from({ length: skin.skeleton.bones.length + rigid.length }, () => new T.Matrix4())
  const life = new T.Vector3()
  const m = layer(
    root,
    g,
    { ...shared, bones: { value: bones }, life: { value: life } },
    haze +
      `
 varying vec3 N;
 uniform vec3 life;
 void main(){
   float diff=gap();
   if(diff<-.01)discard;
   float n=noise(P.xz*.52+vec2(P.y*.47,P.y*.16));
   float dissolve=1.07-.23*P.y+.47*(n-.5)-life.y*1.4;
   if(dissolve<0.)discard;
   vec3 norm=N/max(.0001,length(N));
   float rim=1.-abs(dot(norm,view/max(.001,length(view))));
   float top=smoothstep(-.2,.9,norm.y);
   float tear=1.-smoothstep(.0,.074,dissolve);
   float glint=life.z*(1.-smoothstep(.0,.035,abs(P.y-1.12)));
   vec3 ink=coal+vec3(.098,.016,.043)*(.24+top*.55+n*.34);
   vec3 col=mix(ink,red*.86,min(1.,rim*rim*rim*(.39+life.z)+tear*.81));
   col+=milk*(glint*.21+rim*rim*.15*life.z);
   float a=life.x*(1.-life.y*.57)*smoothstep(-.012,.059,diff);
   gl_FragColor=vec4(col,a*(.18+.82*clearSight()));
 }`,
    `attribute vec4 links,mass;uniform mat4 bones[${bones.length}];varying vec3 N;`,
    `mat4 b=bones[int(links.x)]*mass.x+bones[int(links.y)]*mass.y+
    bones[int(links.z)]*mass.z+bones[int(links.w)]*mass.w;
  P=(b*vec4(position,1.)).xyz;
  N=normalMatrix*mat3(b)*normal;
  view=(modelViewMatrix*vec4(P,1.)).xyz;
  gl_Position=projectionMatrix*vec4(view,1.);`,
  )
  m.material.side = T.FrontSide
  m.name = 'Requiem • negative ' + i
  m.renderOrder = 4 + i
  const at = disappear[i] - 0.038
  const fade = i === 0 ? 0.59 : 2.483 + i * 0.134
  const anchor = new V()
  let captured = false
  return {
    anchor,
    reset() {
      captured = false
      m.visible = false
    },
    update(f, t) {
      if (!captured && t >= at && t < appear[i]) {
        const s = skin.skeleton
        for (let k = 0; k < s.bones.length; k++)
          bones[k].multiplyMatrices(s.bones[k].matrixWorld, s.boneInverses[k]).multiply(skin.bindMatrix)
        for (let k = 0; k < rigid.length; k++) bones[k + s.bones.length].copy(rigid[k].matrixWorld)
        m.position.set(f.ox, 0, f.oz)
        anchor.copy(m.position)
        captured = true
      }
      const age = t - disappear[i],
        ash = smooth(fade, fade + 0.32, t)
      m.visible = captured && age >= 0 && ash < 1
      const young = 1 - smooth(0.0, 0.29, age)
      life.set((0.73 + 0.18 * young) * (1 - 0.24 * shared.quiet.value), ash, young)
      return m.visible ? ash : 0
    },
  }
}

// A single stream contains folded, tapered cuts and the swept triangles
// between actual blade samples. No trail ever bridges a change of position.
const lacquer =
  haze +
  `
 varying vec4 art;
 void main(){
  float dz=gap();
  if(dz<-.01)discard;
  float u=art.x, v=art.y, power=art.z, kind=art.w;
  float sight=.15+.85*clearSight();
  float a=smoothstep(-.014,.047,dz)*sight;
  vec3 col;
  if(kind<0.){
    col=kind< -1.5 ? coal : mix(red,milk,clamp(v*.66+.3,.0,1.));
    a*=power;
  }else {
    float n=noise(vec2(u*.28-.16*clock,v*1.42));
    float tooth=noise(vec2(u*1.12,v*2.15+clock*.14));
    float edge=abs(v);
    float glint=1.-smoothstep(.034,.223,abs(v-.11));
    float seam=1.-smoothstep(.02,.086,abs(v+.66));
    float filigree=smoothstep(.51,.81,n+.19*(tooth-.48));
    vec3 deep=mix(coal,ox,.37*filigree+.29*edge);
    col=mix(deep,red*(.31+n*.58),smoothstep(.69,.99,edge));
    col+=red*(glint*.88+seam*.35)+milk*(pow(glint,3.)*(.12+power*power*.74));
    if(kind>.5){
      float wake=smoothstep(.62,.94,edge);
      float aft=1.-smoothstep(.13,.76,power);
      a*=1.-.84*wake*tooth;
      a*=1.-aft*smoothstep(.28,.76,tooth+.21*abs(2.*u-1.));
    }
    if(kind<.5){
      // Silver edge of the moving blade; the inside trails like dry brush.
      float bevel=smoothstep(.66,.94,v);
      col=deep+red*(bevel+.48*filigree)+milk*pow(bevel,4.)*.72;
      a*=smoothstep(-1.,.4,v)*(.34+.66*u);
    }
    if(kind>1.5 && quiet<.5){
      vec2 offset=vec2(-.0018,.0062)*sign(v)*power*(.35+n);
      vec3 displaced=texture2D(sceneColor,clamp(gl_FragCoord.xy/viewport+offset,.001,.999)).rgb;
      col=mix(col,displaced,.67*smoothstep(.54,.81,edge)*(1.-smoothstep(.84,1.,edge)));
    }
    a*=min(1.,power)*smoothstep(.0,.18,power+n*.47-.215);
    a*=1.-smoothstep(.89,1.,edge);
  }
  gl_FragColor=vec4(col,a);
 }`
function stream(root, u) {
  const g = new T.BufferGeometry(),
    capacity = 2400
  const make = (n) =>
    new T.BufferAttribute(new Float32Array(capacity * n), n).setUsage(T.DynamicDrawUsage)
  const p = make(3),
    b = make(4),
    index = new T.BufferAttribute(new Uint16Array(capacity * 6), 1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', p)
  g.setAttribute('pigment', b)
  g.setIndex(index)
  const m = layer(root, g, u, lacquer, 'attribute vec4 pigment;varying vec4 art;', 'art=pigment;')
  m.name = 'Requiem • folded steel'
  m.renderOrder = 11
  let n = 0,
    k = 0
  function link(i, j) {
    const q = index.array
    q[k++] = i
    q[k++] = j
    q[k++] = j + 1
    q[k++] = i
    q[k++] = j + 1
    q[k++] = i + 1
  }
  function row(x, y, z, s, t, power, kind) {
    p.setXYZ(n, x, y, z)
    b.setXYZW(n++, s, t, power, kind)
  }
  // Fold the dark face away from the cutting edge along a second axis.
  // It retains a silhouette even if the view aligns with the cut.
  function edge(x, y, z, dx, dy, dz, width, power, kind) {
    if (power <= 0.003) return
    const inv = 1 / max(0.001, Math.hypot(dx, dz)),
      sx = dz * inv,
      sz = -dx * inv
    const count = kind < 0 ? 2 : 14
    for (let i = 0; i <= count; i++) {
      const t = i / count
      const w = width * (i === 0 || i === count ? 0 : 1 - abs(2 * t - 0.91) ** 1.36)
      const X = x + dx * t,
        Y = y + dy * t,
        Z = z + dz * t
      row(X - sx * w, Y - w * 0.53, Z - sz * w, t, -1, power, kind)
      row(X, Y + w * 0.71, Z, t, 0, power, kind)
      row(X + sx * w, Y - w * 0.096, Z + sz * w, t, 1, power, kind)
      if (i) {
        link(n - 6, n - 3)
        link(n - 5, n - 2)
      }
    }
  }
  return {
    edge,
    begin() {
      n = k = 0
    },
    sweep(base, tip, t, power, join) {
      row(base.x, base.y, base.z, t, -1, power, 0)
      row(tip.x, tip.y, tip.z, t, 1, power, 0)
      if (join) link(n - 4, n - 2)
    },
    finish() {
      g.setDrawRange(0, k)
      m.visible = k > 0
      if (!k) return
      for (const a of [p, b, index]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, a === index ? k : n * a.itemSize)
        a.needsUpdate = true
      }
    },
  }
}
// Time-bounded history, including the hilt. Sampled in the arena frame
// before drawing the stroke so the leading edge meets the live kissaki.
function ribbon() {
  const count = 32,
    bases = Array.from({ length: count }, () => new V()),
    tips = bases.map(() => new V()),
    times = new Float32Array(count)
  let n = 0,
    written = -1
  return (pen, id, t, base, tip, last) => {
    if (written !== id) {
      written = id
      n = 0
    }
    if (id < 0) return
    if (!n || t > times[(n - 1) % count] + 0.003) {
      const j = n++ % count
      bases[j].copy(base)
      tips[j].copy(tip).lerp(base, -0.17)
      times[j] = t
    }
    const span = last ? 0.106 : 0.089
    for (let j = max(0, n - count); j < n; j++) {
      const idx = j % count,
        u = 1 - (t - times[idx]) / span
      if (u <= 0) continue
      pen.sweep(
        bases[idx],
        tips[idx],
        u,
        smooth(0, 0.57, u) * 0.94,
        j > max(0, n - count) && t - times[(j - 1) % count] < span,
      )
    }
  }
}
const lengths = [4.2, 3.59, 3.16, 2.53, 8.6]
function incision(pen, p, d, t) {
  const last = p.index === 4
  const ember = last ? 0 : 0.57 * (1 - smooth(2.21, 2.69, t))
  const power = max(
    ember * (1 - 0.37 * smooth(0.29, 1.22, d)),
    1 - smooth(0.044, last ? 0.394 : 0.192, d),
  )
  if (d < (last ? -0.062 : -0.035) || power <= 0) return
  const hit = 1 - smooth(0.014, 0.088, d)
  // Cut plane changes hand, tilt and length with each strike.
  const side = p.index === 1 ? -1 : 1
  const l = lengths[p.index]
  const offset = last ? 0.68 : 0.26
  const X = last ? p.s + (offset * p.c) / l : side * (p.c + p.s * 0.69)
  const Z = last ? p.c - (offset * p.s) / l : side * (-p.s + p.c * 0.69)
  const Y = p.rake
  const y = last ? 1.028 : p.index === 3 ? 1.36 : 1.064
  const draw = last ? smooth(-0.062, 0.045, d) : smooth(-0.035, 0.032, d)
  const start = last ? -p.from : -l * 0.5
  const extent = l * draw
  const w = (last ? 0.425 : 0.22) * (0.57 + 0.43 * power + 0.55 * hit)
  const x = p.x + X * start,
    z = p.z + Z * start
  pen.edge(x, y + start * Y, z, X * extent, Y * extent, Z * extent, w, power, last ? 2 : 1)
  if (last) {
    // Two trailing burrs break away from the incision as it closes.
    for (const sign of [-1, 1]) {
      const a = sign * (0.076 + max(0, d) * 0.82)
      const r = sign < 0 ? 0.33 : 0.16
      pen.edge(
        x + X * r * l + p.c * a,
        y + (start + r * l) * Y + a,
        z + Z * r * l - p.s * a,
        X * extent * 0.59,
        Y * extent * 0.59 + a * 0.23,
        Z * extent * 0.59,
        w * 0.12,
        power * 0.88,
        -1,
      )
    }
  }
  if (!hit || d < 0) return
  if (last && p.landed) {
    // Two opposing splinters at the point of resistance, only on contact.
    const arc = p.parried ? 0.94 : 0.72
    for (const s of [-1, 1]) {
      const q = s * arc
      pen.edge(p.x, 0.98, p.z, p.c * q * 0.72, q * 1.44, -p.s * q * 0.72, 0.125 * hit, hit, 1)
      pen.edge(p.x, 0.98, p.z, -p.c * q * 0.83, q * 0.34, p.s * q * 0.83, 0.059 * hit, hit, -1)
    }
  }
  // At the collision a few hard chips travel in the edge plane.
  for (let j = 0; j < (last ? 11 : 5); j++) {
    const sign = j % 2 ? 1 : -1,
      v = ((j * 0.68) % 1) * 0.67
    const a = sign * (0.16 + max(0, d) * (7 + v * 8)),
      h = cos(j * 13.38)
    pen.edge(
      p.x + a * X,
      p.landed ? 1 + a * h : 0.86 + a * h,
      p.z + a * Z,
      X * sign * (v + 0.15),
      h * sign * v,
      Z * sign * (v + 0.15),
      0.024 + v * 0.035,
      hit,
      j % 3 ? -1 : -2,
    )
  }
}
export function phantomFX(parent, pipe, grain, boss, shape) {
  const root = new T.Group()
  root.name = 'Phantom Requiem'
  parent.add(root)
  const pair = () => ({ value: [new T.Vector4(), new T.Vector4()] })
  const u = {
    depthMap: pipe.depth,
    viewport: pipe.size,
    heroView: pipe.heroView,
    grain: { value: grain },
    sceneColor: pipe.sceneColor,
    clock: { value: 0 },
    quiet: { value: 0 },
    origin: { value: new T.Vector2() },
    target: pair(),
    shape: pair(),
  }
  const floor = layer(
    root,
    surface(1, 1, (x, y) => [28 * x - 14, 0.032, 28 * y - 14]),
    u,
    tell,
  )
  floor.name = 'Requiem • warning'
  floor.renderOrder = 2
  const prints = appear.map((_, i) => negative(root, u, shape, i))
  const pen = stream(root, u),
    trail = ribbon(),
    base = new V(),
    tip = new V(),
    steel = new V()
  let cast
  return (f, reduced) => {
    const a = f.cast
    root.visible = a?.id === 'phantom'
    if (!root.visible) {
      if (cast) {
        for (const print of prints) print.reset()
        pen.begin()
        pen.finish()
        floor.visible = false
      }
      cast = null
      return
    }
    const t = a.poseTime ?? a.t
    if (cast !== a || t < u.clock.value - 0.000001) {
      for (const print of prints) print.reset()
      trail(pen, -1)
      cast = a
    }
    u.clock.value = t
    u.quiet.value = +!!reduced
    u.origin.value.set(a.origin.x, a.origin.z)
    floor.visible = a.fired < a.beats.length
    for (let i = 0; i < 2; i++) {
      const p = a.marks[a.fired + i]
      const dims = u.shape.value[i]
      if (!p) {
        dims.z = 0
        continue
      }
      u.target.value[i].set(p.x, p.z, p.s, p.c)
      dims.set(p.from, p.to, p.r, t - p.time)
    }
    pen.begin()
    let id = -1
    boss.blade.getWorldPosition(base)
    base.x += f.ox
    base.z += f.oz
    tip.copy(boss.tip)
    tip.x += f.ox
    tip.z += f.oz
    steel.subVectors(tip, base)
    const glint = t < 0.5 ? smooth(0.105, 0.401, t) : smooth(2.429, 2.675, t)
    if (glint > 0 && glint < 1) {
      const bright = sin(PI * glint)
      pen.edge(base.x, base.y, base.z, steel.x, steel.y, steel.z, 0.087 * bright, 0.87 * bright, 1)
      const r = glint * 0.84 + 0.12
      pen.edge(
        base.x + r * steel.x,
        base.y + r * steel.y - 0.18,
        base.z + r * steel.z,
        0.034,
        0.37,
        0.032,
        0.03,
        bright,
        -1,
      )
    }
    for (let i = 0; i < prints.length; i++) {
      const p = a.marks[i],
        print = prints[i],
        ash = print.update(f, t)
      if (!p) continue
      const d = t - p.time
      if (d >= -0.116 && d <= (i === 4 ? 0.132 : 0.119) && !a.vanished) id = i
      // A sheared silhouette on departure. Heel scuffs stay close to
      // the ground at the incoming end, pointing away from the thrust.
      const leave = t - disappear[i],
        step = t - appear[i]
      const foot = print.anchor
      if (leave >= 0 && leave < 0.097) {
        for (let j = 0; j < 4; j++) {
          const len = (0.61 + (0.69 * leave) / 0.097) * (1 + 0.38 * sin(j * 7))
          pen.edge(
            foot.x,
            0.48 + 0.31 * j,
            foot.z,
            p.s * len,
            -0.13,
            p.c * len,
            0.07,
            (1 - leave / 0.097) * 0.8,
            j === 2 ? -1 : -2,
          )
        }
      }
      if (step >= 0 && step < 0.14) {
        for (let j = -1; j <= 1; j++) {
          pen.edge(
            p.entryX + p.c * j * 0.143,
            0.048,
            p.entryZ - p.s * j * 0.143,
            -p.s * (0.5 + step * 3) + j * p.c * 0.29,
            0.131 + step * 0.91,
            -p.c * (0.5 + step * 3) - j * p.s * 0.29,
            0.053,
            1 - step / 0.14,
            j ? -2 : -1,
          )
        }
      }
      if (ash > 0) {
        for (let j = 0; j < (reduced ? 3 : 9); j++) {
          const r = sin(j * 17.03 + i),
            v = cos(j * 7.813),
            h = ash * (0.28 + 0.5 * abs(r))
          const strand = j % 4 === 1
          pen.edge(
            foot.x + r * (0.29 + h),
            0.12 + 1.41 * (1 - ash) + v * 0.27 + h,
            foot.z + v * (0.22 + h),
            r * 0.09,
            0.09 + (strand ? 0.47 : 0),
            v * 0.13,
            strand ? 0.014 : 0.046,
            0.88 * sin(ash * PI),
            strand ? -1 : -2,
          )
        }
      }
      incision(pen, p, d, t)
    }
    trail(pen, id, t, base, tip, id === 4)
    pen.finish()
  }
}
