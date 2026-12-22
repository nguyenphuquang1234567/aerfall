import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { assassin } from './actor'
import { smooth } from '../combat'
import { buffer, mesh, surface, V } from '../mesh'
import { execution } from './alibi'
const { sin, cos, PI } = Math

// The accomplice is a second live skeleton. Its projection against the
// screen gains depth when it disobeys the woman casting it.
export function accomplice(scene, source, U) {
  const frame = new T.Group()
  scene.add(frame)
  const model = clone(source)
  const actor = assassin(frame, model, true)
  const pen = U.nib.value
  const skin = model.getObjectByProperty('isSkinnedMesh', true)
  const matte = skin.material
  matte.customProgramCacheKey = () => 'Byobu.print'
  matte.onBeforeCompile = (shader) => {
    shader.uniforms.time = U.time
    shader.uniforms.cloth = U.cloth
    shader.vertexShader =
      'varying vec3 paper;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npaper=position;')
    shader.fragmentShader =
      'varying vec3 paper;uniform float time;uniform sampler2D cloth;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float reveal=smoothstep(7.55,8.23,time);
        vec3 p=paper*1000.;
        float red=smoothstep(.025,.21,diffuseColor.r-1.4*diffuseColor.g);
        float light=dot(normal,normalize(vec3(.4,.55,.71)));
        float silk=smoothstep(.46,.79,diffuseColor.g);
        vec2 q=vec2(abs(p.x)-39.,p.y-1741.);
        float lid=1.-smoothstep(.78,1.04,length(vec2(q.x/20.,(q.y-.25*q.x)/6.1)));
        float eyes=lid*step(40.,p.z)*reveal;
        float edge=1.-abs(dot(normal,normalize(vViewPosition+vec3(.00001))));
        float grain=texture2D(cloth,paper.xy*1.7).r;
        float peel=smoothstep(11.26,12.06,time);
        if(peel>0. && peel*1.72>grain+.00032*p.y+.12)discard;
        vec3 c=vec3(.003,.001,.007)+vec3(.009,.004,.012)*smoothstep(.16,.52,light)*reveal;
        c+=vec3(.127,.009,.014)*red*(1.+2.91*reveal);
        c+=vec3(.141,.058,.037)*silk*reveal*(.28+smoothstep(.23,.67,light));
        c+=vec3(.43,.072,.024)*edge*edge*edge*(.1+.9*reveal);
        c+=eyes*vec3(4.6,.14,.061);
        c+=peel*vec3(.86,.079,.019)*grain;
        outgoingLight=c;
        #include <opaque_fragment>
      `,
      )
  }
  const hems = []
  actor.root.traverse((o) => {
    o.castShadow = false
    if (o.isMesh && !o.isSkinnedMesh && !actor.moons.includes(o)) {
      hems.push(o)
      o.material.emissive.setRGB(0.26, 0.003, 0.006)
    }
  })
  // Lengths of painted obi still anchored at the spine when the print lifts.
  const belt = new V(),
    spine = actor.root.getObjectByName('Spine02')
  const strips = surface(80, 6, (u, v) => [u, v, 0])
  const silk = new T.ShaderMaterial({
    uniforms: { ...U, belt: { value: belt } },
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 st;
      uniform float time, reduced;
      uniform vec3 belt;
      void main(){
        float u=uv.x,v=uv.y-.5;
        float i=float(gl_InstanceID);
        float side=mod(i,2.)*2.-1.;
        float n=floor(i/2.);
        float tease=smoothstep(7.34,8.69,time);
        float strike=smoothstep(10.9,11.24,time);
        float release=smoothstep(11.34,12.24,time);
        float s=sin(time*2.6-u*7.9+n*.82+side);
        float sweep=sin(u*8.43-time*2.27+side*.67+n*.68);
        float thickness=(.27+.82*n)*(.71+.42*sweep)*smoothstep(.0,.11,u)*(1.-smoothstep(.78,1.,u));
        vec3 p=belt;
        p.x+=side*u*(7.+5.*n)*tease+3.*strike*u*(1.-reduced);
        p.y+=tease*(u*(.7+2.6*n+2.1*s+2.2*sweep-7.*release)+v*thickness);
        p.z-=.23+u*(1.+3.*cos(u*5.+time*1.1+i))+v*thickness*s;
        p.y+=2.*sin(4.*u)*tease*(1.-reduced);
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D cloth;
      varying vec2 st;
      uniform float time;
      void main(){
        float u=st.x, v=st.y;
        vec2 dye=texture2D(cloth,vec2(u-time*.37,v*.22)).ra;
        if(dye.x*.4+u*.43+.18< smoothstep(11.3,12.21,time) || u> .87+dye.x*.15)discard;
        float edge=min(v,1.-v);
        float gold=1.-smoothstep(.004,.016,abs(edge-.081));
        vec3 silk=mix(vec3(.068,.001,.017),vec3(.81,.011,.019),.26*dye.y+.43*dye.x+.28*sin(9.*u-time*3.));
        gl_FragColor=vec4(silk+gold*vec3(1.13,.36,.081),1.);
      }`,
  })
  // One draw for six strips with independent phase and free edges.
  const strands = new T.InstancedMesh(strips, silk, 6)
  scene.add(strands)
  strands.name = 'Obi leaving the print'
  strands.frustumCulled = false
  return (f, t) => {
    frame.visible = t > 1.47 && t < 12.38
    strands.visible = frame.visible && t >= 7.45 && t < 12.25
    if (!frame.visible) return
    // The IK solver works in metres. Solve with an identity parent, then
    // project the whole hierarchy, including silk and the crescent sockets.
    frame.scale.setScalar(1)
    frame.position.set(0, 0, 0)
    frame.updateMatrixWorld(true)
    actor.animate(f, false)
    const lift = smooth(7.53, 8.44, t)
    const scale = 0.01 + 5.09 * smooth(1.47, 2.26, t) + 1.28 * lift
    const attack = smooth(10.98, 11.28, t)
    const slide = smooth(11.34, 12.09, t)
    frame.visible = t < 12.08
    for (const hem of hems) hem.scale.setScalar(1 - slide)
    frame.scale.set(scale, scale, scale * (0.074 + 0.926 * lift))
    frame.position.set(
      -0.56 * lift + 1.41 * attack,
      -0.12 * lift - 3.14 * slide,
      -13.47 + 4.36 * lift + 1.82 * attack - 5.05 * slide,
    )
    frame.updateMatrixWorld(true)
    spine.getWorldPosition(belt)
    for (let i = 0; i < actor.moons.length; i++) {
      const blade = actor.moons[i]
      const swing = smooth(10.96, 11.26, t)
      blade.scale.multiplyScalar((1 + 0.18 * lift) * (1 - slide))
      blade.scale.y *= 1 + (i === 1 ? 0.69 : 0.31) * lift
      blade.rotation.z += (i === 1 ? -0.88 + 2.06 * swing : 1.05) * lift
      blade.material.emissive.setRGB(0.06 + lift * 0.92, 0.021 + 0.17 * lift, 0.023 + 0.063 * lift)
      const side = (t < 5.63 ? 1 : -1) * U.hand.value
      if ((i === 1) === side > 0) blade.localToWorld(pen.set(-side * 0.38, 0.021, 0))
    }
  }
}

export function paperBird(parent) {
  const p = [],
    color = []
  function face(a, b, c, tint) {
    const rgb = new T.Color(tint)
    p.push(...a, ...b, ...c)
    for (let k = 0; k < 3; k++) color.push(rgb.r, rgb.g, rgb.b)
  }
  for (const s of [-1, 1]) {
    const head = [0, 0.42, 0.47],
      beak = [0, 0.25, 0.73],
      chin = [0.1 * s, 0.27, 0.48],
      throat = [0, -0.05, 0.25],
      nape = [0, 0.37, 0.26],
      body = [0.13 * s, 0.05, 0.076],
      end = [0, 0.42, -0.78],
      rump = [0, 0.03, -0.22],
      wing = [s, 0.71, -0.42],
      fold = [0.62 * s, 0.29, -0.06],
      tip = [0.42 * s, 0.076, -0.43]
    face(head, beak, chin, 0xfcc554)
    face(nape, body, rump, 0xb71d1b)
    face(head, chin, nape, 0xff321f)
    face(chin, nape, body, 0xaf0921)
    face(chin, body, throat, 0xff8150)
    face(body, throat, rump, 0x9a0418)
    face(body, end, rump, 0xea1c20)
    face(body, fold, wing, 0xff3922)
    face(body, wing, tip, 0xb1091a)
    face(tip, body, rump, 0x8a0518)
    face(fold, wing, [s * 0.91, 0.61, -0.34], 0xffce73)
  }
  const shape = buffer(p, null, null, color)
  const bird = mesh(shape, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), parent)
  bird.name = 'One folded nightjar'
  const here = new V()
  return (boss, t, angle, clean) => {
    const back = t > execution
    bird.visible = (t > 0.06 && t < 2.28) || (t > 11.73 && t < 12.82)
    if (!bird.visible) return
    bird.material.color.setHex(!back ? 0xffffff : clean ? 0xfffee2 : 0x332339)
    const outward = smooth(1.23, 2.33, t)
    const u = back ? 1 - smooth(11.97, 12.28, t) : outward
    const size =
      0.163 *
      (back
        ? smooth(11.73, 12.21, t) * (1 - smooth(12.55, 12.82, t))
        : smooth(0.05, 0.39, t) * (1 - smooth(1.96, 2.28, t)))
    here.set(0.011 + u * 1.1, 0.008 + u * 1.1 + sin(u * PI) * 1.27, -0.009 - u * u * 4.8)
    here.applyAxisAngle(T.Object3D.DEFAULT_UP, angle)
    bird.position.copy(boss.palm).add(here)
    bird.rotation.set(
      0.17 + u * 0.36,
      angle + 1.07 + u * 3.37,
      -0.14 + 0.13 * sin(10 * t) - 0.53 * u,
      'YXZ',
    )
    bird.scale.set(size * (0.1 + 0.9 * smooth(0.22, 0.63, t)), size, size)
  }
}
