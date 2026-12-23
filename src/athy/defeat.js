import cuts from './locks.bin?url&inline'
import { curls, hairVertex, silkLight } from './curls'
import * as T from 'three'
import { clamp, smooth as s, lerp } from '../combat'
import { cut, landing, bounce, hipDrop, shoulderDrop } from './lastPage'
import { blood } from './blood'

const { sin, cos, max, min, exp, PI } = Math
// Bind space in the supplied illustration. A horizontal section at .580 is
// above the lace, below the earrings and clear of the shoulder and chin.
const plane = 0.58
const center = new T.Vector3(0, 0.73, 0.07)
const throat = new T.Vector3(0, plane, 0.07)

// The high detail mesh is welded at the shoulders and the bow on the back.
// work/athy/hair.py classifies faces across those contacts. Each run stores
// the number of triangles before switching between dress and hair.
function split(mesh, age, root, scale, path, arm) {
  const source = mesh.geometry
  const top = new T.BufferGeometry()
  for (const key of ['position', 'normal', 'uv']) top.setAttribute(key, source.attributes[key])
  const bytes = Uint8Array.from(atob(cuts.split(',')[1]), (ch) => ch.charCodeAt(0))
  const changes = new Uint32Array(bytes.buffer)
  const indices = source.index.array
  const size = changes.reduce((n, length, i) => n + (i % 2 ? length * 3 : 0), 0)
  const upper = new Uint32Array(size)
  const lower = new Uint32Array(indices.length - size)
  let index = 0,
    h = 0,
    b = 0
  for (let i = 0; i <= changes.length; i++) {
    const end = i < changes.length ? index + changes[i] * 3 : indices.length
    if (i % 2) {
      upper.set(indices.subarray(index, end), h)
      h += end - index
    } else {
      lower.set(indices.subarray(index, end), b)
      b += end - index
    }
    index = end
  }
  top.setIndex(new T.BufferAttribute(upper, 1))
  const head = new T.Group()
  head.name = 'Athanasia • head'
  // Preserve the final skinned pose at the switch. The lower curls have
  // shoulder and spine weights, so a rigid bind pose alone would pop.
  rollHead(head, cut, scale)
  head.scale.setScalar(scale)
  head.updateMatrix()
  const offset = new T.BufferAttribute(new Int16Array(source.attributes.position.count * 3), 3, true)
  const point = new T.Vector3(),
    attached = new T.Vector3()
  const visited = new Uint8Array(offset.count)
  for (const i of upper) {
    if (visited[i]) continue
    visited[i] = 1
    point.fromBufferAttribute(source.attributes.position, i).sub(center).applyMatrix4(head.matrix)
    mesh.getVertexPosition(i, attached).applyMatrix4(mesh.matrixWorld).sub(point)
    offset.setXYZ(i, attached.x, attached.y, attached.z)
  }
  top.setAttribute('releaseOffset', offset)
  const hair = curls(center, scale, rollHead, path, arm, top.attributes.position, upper, offset)
  top.setAttribute('lockBind', hair.bind)
  top.setAttribute('ringlet', hair.tips.group)
  const face = new T.Mesh(
    top,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      defines: { COLS: hair.cols, ROWS: hair.rows, TIPS: hair.tips.offset.value.length },
      uniforms: {
        portrait: { value: mesh.material.map },
        age,
        locks: hair.points,
        sections: hair.framesQ,
        ends: hair.tips.offset,
        sleeve: hair.sleeve,
        actor: { value: root.matrixWorld },
      },
      vertexShader: `
      varying vec2 st; varying vec3 bindPos, N;
      attribute vec3 releaseOffset; uniform float age;
      ${hairVertex}
      void main(){
        st=uv; bindPos=position; N=normalize(mat3(viewMatrix*modelMatrix)*normal+vec3(.00001));
        vec3 p=position;
        vec4 w=modelMatrix*vec4(p,1.);
        w.xyz+=mat3(actor)*releaseOffset*(1.-smoothstep(0.,.18,age));
        float hair=max(1.-smoothstep(.002,.026,p.z),smoothstep(.057,.111,abs(p.x)));
        float influence=(1.-smoothstep(.601,.67,p.y))*max(hair,1.-smoothstep(.546,.57,p.y));
        if(influence>.0) {
          vec3 n;
          w=mix(w,actor*vec4(guide(p,n),1.),influence);
          N=mix(N,mat3(viewMatrix*actor)*n,influence);
        }
        float unit=length(actor[1].xyz), floorY=actor[3].y;
        w.xyz+=unit*napeOffset(p);
        w.y=max(floorY+.002*unit,w.y);
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `
      ${silkLight}
      varying vec2 st; varying vec3 bindPos,N;
      uniform sampler2D portrait; uniform float age;
      void main(){
        vec3 col=texture2D(portrait,st).rgb;
        vec3 n=normalize(N+vec3(.00001));
        float hair=smoothstep(.098,.129,abs(bindPos.x))+(1.-smoothstep(.075,.141,bindPos.z));
        vec3 shade=mix(vec3(.63,.54,.68),vec3(1.01,.97,.96),smoothstep(-.47,.13,n.y-.39*n.x));
        col*=mix(vec3(1.),lightLocks(shade,bindPos,n),min(1.,hair));
        float x=bindPos.x, y=bindPos.y;
        float seam=y-.58-.005*sin(x*211.)-.003*sin(x*469.);
        if(y>.565 && abs(x)<.062 && bindPos.z>.012) col=mix(vec3(.23,.001,.008),col,smoothstep(.012,.021,seam));
        // Flecks follow the underside of the jaw and the lower cheek.
        vec2 uv=(bindPos.xy-vec2(.05,.61))*vec2(1.,1.52);
        float fleck=length(fract(uv*90.)-.5);
        float grain=fract(73.61*sin(dot(floor(uv*90.),vec2(7.9,11.2))));
        float spray=(1.-smoothstep(.018,.085,length(uv)))*smoothstep(.103,.161,bindPos.z);
        col=mix(col,vec3(.29,.001,.012),spray*(1.-smoothstep(.02,.27,fleck))*smoothstep(.54,.9,grain));
        float cold=smoothstep(.12,1.35,age);
        float eye=(1.-smoothstep(.011,.021,abs(abs(x)-.053)))*(1.-smoothstep(.013,.024,abs(y-.70)))*smoothstep(.161,.18,bindPos.z);
        col=mix(col,vec3(dot(col,vec3(.26,.59,.15))),cold*(.13+.56*eye));
        col*=mix(vec3(1.),vec3(.82,.85,.94),cold);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  face.position.copy(center).negate()
  face.frustumCulled = false
  head.add(face)
  return { head, hair, lower: new T.BufferAttribute(lower, 1) }
}

// Keep the lace clear of the knees and fan the train over the floor.
export const drape = `
    if(pageAge>.36){
      // Swing the whole train around the midpoint between the hip
      // sockets. The stocking weights belong to the two legs instead.
      if(position.y<.184){
        bool stocking=any(equal(skinIndex,vec4(16.))) || any(equal(skinIndex,vec4(20.)));
        bool skirt=!stocking && (skinIndex.x==0. || skinIndex.x==26.);
        // The back of the waist shares weights with both long locks.
        // Keep the seam aligned to the moving hip as the torso folds.
        float belt=smoothstep(.025,.088,position.y)*(1.-smoothstep(.12,.184,position.y))
          *(1.-smoothstep(.044,.137,position.z))*(1.-smoothstep(.12,.191,abs(position.x)));
        float fabric=max(.42*belt, skirt ? 1.-smoothstep(-.017,.117,position.y) : 0.);
        float fold=smoothstep(.36,.89,pageAge);
        vec3 cover=(trainFrame*vec4(position,1.)).xyz;
        float front=smoothstep(.15,.27,position.z);
        float flounce=1.-smoothstep(.16,.4,abs(position.x));
        float knee=smoothstep(.08,.26,-position.y)*(1.-smoothstep(.43,.59,-position.y));
        cover+=trainFrame[2].xyz*front*flounce*(.076+.089*knee)*fold;
        transformed=mix(transformed,cover,fabric*fold);
      }
      float sink=max(0.,-.939-transformed.y);
      transformed.xz+=vec2(position.x*.64,-.18)*sink;
      transformed.y+=sink*.99;
      transformed.y=max(-.95,transformed.y);
    }`

export const stain = `
  if(pageAge>=-.19){
    float x=bindPos.x, h=.58-bindPos.y;
    float w=abs(x+.008*sin(34.*h));
    float line=(1.-smoothstep(.001,.004,abs(h)))*smoothstep(-.19,-.055,pageAge)*(1.-smoothstep(.042,.065,w));
    float flow=smoothstep(0.,.17,pageAge);
    float u=x+.008*cos(h*29.)+.004*sin(h*97.+x*61.);
    float bleed=.027*sin(u*132.)+.011*sin(u*341.+h*9.)+.012*sin(u*583.);
    float edge=.106*flow*(1.-smoothstep(.019,.39,h))+.48*bleed;
    float drop=.036+.26*smoothstep(.01,1.51,pageAge)+bleed*2.4;
    float trace=(1.-smoothstep(edge,edge+.009,w))*(1.-smoothstep(drop,drop+.02,h))*flow;
    vec2 uv=vec2(u,h)*82.;
    float grain=fract(59.16*sin(dot(floor(uv),vec2(8.37,14.22))));
    float fleck=1.-smoothstep(.04,.32,length(fract(uv)-.5));
    trace=max(trace,fleck*grain*(1.-smoothstep(.04,.253,h))*flow);
    float rim=1.-smoothstep(.008,.023,h);
    float mask=max(line,max(trace,rim*flow))*(1.-smoothstep(.14,.19,w))*smoothstep(.012,.028,bindPos.z);
    vec3 red=mix(vec3(.113,.0006,.006),vec3(.61,.006,.022),clamp(.41+bleed*9.+rim*.38,0.,1.));
    outgoingLight=mix(outgoingLight,red*(.58+.72*base.r),mask*.96);
  }`

function rollHead(head, t, scale) {
  const flight = clamp((t - cut) / (landing - cut))
  const hop = clamp((t - landing) / (bounce - landing))
  const roll = clamp((t - bounce) / 0.97)
  const coast = roll * (2 - roll)
  const rock = max(0, t - 2.63)
  const swing = sin(PI * flight) * (1 + 0.55 * cos(PI * flight))
  const distance = 0.77 * flight + 0.147 * swing + 0.221 * hop + 0.552 * coast
  const angle = 3.41 * flight + 1.22 * hop + 3.207 * coast + 0.148 * sin(17 * rock) * exp(-6 * rock)
  // The tiara increases the contact radius on the first half-turn.
  const radius = 0.165 + 0.037 * s(-0.4, 0.94, -cos(angle)) + 0.013 * cos(angle * 4)
  const y =
    lerp((0.951087415 + center.y) * scale, radius, flight) +
    2.77 * flight * (1 - flight) +
    0.386 * hop * (1 - hop) +
    0.021 * max(0, sin(PI * min(1, roll * 6)))
  head.position.set(
    distance,
    y,
    0.07 * scale + 0.55 * flight + 0.065 * swing + 0.132 * hop + 0.201 * coast,
  )
  head.rotation.set(
    -0.12 - 0.19 * flight - 0.31 * coast,
    -0.12 * flight + 0.3 * sin(angle * 0.91) - 0.44 * coast,
    -angle,
    'YXZ',
  )
}

// Drive the thighs and shins in court coordinates, then solve back into
// the pelvis. The heels slide as the knees give out. The shoulder catches
// up later and the sleeves settle last.
export function defeat(root, body, mesh, bones, base, spine, touch) {
  const age = { value: -10 },
    high = mesh.geometry.index
  const scale = body.scale.x
  const neck = new T.Group()
  neck.name = 'Athanasia • collar'
  const origin = new T.Vector3().setFromMatrixPosition(
    mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bones.Neck)].clone().invert(),
  )
  neck.position.copy(throat).sub(origin)
  bones.Neck.add(neck)
  const start = mesh.skeleton.bones.map((b) => b.quaternion.clone())
  const startHip = base.clone(),
    startSpine = spine.clone()
  const legs = ['Left', 'Right'].map((name, i) => ({
    side: i ? -1 : 1,
    thigh: bones[name + 'UpLeg'],
    shin: bones[name + 'Leg'],
    hinge: bones[name + 'Leg'].position
      .clone()
      .cross(bones[name + 'Foot'].position)
      .normalize(),
    rest: bones[name + 'Leg'].position.angleTo(bones[name + 'Foot'].position),
    foot: bones[name + 'Foot'],
    arm: bones[name + 'Arm'],
    sleeve: bones[name + 'ForeArm'],
    hand: bones[name + 'Hand'],
    curl: bones[name + 'Curl'],
    drop: bones[name + 'Drop'],
  }))
  const e = new T.Euler(),
    inv = new T.Quaternion(),
    socket = new T.Vector3()
  const reachTo = new T.Vector3(),
    bent = new T.Vector3(),
    ankle = new T.Quaternion(),
    headingQ = new T.Quaternion()
  // Work back from the supporting edge of each shoe. As the toes lift the
  // contact passes to the back of the heel. Use the bind hinge for each
  // knee and cancel the pelvis rotation before applying the local pose.
  function plant(leg, tilt, fold, yaw, fall, settle, loosen, lift) {
    const { side, thigh, shin, foot, hinge } = leg
    const pitch = 1.36 * fall
    const roll = 0.37 * settle
    ankle.setFromEuler(e.set(-pitch, yaw + side * 0.135 * fall, side * roll, 'YZX'))
    const sole =
      (0.1600874 * cos(pitch) + (0.036 - 0.00145 * side) * sin(pitch)) * cos(roll) + 0.012 * sin(roll)
    socket.copy(thigh.position).applyQuaternion(hip.quaternion).add(hip.position)
    const a = shin.position.length(),
      b = foot.position.length()
    const r = a * sin(tilt + fold) + b * sin(tilt - fold)
    const heading = yaw + side * 0.115 * fall
    reachTo.set(
      r * sin(heading) - side * 0.012 * (1 - loosen),
      sole - 0.951087415 - socket.y + lift,
      r * cos(heading) - 0.026 * (1 - fall),
    )
    const d = reachTo.length()
    const flex = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, cos(leg.rest)))
    shin.quaternion.setFromAxisAngle(hinge, flex - leg.rest)
    bent.copy(foot.position).applyQuaternion(shin.quaternion).add(shin.position)
    headingQ.setFromEuler(e.set(0, heading, 0))
    thigh.quaternion
      .setFromUnitVectors(bent.normalize().applyQuaternion(headingQ), reachTo.normalize())
      .multiply(headingQ)
    foot.quaternion.multiplyQuaternions(thigh.quaternion, shin.quaternion).invert().multiply(ankle)
    thigh.quaternion.premultiply(inv)
  }
  const trainFrame = { value: new T.Matrix4() }
  const swing = new T.Quaternion()
  const hip = bones.Hips
  const middle = bones.LeftUpLeg.position.clone().lerp(bones.RightUpLeg.position, 0.5)
  const pivot = base.clone().add(middle)
  function collapse(t) {
    const strike = s(cut, cut + 0.12, t) - s(cut + 0.12, cut + 0.56, t)
    const loosen = s(0.98, 1.91, t)
    const fall = clamp((t - 1.68) / (hipDrop - 1.68))
    const weight = max(0, t - hipDrop)
    const slap = max(0, t - shoulderDrop)
    const shock = sin(min(PI, weight * 19)) * 0.032
    const settle = s(hipDrop, 2.83, t)
    const twist = 0.57 * s(1.39, 2.31, t)
    const tilt = 0.25 * loosen + (PI / 2 - 0.25) * fall * fall
    const bend = 0.5 * loosen - 0.27 * settle
    const reach = 0.442 * sin(tilt + bend) + 0.434 * sin(tilt - bend)
    const height = 0.442 * cos(tilt + bend) + 0.434 * cos(tilt - bend)
    const tip = clamp((t - 1.89) / (shoulderDrop - 1.89))
    const pitch =
      -0.14 * strike - 0.14 * loosen - 1.48 * tip * tip + 0.108 * sin(25 * slap) * exp(-10 * slap)
    const lean = 0.11 * strike + 0.25 * loosen - 0.317 * tip
    const bank = 0.11 * strike + 0.24 * loosen - 0.16 * tip
    // The pelvis follows the thighs into the seated catch. Transfer the
    // remaining bend up the spine so it doesn't fold the waist over itself.
    const tuck = max(0, pitch + tilt + 0.62 * bend - 0.1) * 0.87
    hip.rotation.set(pitch - tuck, twist, bank, 'YXZ')
    socket.copy(middle).applyQuaternion(hip.quaternion)
    hip.position.copy(base).add(middle).sub(socket)
    hip.position.x -= reach * sin(twist) * 0.95 + 0.08 * loosen
    hip.position.z -= reach * cos(twist) * 0.88
    hip.position.y += height - 0.876 - 0.035 * fall + shock - 0.064 * sin(bank) * (1 - loosen)
    swing.setFromEuler(e.set(-tilt - 0.48 * bend + 0.1 * fall, twist, 0.03 * loosen, 'YXZ'))
    socket.sub(bent.copy(pivot).applyQuaternion(swing)).add(hip.position)
    trainFrame.value.makeRotationFromQuaternion(swing).setPosition(socket)
    inv.copy(hip.quaternion).invert()
    bones.Spine.position.copy(spine)
    bones.Spine.rotation.set(lean * 0.55 + 0.66 * tuck, -0.08 * loosen, 0.045 * strike)
    bones.Spine1.rotation.set(lean * 0.35 + 0.34 * tuck, -0.055 * strike, 0.04 * loosen)
    bones.Spine2.rotation.set(lean * 0.1, -0.09 * strike, 0.055 * strike)
    bones.Neck.quaternion.identity()
    bones.Head.rotation.set(-0.12 + 0.18 * (1 - s(0.05, 0.41, t)), 0.11 * (1 - s(0.22, 0.5, t)), 0)
    bones.Train.rotation.set(0.19 * fall - 0.27 * settle, -0.25 * loosen, 0.12 * fall)
    for (const leg of legs) {
      const { side, arm, sleeve, hand, curl, drop } = leg
      const fold = bend + side * 0.084 * settle
      plant(leg, tilt, fold, twist, fall, settle, loosen, shock)
      const loose = s(1.69 + side * 0.084, 2.58 + side * 0.078, t)
      const brace = s(1.88, hipDrop, t) - s(hipDrop, 2.36, t)
      const spread = (0.54 + side * 0.17) * loose + 0.14 * strike + (side > 0 ? 0.09 : 0.268) * brace
      const trailing = side > 0 ? 0 : s(1.98, hipDrop, t) * 0.405 * clamp((2.52 - t) / 0.224)
      const armLift =
        0.43 -
        0.29 * loosen +
        0.3 * strike -
        (0.413 + 0.037 * side) * loose +
        0.075 * sin(24 * slap) * exp(-11 * slap) +
        trailing +
        0.012 * (s(2.4, 2.51, t) - s(2.66, 2.78, t)) +
        (0.016 + 0.01 * side) * (s(2.59, 2.65, t) - s(2.65, 2.74, t))
      arm.rotation.set(0, -side * armLift, -side * (1.1 - spread), 'YZX')
      sleeve.rotation.set(
        side * 0.12,
        -side * (0.37 + 0.24 * strike - 0.19 * loose),
        side * (0.11 + 0.11 * loose),
        'YZX',
      )
      hand.rotation.set(side * (0.27 * loose - 0.13 * loosen), side * 0.074, side * (0.1 + 0.15 * loose))
      curl.rotation.set(0.12 * strike - 0.18 * loosen, 0, side * 0.093 * loosen)
      drop.quaternion.identity()
    }
  }
  const path = [],
    arm = []
  // Bake actual collar positions for airborne droplets. A drop keeps its
  // launch point when the body moves, regardless of the display frame rate.
  for (let j = 0; j <= 125; j++) {
    collapse(cut + j / 60)
    path.push(neck.getWorldPosition(new T.Vector3()))
    arm.push({
      shoulder: bones.LeftArm.getWorldPosition(new T.Vector3()),
      elbow: bones.LeftForeArm.getWorldPosition(new T.Vector3()),
      wrist: bones.LeftHand.getWorldPosition(new T.Vector3()),
    })
  }
  collapse(cut)
  root.updateMatrixWorld(true)
  const { head, hair, lower } = split(mesh, age, root, scale, path, arm)
  root.add(head)
  for (let i = 0; i < start.length; i++) mesh.skeleton.bones[i].quaternion.copy(start[i])
  hip.position.copy(startHip)
  bones.Spine.position.copy(startSpine)
  const spray = blood(root, head, neck, throat.clone().sub(center), path, touch)
  let active = false,
    settled = false,
    lift = 0
  function reset() {
    head.visible = neck.visible = spray.group.visible = false
    age.value = -10
    if (!active) return
    mesh.geometry.setIndex(high)
    hip.quaternion.identity()
    hip.position.copy(base)
    bones.Spine.position.copy(spine)
    root.position.y = 0
    active = settled = false
  }
  reset()
  function pose(f, gesture) {
    const t = min(f.result, 5)
    if (t === 5 && settled) return
    settled = t === 5
    if (!active) {
      for (let i = 0; i < start.length; i++) start[i].copy(mesh.skeleton.bones[i].quaternion)
      startHip.copy(hip.position)
      startSpine.copy(bones.Spine.position)
      lift = root.position.y
      active = true
    }
    const mix = s(0, 0.34, t)
    age.value = t - cut
    root.visible = true
    root.rotation.y = f.yaw
    root.position.y = lift * (1 - mix)
    collapse(t)
    const grip = 0.085 + 0.37 * (s(0.47, 0.73, t) - s(0.88, 1.47, t))
    gesture(0, 1, grip, -0.43, 0, 0)
    gesture(1, -1, grip, -0.37, 0, 0)
    if (mix < 1) {
      for (let i = 0; i < start.length; i++) mesh.skeleton.bones[i].quaternion.slerp(start[i], 1 - mix)
      hip.position.lerp(startHip, 1 - mix)
      bones.Spine.position.lerp(startSpine, 1 - mix)
    }
    const severed = t >= cut
    mesh.geometry.setIndex(severed ? lower : high)
    head.visible = neck.visible = spray.group.visible = severed
    if (severed) {
      rollHead(head, t, scale)
      hair.sample(age.value, head)
      spray.update(t)
    }
  }
  return {
    age,
    trainFrame,
    pose,
    reset,
    head,
    hairContacts: hair.contacts,
    neck,
    dispose() {
      reset()
      spray.dispose()
      neck.removeFromParent()
      head.removeFromParent()
      head.children[0].geometry.dispose()
      head.children[0].material.dispose()
    },
  }
}
