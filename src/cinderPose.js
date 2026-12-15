import * as T from 'three'
import { paint } from './mesh'
import { smooth } from './combat.js'
import { prepareCurves, sampleCurve } from './curves.js'
import { cinderMoves } from './cindermaw.js'

// Shoulder/elbow directions in spine space. The solver mirrors the leading arm.
const guard = [-0.53, -0.9, 0.15, 0.06, 0.59, 0.91],
  lead = [-0.43, -0.83, 0.44, 0.19, 0.56, 0.91],
  chamber = [-0.69, -0.66, -0.61, 0.04, 0.33, 1],
  spring = [-0.94, -0.35, -0.45, 0.41, 0.01, 0.93],
  straight = [-0.23, 0.18, 1, -0.09, 0.17, 1],
  high = [-0.37, 0.39, 0.91, 0.1, 0.48, 1],
  hook = [-0.92, 0.03, 0.51, 0.49, 0.16, 1],
  fold = [-0.67, -0.6, 0.63, 0.41, 0.24, 0.79],
  scoop = [-0.63, -0.78, 0.08, 0.26, -0.16, 1],
  rise = [-0.49, 0.18, 0.8, 0.14, 0.91, 0.64],
  crest = [-0.55, 0.88, 0.21, -0.2, 0.99, 0.03],
  stream = [-0.74, -0.56, -0.53, -0.5, -0.31, -0.8],
  open = [-1, 0.03, -0.19, -0.93, 0.21, 0.46],
  crown = [-0.77, 0.53, 0.13, 0.27, 0.94, -0.25],
  plunge = [-0.29, 0.14, 1, -0.013, -0.17, 1],
  ready = [-0.52, -0.42, 0.77, 0.29, 0.88, 0.62],
  bell = [-0.96, -0.59, 0.36, 0.431, 0.017, 0.93]
function pose(y, pitch, yaw, bank, r, l, shift = 0, fold = 0, step = 0.18, width = 0.235) {
  return [y, pitch, yaw, bank, step, width, ...r, ...l, 0, fold, shift]
}
const idle = pose(-0.077, 8, -19, 3, guard, lead, 0.017)
const cock = pose(-0.168, 19, -42, 10, chamber, ready, -0.075)
const drive = pose(-0.103, 19, 38, -11, straight, guard, 0.054)
const load = pose(-0.135, 15, 36, -7, guard, spring, 0.053)
const cross = pose(-0.123, 18, -43, 12, guard, hook, -0.052)
const low = pose(-0.256, 32, -38, 14, scoop, lead, -0.096, 0, 0.23, 0.267)
const upper = pose(-0.038, -4, 35, -13, rise, chamber, 0.053)
const follow = pose(0.096, -10, 47, -14, crest, stream, 0.063, 0.63, 0.18, 0.205)
const crash = pose(-0.615, 76, 1, -1, plunge, plunge, 0, 0, 0.214, 0.357)
const brace = pose(-0.205, 38, -9, 6, scoop, scoop, 0.036, 0, 0.29, 0.318)
const beat = (id) => cinderMoves[id].hit
const tracks = {
  a: [
    [0, idle],
    [0.085, cock],
    [beat('a')[0], drive],
    [0.211, pose(-0.116, 21, 43, -12, straight, chamber, 0.059)],
    [0.326, load],
    [0.47, idle],
  ],
  b: [
    [0, load],
    [0.093, pose(-0.168, 11, 46, -12, lead, spring, 0.066)],
    [beat('b')[0], cross],
    [0.265, pose(-0.147, 22, -51, 11, chamber, fold, -0.064)],
    [0.367, cock],
    [0.53, idle],
  ],
  c: [
    [0, cock],
    [0.156, low],
    [0.263, pose(-0.21, 27, -14, 5, scoop, lead, -0.061)],
    [beat('c')[0], upper],
    [0.423, follow],
    [0.571, pose(-0.161, 15, 23, -6, hook, guard, 0.051)],
    [0.81, idle],
  ],
  q: [
    [0, idle],
    [0.132, pose(-0.249, 32, -45, 12, spring, ready, -0.067)],
    [0.226, pose(-0.098, 46, -23, 8, chamber, stream, -0.046, 0.54)],
    [beat('q')[0], drive],
    [0.397, pose(-0.204, 19, 44, -11, high, chamber, 0.074)],
    [0.479, load],
    [beat('q')[1], pose(-0.098, 12, -43, 14, stream, high, -0.078)],
    [0.662, pose(-0.137, 20, -54, 9, spring, hook, -0.089)],
    [0.793, pose(-0.144, 17, -32, 6, chamber, fold, -0.042)],
    [1.04, idle],
  ],
  e: [
    [0, idle],
    [0.129, cock],
    [beat('e')[0], drive],
    [0.29, load],
    [beat('e')[1], pose(-0.102, 13, -34, 8, chamber, straight, -0.05)],
    [0.473, pose(-0.157, 17, -41, 10, spring, lead, -0.069)],
    [beat('e')[2], pose(-0.093, 13, 37, -9, hook, guard, 0.056)],
    [0.658, load],
    [beat('e')[3], cross],
    [0.954, low],
    [1.062, pose(-0.19, 22, -11, 6, scoop, guard, -0.062)],
    [beat('e')[4], upper],
    [1.238, follow],
    [1.365, pose(-0.172, 16, 24, -6, hook, guard, 0.051)],
    [1.58, idle],
  ],
  f: [
    [0, idle],
    [0.174, pose(-0.252, 35, -14, 3, stream, stream, 0, 0, 0.24, 0.28)],
    [0.341, pose(0.406, 5, 21, -10, open, high, 0, 0.91)],
    [0.515, pose(0.764, -26, 17, -7, crown, crown, 0, 1)],
    [0.639, pose(0.631, -12, -6, 2, crest, crest, 0, 0.66)],
    [0.707, pose(0.039, 34, 1, -1, straight, straight, 0, 0.19, 0.228, 0.31)],
    [beat('f')[0], crash],
    [0.866, pose(-0.626, 79, 1, 0, plunge, plunge, 0, 0, 0.214, 0.357)],
    [0.992, brace],
    [beat('f')[1], pose(-0.146, 9, -8, 4, hook, hook, 0.021, 0, 0.28, 0.29)],
    [1.218, pose(-0.092, -7, -19, 4, open, open, 0.046)],
    [1.445, pose(-0.131, 12, -23, 2, scoop, lead, 0.018)],
    [1.68, idle],
  ],
  r: [
    [0, idle],
    [0.254, pose(-0.129, 2, -21, 6, spring, spring, -0.045)],
    [0.374, pose(-0.09, -7, -6, 1, open, open)],
    [0.48, pose(-0.149, 12, 2, -1, bell, bell)],
    [0.55, pose(-0.162, 14, 1, 0, bell, bell)],
    [0.83, pose(-0.108, 4, -16, 5, chamber, [-0.69, -0.73, 0.43, 0.12, 0.13, 1], 0.038)],
    [1.052, low],
    [1.321, pose(0.32, 20, -35, 15, stream, high, 0, 0.94)],
    [1.542, pose(0.65, -12, -48, 13, crown, fold, -0.05, 0.96)],
    [1.736, pose(0.328, 13, -22, 8, spring, lead, -0.044, 0.44)],
    [beat('r')[0], drive],
    [1.976, pose(-0.19, 25, 48, -12, hook, stream, 0.067)],
    [2.209, pose(-0.26, 29, 51, -8, guard, scoop, 0.085)],
    [beat('r')[1], pose(0.08, -7, -31, 11, stream, rise, -0.069, 0.36)],
    [2.59, pose(1.29, -15, -27, 10, open, crest, 0, 0.91)],
    [2.805, pose(1.97, -27, -12, 4, crown, crown, 0, 1.1)],
    [2.959, pose(1.86, -13, 3, -3, crest, crest, 0, 0.87)],
    [3.058, pose(0.587, 29, 9, -4, straight, straight, 0, 0.54, 0.19, 0.28)],
    [beat('r')[2], crash],
    [3.254, pose(-0.626, 79, 1, 0, plunge, plunge, 0, 0, 0.214, 0.357)],
    [3.563, brace],
    [3.866, pose(-0.091, -6, 19, -4, open, open, 0.061)],
    [4.177, pose(-0.076, 3, 3, -1, scoop, ready, 0.048)],
    [4.62, idle],
  ],
}
prepareCurves(tracks)
export function cinderPose(a, t, p) {
  if (a) return sampleCurve(tracks[a.id], a.t, p)
  p.set(idle)
  const sway = Math.sin(t * 2.89)
  p[0] += 0.013 * sway
  p[2] += 3.2 * Math.sin(t * 1.43)
  p[20] += 0.019 * Math.cos(t * 1.43)
  p[10] += 0.064 * sway
  p[16] += 0.06 * Math.sin(t * 2.89 - 0.72)
}

export function makeCinder(asset, scene, nodes) {
  const mesh = asset.scene.getObjectByProperty('isMesh', true)
  // Bake the imported node transform once. Both hands and all spirit echoes share one GLB.
  asset.scene.updateMatrixWorld(true)
  mesh.geometry.applyMatrix4(mesh.matrixWorld)
  const tint = paint(mesh, 1.15),
    direction = new T.Vector3(),
    up = new T.Vector3(0, 1, 0)
  const hands = ['Right', 'Left'].map((side) => {
    const fore = nodes[side + 'ForeArm'],
      wrist = nodes[side + 'Hand'],
      glove = new T.Mesh(mesh.geometry, mesh.material)
    const basis = new T.Matrix4().lookAt(fore.axis, new T.Vector3(), up)
    const socket = fore.rest.clone().invert().multiply(new T.Quaternion().setFromRotationMatrix(basis))
    glove.castShadow = true
    scene.add(glove)
    return { glove, fore, wrist, socket, tip: new T.Vector3() }
  })
  return {
    hands,
    mesh,
    update(g, down) {
      const weight = g.cinder ? 1 - smooth(0.014, 0.3, down) : 0
      for (const h of hands) {
        const { glove, fore, wrist, socket, tip } = h
        glove.visible = weight > 0.005
        if (!glove.visible) continue
        glove.position.setFromMatrixPosition(wrist.matrixWorld)
        fore.getWorldQuaternion(glove.quaternion).multiply(socket)
        direction.set(0, 0, 1).applyQuaternion(glove.quaternion)
        glove.position.addScaledVector(direction, 0.061 * weight)
        glove.scale.setScalar(0.495 * weight)
        tip.copy(glove.position).addScaledVector(direction, 0.19 * weight)
      }
      tint.rim.value = 0.06 * g.embers
    },
  }
}
