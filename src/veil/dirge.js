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

// The plume is a stack of closed, deformable cross sections. An eddy
// travels from the foot to the tip, squeezing and bending each section
// in turn. The same rising coordinate drives the burn on the surface.
const flameVertex = `
attribute vec4 flame;
uniform float burnTime,quiet;
varying vec3 world;
varying vec4 data,flow;
void main(){
  float h=position.y, seed=flame.x;
  vec2 rim=position.xz;
  float speed=(1.24+.34*sin(seed*.57))*(1.-.21*quiet);
  float stream=h*(1.24-.22*h)-burnTime*speed;
  float wave=7.7*stream+seed;
  float swell=sin(wave);
  float roll=sin(13.6*stream+seed*1.61+.47*swell);
  float whip=cos(6.4*stream+seed*1.73);
  float lift=smoothstep(.0,.89,h);
  float reach=1.-.26*quiet;
  float taper=pow(max(.0001,1.-h),.8);
  float waist=.50+.091*swell+.092*roll+.094*whip*rim.x;
  float skirt=1.-smoothstep(.0,.21,h);
  waist+=.11*sin(3.*rim.x+2.*rim.y+wave)+(flame.w<-.5?.46:.19)*skirt;
  float neck=cos(13.1*stream+seed+.74*rim.x+.52*whip);
  waist*=1.-.37*lift*smoothstep(.16,1.,neck);
  vec2 section=rim*vec2(1.,.72)*taper*waist;
  section.x+=section.y*(.33*whip+.23*rim.y);
  // Keep the root planted. Gusts cross the field, smaller eddies climb
  // each column at different speeds and peel off the high end.
  vec2 foot=instanceMatrix[3].xz;
  float gust=sin(dot(foot,vec2(.47,.32))+3.4*burnTime-4.7*h);
  vec2 spine=vec2(.27*swell+.052*roll+.32*gust,.19*whip+.057*roll);
  section+=reach*spine*(.23*h+.59*lift);
  section+=vec2(.25*sin(seed*1.8),flame.y)*h*(.55+.45*h);
  float y=h*(1.+.047*lift*whip+.092*rim.y*taper);
  y+=h*lift*reach*(.067*roll+.086*rim.x*whip);
  world=(instanceMatrix*vec4(section.x,y,section.y,1.)).xyz;
  // Side-facing contours use the full cross section, including its seam.
  vec2 facing=normalize(cameraPosition.xz-foot+vec2(.00001));
  vec2 normal=normalize((mat3(instanceMatrix)*vec3(rim.x,0.,rim.y)).xz+vec2(.00001));
  flow=vec4(rim.x+.36*rim.y,h,stream,dot(normal,facing));
  data=flame;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const flameInk = `
${brush}
${contact}
uniform sampler2D sceneColor;
uniform float burnTime;
varying vec3 world;
varying vec4 data,flow;
void main(){
  float gap=separation();
  if(gap<-.01)discard;
  float seed=data.x,h=flow.y,stream=flow.z;
  float torn=smoothstep(.07,.94,h);
  float edge=1.-flow.w*flow.w;
  vec2 path=vec2(.29*flow.x+seed,.38*stream);
  path.x+=.057*sin(7.7*stream+seed)+.023*sin(13.6*stream+seed*1.61+flow.x);
  vec2 n=ink(path,.53*burnTime+seed);
  float billow=texture2D(grain,vec2(path.x*1.72+.08*n.x,.65*stream-.09*burnTime)).r;
  float f=.63*n.x+.37*billow;
  float pinch=cos(13.1*stream+seed+.78*flow.x+.55*cos(6.4*stream+1.73*seed)+2.7*(f-.5));
  // Erode through the neck, then let short-lived pieces lift clear of
  // the main crest. Heat dies at the bottom first.
  float heat=.58-.34*edge*edge-.48*h-.085*torn+(f-.5)*(1.38+2.*torn);
  heat-=.53*smoothstep(.26,.85,h)*smoothstep(.11,.99,pinch);
  float peel=sin(9.6*stream+seed+5.8*flow.x+4.2*billow);
  heat-=.25*smoothstep(.42,.99,peel)*smoothstep(.12,.65,h);
  heat+=.073*sin(stream*17.+seed+2.5*flow.x+9.*billow)*torn;
  float d=min(heat,.99-h+.68*(billow-.5));
  d-=.78*(1.-data.z)*(1.-.83*h);
  if(d<-.056)discard;
  float a=data.z*smoothstep(-.056,-.01,d)*smoothstep(-.01,.072,gap)*sightline(world);
  if(abs(data.w)>.5)a*=smoothstep(.0,.23,world.y);
  if(data.w<-.5){
    // Fade the nearer tongues on the sightline before they hide the hero.
    vec3 axis=player-cameraPosition;
    vec3 ray=world-cameraPosition;
    float t=dot(ray,axis)/max(.0001,dot(axis,axis));
    float offset=length((ray-axis*t)*vec3(1.,.53,1.));
    a*=mix(smoothstep(.44,1.15,offset),1.,smoothstep(.99,1.025,t));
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
  // Charcoal-carmine core framed by a razor-crisp luminous white-pink rim and fine inner filaments.
  float lip=exp(-14.5*abs(d-.02));
  float fold=heat-.24-.4*(billow-.48);
  float vein=exp(-26.*abs(fold))*smoothstep(.32,.58,n.x);
  float base=1.-smoothstep(.01,.32,h);
  float trim=filament(d-.022,.011)*(.42+.58*smoothstep(.24,.58,n.y));
  float innerTrim=filament(d-.084,.005)*smoothstep(.3,.64,n.y);
  float accent=.74+.24*sin(seed);
  vec3 c=vec3(.003,.0002,.009)+vec3(.024,.001,.018)*smoothstep(.48,.76,f);
  c+=vec3(.78,.004,.068)*(.6*vein+base*.58*smoothstep(.47,.76,f));
  c+=vec3(1.48,.018,.13)*(lip+.19*filament(fold,.009)+.22*exp(-11.*abs(d-.099)));
  c+=vec3(1.85,.34,.74)*(.24*lip*lip+.16*vein)*accent;
  c+=vec3(2.85,1.98,2.14)*accent*(trim+.24*innerTrim+.14*lip*lip+.09*vein);
  c+=vec3(1.02,.14,.26)*(1.-smoothstep(.014,.14,gap));
  if(d<0.){
    vec2 delta=(n-.5)*.019*(1.-quiet);
    vec3 haze=texture2D(sceneColor,clamp(gl_FragCoord.xy/size+delta,vec2(.001),vec2(.999))).rgb;
    c=mix(c,haze,.69*smoothstep(.0,.053,-d));
  }
  gl_FragColor=vec4(c,a);
}`
function fire(group, uniforms, small) {
  const capacity = small ? 128 : 184
  const geo = surface(small ? 14 : 22, small ? 8 : 12, (t, v) => {
    const a = v * TAU
    return [cos(a), t, sin(a)]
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
    const spread = min(w, h * (type === 0 ? 0.62 : 0.47))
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
  const uniforms = { ...draw.uniforms, burnTime: { value: 0 }, veil: { value: 0 }, blaze: { value: 0 } }
  const twin = apparition(group, boss.root, uniforms, true)
  const shadow = apparition(group, heroModel, uniforms, false)
  const flames = fire(group, uniforms, small)
  const unfold = glass(group, uniforms)
  const inv = new T.Matrix4(),
    v = new T.Vector3(),
    hand = new T.Vector3(),
    forearm = new T.Vector3(),
    palmDir = new T.Vector3(),
    far = new T.Vector3(),
    farFore = new T.Vector3(),
    farPt = new T.Vector3()
  const hands = [
    [boss.bones.RightHand, boss.bones.RightForeArm],
    [boss.bones.LeftHand, boss.bones.LeftForeArm],
  ]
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
    uniforms.burnTime.value = t
    uniforms.veil.value = k
    uniforms.blaze.value = (0.73 * flash + 0.64 * surge) * (quiet ? 0.32 : 1)
    unfold(yaw, -s * 15.6, -c * 15.6, k, surge)
    const size = 8.44 + 0.22 * k
    twin.strength.value = k
    twin.mesh.visible = k > 0.006
    boss.root.updateMatrixWorld(true)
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
      hands[i][0].getWorldPosition(hand)
      if (hands[i][1]) {
        hands[i][1].getWorldPosition(forearm)
        palmDir.subVectors(hand, forearm)
        if (palmDir.lengthSq() > 1e-6) hand.addScaledVector(palmDir.normalize(), 0.075)
      } else {
        forearm.copy(hand)
      }
      far.copy(hand).applyMatrix4(twin.transform)
      farFore.copy(forearm).applyMatrix4(twin.transform)
      const reach = fade(t, 0.02, 0.74, a.beats[1] + 0.1, a.beats[1] + 0.81)
      const fuel =
        reach *
        (0.62 + 0.58 * fade(t, 2.14, 2.96, 3.06, 3.61) + 1.16 * fade(e, -2.08, -0.38, -0.17, 0.22)) *
        (1 - 0.69 * hold)
      add(hand.x, hand.y - 0.03, hand.z, yaw, 0.24 * fuel, 0.72 * fuel, side * 0.16, reach, 41 + i)
      // Wrap only the white hand/wrist snugly without ballooning into a huge fireball.
      for (let j = -1; j <= 1; j++) {
        const r = 0.14 * j
        add(
          far.x + c * r,
          far.y - 0.24,
          far.z - s * r,
          yaw + 0.2 * j,
          0.74 * fuel,
          (1.85 - 0.28 * abs(j)) * fuel,
          0.16 * sin(j),
          k * reach,
          19 + j + 7 * i,
          0,
          0.1 * j,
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
          0.56 + 0.25 * sin(j),
          wing,
          37 + j + 11 * i,
          0,
          -side * (0.046 + 0.035 * j),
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
    // Keep each warning's footprint. Strike through it in a ragged column
    // with fixed vents. Stagger the outer jets behind the first hot core.
    const heat =
      fade(t, shadowLock - 0.32, shadowLock + 0.23, 3.03, 3.27) *
      (0.45 + 0.68 * smooth(shadowLock, 2.95, t)) *
      (1 - 0.87 * fade(d, -0.14, -0.067, -0.01, 0.04))
    for (let i = 0; i < a.marks[0].length; i++) {
      const p = a.marks[0][i],
        x = p.x - f.ox,
        z = p.z - f.oz
      const primary = i < 2
      const cool = ashTime - (primary ? 0.02 : 0.19 + 0.09 * seed(i))
      if (t >= cool || (d < -0.016 && !heat)) continue
      const count = small ? 10 : 14
      for (let j = 0; j < count; j++) {
        const id = 500 + i * 17 + j
        const offset = j / count
        const start = d - offset * (0.037 + 0.084 * seed(id + 37))
        const end = cool - offset * (0.14 + 0.34 * seed(id + 19))
        if (t >= end || (j >= 3 && start < -0.016)) continue
        const variation = seed(id)
        const r = 2.43 * Math.sqrt(offset) * (0.72 + 0.36 * variation)
        const theta = 2.4 * j + 5.4 * seed(i + 14) + 0.83 * seed(id + 13)
        const lift = smooth(-0.016, 0.088 + 0.066 * variation, start)
        const fadeOut = smooth(end - 0.52, end, t)
        const jet = lift * (1 - fadeOut)
        const spark = j < 3 ? heat * (1 - jet) : 0
        const flicker = 0.88 + 0.074 * sin(d * (7 + 4 * variation) + id) + 0.039 * sin(d * 15 + 3.37 * id)
        const burn = 1 - smooth(0.1, 0.46, start) * (1 - flicker)
        const height =
          (primary ? 8.95 : 6.84) * (1 - 0.46 * offset) * (j ? 0.64 + 0.38 * seed(id + 17) : 1)
        add(
          x + r * sin(theta),
          0.024 + 1.13 * fadeOut,
          z + r * cos(theta),
          yaw + 1.54 * (seed(id + 32) - 0.5),
          0.53 * spark + (2.29 - 1.08 * offset) * Math.sqrt(jet),
          spark + height * lift * (1 - 0.51 * fadeOut) * burn,
          0.61 * sin(id * 2.47),
          min(1, spark + jet),
          id,
          i + 1,
        )
      }
      chips(p.x, 0.14, p.z, d, 2.48, primary ? 5.13 : 3.41, primary ? (small ? 12 : 25) : 8, 0xffd5c4)
    }
    // Stagger the front from the mirror towards the player. Keep even the
    // nearest tongues upright. sightline() clears only rays crossing Liora.
    const count = small ? 76 : 119
    if (e > -0.03 && t < a.length)
      for (let j = 0; j < count; j++) {
        const u = j * 2.399963 + 0.069 * (seed(j + 7) - 0.5),
          r = 13.58 * Math.sqrt((j + 0.35) / count)
        const x = r * sin(u),
          z = r * cos(u),
          depth = (x * s + z * c) / 13.6
        const age = e - 0.045 * (1 + depth) - 0.059 * seed(j + 81)
        const fadeOut = smooth(1.36 + seed(j) * 0.32, 2.35 + 0.49 * seed(j + 29), age)
        const liftOff = smooth(-0.022, 0.094, age)
        const alive = liftOff * (1 - fadeOut)
        if (alive <= 0.003) continue
        const side = smooth(1.2, 9.6, abs(x * c - z * s))
        const peak = (2.78 + 3.17 * seed(j)) * (0.79 + 0.53 * side) * (1 - 0.36 * depth)
        const gust = 0.102 * sin(4.1 * age - 0.61 * x - 0.35 * z)
        const flutter = 0.063 * sin(age * (7.3 + 3 * seed(j + 6)) + u)
        const billow = 1 - smooth(0.19, 0.64, age) * (0.065 + gust + flutter)
        const h = peak * Math.sqrt(liftOff) * (1 - 0.43 * fadeOut) * billow
        add(
          x,
          0.017 + 1.52 * fadeOut * fadeOut,
          z,
          yaw + 0.52 * sin(j * 8),
          (small ? 2.78 : 2.41) * Math.sqrt(alive),
          h,
          0.38 * sin(j * 3.7),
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
