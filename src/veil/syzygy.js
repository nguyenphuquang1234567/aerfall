import * as T from 'three'
import { rng, TAU, sin, cos, buffer } from '../mesh'
import { smooth } from '../combat'
import { art, gate } from './orbitArt'

// The apparent limb is computed on a tangent plane. Shade the front
// hemisphere and clip it against real scene depth, including the fingers.
const celestial = `
uniform float radius;
varying vec2 q;
varying vec3 world;
void main(){
  vec4 centre=modelViewMatrix*vec4(0.,0.,0.,1.);
  q=position.xy;
  vec4 p=centre+vec4(radius*q,0.,0.);
  world=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*p;
}`
const photosphere = `
uniform float body,radius,energy,capture;
varying vec2 q;
void main(){
  float r=length(q);
  if(r>2.97)discard;
  float a=atan(q.y,q.x+.00001);
  float l=abs(r-1.);
  float aa=clamp(fwidth(r),.001,.12);
  float disk=1.-smoothstep(1.-aa,1.+aa,r);
  float z=sqrt(max(.0,1.-r*r));
  float opaque=separation();
  float gap=opaque+z*radius;
  if(gap<=.0)discard;
  vec3 sphere=vec3(q,z);
  vec2 drift=vec2(cos(a),sin(a))*(.26+.155*r);
  vec2 f=ink(drift+.07*age,.14*age);
  vec3 lilac=vec3(.62,.39,1.42);
  vec3 ice=vec3(1.86,1.54,2.48);
  float aura=exp(-l*4.9);
  float limb=exp(-l*26.);
  float line=1.-smoothstep(.006,.013+1.32*aa,l);
  vec3 c=vec3(0.);
  float alpha=disk;
  if(body<.5) {
    // Negative core, horizon, polar streamers and two anamorphic flares.
    vec3 hole=vec3(.00046,.00016,.00186)+vec3(.012,.004,.034)*r*r;
    float flash=exp(-abs(q.y)*68.)*exp(-l*1.4)*smoothstep(.89,.999,r);
    float burning=exp(-l*(4.2+3.1*f.x))*(.53+f.y);
    vec2 vapor=ink((.655+.12*f.x)*drift+f.x*.092,.42*age);
    float cloud=smoothstep(.24,.77,vapor.x*.61+f.x*.57);
    float plasma=pow(max(.0001,vapor.y),3.)*exp(-abs(r-1.44)*1.91);
    float outer=smoothstep(1.,1.44,r)*(1.-smoothstep(1.48,2.96,r));
    vec3 nebula=mix(vec3(.014,.004,.048),lilac*.64,cloud*cloud);
    float hot=1.04+.93*release+hit*.62;
    c=mix(nebula,hole,disk);
    c+=lilac*(.29*burning+.57*limb+outer*plasma*1.56);
    c+=ice*hot*(1.54*line+.26*limb+.42*flash);
    // Wisps shear around the limb with a different pitch on either side.
    vec2 wind=vec2(cos(a+1.41*r),sin(a+1.41*r))*(.47+.19*r);
    vec2 current=ink(wind+vec2(.1*age,.15*age),.14*age);
    float wake=smoothstep(.51,.8,current.y)*exp(-l*3.4)*smoothstep(.99,1.12,r);
    c+=wake*(ice*.53+lilac*.39);
    alpha=max(disk,clamp(.48*outer*cloud+burning+limb+line+.86*flash+.48*wake,0.,1.));
    c*=1.-capture*.24;
  } else {
    // Two distinct tidal surfaces. One moon preserves a field of stars in
    // the unlit rock, the other catches soft lavender light through its limb.
    float signum=body<1.5?-1.:1.;
    vec2 uv=(sphere.xy+vec2(sphere.z*.48,sphere.z*.093))*.39;
    uv+=vec2(.013*age*signum,.085*body);
    float dust=texture2D(grain,uv).r;
    float pits=texture2D(grain,uv*4.1+dust*.071).r;
    float rock=smoothstep(.29,.79,dust*.79+pits*.43);
    float light=dot(sphere,normalize(vec3(signum,.48,-.86)));
    float day=smoothstep(-.09,.59,light+.16*rock);
    vec3 base=mix(vec3(.005,.001,.019),vec3(.056,.029,.18),rock*rock);
    if(signum<0.)base+=lilac*field(uv*56.)*.53;
    else base+=vec3(.039,.024,.093)*rock*rock;
    vec3 land=vec3(.46,.43,.81)*(.29+.62*rock+.29*pits);
    c=mix(base,land,day)+vec3(.33,.27,.58)*day*day;
    c+=ice*(.093*aura+.29*limb+.49*line)*(.85+light*.39);
    alpha=max(disk,clamp(.18*aura+.92*limb+.49*line,0.,1.));
  }
  alpha*=energy*smoothstep(0.,max(.0001,min(.061,.18*radius)),gap);
  if(age>8.48)alpha*=actorMask(opaque);
  if(alpha<.006)discard;
  gl_FragColor=vec4(c,alpha);
}`

// Curved streaks are separate strips at different depths, not a texture on
// the sun. Their angular velocities fall with distance from the corona.
function trails(small) {
  const random = rng(773),
    p = [],
    uv = [],
    idx = [],
    count = small ? 87 : 195
  for (let i = 0; i < count; i++) {
    const R = 1.12 + random() ** 1.3 * 3.1,
      start = random() * TAU
    const span = 0.14 + 1.22 * random() ** 2,
      depth = random() * 1.6 - 0.87
    const tilt = random() - 0.5,
      w = 0.0028 + random() * 0.0078
    for (let j = 0; j <= 22; j++) {
      const u = j / 22,
        t = start + u * span,
        r = R - 0.23 * u * span
      for (const s of [-1, 1]) {
        const a = r + s * w * sin(Math.PI * u)
        p.push(a * cos(t), a * sin(t), depth + a * tilt * 0.38 * cos(t))
        uv.push(u, i / count)
      }
      const k = p.length / 3 - 2
      if (j > 0) idx.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  return buffer(p, idx, uv)
}
const path = `
uniform float age,quiet;
varying vec3 world;
varying float light;
void main(){
  float r=length(position.xy);
  float a=(age-5.)*(1.62+uv.y*1.84)/max(1.,r)*(1.-.82*quiet);
  vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
  vec3 pos=vec3(p,position.z);
  world=(modelMatrix*vec4(pos,1.)).xyz;
  light=(.13+.87*uv.x)*(.27+.72*sin(uv.y*142.)*sin(uv.y*142.))*(1.-smoothstep(2.94,4.16,r));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const thread = `
varying float light;
uniform float rush;
void main(){
 float gap=separation();
 gl_FragColor=vec4(vec3(1.45,1.11,2.14),rush*light*smoothstep(0.,.043,gap));
}`
export function syzygy(group, u, small, boss) {
  const quad = new T.PlaneGeometry(6, 6)
  const rush = { value: 0 }
  function globe(name, kind, order) {
    return art(
      group,
      name,
      quad,
      { ...u, body: { value: kind }, capture: { value: 0 }, radius: { value: 0 }, energy: { value: 0 } },
      celestial,
      photosphere,
      order,
    )
  }
  const sun = globe('Dark Meridian', 0, -6)
  const echo = globe('Buried eclipse', 0, 7)
  const wan = globe('Far moon', 1, -5)
  const wax = globe('Near moon', 2, -5)
  const orbit = art(
    group,
    'Bent starlight',
    trails(small),
    { ...u, rush },
    path,
    thread,
    -7,
    0,
    false,
    true,
  )
  function size(o, x, y, z, r, alpha) {
    o.visible = r > 0.0001 && alpha > 0.001
    o.position.set(x, y, z)
    o.material.uniforms.radius.value = r
    o.material.uniforms.energy.value = alpha
  }
  const finger = new T.Vector3(),
    thumb = new T.Vector3(),
    local = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  return (a, f, camera, reduced) => {
    const t = a.t,
      h = u.altitude.value,
      narrow = camera.aspect < 1
    const phase = gate(t, 4.53, 4.99, 6.09, 6.67)
    const catchSun = gate(t, 6.69, 7.09, 7.98, 8.046)
    const after = gate(t, 8.016, 8.177, 15.51, 16.57)
    const radius =
      (2.36 + 0.14 * sin(4.3 * t)) * phase + after * (4.07 + 0.8 * u.hit.value + 1.89 * u.release.value)
    const X = 0,
      Y = after > 0 ? 10.67 + 3.47 * (1 - smooth(8.49, 8.98, t)) : h + 9.21,
      Z = after > 0 ? -14.8 : -4.25
    // The eclipse pinches shut up high. Its reflection opens between
    // the two punctures, briefly hangs above the breach and falls through.
    const dt = t - a.beats[5]
    const fold = 1 - smooth(0, 0.267, dt)
    size(sun, X, Y, Z, radius * fold, phase + after * fold)
    echo.visible = false
    if (dt > 0 && dt < 0.69 && a.fired === 6) {
      const p = a.marks[5][0],
        q = a.marks[5][1]
      const open = gate(dt, 0.074, 0.241, 0.396, 0.69)
      local.set(0.5 * (p.x + q.x) - f.ox, 0, 0.5 * (p.z + q.z) - f.oz).applyAxisAngle(up, -a.yaw)
      const y = -0.23 + 1.88 * open * (reduced ? 0.71 : 1)
      size(echo, local.x, y, local.z, 1.39 * open, smooth(0, 0.31, open))
    }
    sun.material.uniforms.capture.value = catchSun
    if (catchSun > 0) {
      boss.bones.RightHandIndex4.getWorldPosition(finger)
      boss.bones.RightHandThumb4.getWorldPosition(thumb)
      const gap = finger.distanceTo(thumb)
      finger.lerp(thumb, 0.5)
      local.copy(finger).applyAxisAngle(up, -a.yaw)
      const path = 1 - smooth(6.77, 7.28, t)
      const crush = 1 - smooth(7.901, 8.032, t)
      const r = (gap * 0.354 + 0.17 * path) * crush
      size(
        sun,
        local.x + 0.094 * path,
        local.y + 0.004 + 0.42 * path,
        local.z - 0.097 * path,
        r,
        catchSun,
      )
    }
    const cross = gate(t, 4.96, 5.46, 6.04, 6.57)

    for (let j = 0; j < 2; j++) {
      const moon = j ? wax : wan,
        s = j ? 1 : -1
      const span = narrow ? 3.21 : 5.63
      const k = smooth(4.94 + 0.12 * j, 6.17, t)
      const dist = span + 2.36 * (1 - k)
      const m = after > 0 ? after : cross
      size(
        moon,
        s * (after > 0 ? 9.54 : dist),
        after > 0 ? 7.51 + 1.78 * s : h + 3.87 + s * (1.02 - 1.25 * k),
        after > 0 ? -14.1 : -2.82 + 2 * k + s * 0.69,
        m * (after > 0 ? 2.31 : 2.16 + 1.22 * k),
        m,
      )
    }
    const speed = gate(t, 4.69, 5.41, 6.14, 6.65)
    rush.value = (speed * 0.98 + 0.33 * after + 0.68 * catchSun) * (reduced ? 0.43 : 1)
    orbit.visible = rush.value > 0.001 && sun.visible
    if (orbit.visible) {
      orbit.position.copy(sun.position)
      orbit.scale.setScalar(sun.material.uniforms.radius.value)
      orbit.rotation.x = after > 0 ? -0.24 : -0.39
    }
  }
}
