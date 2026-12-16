import * as T from 'three'
import { surface, TAU } from '../mesh'
import { smooth } from '../combat'
import { brush, contact } from './filigree'
import { ashTime, shadowLock } from './duel'

const { sin, cos, atan2, abs, max, min, PI } = Math
const fade = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
const seed = (i) => 0.5 + 0.5 * sin(17.32 * i + 3.14 * cos(i * 36.64))

// Funeral for Two. The spectres use the actual skin palettes, including the
// witch's secondary bones. Only their world transforms and materials differ.
function apparition(group, model, uniforms, witch) {
  const source = model.getObjectByProperty('isSkinnedMesh', true)
  const transform = new T.Matrix4()
  const strength = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...uniforms,
      transform: { value: transform },
      strength,
      portrait: { value: source.material.map },
    },
    defines: witch ? { SORCERESS: 1 } : {},
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
    #include <skinning_pars_vertex>
    uniform mat4 transform;
    varying vec3 world,local,normalW;
    varying vec2 atlas;
    void main(){
      #include <skinbase_vertex>
      mat4 skin=(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w)*bindMatrix;
      world=(transform*skin*vec4(position,1.)).xyz;
      normalW=mat3(transform*skin)*normal;
      local=position;
      atlas=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader: `
    ${brush}
    ${contact}
    uniform float strength;
    uniform sampler2D portrait;
    varying vec3 world,local,normalW;
    varying vec2 atlas;
    void main(){
      float gap=separation();
      if(gap<-.01)discard;
      vec2 uv=vec2(local.x+local.z*.51,local.y-time*.21);
      vec2 noise=ink(uv*vec2(1.7,.86),time*.64);
      vec3 eye=normalize(cameraPosition-world+vec3(.00001));
      float rim=1.-abs(dot(normalize(normalW+vec3(.00001)),eye));
      float cut=strength-.43*noise.x-.18*noise.y;
      vec3 c=vec3(.009,.001,.014);
      #ifdef SORCERESS
        float foot=smoothstep(.0,4.8,world.y);
        cut-=.34*(1.-foot);
        vec3 tex=texture2D(portrait,atlas).rgb;
        float l=dot(tex,vec3(.28,.59,.13));
        float face=smoothstep(1.39,1.52,local.y)*(1.-smoothstep(1.65,1.72,local.y));
        vec3 silver=mix(vec3(.12,.027,.13),vec3(1.09,.78,.85),smoothstep(.18,.84,l));
        c+=silver*l*mix(.53,1.06,face);
        c+=vec3(.64,.019,.077)*max(0.,tex.r-tex.g);
        c+=vec3(1.25,.062,.17)*smoothstep(.5,.98,rim)*(.2+noise.x);
        c+=vec3(1.7,1.29,.98)*smoothstep(.89,.974,rim);
        c+=vec3(.49,.006,.046)*filament(noise.x+.13*noise.y-.72,.009)*(1.-face)*(1.-l);
      #else
        c+=vec3(.98,.01,.09)*(rim*rim+.23*noise.y);
        c+=vec3(2.,1.57,1.24)*smoothstep(.73,.91,rim);
      #endif
      if(cut<0.)discard;
      c+=vec3(2.5,.17,.06)*exp(-cut*24.);
      float alpha=smoothstep(0.,.068,cut)*smoothstep(-.01,.26,gap)*sightline(world);
      if(alpha<.04)discard;
      gl_FragColor=vec4(c,alpha);
    }`,
  })
  const mesh = new T.SkinnedMesh(source.geometry, mat)
  mesh.skeleton = source.skeleton
  mesh.bindMatrix.copy(source.bindMatrix)
  mesh.name = witch ? 'The Mourner' : 'The Second Shadow'
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  group.add(mesh)
  return { transform, strength, mesh }
}

// One instanced, folded cross-section sweeps from a broad root to a hooked
// tip. Bend the spine independently of the advancing combustion front.
const flameVertex = `
attribute vec4 flame;
uniform float time;
varying vec3 world;
varying vec2 q;
varying vec4 data;
void main(){
  float t=uv.x, f=flame.x;
  float phase=f+time*(5.7+1.4*cos(f))-t*8.5;
  vec3 p=position;
  float curl=sin(phase)+.36*sin(phase*1.9+f)+.52*sin(phase*.54);
  float rush=smoothstep(.04,.96,t);
  // Ground fire has a rounder root than the folded petals. Lean the
  // spine instead of rotating the base through the floor.
  if(flame.w<-.5){
    p.z+=.35*sin(uv.y*6.28318531)*(1.-t)*(.65+.4*sin(3.14159*t));
    p.x+=.36*t*sin(f);
  }
  p.x+=.32*rush*curl+.14*t*sin(4.*t+f);
  p.x*=1.+.24*rush*cos(phase);
  p.z+=.26*rush*cos(phase*.73+f);
  p.z+=flame.y*t*t*(1.49-.61*t)+.1*t*sin(phase*.89);
  p.y*=1.+t*.12*cos(phase*.84);
  world=(instanceMatrix*vec4(p,1.)).xyz;
  data=flame;
  q=vec2(cos(uv.y*6.28318531),t);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const flameInk = `
${brush}
${contact}
uniform sampler2D sceneColor;
varying vec3 world;
varying vec2 q;
varying vec4 data;
void main(){
  float gap=separation();
  if(gap<-.01)discard;
  float seed=data.x;
  vec2 path=vec2(.31*q.x+seed,.56*q.y-.54*time);
  vec2 n=ink(path+.043*sin(vec2(15.,6.)*q.y+seed),.94*time+seed);
  float f=.76*n.x+.24*n.y;
  float b=abs(q.x);
  float torn=smoothstep(.08,.95,q.y);
  float fork=sin(12.1*q.x+seed+3.*n.x+4.*q.y);
  float d=.9-b*.86-.39*q.y+(.95+.84*torn)*(f-.51)-.16*torn;
  d+=.175*fork*torn+.098*sin(19.*q.y-10.*time+seed)*torn;
  d=min(d,.91-q.y+.64*(f-.5));
  if(d<-.068)discard;
  float a=data.z*smoothstep(-.068,-.01,d)*smoothstep(-.01,.072,gap)*sightline(world);
  if(data.w<-.5){
    // Let a strand burn away along its length as it runs out of fuel.
    a*=smoothstep(.02,.28,data.z+.33*(f-.5)+.18*q.y);
    // Fade the nearer tongues on the sightline before they hide the hero.
    vec3 axis=player-cameraPosition;
    vec3 ray=world-cameraPosition;
    float t=dot(ray,axis)/max(.0001,dot(axis,axis));
    float offset=length((ray-axis*t)*vec3(1.,.53,1.));
    a*=mix(smoothstep(.44,1.15,offset),1.,smoothstep(.99,1.025,t));
    // Everything outside the two burnt lilies. Clip the *entire* height
    // of the flames, including lobes that lean across a shelter.
    vec2 x=world.xz+origin;
    float e=max(distMark(x,shelters[0],bounds[0]),distMark(x,shelters[1],bounds[1]));
    a*=1.-smoothstep(-.31,.0,e);
    a*=1.-smoothstep(13.45,13.77,length(x));
  }else if(data.w>.5){
    vec2 x=world.xz+origin;
    int i=int(data.w+.5)-1;
    a*=smoothstep(.0,.16,distMark(x,shelters[i],bounds[i]));
  }
  if(a<.025)discard;
  float trim=filament(d-.024,.015)*smoothstep(.27,.57,n.y);
  float accent=data.w<-.5?.47+.43*cos(seed):1.;
  float red=exp(-8.9*max(.0,d));
  float coal=smoothstep(.48,.76,f);
  float root=1.-smoothstep(.01,.32,q.y);
  vec3 c=vec3(.002,.0002,.006)+vec3(.023,.001,.018)*coal;
  c+=vec3(1.08,.004,.063)*(red+.61*root*coal);
  c+=vec3(.69,.032,.06)*filament(d-.12-.13*n.y,.005);
  c+=vec3(2.64,1.91,1.65)*(trim+.17*filament(d-.083,.005))*accent;
  c+=vec3(.93,.12,.16)*(1.-smoothstep(.014,.14,gap));
  // Thin heat refraction outside the white edge. Never displace the player.
  if(d<0.){
    vec2 delta=(n-.5)*.019*(1.-quiet);
    vec3 heat=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+delta,vec2(.001),vec2(.999))).rgb;
    c=mix(c,heat,.69*smoothstep(.0,.062,-d));
  }
  gl_FragColor=vec4(c,a);
}`
function fire(group, uniforms, small) {
  const capacity = small ? 128 : 184
  const geo = surface(small ? 14 : 22, small ? 8 : 12, (t, v) => {
    const a = v * TAU,
      w = (1 - t) * (0.59 + 0.37 * sin(t * PI) + 0.24 * sin(2 * t * PI))
    return [w * cos(a), t, w * (0.34 * sin(a) + 0.42 * cos(a) ** 2)]
  })
  const plume = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  geo.setAttribute('flame', plume)
  const mesh = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: flameVertex,
      fragmentShader: flameInk,
    }),
    capacity,
  )
  mesh.name = 'RiftFX.Veyra.Pyre'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  group.add(mesh)
  const tr = new T.Object3D()
  // Negative for the sea, zero for free flames, positive for a 1-based lily index.
  function add(x, y, z, angle, w, h, bend, strength, i, type = 0, tilt = 0) {
    if (strength <= 0.003 || h < 0.006 || mesh.count >= capacity) return
    tr.position.set(x, y, z)
    tr.rotation.set(0, angle, tilt, 'YXZ')
    // Limit both lateral axes through ignition and extinction too. The
    // tip's shader displacement is scaled by these same axes.
    const spread = min(w, h * (type < 0 ? 0.52 : 0.68))
    tr.scale.set(spread, h, spread)
    tr.updateMatrix()
    plume.setXYZW(mesh.count, 117.3 * seed(i), bend, strength, type)
    mesh.setMatrixAt(mesh.count++, tr.matrix)
  }
  function flush() {
    mesh.visible = mesh.count > 0
    plume.needsUpdate = mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, add, flush }
}

// A broken looking glass opens like the pages of a funeral triptych.
// Warped silver facets reflect a cold sky behind the witch, leaving her
// silhouette readable even with bloom turned off.
function glass(group, uniforms) {
  const geometry = surface(20, 12, (u, v) => {
    const s = v * 2 - 1,
      w = 0.06 + 0.94 * sin(PI * u) ** 0.56
    return [s * w, u, 0.84 * (u - 0.48) ** 2 - 0.21 * s * s]
  })
  const silver = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader: `
    varying vec2 q;
    varying vec3 world;
    void main(){
      q=uv;
      world=(instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
      fragmentShader: `
    ${brush}
    ${contact}
    varying vec2 q;
    varying vec3 world;
    uniform float veil,blaze;
    void main(){
      float gap=separation();
      if(gap<0.)discard;
      float v=abs(q.y*2.-1.);
      vec2 n=ink(world.xy*vec2(.053,.032)-vec2(0.,time*.06),time*.31);
      float h=clamp(.33+n.x*.59+.17*n.y-.34*v,0.,1.);
      float lit=smoothstep(.06,.68,q.x);
      vec3 c=mix(vec3(.032,.003,.057),vec3(.36,.019,.087),h*lit);
      c+=vec3(.89,.79,1.06)*smoothstep(.41,.92,h)*lit;
      c+=vec3(1.1,.77,.52)*(filament(v-.955,.007)+.62*filament(v-.88,.003));
      c+=vec3(.86,.29,.19)*filament(v-.74+.26*sin(7.*q.x),.002);
      float tip=abs(q.x-.836)*13.+v*2.87;
      c+=vec3(1.4,.94,.67)*(filament(tip-1.,.042)+.48*filament(tip-.64,.04));
      c+=vec3(1.51,.44,.45)*blaze*lit*(.16+h);
      gl_FragColor=vec4(c,veil*smoothstep(0.,.31,gap)*smoothstep(.02,.22,q.x));
    }`,
    }),
    11,
  )
  silver.name = 'Mourning glass'
  silver.frustumCulled = false
  silver.renderOrder = 2
  group.add(silver)
  const o = new T.Object3D()
  return function unfold(yaw, x, z, k, burn) {
    for (let i = -5; i <= 5; i++) {
      const p = abs(i),
        side = i * 0.78,
        theta = -i * (0.19 + 0.021 * burn)
      o.position.set(x + cos(yaw) * side, -2.8 + (k - 1) * 7, z - sin(yaw) * side)
      o.rotation.set(-0.045 - 0.008 * p, yaw - i * 0.063, theta, 'YXZ')
      o.scale.set((p % 2 ? 1.51 : 2.24) * k, (19.9 - 1.04 * p - (p % 2) * 2.31) * (1 + 0.096 * burn), 3.6)
      o.updateMatrix()
      silver.setMatrixAt(i + 5, o.matrix)
    }
    silver.instanceMatrix.needsUpdate = true
  }
}

export function funeral(effects, draw, boss, heroModel, pipe, small, chips) {
  const group = new T.Group()
  group.name = 'Funeral for Two'
  effects.add(group)
  const uniforms = { ...draw.uniforms, veil: { value: 0 }, blaze: { value: 0 } }
  const twin = apparition(group, boss.root, uniforms, true)
  const shadow = apparition(group, heroModel, uniforms, false)
  const flames = fire(group, uniforms, small)
  const unfold = glass(group, uniforms)
  const inv = new T.Matrix4(),
    v = new T.Vector3(),
    hand = new T.Vector3(),
    far = new T.Vector3()
  const hands = [boss.bones.RightHand, boss.bones.LeftHand]
  const { add } = flames
  let currentCast, yaw
  function update(f, camera, quiet) {
    const a = f.cast
    flames.mesh.count = 0
    group.visible = a?.id === 'dirge'
    if (!group.visible) {
      currentCast = null
      flames.mesh.visible = false
      return
    }
    const t = a.t,
      d = t - a.beats[0],
      e = t - a.beats[1]
    const k = fade(t, 0.15, 1.5, a.length - 1.81, a.length - 0.43)
    const surge = fade(e, -0.012, 0.109, 0.42, 1.86)
    const hold = fade(e, -0.145, -0.077, -0.01, 0.06)
    const flash = max(fade(d, -0.01, 0.02, 0.033, 0.25), fade(e, -0.01, 0.015, 0.056, 0.34))
    // Place the mirror once in the court. Orbiting the camera must not drag
    // the giant (or change the direction in which the fire travels).
    if (currentCast !== a) {
      currentCast = a
      yaw = atan2(camera.position.x, camera.position.z)
    }
    const s = sin(yaw),
      c = cos(yaw)
    const near = 12.15 - 0.44 * surge
    uniforms.veil.value = k
    uniforms.blaze.value = (0.73 * flash + 0.64 * surge) * (quiet ? 0.32 : 1)
    unfold(yaw, -s * 15.6, -c * 15.6, k, surge)
    const size = 8.44 + 0.22 * k
    twin.strength.value = k
    twin.mesh.visible = k > 0.006
    twin.transform
      .makeRotationY(yaw - 0.083 * sin(1.3 * t))
      .scale(v.setScalar(size))
      .setPosition(
        -s * near,
        -4.19 - 4.2 * (1 - k) + 0.19 * sin(2 * t) + 0.65 * fade(e, -2.26, -0.29, -0.27, 0.19),
        -c * near,
      )
      .multiply(inv.copy(boss.root.matrixWorld).invert())
    const other = a.marks[0][1]
    const rise = fade(t, 0.36, 1.34, 3.02, 3.51)
    shadow.strength.value = rise
    shadow.mesh.visible = rise > 0.01
    shadow.transform
      .makeRotationY(PI)
      .scale(v.setScalar(1.72))
      .setPosition(
        other.x - f.ox + 1.72 * (f.x - f.ox),
        -1.6 * (1 - rise),
        other.z - f.oz + 1.72 * (f.z - f.oz),
      )
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1
      hands[i].getWorldPosition(hand)
      far.copy(hand).applyMatrix4(twin.transform)
      const reach = fade(t, 0.02, 0.74, a.beats[1] + 0.1, a.beats[1] + 0.81)
      const fuel =
        reach *
        (0.62 + 0.58 * fade(t, 2.14, 2.96, 3.06, 3.61) + 1.16 * fade(e, -2.08, -0.38, -0.17, 0.22)) *
        (1 - 0.69 * hold)
      add(hand.x, hand.y - 0.028, hand.z, yaw, 0.25 * fuel, 0.77 * fuel, side * 0.52, reach, 41 + i)
      for (let j = -2; j <= 2; j++) {
        const r = 0.41 * j
        add(
          far.x + c * r,
          far.y - 0.14,
          far.z - s * r,
          yaw,
          0.99 * fuel,
          (2.87 - 0.64 * abs(j)) * fuel,
          0.71 * sin(j),
          k * reach,
          19 + j + 7 * i,
          0,
          0.29 * j,
        )
      }
      // Rising veils frame both arms. The middle remains open around her face.
      const wing = fade(t, 0.31, 1.68, a.length - 1.75, a.length - 0.6) * (1 - 0.41 * hold)
      for (let j = 0; j < 10; j++) {
        const x = side * (2.7 + j * 1.19),
          z = 11.7 - 0.41 * j
        const h = wing * (1.6 + 4.4 * seed(j + 4) + 0.34 * j + surge * (1.3 + 0.87 * j + 3 * seed(j + 6)))
        add(
          c * x - s * z,
          0.06,
          -s * x - c * z,
          yaw,
          2.58,
          h,
          1.2,
          wing,
          37 + j + 11 * i,
          0,
          -side * (0.046 + 0.048 * j),
        )
        const tip = h * (0.72 + 0.23 * sin(j * 9 + t * 4))
        const rx = c * x - s * z,
          rz = -s * x - c * z,
          bend = side * (0.22 + 0.22 * tip)
        draw.stroke(
          2,
          0xcd0f36,
          1.03,
          wing,
          0.24 + 0.39 * seed(j),
          j + i,
          rx,
          0.08,
          rz,
          rx + c * bend,
          tip * 0.44,
          rz - s * bend,
          rx - c * bend * 0.51,
          tip,
          rz + s * bend * 0.51,
          rx + c * bend * 1.82,
          tip * 1.41,
          rz - s * bend * 1.82,
        )
      }
    }
    // All five flowers erupt on the same damage beat. The outer three
    // burn out first, leaving the two silver refuges easy to recognise.
    for (let i = 0; i < a.marks[0].length; i++) {
      const p = a.marks[0][i],
        x = p.x - f.ox,
        z = p.z - f.oz
      const primary = i < 2
      const cool = ashTime - (primary ? 0.02 : 0.19 + 0.09 * seed(i))
      const emerge = smooth(-0.018, 0.145, d) * (1 - smooth(cool - 0.8, cool, t))
      const heat = fade(t, shadowLock - 0.32, shadowLock + 0.23, 3.03, primary ? 3.72 : 3.51)
      // Let the high crest settle into a breathing flame. The shader keeps
      // its normal scroll speed, independent of the extended lifetime.
      const sustain = smooth(0.3, 0.71, d)
      const crown = emerge * (1 - sustain * (0.17 + 0.09 * sin(7 * d + i * 2.4)))
      const height =
        (0.53 + smooth(shadowLock, 2.95, t) * 0.8) *
        heat *
        (1 - 0.83 * fade(d, -0.14, -0.067, -0.01, 0.04))
      for (let j = 0; j < 6; j++) {
        const y = p.yaw + (j * TAU) / 6,
          dx = sin(y),
          dz = cos(y)
        const r = 2.34 - 1.29 * emerge
        add(
          x + r * dx,
          0.028,
          z + r * dz,
          y,
          0.53 * heat + 1.02 * emerge,
          height + crown * ((primary ? 3.72 : 2.22) + 0.8 * seed(j + 6 * i)),
          1.18,
          max(heat, emerge),
          j + i * 6,
          i + 1,
        )
        if (!primary && j % 2) continue
        const u = y + PI / 6
        add(
          x + 0.33 * sin(u),
          0.042,
          z + 0.33 * cos(u),
          u,
          1.28,
          crown * ((primary ? 4.58 : 2.51) + 2.29 * seed(j + 1)),
          0.83,
          emerge,
          j + 48 + i * 6,
          i + 1,
        )
        const petal = fade(d, 0, 0.104, 0.21, 0.78)
        if (primary && petal > 0) {
          draw.stroke(
            0,
            0xffbea2,
            1.52,
            petal,
            0.054,
            j,
            x,
            0.056,
            z,
            x + dx * 3.2,
            0.12,
            z + dz * 3.2,
            x + dx * 2.78,
            2.8 * petal,
            z + dz * 2.78,
            x + dx * 1.27,
            5.17 * petal,
            z + dz * 1.27,
          )
        }
      }
      add(x, 0.045, z, yaw, 1.97, (primary ? 7.66 : 5.42) * crown, 0.38, emerge, 400 + i, i + 1)
      chips(p.x, 0.14, p.z, d, 2.48, primary ? 5.13 : 3.41, primary ? (small ? 12 : 25) : 8, 0xffd5c4)
    }
    // Stagger the front from the mirror towards the player. Keep even the
    // nearest tongues upright. sightline() clears only rays crossing Liora.
    const count = small ? 76 : 119
    if (e > -0.03 && t < a.length)
      for (let j = 0; j < count; j++) {
        const u = j * 2.399963,
          r = 13.58 * Math.sqrt((j + 0.35) / count)
        const x = r * sin(u),
          z = r * cos(u),
          depth = (x * s + z * c) / 13.6
        const age = e - 0.045 * (1 + depth) - 0.059 * seed(j + 81)
        const alive = fade(age, -0.022, 0.094, 1.36 + seed(j) * 0.32, 2.35 + 0.49 * seed(j + 29))
        const side = smooth(1.2, 9.6, abs(x * c - z * s))
        const peak = (2.06 + 3.69 * seed(j)) * (0.79 + 0.53 * side) * (1 - 0.36 * depth)
        const billow = 1 - smooth(0.29, 0.83, age) * (0.2 + 0.12 * sin(5.7 * age + u))
        const h = peak * Math.sqrt(alive) * billow
        add(
          x,
          0.017 + 0.92 * smooth(1.71, 2.8, age),
          z,
          yaw + 0.52 * sin(j * 8),
          (small ? 2.78 : 2.41) * alive,
          h,
          0.64 * sin(j * 3.7),
          alive,
          223 + j,
          -1,
        )
        if (j % 3 === 0 && alive > 0.18 && age < 1.4) {
          const lift = age * 7.14,
            sx = x + c * 0.88 * sin(lift + u) + f.ox,
            sz = z - s * 0.88 * sin(lift + u) + f.oz
          draw.shard(
            sx,
            lift,
            sz,
            0.31,
            yaw,
            0.48 * sin(u + age * 3.7),
            0.049,
            0.31 * alive * (1 - smooth(0.8, 1.4, age)),
            0.042,
            j % 2 ? 0xffbc92 : 0xff3153,
            alive,
            1.7,
            j,
          )
        }
      }
    if (abs(d) < 0.32)
      pipe.focusImpact(a.marks[0][0].x - f.ox, 0.76, a.marks[0][0].z - f.oz, d, 0.71, false)
    if (abs(e) < 0.32) pipe.focusImpact(0, 2.1, 0, e, 1.19, false)
    chips(0, 1.7, 0, e, 12.6, 6.5, small ? 42 : 86, 0xff997c)
    flames.flush()
  }
  update.dispose = () => {
    effects.remove(group)
    for (const m of group.children) {
      m.material.dispose()
      if (m.isInstancedMesh) {
        m.geometry.dispose()
        m.dispose()
      }
    }
  }
  return update
}
