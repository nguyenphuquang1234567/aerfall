import * as T from 'three'
import { rng } from '../mesh.js'
import { cellsFor, split, cutFacade } from './fracture.js'
import { craft, prefab } from './craft.js'
const { sin, cos, PI } = Math
const tones = [0xfff9ee, 0xe096a3, 0x89e0de, 0xffc294, 0xadaaff]
const skyVertex = `
varying vec3 v;
void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const skyFrag = `
varying vec3 v;
uniform float time, eclipse, dawn;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float clouds(vec2 p){
 float n=0.,a=.53;
 for(int i=0;i<5;i++){n+=a*noise(p);p=mat2(1.4,1.4,-1.4,1.4)*p+17.;a*=.495;}return n;
}
void main(){
 vec3 d=normalize(v+1e-5);
 float h=max(.001,d.y);
 vec3 sun=normalize(vec3(-.24,.39,-1.));
 float r=length(d-sun);
 vec3 low=mix(vec3(1.,.43,.28),vec3(1.12,.75,.54),dawn);
 vec3 hi=mix(vec3(.054,.058,.208),vec3(.09,.35,.64),dawn);
 vec3 col=mix(low,hi,smoothstep(-.06,.56,h));
 col=mix(col,vec3(.015,.019,.073),.74*smoothstep(.48,1.,h));
 vec2 p=d.xz/(.11+h)*2.7+vec2(.008*time,0.);
 float n=clouds(p*vec2(1.,1.85));
 float edge=clouds(p*vec2(1.,1.85)+vec2(0.,.035));
 vec3 cloud=mix(vec3(1.,.51,.36),vec3(.34,.19,.37),smoothstep(.04,.6,h));
 col=mix(col,cloud+.33*smoothstep(.01,.065,n-edge),.73*smoothstep(.46,.72,n)*smoothstep(.01,.085,h)*(1.-smoothstep(.5,.95,h)));
 // The ray at the waterline never meets the cloud plane. Match the fog on the distant shore.
 vec3 shore=mix(vec3(.823,.356,.332),vec3(.342,.617,.839),dawn);
 col=mix(shore,col,smoothstep(-.08,.085,d.y));
 vec2 s=d.xy*340.;
 col+=step(.993,hash(floor(s)))*smoothstep(.29,.56,h)*exp(-28.*dot(fract(s)-.5,fract(s)-.5))*(1.-dawn);
 col*=mix(vec3(1.),vec3(.2,.075,.24),eclipse);
 col+=vec3(1.,.54,.33)*.35*exp(-7.*r);
 float moon=1.-smoothstep(.115,.117,r);
 float ink=smoothstep(.104,.106,length(d-sun-vec3(.037,.023,.0)*(1.-eclipse)));
 vec3 rock=vec3(1.49,1.04,.66)*(.81+.48*clouds(d.xy*41.));
 vec3 disk=mix(rock,mix(col*.58,vec3(.016,.003,.026),eclipse),1.-ink);
 col=mix(col,mix(disk,vec3(2.6,2.02,1.27),dawn*(1.-eclipse)),moon);
 gl_FragColor=vec4(col,1.);
}`
function paving() {
  const c = document.createElement('canvas')
  c.width = c.height = 1536
  const g = c.getContext('2d'),
    r = rng(92)
  g.fillStyle = '#443d4a'
  g.fillRect(0, 0, 1536, 1536)
  for (let j = 0; j < 96; j++)
    for (let i = -1; i < 61; i++) {
      let x = i * 26 + 13 * (j % 2),
        y = j * 16
      const road = Math.min(x, 1536 - x, y, 1536 - y) < 246
      const v = r() * 13
      g.fillStyle = road ? 'hsl(228,12%,' + (38 + v) + '%)' : 'hsl(20,19%,' + (56 + v) + '%)'
      g.beginPath()
      g.roundRect(x, y, 25, 15, 2 + r() * 3)
      g.fill()
      g.fillStyle = '#ffdeb033'
      g.fillRect(x + 2, y, 21, 1.5)
    }
  g.translate(768, 768)
  for (let j = 0; j < 4; j++) {
    g.rotate(PI / 2)
    for (let i = 0; i < 28; i++) {
      g.fillStyle = i % 2 ? '#efcb98' : '#c2946f'
      g.fillRect(i * 38 - 532, 499, 37, 24)
    }
    g.fillStyle = '#3f3b4a'
    g.fillRect(-493, 480, 986, 11)
    for (let k = 0; k < 2; k++) {
      g.fillStyle = '#ca9d61'
      g.fillRect(-520, 672 + k * 6, 1040, 2)
      g.fillStyle = '#f9d298'
      g.fillRect(-480, 451 + k * 11, 960, 3)
    }
    for (let i = -6; i <= 6; i++) {
      g.save()
      g.translate(77 * i, 458)
      g.rotate(PI / 4)
      g.fillStyle = '#f5d2a4'
      g.fillRect(-10, -10, 20, 20)
      g.fillStyle = '#514658'
      g.fillRect(-6, -6, 12, 12)
      g.restore()
    }
    g.save()
    g.translate(768, 768)
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = i === 1 ? '#edc386' : '#c6946a'
      g.lineWidth = 3 + i
      g.beginPath()
      g.arc(0, 0, 165 + 13 * i, 0, 2 * PI)
      g.stroke()
    }
    for (let i = 0; i < 16; i++) {
      g.rotate(PI / 8)
      g.fillStyle = '#dbb681'
      g.beginPath()
      g.moveTo(0, 158)
      g.lineTo(17, 89)
      g.lineTo(0, 34)
      g.closePath()
      g.fill()
      g.fillStyle = '#78645e'
      g.beginPath()
      g.moveTo(0, 158)
      g.lineTo(-17, 89)
      g.lineTo(0, 34)
      g.closePath()
      g.fill()
    }
    g.restore()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(5, 5)
  tex.anisotropy = 8
  return tex
}
function paints(clock, player, cutaway) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.74 })
  m.onBeforeCompile = (s) => {
    s.uniforms.portTime = clock
    s.uniforms.keeper = { value: player }
    s.uniforms.cutaway = cutaway
    s.vertexShader =
      'attribute float injury;attribute float surface;uniform float portTime;varying float hurt,kind;varying vec3 local,fragmentPos;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nhurt=injury;kind=surface;local=position;if(kind==3. && position.y>.1)transformed.x+=.032*position.y*sin(position.z*3.4+portTime*2.+instanceMatrix[3].x);fragmentPos=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
      )
    s.fragmentShader =
      'uniform float portTime;uniform vec3 keeper;uniform vec4 cutaway;varying float hurt,kind;varying vec3 local,fragmentPos;\n' +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          if(kind==4.||kind==2.)roughnessFactor=.36;
          if(vColor.a>.15)roughnessFactor=.21;
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
     // Fade foreground rubble and roof trim before either fills the camera.
     float fade=smoothstep(.19,1.05,1./max(.0001,gl_FragCoord.w));
     vec3 sight=keeper+vec3(0.,1.12,0.)-cameraPosition;
     vec3 ray=fragmentPos-cameraPosition;
     if(cutaway.w>0.){
        float depth=length(cutaway.xyz-cameraPosition);
        float forward=dot(ray,normalize(cutaway.xyz-cameraPosition));
        fade*=smoothstep(.79,.96,forward/max(1.,depth));
     }
     float u=dot(ray,sight)/max(.0001,dot(sight,sight));
     if(u<.98 && (abs(hurt)>.005 || cutaway.w>0.))fade*=smoothstep(.56,1.67,length(ray-sight*u));
     if(fade<1.&&fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)))>fade)discard;
     vec2 cell=local.xy+local.z*.283;
     float grain=fract(sin(dot(floor(cell*63.),vec2(41.61,18.75)))*762.94);
     outgoingLight*=.882+.196*grain;
     vec3 look=normalize(cameraPosition-fragmentPos+vec3(1.e-5));
     float farFade=1.-smoothstep(12.,35.,length(ray));
     if(kind==1.&&vColor.a<.06){
        vec2 brick=local.xy*vec2(1.82,4.67);
        brick.x+=mod(floor(brick.y),2.)*.5;
        vec2 face=fract(brick);
        float id=fract(sin(dot(floor(brick),vec2(53.11,18.7)))*671.91);
        float joint=smoothstep(.0,.044,face.y)*smoothstep(.0,.018,face.x);
        float groove=1.-smoothstep(.0,.081,face.y);
        float vertical=1.-smoothstep(.0,.052,face.x);
        float area=1.-smoothstep(.297,.31,abs(local.z));
        outgoingLight*=1.+farFade*area*((id-.5)*.29-.36*(1.-joint)+.18*(groove+vertical)*joint);
        outgoingLight*=1.-.24*smoothstep(1.14,1.48,abs(local.x))*(1.-smoothstep(.25,.4,abs(local.z)));
        outgoingLight*=.76+.24*smoothstep(-1.75,-1.02,local.y);
     }
     if(kind==2. && vColor.a<.1){
        vec2 tile=vec2(local.x*2.72,(local.y-.62*local.z)*3.2);
        tile.x+=mod(floor(tile.y),2.)*.5;
        vec2 delta=fract(tile);
        float lip=smoothstep(.0,.08,delta.x)*smoothstep(.0,.1,delta.y);
        float slate=fract(sin(dot(floor(tile),vec2(39.8,1.37)))*182.1);
        outgoingLight*=.52+.25*slate+.37*lip+.23*delta.y;
        outgoingLight+=vec3(.039,.068,.081)*smoothstep(.87,.99,delta.y);
     }
     if(kind==3.&&local.y>0.){
        outgoingLight+=vColor.rgb*.12;
     }
     if(kind==1.&&vColor.a>.12){
       // A second plane behind mullions gives distant curtains and shelves parallax.
       vec2 uv=local.xy+.27*look.xy;
       float curtain=smoothstep(.31,.48,abs(fract(uv.x*.82)-.5));
       float fold=.75+.25*sin(uv.x*58.+uv.y);
       float slats=1.-.32*smoothstep(.83,1.,sin(uv.y*25.));
       float amber=.36+.64*smoothstep(-1.3,1.2,uv.y);
       outgoingLight*=.44;
       outgoingLight+=vColor.rgb*vColor.a*1.87*amber*slats*(1.-.75*curtain*fold);
       outgoingLight+=vec3(.23,.19,.34)*smoothstep(.57,.81,sin(uv.x*4.-uv.y*5.))*max(0.,.71-abs(look.z));
     }else outgoingLight+=vColor.rgb*vColor.a*1.59;
     if(kind!=3.)outgoingLight*=.63+.37*smoothstep(.0,.89,fragmentPos.y);
     if(kind==4.)outgoingLight+=vec3(.045,.031,.065)*(1.-smoothstep(.08,.125,fragmentPos.y));
     if(hurt>.002){
       float k=cell.y+.2*cell.x+vColor.g;cell.x+=.42*sin(cell.y*2.1+vColor.r);
       float zig=abs(cell.x+.25*sin(3.*k)+.09*sin(11.*k)+.044*cos(22.*k));
       float branch=abs(cell.x-.6*k+.12*sin(7.*k)+.03*cos(41.*k));
       float line=min(zig,branch+.012);
       float cut=(1.-smoothstep(.008,.066,line))*smoothstep(.0,.25,hurt);
       outgoingLight=mix(outgoingLight,vec3(.009,.004,.012),cut);
       outgoingLight*=1.-hurt*.21;
     }
     if(hurt<-.1)outgoingLight=mix(outgoingLight,vec3(.12,.87,1.06),.2+.17*smoothstep(.63,1.,sin(6.*local.y+2.*local.x-6.*portTime)));
     #include <opaque_fragment>`,
        )
  }
  return m
}
export function harbour(scene, city, small) {
  const clock = { value: 0 },
    eclipse = { value: 0 },
    dawn = { value: 0 }
  const sky = new T.Mesh(
    new T.SphereGeometry(149, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: clock, eclipse, dawn },
      vertexShader: skyVertex,
      fragmentShader: skyFrag,
    }),
  )
  sky.renderOrder = -5
  scene.add(sky)
  const haze = new T.FogExp2(0xd68e94, 0.0117)
  scene.fog = haze
  const key = new T.DirectionalLight(0xffc198, 2.53),
    hemi = new T.HemisphereLight(0xffe4d7, 0x958cde, 1.49)
  key.position.set(-32, 54, -24)
  key.castShadow = true
  const area = small ? 31 : 47
  Object.assign(key.shadow.camera, {
    left: -area,
    right: area,
    top: area,
    bottom: -area,
    near: 0.1,
    far: 165,
  })
  key.shadow.mapSize.setScalar(small ? 1024 : 2048)
  key.shadow.bias = -0.00029
  key.shadow.normalBias = 0.035
  scene.add(key, key.target, hemi)
  const ground = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.MeshStandardMaterial({ map: paving(), roughness: 0.48, color: 0xf6e4d7 }),
  )
  ground.receiveShadow = true
  ground.rotation.x = -PI / 2
  scene.add(ground)
  const sea = new T.Mesh(
    new T.PlaneGeometry(360, 360),
    new T.ShaderMaterial({
      uniforms: { time: clock, seaFog: { value: haze.color } },
      vertexShader: skyVertex,
      fragmentShader: `varying vec3 v;uniform float time;uniform vec3 seaFog;
 void main(){float a=sin(v.y*6.+time+.8*sin(v.x*2.14+v.y))+.4*sin(v.y*21.-time*1.4+v.x);
 vec3 c=mix(vec3(.068,.102,.19),vec3(.27,.29,.37),.5+a*.34);c+=vec3(.77,.33,.15)*smoothstep(1.09,1.39,a)*.39;
 float haze=smoothstep(23.,102.,length(v.xy-cameraPosition.xz*vec2(1.,-1.)));
 gl_FragColor=vec4(mix(c,seaFog,haze*.97),1.);}`,
    }),
  )
  sea.rotation.x = -PI / 2
  sea.position.y = -1
  scene.add(sea)
  const bg = craft(),
    rand = rng(5)
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4,
      r = 81 + rand() * 34,
      x = cos(a) * r,
      z = sin(a) * r,
      y = 7 + rand() ** 3 * 28
    bg.ball(x, -6, z, 14, y, 15, 0x433451)
    // Terraces, lanterns and clustered spires on the other side of the water.
    const stone = i % 2 ? 0x965969 : 0x805969,
      tile = 0x33325b
    const height = y - 3 + rand() * 6
    bg.lathe(x, height * 0.5 - 1, z, 4.9, 6.4, height + 2, stone, 9)
    bg.lathe(x, height, z, 5.1, 4.9, 0.67, tile, 9)
    for (let j = 0; j < 5; j++) {
      const u = a + j * 1.256,
        dx = x + 4.9 * cos(u),
        dz = z + 4.9 * sin(u)
      const h = height + 1.4 + rand() * 3.8
      bg.box(dx, h - 4, dz, 2.85, 8, 3.5, stone, 0, -u)
      bg.lathe(dx, h + 1.03, dz, 0.7, 2.55, 2.3, tile, 4, 0, 0.785 - u)
      if (rand() > 0.37)
        bg.box(dx + 1.44 * cos(u), h - 1.7, dz + 1.44 * sin(u), 0.12, 1.66, 0.64, 0xffd098, 0, -u)
    }
    if (i % 3 !== 1) {
      const top = height + 3 + rand() * 9,
        w = 1.5 + 1.3 * rand()
      bg.lathe(x, (top + height) * 0.5, z, w, w + 0.8, top - height, stone)
      bg.lathe(x, top - 2, z, w + 0.44, w + 0.21, 0.53, tile)
      bg.lathe(x, top, z, w + 0.26, w + 0.55, 0.38, tile)
      if (i % 3 === 2) {
        bg.ball(x, top + 0.2, z, w + 0.45, w * 1.38, w + 0.45, tile, 1)
        bg.lathe(x, top + w * 1.5, z, 0.35, 0.66, 2.1, stone)
        bg.gem(x, top + w * 1.5 + 1.23, z, 0.31, 1.35, 0.31, 0xffddb5)
      } else {
        const spire = 6 + rand() * 8
        bg.lathe(x, top + spire * 0.5, z, 0.05, w + 0.5, spire, tile)
        bg.gem(x, top + spire, z, 0.26, 1.58, 0.26, 0xffddb5)
        for (let j = 0; j < 4; j++) {
          const dx = x + cos((j * PI) / 2) * w,
            dz = z + sin((j * PI) / 2) * w
          bg.lathe(dx, top - 1.7, dz, 0.57, 0.64, 5, stone, 6)
          bg.lathe(dx, top + 2.6, dz, 0.01, 0.86, 3.7, tile, 6)
        }
      }
    }
  }
  const islands = new T.Mesh(bg.merge(), new T.MeshLambertMaterial({ vertexColors: true }))
  scene.add(islands)
  const cutaway = { value: new T.Vector4(0, 0, 0, 0) }
  const mat = paints(clock, city.feet, cutaway),
    batches = [],
    debris = new Map()
  for (const kind of new Set(city.pieces.map((p) => p.kind))) {
    const items = city.pieces.filter((p) => p.kind === kind)
    const surface =
      split.includes(kind) && kind !== 'floor'
        ? 1
        : ['mansard', 'belfry', 'dome', 'lantern', 'crown'].includes(kind)
          ? 2
          : kind === 'tree'
            ? 3
            : ['car', 'paving'].includes(kind)
              ? 4
              : 0
    const geo = prefab(kind),
      count = items.length
    const mesh = new T.InstancedMesh(geo, mat, count)
    const injury = new T.InstancedBufferAttribute(new Float32Array(count), 1)
    geo.setAttribute('surface', new T.InstancedBufferAttribute(new Float32Array(count).fill(surface), 1))
    geo.setAttribute('injury', injury)
    mesh.name = kind
    mesh.castShadow = kind !== 'paving'
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    items.forEach((p, i) => {
      p.tint = new T.Color(
        kind === 'car' ? [0xffffff, 0x64baff, 0xffcb6c, 0x64ffff][p.variant] : tones[p.variant],
      )
      p.bound =
        kind === 'tree' ? 4 : kind === 'belfry' || kind === 'lantern' ? 9 : p.size.length() * 0.56 + 1
      mesh.setColorAt(i, p.tint)
    })
    batches.push({ mesh, items, injury })
    scene.add(mesh)
    if (split.includes(kind)) {
      const table = new Map()
      debris.set(kind, table)
      for (const cell of cellsFor(kind)) {
        const piece = cutFacade(geo, cell)
        const damage = new T.InstancedBufferAttribute(new Float32Array(112), 1)
        piece.setAttribute(
          'surface',
          new T.InstancedBufferAttribute(new Float32Array(112).fill(surface), 1),
        )
        piece.setAttribute('injury', damage)
        const m = new T.InstancedMesh(piece, mat, 112)
        m.castShadow = m.receiveShadow = true
        m.frustumCulled = false
        m.count = 0
        table.set(cell, m)
        scene.add(m)
      }
    }
  }
  const mat4 = new T.Matrix4(),
    unit = new T.Vector3(1, 1, 1),
    base = new T.Color(0xd68e94),
    dim = new T.Color(0x663565),
    day = new T.Color(0x9eceec)
  const relics = new T.InstancedMesh(
    new T.OctahedronGeometry(0.56),
    new T.MeshBasicMaterial({ color: new T.Color(2.63, 1.31, 0.24) }),
    5,
  )
  relics.frustumCulled = false
  scene.add(relics)
  const clip = new T.Frustum(),
    ball = new T.Sphere(),
    projection = new T.Matrix4()
  const towers = city.pieces.filter((p) => p.relic)
  function draw(camera, night, sunrise) {
    const t = city.time
    clock.value = t
    const focus = city.sightline
    if (focus) cutaway.value.set(focus.x, focus.y, focus.z, 1)
    else cutaway.value.w = 0
    eclipse.value = night
    dawn.value = sunrise
    sky.position.copy(camera.position)
    haze.color.copy(base).lerp(day, sunrise).lerp(dim, night)
    key.intensity = (2.53 + sunrise * 0.8) * (1 - 0.87 * night)
    hemi.intensity = 1.23 - night * 0.82
    const x = Math.round(city.feet.x * 4) / 4,
      z = Math.round(city.feet.z * 4) / 4
    key.target.position.set(x, 0, z)
    key.position.set(x - 32, 54, z - 24)
    for (const table of debris.values()) for (const m of table.values()) m.count = 0
    for (const chip of city.chips) {
      const m = debris.get(chip.kind).get(chip.cell)
      m.geometry.attributes.injury.setX(m.count, chip.repair || chip.held || chip.frozen ? -1 : 0.33)
      m.setMatrixAt(m.count++, mat4.compose(chip.pos, chip.rot, unit))
    }
    for (const table of debris.values())
      for (const m of table.values()) {
        m.visible = m.count > 0
        if (m.visible) {
          m.instanceMatrix.needsUpdate = true
          m.geometry.attributes.injury.needsUpdate = true
        }
      }
    clip.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const { mesh, items, injury } of batches) {
      let count = 0
      for (const p of items) {
        if (p.children) continue
        // Leave a halo of casters beyond the view boundary.
        ball.center.copy(p.pos)
        ball.radius = p.bound + (small ? 3 : 7)
        if (!clip.intersectsSphere(ball) && p.pos.distanceToSquared(city.feet) > 400) continue
        if (small && p.pos.distanceToSquared(city.feet) > 2601 && !p.building) continue
        mesh.setMatrixAt(count, mat4.compose(p.pos, p.rot, unit))
        mesh.setColorAt(count, p.tint)
        injury.setX(count++, p.repair || p.held || p.frozen ? -1 : 1 - p.hp / p.hardness)
      }
      mesh.count = count
      mesh.visible = count > 0
      if (count) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
        injury.needsUpdate = true
      }
    }
    let n = 0
    for (const p of towers)
      if (!p.claimed)
        relics.setMatrixAt(
          n++,
          mat4
            .makeRotationY(t * 1.6)
            .scale(unit.set(1, 2.1, 1))
            .setPosition(p.pos.x, p.pos.y + 6.95 + sin(t * 2) * 0.32, p.pos.z),
        )
    unit.setScalar(1)
    relics.count = n
    relics.instanceMatrix.needsUpdate = true
  }
  return { draw, towers }
}
