// One draw per revenant. Local axes run down each limb and along
// the weapon haft. The overskirt turns with the hips, not the spine.
import * as T from 'three'
import { mesh, V } from '../mesh'
import { regalia } from './regalia'
import { smooth } from '../combat'
import { axePitch, riseAt, station, thrust, reap, cleave } from './retainers'
const { sin, cos, PI, max } = Math
const sides = [-1, 1]
const vertex = `
  attribute float joint;
  attribute vec2 finish;
  uniform mat4 bones[17];
  uniform vec2 wind;
  varying vec3 P,N,tint,view,local;
  varying float metal,blade;
  void main(){
    mat4 frame=bones[int(joint)];
    vec3 pos=position;
    float k=finish.y;
    pos.x+=k*(.094*sin(wind.x*7.+pos.z*5.+pos.y*4.)+wind.y*.18);
    pos.z-=k*(.064*cos(wind.x*9.+pos.x*6.)+.13*abs(wind.y));
    pos.y+=k*(.061*sin(wind.x*6.+pos.x*7.)+.136*abs(wind.y));
    vec4 q=frame*vec4(pos,1.);
    P=(modelMatrix*q).xyz;
    view=-(modelViewMatrix*q).xyz;
    mat3 r=mat3(frame);
    r[1]/=max(.00001,dot(r[1],r[1]));
    N=normalMatrix*r*normal;
    tint=color;
    metal=finish.x;
    blade=1.-step(.5,abs(joint-3.));
    local=position;
    gl_Position=projectionMatrix*vec4(-view,1.);
  }`
const fragment = `
  uniform sampler2D grain;
  uniform float decay,call;
  uniform vec3 heroView;
  varying vec3 P,N,tint,view,local;
  varying float metal,blade;
  uniform vec3 lacquer;
  uniform vec2 charge;
  void main(){
    if(P.y<.003)discard;
    float n=texture2D(grain,P.xy*.28+P.z*.074).r;
    float ink=1.-decay*1.57+.19*n-.14*P.y;
    if(ink<0.)discard;
    vec2 diff=(-view.xy*heroView.z/max(.01,view.z)-heroView.xy);
    float silhouette=smoothstep(.39,.96,length(diff*vec2(1.,.6)));
    float mask=max(silhouette,smoothstep(-.16,.57,view.z+heroView.z))*smoothstep(.31,1.52,view.z);
    if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>mask)discard;
    vec3 normal=normalize(N+vec3(.00001)),V=normalize(view+vec3(.00001));
    if(dot(normal,V)<0.) normal=-normal;
    vec3 ray=reflect(-V,normal);
    float rim=pow(max(.0001,1.-clamp(dot(normal,V),0.,1.)),3.);
    float light=dot(normal,vec3(-.46,.73,.5));
    float tooth=texture2D(grain,local.xy*3.+local.zy*4.3).g;
    vec3 lit=tint*mix(vec3(.37,.33,.49),vec3(1.15,1.02,.99),.29+.64*smoothstep(.06,.23,light)+.23*light);
    // Two reflected lancet windows on blued steel. Warm bounce under
    // the bevels, cool upper planes. Velvet and bone stay diffuse.
    float sky=smoothstep(.18,.33,ray.y)-.57*smoothstep(.56,.96,ray.y);
    float glint=1.-smoothstep(.015,.125,abs(ray.x+.37*ray.y+.41));
    vec3 polish=vec3(.38,.45,.62)*sky*.54+vec3(.97,.72,.43)*glint*smoothstep(-.46,.4,ray.y);
    polish+=vec3(.61,.15,.106)*smoothstep(.64,.93,ray.x-.31*ray.y);
    lit+=metal*polish*(tint+.197);
    lit*=.88+.23*tooth;
    lit+=rim*mix(vec3(.15,.036,.041),vec3(.42,.21,.135),metal)*(.58+.52*call);
    lit+=lacquer*rim*(.15+.26*call);
    lit+=vec3(.009,.006,.016)+vec3(.061,.004,.009)*(1.-smoothstep(.0,.55,P.y));
    lit+=vec3(1.86,.042,.048)*(1.-smoothstep(.0,.067,ink));
    // Let the glint travel off the edge during the swing, leaving the
    // face dark enough to read the forged ridges even with bloom on.
    float polishLine = 1.-smoothstep(.008,.117,abs(local.z-.18-2.27*charge.x));
    float edge = blade * smoothstep(.43,1.29,local.z);
    lit+=lacquer*(edge*(1.36*polishLine+.088+.44*rim)+.32*rim)*charge.y;
    gl_FragColor=vec4(lit,1.);
  }`
export function guard(parent, i, pipe, grain, knots) {
  const bones = Array.from({ length: 17 }, () => new T.Matrix4()),
    node = new T.Object3D(),
    pos = new V(),
    tmp = new V(),
    end = new V(),
    joint = new V()
  const up = new V(0, 1, 0),
    at = {}
  const lateral = new V(),
    front = new V()
  const u = {
    grain: { value: grain },
    bones: { value: bones },
    wind: { value: new T.Vector2() },
    decay: { value: 0 },
    call: { value: 0 },
    lacquer: { value: new V(1.85, 0.095, 0.126) },
    charge: { value: new T.Vector2() },
    heroView: pipe.heroView,
  }
  const actor = mesh(
    regalia(i),
    new T.ShaderMaterial({
      vertexColors: true,
      uniforms: u,
      side: T.DoubleSide,
      vertexShader: vertex,
      fragmentShader: fragment,
    }),
    parent,
  )
  actor.frustumCulled = false
  actor.name = ['The Rook', 'The Mourner', 'The Headsman'][i]
  const scale = [1.05, 1.08, 1.22][i]
  actor.scale.setScalar(scale)
  function place(j, x, y, z, yaw = 0, pitch = 0, roll = 0) {
    node.position.set(x, y, z)
    node.rotation.set(pitch, yaw, roll, 'YXZ')
    node.scale.setScalar(1)
    node.updateMatrix()
    bones[j].copy(node.matrix)
  }
  function link(j, from, to, facing, hand = 0) {
    tmp.subVectors(to, from)
    const l = max(0.001, tmp.length())
    tmp.multiplyScalar(1 / l)
    front.set(sin(facing), 0, cos(facing))
    if (hand) front.set(hand, 0.56, 0.18).applyAxisAngle(up, facing)
    lateral.crossVectors(tmp, front)
    if (lateral.lengthSq() < 0.0001) lateral.crossVectors(tmp, up)
    lateral.normalize()
    front.crossVectors(lateral, tmp)
    bones[j].makeBasis(lateral, tmp.multiplyScalar(l), front).setPosition(from)
  }
  const weapon = new T.Matrix4()
  return (a, t) => {
    const age = t - riseAt[i],
      d = t - a.beats[i]
    actor.visible = age >= 0 && d < 0.61
    if (!actor.visible) return
    const rise = smooth(0, 0.54, age),
      stand = smooth(0.18, 0.68, age)
    const brace = smooth(-0.6, -0.29, d) - smooth(-0.179, -0.012, d)
    const drive = i === 0 ? thrust(d) : smooth(-0.195, 0, d) - smooth(0.21, 0.56, d)
    const vault = smooth(-0.775, -0.652, d) - smooth(-0.64, -0.46, d)
    const turn = i === 1 ? reap(d) : 0
    const crush = smooth(-0.045, 0.048, d) - smooth(0.08, 0.278, d)
    const bow =
      i === 2
        ? 0.79 * vault + 0.72 * drive - 0.41 * brace + 0.19 * crush
        : i === 0
          ? 0.25 * brace + 0.79 * drive
          : 0.29 * brace + 0.47 * drive
    const twist =
      i === 1 ? reap(d + 0.028) * 0.77 : i === 0 ? 0.52 * brace - 0.49 * thrust(d + 0.026) : -0.28 * brace
    const dip =
      i === 2 ? 0.32 * vault + 0.29 * drive + 0.09 * crush : 0.209 * brace + 0.19 * drive + 0.06 * crush
    const h = (i === 1 ? 0.972 : 0.936) - 0.32 * (1 - stand) - dip
    station(a, i, t, at)
    actor.position.set(at.x, at.y - 1.86 * (1 - rise) * scale, at.z)
    actor.rotation.y = at.yaw
    u.call.value = 1 - stand + drive
    u.decay.value = smooth(0.22, 0.596, d)
    u.charge.value.set(
      smooth(-0.48, -0.095, d),
      (smooth(-0.53, -0.28, d) - smooth(0.038, 0.21, d)) *
        (1 - 0.68 * (smooth(-0.17, -0.095, d) - smooth(-0.075, -0.018, d))),
    )
    const tilt = bow + 0.86 * (1 - stand) + 0.38 * u.decay.value
    u.wind.value.set(
      age,
      i === 1 ? -sin(reap(d - 0.068)) * 0.93 : thrust(d - 0.067) + 0.34 * vault + 0.35 * crush,
    )
    place(16, 0, h, 0, 0.4 * twist, 0.07 * tilt)
    place(0, 0, h, 0, twist, tilt, -0.09 * brace)
    pos.set(0, 0.67, 0.018).applyMatrix4(bones[0])
    place(
      1,
      pos.x,
      pos.y,
      pos.z,
      twist * 0.59,
      tilt * 0.52 + 0.49 * (1 - smooth(0.27, 0.62, age)) - 0.09 * brace,
    )
    place(2, 0, h, 0, twist * 0.56, tilt * 0.56 + 0.32 * drive + 0.12 * sin(7 * age))
    if (i === 0)
      place(
        3,
        -0.326 + 0.3 * drive,
        h + 0.195 + 0.053 * brace,
        0.28 - 0.264 * brace + 0.29 * drive,
        0.092 * brace,
        0.82 * (1 - stand) - 0.06 * brace + 0.028 * drive,
      )
    if (i === 1)
      place(
        3,
        0.549 * sin(turn),
        h + 0.235,
        0.549 * cos(turn),
        turn,
        0.61 * (1 - stand) - 0.19 * sin(turn) + 0.12 * brace,
        -0.36 * brace + 0.16 * drive,
      )
    if (i === 2) {
      // Keep the cheek of the axe outboard while waiting. Only rotate
      // the cutting edge down as the hands rise over the head.
      const windup = smooth(-0.71, -0.31, d)
      const low = 1 - windup
      const swing = cleave(d)
      place(
        3,
        -0.246 * (1 - swing),
        h + 0.409 + 0.29 * brace - 0.026 * drive + 0.08 * crush,
        0.353 + 0.027 * drive,
        -0.61 * low,
        -0.816 * stand * low + windup * axePitch(swing),
        -0.93 * low,
      )
    }
    actor.updateMatrix()
    weapon.multiplyMatrices(actor.matrix, bones[3])
    for (const s of sides) {
      const j = s < 0 ? 4 : 10
      const toe = i === 1 ? reap(d + 0.047) * 0.42 : 0
      const stride = i === 0 ? 0.21 + 0.252 * drive : i === 1 ? 0.15 + 0.06 * brace : 0.18 + 0.056 * brace
      // The lead boot lands just before the point. Use a separate weight
      // transfer for the step back, the scythe's approach and its pivot.
      const stepBack = sin(PI * smooth(s > 0 ? -0.52 : -0.63, s > 0 ? -0.255 : -0.39, d))
      const advance = sin(PI * smooth(s > 0 ? -0.225 : -0.147, s > 0 ? -0.018 : 0.163, d))
      const kick =
        i === 2
          ? (0.3 * at.y) / 1.52
          : i === 1
            ? 0.113 * sin(PI * smooth(s > 0 ? -0.68 : -0.52, s > 0 ? -0.43 : -0.28, d)) +
              0.107 * sin(PI * smooth(s < 0 ? -0.32 : -0.02, s < 0 ? 0.01 : 0.32, d))
            : i === 0
              ? (s > 0 ? 0.164 : 0.107) * advance + 0.105 * stepBack
              : 0
      pos.set(0.121 * s, h, 0)
      end
        .set(s * (i === 2 ? 0.288 : i === 1 ? 0.176 : 0.219), 0.114 + kick, s * stride - kick * 0.59)
        .applyAxisAngle(up, toe)
      joint.lerpVectors(pos, end, 0.5)
      joint.z += Math.sqrt(max(0.004, 0.463 ** 2 - 0.25 * pos.distanceToSquared(end)))
      joint.x += s * 0.065
      link(j, pos, joint, toe)
      link(j + 1, joint, end, toe)
      place(j + 4, end.x, end.y - 0.114, end.z, toe + s * 0.165, kick)
      pos.set((i === 2 ? 0.309 : i === 1 ? 0.206 : 0.25) * s, 0.39, 0).applyMatrix4(bones[0])
      end.set(0, 0, s * 0.224).applyMatrix4(bones[3])
      joint.lerpVectors(pos, end, 0.5)
      joint.x += s * 0.173 * cos(twist)
      joint.y -= 0.139
      joint.z -= 0.073 + s * 0.173 * sin(twist)
      link(j + 2, pos, joint, twist, s)
      link(j + 3, joint, end, twist, s)
      bones[j + 5].copy(bones[3]).setPosition(end)
    }
    // Both wrists and the crown are in the same deck frame as Yatsufusa.
    knots[0].setFromMatrixPosition(bones[9]).applyMatrix4(actor.matrix)
    knots[1].set(0, 0.18, 0).applyMatrix4(bones[1]).applyMatrix4(actor.matrix)
    knots[2].setFromMatrixPosition(bones[15]).applyMatrix4(actor.matrix)
    return weapon
  }
}
