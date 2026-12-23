import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { princess } from '../../src/athy/actor.js'
import { curtain } from '../../src/athy/lastPage.js'
import { moves } from '../../src/athy/duel.js'

const el = (id) => document.getElementById(id)
const stage = el('stage')

const decode = (id) => {
  const node = el(id)
  if (!node) return null
  const b64 = node.textContent.trim()
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
  node.remove()
  return bytes.buffer
}

const animList = [
  { id: 'idle', label: 'Đứng thở (Idle)', length: 6, state: 'duel' },
  { id: 'intro', label: 'Cúi chào (Intro)', length: 5.5, state: 'intro' },
  { id: 'open', label: 'Choáng (Stagger)', length: 2.75, state: 'duel' },
  { id: 'won', label: 'Gục ngã (Defeat)', length: curtain, state: 'won' },
  { id: 'foil', label: "A Queen's Gambit (foil)", length: moves.foil.length, cast: moves.foil, key: 'foil' },
  { id: 'rose', label: 'Garden of Spite (rose)', length: moves.rose.length, cast: moves.rose, key: 'rose' },
  { id: 'well', label: "The Emperor's Blood (well)", length: moves.well.length, cast: moves.well, key: 'well' },
  { id: 'moth', label: 'Silkwing Rebellion (moth)', length: moves.moth.length, cast: moves.moth, key: 'moth' },
  { id: 'palace', label: 'Ulti 1 · Inverted Palace', length: moves.palace.length, cast: moves.palace, key: 'palace' },
  { id: 'waltz', label: 'Hard · Wind-Up Waltz', length: moves.waltz.length, cast: moves.waltz, key: 'waltz' },
  { id: 'swan', label: 'Hard · The Name He Forgot', length: moves.swan.length, cast: moves.swan, key: 'swan' },
  { id: 'verdict', label: 'Ulti 2 · Execution That Never Was', length: moves.verdict.length, cast: moves.verdict, key: 'verdict' },
]

async function boot() {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: location.search.includes('qa'),
  })
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  stage.append(renderer.domElement)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.02, 20)
  camera.position.set(0, 0, 3.1)
  const orbit = new OrbitControls(camera, renderer.domElement)
  orbit.minZoom = 0.27
  orbit.maxZoom = 8
  orbit.autoRotateSpeed = 2.7
  orbit.zoomToCursor = true
  orbit.screenSpacePanning = true

  const loader = new GLTFLoader()
  const gltf4k = await loader.parseAsync(decode('model'), '')
  const group4k = gltf4k.scene
  scene.add(group4k)

  const parts4k = []
  group4k.traverse((mesh) => {
    if (!mesh.isMesh) return
    const satin = mesh.material
    if (satin.map) satin.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    const anime = new T.MeshBasicMaterial({ map: satin.map })
    const clay = new T.MeshStandardMaterial({
      color: 0xe7e1e1,
      roughness: 0.84,
      normalMap: satin.normalMap,
      normalScale: satin.normalScale?.clone?.() || new T.Vector2(1, 1),
    })
    parts4k.push({ mesh, materials: [anime, satin, clay] })
  })

  // Load in-game rigged Athanasia model + procedural actor animations.
  let gameActor = null
  const gameGroup = new T.Group()
  gameGroup.visible = false
  scene.add(gameGroup)
  const partsGame = []
  const gameBuf = decode('model-game')
  if (gameBuf) {
    const gltfGame = await loader.parseAsync(gameBuf, '')
    const farIdx = gltfGame.parser.json.meshes?.[0]?.extras?.farIndex
    if (farIdx != null) {
      gltfGame.farIndex = await gltfGame.parser.getDependency('accessor', farIdx)
    }
    gameActor = princess(gameGroup, gltfGame)
    // Pose once in idle so Box3 measures actual standing height (not raw bind offset).
    gameActor.pose(
      { cast: null, clock: 0, flightPlan: null, state: 'duel', intro: 0, open: 0, result: 0, hitAt: -10, x: 0, z: 0, yaw: 0, ox: 0, oz: 0 },
      { reverseAngle: false },
      0.016,
      0,
    )
    gameGroup.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(gameActor.mesh)
    const center = box.getCenter(new T.Vector3())
    const size = box.getSize(new T.Vector3())
    const scale4k = 1.98 / Math.max(0.01, size.y)
    gameGroup.scale.setScalar(scale4k)
    gameGroup.position.set(0, -center.y * scale4k + 0.06, 0)
    gameActor.root.traverse((mesh) => {
      if (!mesh.isMesh) return
      const orig = mesh.material
      let clay
      if (mesh === gameActor.head.children[0]) {
        // The detached hair needs the same moving guides in both modes.
        clay = new T.ShaderMaterial({
          side: orig.side,
          defines: orig.defines,
          uniforms: orig.uniforms,
          vertexShader: orig.vertexShader,
          fragmentShader: `
          varying vec3 N;
          void main(){
            vec3 n=normalize(N+vec3(.00001));
            gl_FragColor=vec4(vec3(.79,.75,.74)*(.64+.36*dot(n,normalize(vec3(-.45,.7,.55)))),1.);
            #include <colorspace_fragment>
          }`,
        })
      } else {
        clay = new T.MeshStandardMaterial({ color: 0xe7e1e1, roughness: 0.84 })
        if (mesh === gameActor.mesh) {
          // Use the same joint correction and moving hem in the clay review.
          clay.onBeforeCompile = (shader) => {
            const fragment = shader.fragmentShader
            orig.onBeforeCompile(shader)
            shader.fragmentShader = fragment
          }
          clay.customProgramCacheKey = () => 'athanasia-clay'
        }
      }
      partsGame.push({ mesh, materials: [orig, orig, clay] })
    })
  } else {
    el('mode-game').hidden = true
  }

  let surfMode = 0
  let activeModel = '4k'
  function surface(mode) {
    surfMode = mode
    for (const { mesh, materials } of parts4k) mesh.material = materials[mode]
    for (const { mesh, materials } of partsGame) mesh.material = materials[mode]
  }
  surface(0)

  scene.add(new T.HemisphereLight(0xfff9f3, 0xffe8f4, 1.92))
  const key = new T.DirectionalLight(0xfff7f1, 1.46),
    rim = new T.DirectionalLight(0xffede2, 0.86)
  key.position.set(-3, 5, 4)
  rim.position.set(4, 2, -5)
  scene.add(key, rim)

  const draw = () => renderer.render(scene, camera)
  const pressed = (id, v) => el(id).setAttribute('aria-pressed', String(v))
  const state = (id) => el(id).getAttribute('aria-pressed') === 'true'

  let view = 'bust',
    extent = 0.8,
    aspect = 1
  const poses = {
    face: [0, 0.733, 0.066, 0.53, 0.48],
    bust: [9, 0.582, 0.042, 0.895, 0.683],
    body: [0, -0.067, 0, 2.37, 1.82],
    back: [180, -0.067, 0, 2.37, 1.82],
  }
  const refs = {
    face: [0.328, 0.288, 0.707],
    bust: [0.77, 0.77, 0.572],
    body: [2.108, 1.926, 0],
    back: [1.09, 1.96, 0],
  }

  // Animation playback state for the in-game model.
  const animSel = el('animSelect')
  const animSeek = el('animSeek')
  const animTime = el('animTime')
  const animPlay = el('animPlay')
  for (const a of animList) {
    const opt = document.createElement('option')
    opt.value = a.id
    opt.textContent = a.label
    animSel.append(opt)
  }
  let curAnim = animList[0]
  let animT = 0
  let playing = true
  const fakeCam = { reverseAngle: false }
  const poseHz = 120
  let field, poseFrame = -1

  // Keep the same field for a whole clip. A new field tells the actor to
  // reset both foot anchors. Replay the same steps on rewind and on loop.
  function applyActor() {
    if (!gameActor) return
    const target = Math.round(animT * poseHz)
    if (poseFrame < 0 || target < poseFrame) {
      poseFrame = -1
      field = {
        cast: curAnim.cast
          ? { ...curAnim.cast, id: curAnim.key, t: 0, fired: 0, spots: [], broken: 0, deflected: false }
          : null,
        clock: 0,
        flightPlan: null,
        state: curAnim.state || 'duel',
        intro: 0,
        open: 0,
        result: 0,
        hitAt: -10,
        x: 0,
        z: 0,
        yaw: 0,
        ox: 0,
        oz: 0,
      }
    }
    while (poseFrame < target) {
      const t = ++poseFrame / poseHz
      field.clock = t
      if (field.cast) field.cast.t = t
      if (curAnim.id === 'intro') field.intro = t
      if (curAnim.id === 'open') field.open = Math.max(0.01, 2.75 - t)
      if (curAnim.id === 'won') field.result = t
      gameActor.pose(field, fakeCam, 1 / poseHz, 0)
    }
    animSeek.max = curAnim.length.toFixed(2)
    animSeek.value = Math.min(animT, curAnim.length).toFixed(2)
    animTime.textContent = animT.toFixed(1) + ' / ' + curAnim.length.toFixed(1) + 's'
  }

  function setModel(mode) {
    if (mode === 'game' && !gameActor) return
    activeModel = mode
    group4k.visible = mode === '4k'
    gameGroup.visible = mode === 'game'
    pressed('mode-4k', mode === '4k')
    pressed('mode-game', mode === 'game')
    el('animBar').hidden = mode !== 'game'
    stage.parentElement.parentElement.querySelector('.name small').innerHTML =
      mode === 'game' ? 'IN-GAME &nbsp; · &nbsp; RIGGED' : 'ROYAL &nbsp; · &nbsp; 4K'
    if (mode === 'game') applyActor()
    resize()
  }

  el('mode-4k').onclick = () => setModel('4k')
  el('mode-game').onclick = () => {
    setModel('game')
    if (view === 'face' || view === 'bust') pose('body')
  }
  animSel.onchange = () => {
    curAnim = animList.find((a) => a.id === animSel.value) || animList[0]
    animT = 0
    poseFrame = -1
    applyActor()
    resize()
  }
  animSeek.oninput = () => {
    animT = parseFloat(animSeek.value) || 0
    applyActor()
    draw()
  }
  animPlay.onclick = () => {
    playing = !playing
    pressed('animPlay', playing)
    animPlay.textContent = playing ? '⏸' : '▶'
  }

  function aim(yaw, pitch, y, z, x = 0) {
    const target = orbit.target.set(x, y, z)
    const theta = (yaw * Math.PI) / 180,
      phi = (pitch * Math.PI) / 180
    camera.position
      .set(Math.sin(theta) * Math.cos(phi), Math.sin(phi), Math.cos(theta) * Math.cos(phi))
      .multiplyScalar(3.1)
      .add(target)
    camera.lookAt(target)
    orbit.update()
  }
  function frame(height) {
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.right = (height * aspect) / 2
    camera.left = -camera.right
    camera.updateProjectionMatrix()
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight
    renderer.setSize(w, h, false)
    aspect = w / h
    const [, , , height, width] = poses[view]
    extent = Math.max(height, width / aspect)
    if (view === 'body' || view === 'back') extent = Math.max(extent, 2.1 + 188 / h)
    if (activeModel === 'game' && curAnim.id === 'won' && (view === 'body' || view === 'back'))
      extent = Math.max(extent, 2.78 + 135 / h, 4.12 / aspect)
    if (state('compare')) {
      const [rw, rh, ry] = refs[view]
      const mobile = innerWidth <= 690
      extent = Math.max(rh * 1.2, (rw * 1.06) / aspect, mobile ? rh * 1.54 : 0)
      const img = el('ref').querySelector('img')
      img.style.width = (rw * h) / extent + 'px'
      img.style.height = (rh * h) / extent + 'px'
      img.style.top = mobile ? '0px' : ((orbit.target.y - ry) * h) / extent + 'px'
      el('ref').classList.toggle('dark', view === 'face' || view === 'back')
    }
    frame(extent)
    draw()
  }
  function spin(on) {
    orbit.autoRotate = on
    pressed('spin', on)
    el('spin').querySelector('span').innerText = on ? 'Dừng' : 'Tự xoay'
  }
  function pose(id) {
    view = id
    spin(false)
    const [yaw, y, z] = poses[id]
    for (const k of Object.keys(poses)) pressed(k, k === id)
    camera.zoom = 1
    aim(
      state('compare') && id === 'bust' ? 0 : yaw,
      0,
      state('compare') ? refs[id][2] - (id === 'face' ? 0 : 0.027) : y,
      z,
    )
    if (state('compare'))
      el('ref').querySelector('img').src = 'data:image/png;base64,' + el('ref-' + id).textContent.trim()
    resize()
  }
  for (const id of Object.keys(poses)) el(id).onclick = () => pose(id)
  el('compare').onclick = () => {
    const v = !state('compare')
    pressed('compare', v)
    document.body.classList.toggle('compare', v)
    pose(view)
  }
  for (const id of ['light', 'clay'])
    el(id).onclick = () => {
      const enable = !state(id)
      pressed('light', enable && id === 'light')
      pressed('clay', enable && id === 'clay')
      surface(!enable ? 0 : id === 'light' ? 1 : 2)
      draw()
    }
  el('spin').onclick = () => spin(!orbit.autoRotate)
  el('reset').onclick = () => pose(view)
  for (const [id, v] of [
    ['plus', 1.23],
    ['minus', 1 / 1.23],
  ])
    el(id).onclick = () => {
      camera.zoom = T.MathUtils.clamp(camera.zoom * v, 0.27, 8)
      camera.updateProjectionMatrix()
      draw()
    }
  window.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'SELECT') return
    if (e.key === ' ' && activeModel === 'game') {
      e.preventDefault()
      animPlay.click()
      return
    }
    const id = {
      1: 'face',
      2: 'bust',
      3: 'body',
      4: 'back',
      r: 'reset',
      s: 'spin',
      c: 'compare',
      l: 'light',
      g: 'mode-game',
    }[e.key]
    if (id) el(id).click()
  }
  orbit.addEventListener('start', () => spin(false))
  orbit.addEventListener('change', draw)
  new ResizeObserver(resize).observe(stage)
  pose('bust')
  let last = 0
  function tick(t) {
    const dt = last ? Math.min(0.05, (t - last) * 0.001) : 0.016
    last = t
    if (orbit.autoRotate) orbit.update(dt)
    if (activeModel === 'game' && gameActor) {
      if (playing) {
        animT = (animT + dt) % curAnim.length
      }
      applyActor()
      draw()
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  if (new URLSearchParams(location.search).has('qa')) {
    // The static and animated models use the same calibrated cameras.
    window.capture3D = ([yaw, pitch, y, z, height, w, h, mode = 0, x = 0]) => {
      const previous = surfMode
      const size = renderer.getSize(new T.Vector2())
      const scale = renderer.getPixelRatio()
      const shot = new T.OrthographicCamera(
        (-height * w) / (2 * h),
        (height * w) / (2 * h),
        height / 2,
        -height / 2,
        0.02,
        20,
      )
      const a = T.MathUtils.degToRad(yaw),
        b = T.MathUtils.degToRad(pitch)
      const target = new T.Vector3(x, y, z)
      shot.position
        .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
        .multiplyScalar(3.1)
        .add(target)
      shot.lookAt(target)
      try {
        surface(mode)
        renderer.setPixelRatio(1)
        renderer.setSize(w, h, false)
        renderer.render(scene, shot)
        return renderer.domElement.toDataURL('image/png').split(',')[1]
      } finally {
        renderer.setPixelRatio(scale)
        renderer.setSize(size.x, size.y, false)
        surface(previous)
        draw()
      }
    }
  }
  document.body.dataset.ready = 'true'
}
boot().catch((e) => {
  el('load').textContent = 'Không mở được mô hình. Hãy dùng trình duyệt hỗ trợ WebGL 2.'
  console.error(e)
})
