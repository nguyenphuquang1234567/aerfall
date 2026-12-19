// Three Before Me. Four different cutting edges, one dynamic draw. All
// sockets and the airborne filings use the same arena frame as the marks.
import * as T from 'three'
import { rng, V } from '../mesh'
import { smooth, clamp } from '../combat'
const { min, max, sin, cos, PI } = Math

// s runs from the oldest point to the live socket. v = 0 is the actual
// cutting edge. Cover subpixel lines by area instead of snapping them on.
const steel = `
 varying vec4 coat;
 varying float beat;
 float nib(float d,float width,float aa){
   return (1.-smoothstep(max(0.,width-aa),width+aa,abs(d)))*min(1.,1.62*width/aa);
 }
 void main(){
   float s=clamp(coat.x,0.,1.),v=coat.y,id=coat.z,a=coat.w;
   float aa=clamp(.62*fwidth(v),.002,.145);
   float z=gap();
   float n=noise(vec2(.42*s+.19*id-.14*beat,1.04*v));
   float dry=noise(vec2(.89*s+.022*n,3.4*v-.16*beat));
   float grain=smoothstep(.27,.75,.67*n+.48*dry);
   float q=4.*s*(1.-s);
   vec3 ivory=vec3(4.6,3.29,2.31), gold=vec3(2.7,.67,.099);
   vec3 pearl=vec3(2.65,3.01,4.9), iris=vec3(.48,.21,1.24);
   vec3 blood=vec3(2.23,.006,.071), color=coal;
   if(id<3.5){
     // Keep a single continuous polished edge. Lift the ink in finer
     // strokes at different stations, cutting gaps between the bristles.
     float swell=q*(.43+.99*s);
     float peak=1.-smoothstep(.012,.42,abs(s-.68));
     float edge=nib(v,.008*q+.018*swell,aa);
     float line=nib(v-.029*swell,.055*swell,aa);
     float drag=q*(1.23-.92*s);
     float taper=smoothstep(.0,.12,s)*(1.-smoothstep(.966,1.,s));
     float cool=smoothstep(.019,.205,beat);
     float body, hair, foil;
     vec3 tint,white;
     if(id<.5){
       // A narrow brass spear. The two lines split away from the shaft
       // during the thrust and meet again at the point.
       float wing=.43+.38*smoothstep(-.17,.01,beat)+.21*cool;
       float y=abs(v-.047*q);
       body=nib(y,.24*swell,aa);
       hair=nib(y-wing*drag,.029*q,aa)*(.32+.68*grain);
       foil=nib(y-.27*drag,.023*swell,aa);
       tint=gold;
       white=ivory;
     }else if(id<1.5){
       // Mourner. A cool silver lip and slivers of missing dark enamel
       // pulled out behind the hook. The inner edge evaporates first.
       float lip=.28*swell*(.6+.77*n);
       body=nib(v-lip,lip,aa);
       float barb=nib(v-(.26+.54*s)*drag,.11*q*(.31+.69*grain),aa);
       body=max(body,barb*grain);
       hair=nib(v+(.065+.19*s)*q,.014*swell,aa)+
            nib(v-(.72+.16*n)*drag,.028*drag,aa)*grain;
       foil=nib(v-.51*drag,.016*swell,aa)*(.37+.63*grain);
       tint=iris;
       white=pearl;
     }else if(id<2.5){
       // The axe draws its weight down one side of the groove. Cracked
       // charcoal chips away to reveal a hot copper seam.
       float thick=swell*(.29+.34*grain);
       body=nib(v-.38*thick,.69*thick,aa);
       hair=nib(v-.74*drag,.048*q,aa)*grain+
            nib(v+.28*q,.014*q,aa);
       foil=nib(v-(.19+.09*n)*swell,.042*swell,aa)*grain;
       tint=vec3(2.83,.111,.017);
       white=vec3(4.82,1.84,.46);
     }else{
       // Yatsufusa. One long black stroke under vermilion lacquer. Two
       // different lengths of split silk unravel as the point runs out.
       float torn=.36*swell*(.68+.64*n);
       body=nib(v-.86*torn,torn,aa);
       body=max(body,nib(v-.53*drag,.089*drag,aa)*(.36+.64*grain));
       hair=nib(v-(.68+.14*n)*drag,.032*q,aa)*grain+
            nib(v+(.051+.184*s)*q,.015*q,aa);
       foil=nib(v-(.27+.28*s)*q,.022*drag,aa)*(.24+.76*grain);
       tint=blood;
       white=ivory;
     }
     float scratch=nib(v-.118*drag,.055*q,aa);
     float gleam=clamp(max(hair,foil),0.,1.);
     color=mix(coal,tint,.059*grain*body*(1.-scratch));
     color=mix(color,tint,max(line,gleam)*(.55+.39*grain));
     color+=tint*line*.27+white*(edge*(.09+.86*peak)+.21*foil);
     a*=max(max(body*(.69+.25*grain),gleam),max(line,edge))*taper;
     a*=1.-cool*(1.-grain)*.69;
     if(id>2.5){
       float thread=nib(v+.235*q,.023*q,aa)*(.34+.66*grain);
       color+=blood*(thread+.21*body*grain);
       a=max(a,coat.w*thread*taper);
     }
   }else if(id<6.5){
     // Short, curved sparks. A single hot corner cools toward the tail.
     vec3 c=id<4.5?gold:id<5.5?pearl:blood;
     color=mix(coal,c,smoothstep(.02,.52,s));
     color+=ivory*nib(v,.32,aa)*smoothstep(.17,.96,s);
     a*=1.-smoothstep(.36,1.,abs(v));
   }else if(id<7.5){
     // Small folded flakes, with a single reflective facet.
     color=mix(coal,vec3(.19,.066,.066),smoothstep(-.54,.36,v)*(.45+.4*n));
     color+=gold*(1.-smoothstep(.03,.23,abs(v-.88)))*s*s;
   }else if(id<8.5){
     // Dust directly above the fracture. Soft intersections with the deck.
     float cloud=noise(vec2(P.x*.39+beat*.29,P.y*.56+P.z*.31));
     color=mix(vec3(.064,.021,.038),vec3(.57,.28,.16),cloud*s);
     a*=smoothstep(.0,.25,z)*smoothstep(.27,.72,cloud+.16*q)
       *(1.-smoothstep(.05,1.,abs(v)))*q;
   }else{
     // A caustic on the moving metal or a very short contact catch.
     float sharp=nib(v,.18,aa);
     color=mix(id<9.5?gold:id<10.5?iris:blood,ivory,sharp);
     a*=1.-smoothstep(.18,.94,abs(v));
   }
   a*=smoothstep(0.,.063,z)*smoothstep(.0,.083,P.y)*(.46+.54*clearSight());
   if(a<.005||view.z>-.08)discard;
   gl_FragColor=vec4(min(color,vec3(5.)),a);
 }`

export function armaments(root, u, haze, layer, boss, tips) {
  // All surfaces of a strike share a streaming mesh and one draw. Index
  // ranges are written only for the profiles active at the sampled time.
  const capacity = 4800
  const geo = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(capacity * 4), 4).setUsage(T.DynamicDrawUsage)
  const index = new T.BufferAttribute(new Uint16Array(capacity * 6), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', coords)
  geo.setAttribute('profile', colors)
  geo.setIndex(index)
  const time = new T.BufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('age', time)
  const art = layer(
    root,
    geo,
    u,
    haze + steel,
    'attribute float age; varying float beat; attribute vec4 profile; varying vec4 coat;',
    'coat=profile;beat=age;',
  )
  art.name = 'Three Before Me • armaments'
  art.renderOrder = 8
  const rand = rng(55512)
  const bits = Array.from({ length: 52 }, () => [rand(), rand(), rand(), rand()])
  const pos = new V()
  let vertex = 0,
    tri = 0,
    frame,
    p,
    d,
    quiet
  function grid(m, n) {
    for (let row = 0; row < m; row++)
      for (let j = 0; j < n; j++) {
        const a = vertex + row * (n + 1) + j,
          b = a + n + 1
        index.array[tri++] = a
        index.array[tri++] = b
        index.array[tri++] = a + 1
        index.array[tri++] = b
        index.array[tri++] = b + 1
        index.array[tri++] = a + 1
      }
  }
  function put(x, y, z, s, v, k, a) {
    coords.setXYZ(vertex, x, y, z)
    time.setX(vertex, d)
    colors.setXYZW(vertex++, s, v, k, a)
  }

  const eye = new V(),
    right = new V(),
    up = new V(),
    tangent = new V(),
    side = new V()
  const tip = new V(),
    inward = new V(),
    point = new V(),
    axis = new V(),
    span = new V()
  const origin = new V(),
    velocity = new V(),
    normal = new V()
  const offsets = new V()
  function at(x, y, z, s, v, kind, a) {
    put(p.x + x * p.c + z * p.s, y, p.z - x * p.s + z * p.c, s, v, kind, a)
  }
  function ink(s, v, kind, a) {
    put(pos.x, pos.y, pos.z, s, v, kind, a)
  }

  // Measured on joint 3 of the forged meshes in regalia.js. The scythe
  // socket rides the outer lip, the axe socket the underside of its cheek.
  function readEdge(i) {
    if (i === 3) {
      tip.copy(boss.tip).add(offsets)
      boss.blade.localToWorld(inward.set(0, 0.078, 0)).add(offsets)
    } else {
      if (i === 0) tip.set(0, 0, 2.299)
      if (i === 1) tip.set(0.7625, 0, 2.183 + 0.162 * 0.5 ** 0.73 * 1.37)
      if (i === 2) tip.set(0, -0.43 - 0.231 * sin(0.62 * PI) - 0.041 * 0.38, 0.511 + 1.182 * 0.62)
      tip.applyMatrix4(frame)
      inward.setFromMatrixPosition(frame)
    }
    inward.sub(tip).normalize()
  }

  // A folded needle with pinched ends. Use the same batch for the drawn
  // point, glints, parry sparks and individually tumbling stone fragments.
  function fleck(center, dir, across, length, width, kind, a) {
    if (a < 0.008 || length < 0.001 || width < 0.0003) return
    grid(3, 2)
    for (let j = 0; j <= 3; j++) {
      const s = j / 3
      const w = width * (j === 1 ? 0.61 : j === 2 ? 1 : 0.002)
      for (let v = -1; v <= 1; v++) {
        pos
          .copy(center)
          .addScaledVector(dir, length * (s - 0.5))
          .addScaledVector(across, w * v)
          .addScaledVector(eye, v === 0 ? w * 0.43 : 0)
        ink(s, v, kind, a)
      }
    }
  }
  function glint(center, size, roll, id, alpha) {
    const c = cos(roll),
      s = sin(roll)
    tangent.copy(right).multiplyScalar(c).addScaledVector(up, s)
    side.copy(up).multiplyScalar(c).addScaledVector(right, -s)
    point.copy(center).addScaledVector(eye, 0.056)
    fleck(point, tangent, side, size, 0.059 * size, id, alpha)
    fleck(point, side, tangent, 0.49 * size, 0.038 * size, id, alpha)
  }
  // The two flutes grow down the shaft, ending precisely at the tip.
  // On the thrust only the fine leading point continues past the lock.
  function lance() {
    const load = smooth(-0.38, -0.17, d)
    const fire = smooth(-0.177, -0.006, d)
    const cool = smooth(0.023, 0.187, d)
    const power = (0.37 * load + 0.63 * fire) * (1 - cool)
    if (power < 0.004) return
    const back = 0.26 + load * 0.62 + 1.57 * fire
    const reach = min(1.22, p.past) * smooth(-0.039, 0.04, d)
    const w = (0.12 + 0.49 * fire) * (1 - 0.64 * cool)
    grid(34, 8)
    for (let j = 0; j <= 34; j++) {
      const s = j / 34,
        h = sin(PI * s)
      const angle = 1.46 * s - 0.77 + fire * 0.83
      for (let k = -4; k <= 4; k++) {
        const v = k * 0.25
        const bend = 0.23 * h * (1 - v * v)
        pos
          .set(
            w * (v * cos(angle) - bend * sin(angle)),
            w * (v * sin(angle) + bend * cos(angle)),
            2.299 - back * (1 - s) + reach * s,
          )
          .applyMatrix4(frame)
        ink(s, v, 0, power)
      }
    }
  }

  // Only one edge is swinging at a time. Keep the tip path in 3D after
  // the actor's joint transforms, including the translation of the dash.
  const pool = Array.from({ length: 40 }, () => ({
    tip: new V(),
    path: new V(),
    axis: new V(),
    t: 0,
    r: 0,
  }))
  const nMax = pool.length
  let stroke = -1,
    head = 0,
    count = 0
  const row = (j) => pool[(head - j + nMax) % nMax]
  const aHandle = new V(),
    bHandle = new V()
  function sweep(i) {
    const start = i === 1 ? -0.164 : i === 2 ? -0.186 : -0.126
    const stop = i === 1 ? 0.303 : i === 2 ? 0.154 : 0.209
    if (d < start || d >= stop) return
    if (stroke !== i || d < row(0).t || d - row(0).t > 0.091) count = 0
    stroke = i
    // The current frame is provisional. Commit it only when it is far
    // enough from the last saved pose. Using the incoming time here
    // would lock in near-duplicates on alternating fast and slow frames.
    if (!count || (d > row(0).t && (count === 1 || row(0).t - row(1).t >= 0.011))) {
      head = (head + 1) % nMax
      count = min(nMax, count + 1)
    }
    const live = row(0)
    live.tip.copy(tip)
    live.axis.copy(inward)
    live.t = d
    live.r = count > 1 ? row(1).r + live.tip.distanceTo(row(1).tip) : 0
    if (count < 2) return
    const life = (quiet ? 0.78 : 1) * (i === 1 ? 0.148 : i === 2 ? 0.105 : 0.156)
    while (count > 2 && d - row(count - 2).t >= life) count--
    const tail = row(count - 1),
      next = row(count - 2)
    const trim = clamp((d - life - tail.t) / max(0.00001, next.t - tail.t))
    const first = tail.r + trim * (next.r - tail.r)
    const length = live.r - first
    const fade = 1 - smooth(i === 1 ? 0.171 : i === 2 ? 0.013 : 0.064, stop, d)
    const power = fade * smooth(0.045, 0.57, length) * smooth(start, start + 0.057, d)
    if (power < 0.007) return
    const width = (quiet ? 0.75 : 1) * min(1, length / 1.83) * (i === 1 ? 1.18 : i === 2 ? 0.96 : 1.18)
    // Fair the inside samples only. A direction change on an animation
    // key must not put a corner in the light or move either endpoint.
    for (let j = 0; j < count; j++) {
      const a = row(j)
      a.path.copy(a.tip)
      if (!j || j === count - 1) continue
      const prev = row(j - 1),
        next = row(j + 1)
      const h = (prev.r - a.r) / max(0.00001, prev.r - next.r)
      point.lerpVectors(prev.tip, next.tip, h)
      a.path.lerp(point, (i === 3 ? 0.47 : 0.28) * min(1, 0.033 / (prev.t - next.t)))
    }
    const steps = 6
    grid((count - 1) * steps, 8)
    for (let j = 0; j < count - 1; j++) {
      const a = row(j),
        b = row(j + 1)
      const prior = row(max(0, j - 1)),
        after = row(min(count - 1, j + 2))
      const chord = a.r - b.r
      // Chord-weighted handles can shrink all the way to zero during
      // the brief catch of the scythe. Never bridge that hold in time.
      aHandle.subVectors(b.path, prior.path).multiplyScalar(chord / max(0.00001, prior.r - b.r))
      bHandle.subVectors(after.path, a.path).multiplyScalar(chord / max(0.00001, a.r - after.r))
      const last = j === count - 2
      const samples = last ? steps + 1 : steps
      for (let k = 0; k < samples; k++) {
        const h = (k / steps) * (last ? 1 - trim : 1)
        const s = clamp((a.r - chord * h - first) / length)
        point
          .lerpVectors(a.path, b.path, h * h * (3 - 2 * h))
          .addScaledVector(aHandle, h * (1 - h) * (1 - h))
          .addScaledVector(bHandle, -h * h * (1 - h))
        axis.lerpVectors(a.axis, b.axis, h).normalize()
        tangent
          .subVectors(b.path, a.path)
          .multiplyScalar(6 * h * (1 - h))
          .addScaledVector(aHandle, 1 - 4 * h + 3 * h * h)
          .addScaledVector(bHandle, 3 * h * h - 2 * h)
        normal.crossVectors(tangent, eye).normalize()
        if (i === 2) {
          // The axe rolls over the joint. Carry the section across the
          // blade instead of twisting the two sides through one another.
          span.set(p.c, 0, -p.s).addScaledVector(axis, 0.63).normalize()
        } else {
          const facing = normal.dot(axis)
          span
            .copy(axis)
            .addScaledVector(normal, 1.41 * facing * (1 - facing * facing))
            .normalize()
        }
        for (let l = -2; l <= 6; l++) {
          const v = l / 6
          pos
            .copy(point)
            .addScaledVector(span, width * v)
            .addScaledVector(eye, width * 0.24 * v * (1 - v) * sin(PI * s))
          ink(s, v, i, power)
        }
      }
    }
    if (quiet) return
    // Shed the slivers from sampled locations, moving on their old
    // tangents even when the edge has already gone around the corner.
    for (let j = 0; j < 22; j++) {
      const [r, h, l, lift] = bits[j]
      const born = start + 0.014 + (j + 0.66 * r) * (i === 1 ? 0.015 : 0.01)
      const t = d - born
      if (t <= 0 || t > 0.143) continue
      let k = 1
      while (k < count && row(k).t > born) k++
      if (k >= count) continue
      const a = row(k),
        b = row(k - 1)
      const dt = max(0.00001, b.t - a.t)
      velocity.subVectors(b.tip, a.tip)
      if (velocity.lengthSq() < 16 * dt * dt) continue
      velocity.setLength(min(9, (velocity.length() * 0.31) / dt))
      if (i === 2) velocity.addScaledVector(span, (r - 0.5) * 9)
      else velocity.addScaledVector(a.axis, -0.85 - 3.19 * h)
      origin.lerpVectors(a.tip, b.tip, (born - a.t) / dt).addScaledVector(velocity, t)
      origin.y += t * (3.41 * lift - 1.17 - 9 * t)
      tangent.copy(velocity).normalize()
      side.crossVectors(tangent, eye).normalize()
      const strength = power * (1 - smooth(0.012, 0.067 + 0.076 * h, t))
      const feather = i === 1 && j % 3 === 0
      fleck(
        origin,
        tangent,
        side,
        (0.052 + 0.34 * l * l) * strength,
        (feather ? 0.063 : 0.023) * strength,
        feather ? 7 : i === 1 ? 5 : i === 2 ? 4 : 6,
        strength,
      )
    }
  }

  // Shattered slate is local to the deck. Keep the centre open and let
  // the warm edge of the fracture show under two low puffs of dust.
  function fracture() {
    for (let j = 0; j < (quiet ? 2 : 6); j++) {
      const sign = j % 2 ? 1 : -1
      const [b, r, l] = bits[j + 28]
      const t = d - 0.011 * (j >> 1),
        k = smooth(0, 0.096, t) - smooth(0.103, 0.438, t)
      if (k < 0.005) continue
      grid(10, 8)
      for (let row = 0; row <= 10; row++) {
        const s = row / 10
        for (let q = -4; q <= 4; q++) {
          const v = q * 0.25
          const x = 0.052 + (1.22 + 0.51 * b) * smooth(0.0, 0.34, t) + 0.43 * sin(PI * s) + 0.38 * s
          const y = 0.024 + s * k * (0.51 + 0.47 * l) * (1 - 0.58 * v * v)
          at(sign * x, y, ((j >> 1) - 1) * 0.64 + v * (0.48 + 0.32 * s) + r * 0.26, s, v, 8, k * 0.79)
        }
      }
    }
  }
  function impact(i) {
    // The axe always bites stone. Only a real hit or parry throws
    // contact sparks from the player's body.
    const floor = i === 2
    if (d < 0 || d > 0.46 || (!floor && !p.landed)) return
    const x = floor ? p.x : p.hitX,
      z = floor ? p.z : p.hitZ
    const y = floor ? 0.113 : i === 0 ? 0.898 : 1.045
    const stamp = 1 - smooth(0.006, 0.109, d)
    if (stamp > 0.001) {
      origin.set(x, y, z).addScaledVector(eye, floor ? 0.03 : 0.24)
      const length = (i === 3 ? 1.54 : 1.02) * stamp * (quiet ? 0.56 : 1)
      glint(
        origin,
        length,
        i === 3 ? -0.81 : i === 1 ? 0.24 : -0.27,
        p.parried ? 10 : i === 1 ? 10 : 9,
        stamp,
      )
    }
    const n = quiet ? 10 : floor ? 48 : i === 3 ? 34 : 21
    for (let j = 0; j < n; j++) {
      const [h, b, r, l] = bits[j]
      const rock = floor && j % 3 === 0
      const age = d - 0.035 * h,
        life = rock ? 0.29 + 0.17 * r : 0.115 + 0.19 * b
      if (age < 0 || age > life) continue
      const sign = j % 2 ? 1 : -1
      const k = age / life
      const fade = 1 - smooth(0.12, 1, k)
      const speed = (quiet ? 0.59 : 1) * (3.5 + 7.9 * l)
      const dx = i === 0 ? sign * (0.08 + 0.62 * b) : i === 1 ? 0.54 + 0.64 * b : sign * (0.46 + 0.56 * r)
      const dz = i === 0 ? 0.86 : (b - 0.5) * (floor ? 1.34 : 0.86)
      const dy = floor ? 0.21 + 0.74 * h : i === 3 ? -dx * 0.53 + (h - 0.5) * 0.83 : (h - 0.52) * 0.86
      velocity
        .set(dx * p.c + dz * p.s, dy, dz * p.c - dx * p.s)
        .multiplyScalar(rock ? 0.69 * speed : speed)
      origin.set(x, y, z).addScaledVector(velocity, age * (1 - 0.28 * k))
      origin.y -= age * age * (rock ? 13.4 : 7.64)
      if (floor) {
        origin.x += p.s * (r - 0.5) * 0.75
        origin.z += p.c * (r - 0.5) * 0.75
      }
      tangent.copy(velocity).multiplyScalar(1 - 0.56 * k)
      tangent.y -= (rock ? 26.8 : 15.28) * age
      tangent.normalize()
      side.crossVectors(tangent, eye).normalize()
      if (rock) side.applyAxisAngle(tangent, 11 * age + PI * l)
      const len = rock ? 0.074 + 0.164 * b : 0.082 + (0.21 + 0.31 * l) * fade
      const w = rock ? 0.054 + 0.093 * r : 0.012 + 0.017 * r
      const tint = rock ? 7 : j % 3 === 0 ? 4 : i === 1 || p.parried ? 5 : i === 3 ? 6 : 4
      fleck(origin, tangent, side, len * fade, w * fade, tint, fade)
    }
  }

  const buffers = [coords, colors, time, index]
  let cast
  return {
    begin(f, camera, reduced) {
      vertex = tri = 0
      art.visible = false
      geo.setDrawRange(0, 0)
      if (cast !== f.cast) {
        cast = f.cast
        count = 0
        stroke = -1
      }
      if (cast?.id !== 'retainers') return
      offsets.set(f.ox, 0, f.oz)
      quiet = reduced
      right.setFromMatrixColumn(camera.matrixWorld, 0)
      up.setFromMatrixColumn(camera.matrixWorld, 1)
      eye.setFromMatrixColumn(camera.matrixWorld, 2)
    },
    paint(i, mark, dt, weapon) {
      if (!mark || mark.canceled || dt < -0.53 || dt > 0.469 || (!weapon && i < 3)) return
      p = mark
      d = dt
      frame = weapon
      readEdge(i)
      if (i < 3) tips[i].copy(tip)
      const catchAt = i === 3 ? -0.131 : -0.205
      const light = smooth(catchAt - 0.167, catchAt, d) * (1 - smooth(catchAt, catchAt + 0.081, d))
      if (light > 0.004) {
        origin.copy(tip).addScaledVector(inward, 0.79 * (1 - light))
        glint(
          origin,
          (quiet ? 0.34 : 0.81) * light,
          -0.21 + 0.28 * i,
          i === 1 ? 10 : i === 3 ? 11 : 9,
          light,
        )
      }
      if (i === 0) lance()
      else sweep(i)
      if (i === 2 && d > 0) fracture()
      impact(i)
    },
    finish() {
      geo.setDrawRange(0, tri)
      art.visible = tri > 0
      if (!tri) return
      for (const buf of buffers) {
        buf.clearUpdateRanges()
        buf.addUpdateRange(0, buf === index ? tri : vertex * buf.itemSize)
        buf.needsUpdate = true
      }
    },
  }
}
