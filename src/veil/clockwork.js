import * as T from 'three'
import { buffer, TAU, sin, cos } from '../mesh'
import { smooth } from '../combat'
import { art, gate, solid } from './orbitArt'

// Profile, spokes, engraved hour chapter, teeth and four blued hands share
// one buffer. The cut-outs are open all the way through the mechanism.
function train(small, inner) {
  const p = [],
    uv = []
  function tri(a, b, c, kind) {
    p.push(...a, ...b, ...c)
    uv.push(kind, 0, kind, 0, kind, 0)
  }
  function strip(a, b, c, d, kind) {
    tri(a, b, c, kind)
    tri(a, c, d, kind)
  }
  function pt(t, r, z, x = 0) {
    return [cos(t) * r - sin(t) * x, sin(t) * r + cos(t) * x, z]
  }
  const div = small ? 96 : 160
  function rim(r, width, z, depth, kind = 0) {
    const W = width * 0.5,
      e = 0.31 * W
    for (let j = 0; j < div; j++) {
      const a = (j * TAU) / div,
        b = ((j + 1) * TAU) / div
      const A = pt(a, r - W, z),
        B = pt(b, r - W, z),
        C = pt(b, r + W, z),
        D = pt(a, r + W, z)
      strip(A, D, C, B, kind)
      if (depth) {
        const E = pt(a, r - W - e, z - depth),
          F = pt(b, r - W - e, z - depth),
          G = pt(a, r + W + e, z - depth),
          H = pt(b, r + W + e, z - depth)
        strip(A, B, F, E, 0)
        strip(D, G, H, C, 0)
        strip(E, F, H, G, 1)
      }
    }
  }
  function diamond(a, r, h, w, z, bias = 0, kind = 0) {
    const base = pt(a, r - h, z),
      tip = pt(a, r + h, z),
      L = pt(a, r, z, w + bias),
      R = pt(a, r, z, -w + bias),
      mid = pt(a, r, z + w * 0.64, bias)
    tri(base, R, mid, kind)
    tri(mid, R, tip, kind)
    tri(tip, L, mid, kind)
    tri(mid, L, base, kind)
  }
  if (inner) {
    rim(0.187, 0.054, 0.065, 0.035, 1)
    rim(0.229, 0.015, 0.076, 0.023)
    rim(0.131, 0.013, 0.096, 0.02)
    rim(0.566, 0.032, 0.041, 0.023)
    rim(0.622, 0.012, 0.034, 0)
    rim(0.713, 0.013, 0.025, 0.019)
    for (let i = 0; i < 8; i++) {
      const a = (TAU * i) / 8
      diamond(a, 0.398, 0.235, 0.034, 0.062)
      diamond(a, 0.58, 0.086, 0.042, 0.073, 0, 2)
      for (const side of [-1, 1]) {
        // Scrolls follow the escapement arms and turn back into the hub.
        for (let j = 0; j < 17; j++) {
          function vine(k, d) {
            const u = k / 17,
              h = 0.251 + 0.291 * u
            const x = side * (0.008 + 0.104 * sin(u * Math.PI) * (0.47 + 0.81 * u))
            return pt(a, h, 0.049, x + d * (0.003 + 0.004 * sin(3.14 * u)))
          }
          strip(vine(j, -1), vine(j + 1, -1), vine(j + 1, 1), vine(j, 1), 0)
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4
      diamond(a, 0.654, 0.466, 0.021, 0.106)
      diamond(a, 0.827, 0.139, 0.053, 0.108)
      diamond(a, 0.827, 0.074, 0.025, 0.149, 0, 2)
    }
  } else {
    rim(0.892, 0.112, 0.008, 0.03, 3)
    rim(0.828, 0.015, 0.027, 0.027)
    rim(0.956, 0.022, 0.027, 0.03)
    rim(0.778, 0.007, 0.018, 0)
    rim(1.054, 0.007, 0.014, 0)
    for (let i = 0; i < 96; i++) {
      const a = (i * TAU) / 96,
        k = i % 8 === 0
      const w = k ? 0.024 : 0.015,
        r = k ? 1.044 : 1.009
      const v = [
        pt(a, 0.963, 0.011, -w),
        pt(a, r, 0.011, -w * 0.78),
        pt(a, r, 0.011, w * 0.78),
        pt(a, 0.963, 0.011, w),
      ]
      strip(...v, 0)
      for (let j = 0; j < 3; j++) {
        const A = v[j],
          B = v[j + 1]
        strip(A, [A[0], A[1], -0.024], [B[0], B[1], -0.024], B, 1)
      }
      if (k) {
        diamond(a, 0.791, 0.11, 0.042, 0.032)
        diamond(a, 0.848, 0.049, 0.027, 0.057, 0, 2)
      } else diamond(a, 0.809, 0.017, 0.003, 0.021)
    }
  }
  return buffer(p, null, uv)
}

const metal = `
varying vec3 normalW,point;
varying vec2 st;
void main(){
 float gap=separation();
 if(gap<0.)discard;
 vec3 v=normalize(cameraPosition-world+vec3(.00001));
 vec3 n=normalize(normalW+vec3(.00001));
 vec3 r=reflect(-v,n);
 float theta=atan(point.y,point.x+.00001);
 float radius=length(point.xy);
 float band=.5+.5*sin(5.*r.x-4.*r.y+4.*theta+.84*age);
 float shade=.5+.5*sin(2.*theta+age*.41+1.5*r.y);
 float flare=pow(max(.0001,band),15.);
 float spec=pow(max(.0001,shade),8.);
 float brushwork=texture2D(grain,point.xy*vec2(1.,7.)).r;
 vec3 c=mix(vec3(.096,.031,.028),vec3(.96,.485,.181),
            .15+shade*.43+band*.29+.13*brushwork);
 c+=vec3(1.47,1.14,.69)*(.34*spec+.7*flare+.17*abs(n.z));
 if(st.x>.5)c*=.28;
 if(st.x>1.5&&st.x<2.5)c=vec3(.104,.02,.35)+vec3(.89,.37,1.34)*(.38*band+.48*spec);
 if(st.x>2.5){
   // Champlevé dial. Each hour has two minute strokes and a cut gold rune.
   float j=theta*15.2788745;
   vec2 u=vec2(fract(j+.5)-.5,(radius-.892)*9.);
   float s=sign(cos(floor(j+.5)*3.87));
   float ink=filament(abs(u.x)+.61*abs(u.y)-.227,.018)*step(.07,abs(u.y+.14*s));
   ink+=filament(u.x+.13*s,.015)*step(abs(u.y),.279);
   ink+=filament(u.y-.16*s-.46*u.x,.009)*step(abs(u.x),.22);
   ink+=filament(abs(u.y)-.391,.009);
   c=vec3(.021,.008,.049)+c*.049+c*min(1.,ink);
 }
 c*=.59+.31*hit+.23*release;
 if(age>8.)c*=.68;
 float quietCentre=1.-smoothstep(.25,1.17,length(world.xy-vec2(0.,altitude+1.2)));
 c*=1.-.79*quietCentre;
 c+=vec3(.28,.126,.27)*exp(-gap*8.);
 gl_FragColor=vec4(c,smoothstep(0.,.04,gap)*sightline(world));
}`
export function clockwork(group, u, small) {
  const rim = art(group, 'Milled hour wheels', train(small, false), u, solid, metal, -4, 7, true)
  const pin = art(group, 'Blued escapements', train(small, true), u, solid, metal, -3, 7, true)
  const pose = new T.Object3D()
  const dial = new T.Quaternion()
  const axis = new T.Vector3(0, 0, 1)
  let n = 0
  function place(x, y, z, size, tilt, bank, spin, hand) {
    if (size < 0.01) return
    pose.position.set(x, y, z)
    pose.scale.setScalar(size)
    dial.setFromEuler(pose.rotation.set(tilt, bank, 0, 'YXZ'))
    pose.quaternion.copy(dial).multiply(twist.setFromAxisAngle(axis, spin))
    pose.updateMatrix()
    rim.setMatrixAt(n, pose.matrix)
    pose.quaternion.copy(dial).multiply(twist.setFromAxisAngle(axis, hand))
    pose.updateMatrix()
    pin.setMatrixAt(n++, pose.matrix)
  }
  const twist = new T.Quaternion()
  return (a, f, cam, still) => {
    const t = a.t,
      y = u.altitude.value + 1,
      narrow = cam.aspect < 1
    n = 0
    const unfolding = gate(t, 3.62, 4.13, 4.78, 5.48)
    const spin = (still ? 0.33 : 1) * (0.47 * t + 0.73 * unfolding)
    if (unfolding > 0) {
      place(0, y, -1.68, 2.46 * unfolding, 0, 0, spin, -1.31 * spin)
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1,
          d = i > 1 ? 1 : -1
        const k = gate(t, 3.85 + 0.054 * i, 4.41 + 0.046 * i, 4.75, 5.23 - 0.045 * i)
        place(
          s * (narrow ? 1.87 : 3.93),
          y + d * 2.03,
          -1.53 + 0.48 * d,
          1.18 * k,
          0.32 * s + 0.23 * d,
          d * s * 0.48,
          -spin * 0.97 + i,
          spin * 1.89,
        )
      }
    }
    // The boot crosses the near rim at 6.4 s. Send the detached gear
    // backwards on recoil instead of parenting it to the moving ankle.
    const rush = gate(t, 6.02, 6.32, 6.61, 6.96)
    if (rush > 0) {
      const drop = smooth(6.43, 6.97, t)
      const angle = -1.16 + 0.74 * drop
      place(
        -1.53 - 1.02 * drop,
        5.57 - 3.9 * drop,
        -0.43 - 2.8 * drop,
        1.71 * rush,
        angle,
        0,
        spin + drop * 1.26,
        spin * 1.9 - drop,
      )
    }
    const play = gate(t, 8.31, 8.91, 15.51, 16.47)
    if (play > 0) {
      let tick = 0
      for (let j = 0; j < a.beats.length; j++)
        tick += (j < 3 ? 1 : -1) * smooth(a.beats[j] - 0.29, a.beats[j] - 0.058, t)
      const hand = (-a.side * tick * Math.PI) / 6
      place(0, y, -3.56, 3.64 * play, 0.16, 0.0, 0.07 * t, hand)
      for (let i = -1; i <= 1; i += 2)
        place(i * 13.74, 3.13, -11.4, 4.06 * play, 0.41 * i, 0.49 * i, -0.16 * t, hand * i)
      // Vast open armillary races frame the arena from outside the play space.
      // Drop the lower race beneath the exposed fault before it contracts.
      place(0, -1.48 - 2.65 * smooth(15.37, 15.62, t), -0.26, 15.38 * play, 1.54, 0, 0.08 * t, hand * 0.5)
    }
    rim.count = pin.count = n
    rim.visible = pin.visible = n > 0
    if (n) rim.instanceMatrix.needsUpdate = pin.instanceMatrix.needsUpdate = true
  }
}
