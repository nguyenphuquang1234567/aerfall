import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
async function run() {
  const rig = await new GLTFLoader().parseAsync(
    Uint8Array.from(atob(document.getElementById('payload').textContent), (v) => v.charCodeAt(0)).buffer,
    '',
  )
  const scene = new T.Scene()
  scene.add(rig.scene)
  scene.traverse((o) => {
    if (o.isMesh) {
      if (!o.material.isMeshBasicMaterial || o.material.map.image.width !== 4096)
        throw Error('Expected unlit 4K material')
      o.material.map.anisotropy = 8
    }
  })
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(1920, 1080)
  document.body.append(renderer.domElement)
  const sky = document.createElement('canvas')
  sky.width = sky.height = 1024
  const ctx = sky.getContext('2d'),
    g = ctx.createRadialGradient(512, 493, 30, 512, 510, 738)
  g.addColorStop(0, '#654957')
  g.addColorStop(0.72, '#302535')
  g.addColorStop(1, '#201b28')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1024, 1024)
  scene.background = new T.CanvasTexture(sky)
  scene.background.colorSpace = T.SRGBColorSpace
  function camera(width, height) {
    const w = (width * height) / 1080
    return new T.OrthographicCamera(-w / 2, w / 2, height / 2, -height / 2, 0.05, 12)
  }
  const full = camera(918, 2.057),
    face = camera(1002, 0.518)
  renderer.setScissorTest(true)
  window.nextFrame = (percent) => {
    const phase = percent * Math.PI * 2
    const yaw = phase - 0.28 * Math.sin(phase)
    for (const [cam, left, w, y, z, rise] of [
      [full, 0, 918, 0, 0, 0],
      [face, 918, 1002, 0.73, 0.068, 0.125 * Math.sin(phase / 2)],
    ]) {
      cam.position.set(Math.sin(yaw) * 3, y + rise * 3, z + Math.cos(yaw) * 3)
      cam.lookAt(0, y, z)
      renderer.setViewport(left, 0, w, 1080)
      renderer.setScissor(left, 0, w, 1080)
      renderer.render(scene, cam)
    }
    return renderer.domElement.toDataURL('image/jpeg', 0.965).split(',')[1]
  }
  document.body.dataset.ready = String(true)
}
run().catch((e) => console.error(e))
