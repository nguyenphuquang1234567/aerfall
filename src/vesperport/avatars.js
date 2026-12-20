import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { Capsule } from '@dimforge/rapier3d-compat'
import { readJoints } from './fallen.js'
import { resource } from '../files.js'
import { citizenModels } from './roster.js'

const { sin, cos, abs, max, min, PI, acos, atan2, hypot } = Math
const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
const TAU = 2 * PI
const ZERO = new THREE.Vector3()
const dest = new THREE.Vector3()
const standing = new THREE.Quaternion()
const up = new THREE.Vector3(0, 1, 0)
const delta = new THREE.Quaternion()
const local = new THREE.Quaternion()
const euler = new THREE.Euler(0, 0, 0, 'XYZ')
const restPosition = new THREE.Vector3()
const currentPosition = new THREE.Vector3()
const viewMatrix = new THREE.Matrix4()
const frustum = new THREE.Frustum()
const sphere = new THREE.Sphere(new THREE.Vector3(), 1.65)

// VRoid uses a T-pose, with per-joint rest axes. Express animation in the
// model's rest-world axes, then transform it back to each bone's local axes.
function bindBone(bone) {
  const world = bone.getWorldQuaternion(new THREE.Quaternion())
  return {
    bone,
    neutral: bone.quaternion.clone(),
    position: bone.position.clone(),
    world,
    inverse: world.clone().invert(),
  }
}

function rotate(binding, x, y = 0, z = 0) {
  if (!binding) return
  delta.setFromEuler(euler.set(x, y, z))
  local.copy(binding.inverse).multiply(delta).multiply(binding.world)
  binding.bone.quaternion.copy(binding.neutral).multiply(local)
}

function lengthBetween(a, b) {
  a.bone.getWorldPosition(restPosition)
  b.bone.getWorldPosition(currentPosition)
  return restPosition.distanceTo(currentPosition)
}

// Use the two-bone solution for a sagittal plane ankle target. During stance,
// the contact moves backwards at ground speed. In swing it clears the ground.
function legPose(rig, side, phase, speed, run, crouch, stride, hipDrop) {
  const leg = rig.legs[side]
  const forwardCycle = (phase / TAU + (side === 'left' ? 0 : 0.5)) % 1
  const stance = lerp(0.62, 0.49, run)
  const moving = min(1, speed / 0.9)
  let z = 0
  let height = 0
  let footPitch = 0
  if (forwardCycle < stance) {
    z = stride * (0.5 - forwardCycle / stance)
    footPitch = -0.14 * (forwardCycle / stance) ** 3
  } else {
    const u = (forwardCycle - stance) / (1 - stance)
    z = stride * (u * u * (3 - 2 * u) - 0.5)
    height = sin(PI * u) * lerp(0.087, 0.225, run)
    footPitch = 0.34 * sin(PI * u) - 0.19 * sin(TAU * u)
  }
  z *= moving
  height *= moving
  const a = leg.upperLength
  const b = leg.lowerLength
  const down = max(0.2, a + b - 0.002 - hipDrop - height)
  const dist = clamp(hypot(z, down), abs(a - b) + 0.0001, a + b - 0.0001)
  const hip = -atan2(z, down) - acos(clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1))
  const knee = PI - acos(clamp((a * a + b * b - dist * dist) / (2 * a * b), -1, 1))
  const s = side === 'left' ? 1 : -1
  leg.pitch = hip
  rotate(leg.upper, hip, s * 0.015, s * (0.035 + crouch * 0.13))
  rotate(leg.lower, knee)
  rotate(leg.foot, -hip - knee + footPitch * moving)
}

function faceChannels(meshes) {
  const channels = new Map()
  for (const mesh of meshes) {
    for (const [name, index] of Object.entries(mesh.morphTargetDictionary || {})) {
      if (!channels.has(name)) channels.set(name, [])
      channels.get(name).push([mesh.morphTargetInfluences, index])
    }
  }
  return channels
}
function face(rig, name, value) {
  const bindings = rig.channels.get(name)
  if (!bindings) return
  for (const [influences, index] of bindings) influences[index] = clamp(value, 0, 1)
}

export async function loadCitizenModels() {
  const loader = new GLTFLoader()
  // Limit simultaneous decodes. Each atlas is shared by every copy of its avatar.
  const models = []
  for (const [file] of citizenModels) {
    const url = resource('./assets/' + file)
    const gltf = await loader.loadAsync(url)
    if (url.startsWith('blob:')) URL.revokeObjectURL(url)
    const data = gltf.parser.json.extras
    if (!data?.humanoid?.hips || !data?.humanoid?.head) throw Error('Invalid citizen skeleton: ' + file)
    const root = gltf.scene
    root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(root, true)
    root.traverse((mesh) => {
      if (!mesh.isSkinnedMesh) return
      mesh.frustumCulled = false
      mesh.castShadow = true
      mesh.receiveShadow = true
      if (mesh.morphTargetDictionary) {
        // Broad soft lighting on facial features keeps lips and irises
        // legible under the alternating shop lights and foliage shadows.
        mesh.material = mesh.material.clone()
        mesh.material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            'outgoingLight = outgoingLight * 0.48 + diffuseColor.rgb * vec3(0.46,0.40,0.42);\n#include <opaque_fragment>',
          )
        }
      }
      const mat = mesh.material
      // Preserve the VRoid painted face and clothing under the city's lighting.
      // The diffuse fill keeps colored shadows readable without flattening the world.
      mat.emissiveMap = mat.map
      mat.emissive.setRGB(0.105, 0.092, 0.115)
      mat.emissiveIntensity = 1
      mat.roughness = 0.88
      if (mat.transparent) {
        mat.depthWrite = false
        mat.forceSinglePass = true
        mesh.renderOrder = 2
      }
      if (mat.map) mat.map.anisotropy = 4
    })
    if (data.distant && !root.getObjectByName('StreetDistance')?.userData.distant)
      throw Error('Missing distant skin for ' + file)
    models.push({ root, data, box, file })
  }
  return models
}

function makeRig(model, citizen) {
  const root = new THREE.Group()
  const offset = new THREE.Group()
  const instance = clone(model.root)
  offset.add(instance)
  root.add(offset)
  // Preserve the relative stature of all nine authored bodies.
  const minY = model.box.min.y
  const height = model.box.max.y - minY
  instance.position.y = -minY
  const scale = citizen.scale * 1.025
  // Fit the walking capsule to this particular model. Reuse these
  // dimensions after recall, including on the shortest and tallest avatars.
  citizen.chest = height * scale * 0.5
  citizen.col.setShape(new Capsule(citizen.chest - citizen.radius, citizen.radius))
  citizen.body.setTranslation(currentPosition.copy(citizen.pos).setY(citizen.chest), true)
  citizen.body.setNextKinematicTranslation(currentPosition)
  root.scale.setScalar(scale)
  root.updateMatrixWorld(true)
  const bones = {}
  for (const [key, name] of Object.entries(model.data.humanoid)) {
    const node = instance.getObjectByName(name)
    if (node) bones[key] = bindBone(node)
  }
  const meshes = []
  let skeleton
  instance.traverse((obj) => {
    if (!obj.isSkinnedMesh) return
    // The source VRoid skin table is identical for its face, clothing and hair.
    // Keep the skeleton independent per resident and share it across their meshes.
    if (!skeleton) skeleton = obj.skeleton
    else obj.skeleton = skeleton
    obj.frustumCulled = false
    meshes.push(obj)
  })
  const legs = {}
  for (const side of ['left', 'right']) {
    const upper = bones[side + 'UpperLeg']
    const lower = bones[side + 'LowerLeg']
    const foot = bones[side + 'Foot']
    legs[side] = {
      upper,
      lower,
      foot,
      upperLength: lengthBetween(upper, lower) / scale,
      lowerLength: lengthBetween(lower, foot) / scale,
    }
  }
  const at = (key) => bones[key].bone.getWorldPosition(new THREE.Vector3())
  const hip = at('leftUpperLeg'),
    shoulder = at('leftUpperArm')
  const center = (hip.y + shoulder.y) * 0.5
  citizen.measurements = {
    center,
    head: at('head').y - center + 0.065 * scale,
    shoulder: abs(shoulder.x),
    pelvis: abs(hip.x),
    armY: shoulder.y - center,
    legY: hip.y - center,
    arm: lengthBetween(bones.leftUpperArm, bones.leftLowerArm),
    forearm: lengthBetween(bones.leftLowerArm, bones.leftHand),
    thigh: legs.left.upperLength * scale,
    shin: legs.left.lowerLength * scale,
  }
  const springs = []
  for (const name of model.data.springs || []) {
    if (!/hair|skirt|coat/i.test(name)) continue
    const node = instance.getObjectByName(name)
    if (node) {
      const joint = bindBone(node)
      joint.hair = /Hair/.test(name)
      joint.front = /Front/.test(name)
      joint.back = /Back/.test(name)
      joint.side = /_L_/.test(name) ? 'left' : 'right'
      joint.sign = joint.side === 'left' ? 1 : -1
      springs.push(joint)
    }
  }
  return {
    root,
    offset,
    instance,
    height: height * scale,
    scale,
    bones,
    legs,
    meshes,
    springs,
    channels: faceChannels(meshes),
    fear: 0,
    cover: 0,
    gait: 0,
    distant: meshes.find((m) => m.userData.distant),
    low: false,
    wide: /npc2girl|npcgirl7/.test(model.file),
    previous: Object.values(bones).map(({ bone }) => ({ bone, rot: new THREE.Quaternion() })),
    wasDown: false,
    lastPose: -10,
    transitionAt: -10,
    pose: 'idle',
    shown: false,
    previousYaw: 0,
    bank: 0,
    glance: 0,
    help: 0,
  }
}

function animate(rig, p, now, dt) {
  const b = rig.bones
  const dead = p.dead
  const deathAge = max(0, now - p.downAt)
  if (rig.wasDown !== dead) {
    if (now - rig.lastPose < 0.15) {
      for (const { bone, rot } of rig.previous) rot.copy(bone.quaternion)
      rig.transitionAt = now
    } else rig.transitionAt = -10
    rig.wasDown = dead
  }
  rig.lastPose = now
  const fleeing = !dead && p.fear > 0
  const cowering = fleeing && p.blocked > 0.55
  const flinch = fleeing ? clamp(p.pause * 3.4, 0, 1) : 0
  const newFear = fleeing ? clamp(0.57 + p.fear * 0.076, 0, 1) : 0
  const rise = !dead ? max(0, 1 - max(0, now - p.risen - 0.47) / 0.85) : 0
  const settle = dead ? min(1, deathAge * 5.3) : 0
  const flail = dead ? Math.exp(-deathAge * 2.3) * settle : 0
  const freeze = p.panicMode === 'freeze'
  const duck = p.panicMode === 'shield' || cowering
  const tremble = sin(now * 29 + p.id) * 0.026 * flinch
  const run = !dead ? clamp((p.speed - 1.6) / 2.8, 0, 1) : 0
  const blend = dt > 0 ? 1 - Math.exp(-dt * 12) : 1
  rig.help = lerp(rig.help, p.kneel ? 1 : 0, blend)
  const help = rig.help
  rig.fear = lerp(rig.fear, newFear, blend)
  rig.cover = lerp(rig.cover, max(flinch, cowering ? 0.95 : 0, rise), blend)
  rig.gait = lerp(rig.gait, dead ? 0 : min(1, p.speed / 0.95), blend)
  const fear = rig.fear
  const cover = rig.cover
  const phase = ((p.phase % TAU) + TAU) % TAU
  const step = sin(phase)
  const roll = cos(phase * 2)
  rig.pose = dead
    ? 'fallen'
    : p.kneel
      ? 'witness'
      : rise > 0.1
        ? 'recover'
        : cowering
          ? 'cower'
          : flinch > 0.1
            ? p.panicMode === 'flee'
              ? 'startle'
              : p.panicMode
            : fleeing
              ? 'flee'
              : p.speed > 0.12
                ? 'walk'
                : 'idle'
  const hipDrop =
    0.006 +
    run * 0.043 +
    cover * (duck ? 0.2 : 0.044) +
    rise * 0.19 +
    rig.gait * (0.026 + 0.014 * roll) +
    help * 0.24
  const turnDelta = Math.atan2(sin(p.yaw - rig.previousYaw), cos(p.yaw - rig.previousYaw))
  rig.previousYaw = p.yaw
  rig.bank = lerp(rig.bank, clamp(turnDelta * 1.8, -0.25, 0.25), blend)
  if (dead) {
    readJoints(p)
    rig.root.position.copy(p.body.translation())
    rig.root.quaternion.copy(p.body.rotation())
    rig.offset.position.set(0, -p.fallen.center / rig.scale, 0)
  } else if (now - p.risen < 0.72) {
    // Follow the same arc as the reversing debris, rotating about the ribcage.
    const f = THREE.MathUtils.smoothstep(now - p.risen, 0, 0.72)
    const center = p.measurements.center
    dest.copy(p.pos).setY(center + 0.006 + p.floorY)
    rig.root.position.lerpVectors(p.recallFrom, dest, f)
    rig.root.position.y += 0.54 * sin(PI * f)
    standing.setFromAxisAngle(up, p.yaw)
    rig.root.quaternion.slerpQuaternions(p.recallRotation, standing, f)
    rig.offset.position.set(0, -center / rig.scale, 0)
  } else {
    rig.root.position.copy(p.pos)
    rig.root.position.y += 0.006 + p.floorY
    rig.root.rotation.set(0, p.yaw, 0)
    rig.offset.position.copy(ZERO)
  }
  b.hips.bone.position.copy(b.hips.position)
  b.hips.bone.position.y -= dead ? 0 : hipDrop
  rotate(b.hips, dead ? 0 : 0.02 * step, 0.065 * step * rig.gait, dead ? 0 : -rig.bank * 0.4)
  rotate(
    b.spine,
    dead ? 0.035 : 0.12 * run + cover * (duck ? 0.32 : -0.09) + fear * 0.04 + help * 0.44,
    -0.1 * step * rig.gait,
    dead ? 0 : rig.bank + tremble,
  )
  rotate(
    b.chest,
    dead
      ? -0.045
      : run * 0.08 + cover * (duck ? 0.22 : -0.07) + help * 0.23 + 0.019 * sin(now * 3 + p.id),
    -0.06 * step * rig.gait,
    dead ? 0 : -rig.bank * 0.17,
  )
  const angle = p.threat ? atan2(p.threat.x - p.pos.x, p.threat.z - p.pos.z) - p.yaw : 0
  const toward = atan2(sin(angle), cos(angle))
  const look = fleeing
    ? clamp(toward, -1.0, 1.0) * (cover > 0.35 ? 0.7 : 0.07 + 0.66 * max(0, sin(now * 2.47 + p.id)) ** 3)
    : 0.18 * sin(now * 0.83 + p.id)
  const glance = (rig.glance = lerp(rig.glance, look, blend))
  rotate(b.neck, dead ? 0.18 : -0.12 * run + 0.09 * cover, dead ? 0 : glance * 0.29, 0)
  rotate(
    b.head,
    dead ? -0.16 + 0.17 * flail : -0.12 * cover + tremble + help * 0.33 + 0.032 * cos(now * 2.3 + p.id),
    dead ? 0.24 : glance * 0.65,
    dead ? 0.23 : -rig.bank * 0.24,
  )
  const stride = min(
    (rig.legs.left.upperLength + rig.legs.left.lowerLength) * 1.17,
    max(0.05, (p.speed * lerp(0.86, 0.53, run) * lerp(0.62, 0.49, run)) / rig.scale),
  )
  for (const side of ['left', 'right']) {
    const s = side === 'left' ? 1 : -1
    const swing = rig.gait * cos(phase) * s * lerp(0.34, 0.85, run)
    const shield = dead ? 0 : cover * (duck ? 1 : freeze ? 0.84 : 0.52)
    if (dead) {
      const joints = p.fallen.links
      rotate(b[side + 'UpperArm'], joints[side + 'UpperArm'].angle, 0, -s * 1.45)
      rotate(b[side + 'LowerArm'], 0, s * joints[side + 'LowerArm'].angle)
      rig.legs[side].pitch = joints[side + 'UpperLeg'].angle
      rotate(b[side + 'UpperLeg'], rig.legs[side].pitch, 0, s * 0.035)
      rotate(b[side + 'LowerLeg'], joints[side + 'LowerLeg'].angle)
      rotate(b[side + 'Foot'], -0.18)
    } else {
      // Cover the brow, freeze with hands lifted, or bolt immediately.
      const x = lerp(swing + 0.1 + run * 0.43, (duck ? -1.32 : -0.76) - 0.12 * s, shield)
      const z = -s * lerp((rig.wide ? 1.145 : 1.38) - fear * 0.095, duck ? 1.39 : 1.18, shield)
      rotate(b[side + 'UpperArm'], lerp(x, s > 0 ? -0.96 : -0.47, help), 0, z)
      rotate(
        b[side + 'LowerArm'],
        0,
        -s * lerp(0.22 + run * 0.94, duck ? 2.24 : 1.95, shield),
        -s * (0.033 + shield * 0.36),
      )
      legPose(rig, side, phase, p.speed, run, cover, stride, hipDrop)
    }
    rotate(b[side + 'Hand'], 0, 0, s * (dead ? 0.1 : 0.09 + 0.12 * shield))
    for (const finger of ['Index', 'Middle', 'Ring', 'Little']) {
      for (const part of ['Proximal', 'Intermediate', 'Distal']) {
        rotate(b[side + finger + part], 0, 0, -s * (dead ? 0.21 : 0.27 + run * 0.18 - shield * 0.2))
      }
    }
  }
  for (let i = 0; i < rig.springs.length; i++) {
    const joint = rig.springs[i]
    const wave = sin(now * 5.3 + i * 0.43 + p.id) * (dead ? flail : 1)
    const gust = dead ? flail * 0.28 : run * 0.09 + cover * 0.06
    if (joint.hair) {
      rotate(joint, gust * (0.45 + wave * 0.55), 0.035 * wave, 0.025 * wave + rig.bank * 0.32)
    } else {
      // VRoid skirt panels are children of the thighs. Let the trailing
      // panel hang toward the street as the other side clears the knee.
      const lift = max(0, -rig.legs[joint.side].pitch)
      const drape = lift * (joint.back ? 0.64 : joint.front ? 0.08 : 0.33)
      rotate(joint, drape + gust * 0.18 * wave, 0, joint.sign * (0.025 + 0.03 * run))
    }
  }

  const fade = THREE.MathUtils.smoothstep(now - rig.transitionAt, 0, dead ? 0.14 : 0.54)
  if (fade < 1) for (const { bone, rot } of rig.previous) bone.quaternion.slerp(rot, 1 - fade)
  const blinkTime = (now + p.id * 0.618) % (3.1 + (p.id % 7) * 0.17)
  const blink = dead ? min(1, deathAge * 9) : max(0, 1 - abs(blinkTime - 0.1) / 0.1)
  const line = p.speech
  let loud = 0
  let syllable = 0
  if (line) {
    const speechTime = (line.source.context.currentTime - line.start) * line.rate
    loud = line.levels[Math.floor(speechTime * 60)] || 0
    syllable = speechTime * 8.3
  }
  // VRoid component morphs are composited independently: eyebrows, lids,
  // cheeks/mouth and real voice envelope. No mesh swap at state transitions.
  const breath = 0.5 + 0.5 * sin(now * 9.5 + p.id)
  const shock = fear * (0.76 + 0.18 * breath)
  const wince = duck ? cover ** 2 : 0
  const lids = max(blink, wince * 0.94)
  face(rig, 'Fcl_BRW_Sorrow', fear * 0.94 + help * 0.96)
  face(rig, 'Fcl_BRW_Surprised', fear * 0.29 + cover * 0.41)
  face(rig, 'Fcl_BRW_Angry', dead ? 0.08 * (1 - settle) : 0)
  face(rig, 'Fcl_EYE_Sorrow', (fear * 0.12 + help * 0.76) * (1 - lids))
  face(rig, 'Fcl_EYE_Surprised', shock * (1 - lids))
  face(rig, 'Fcl_EYE_Spread', fear * 0.19 * (1 - lids))
  face(rig, 'Fcl_EYE_Close', lids)
  face(rig, 'Fcl_MTH_Sorrow', (fear * 0.52 + help * 0.8) * (1 - loud))
  face(rig, 'Fcl_MTH_Surprised', fear * (0.32 + 0.32 * breath + 0.2 * cover) * (1 - loud))
  const mouth = loud * (dead ? 0 : 1)
  const vowel = 0.5 + 0.5 * sin(syllable)
  face(rig, 'Fcl_MTH_A', mouth * (0.69 + vowel * 0.21))
  face(rig, 'Fcl_MTH_O', mouth * 0.34 * (1 - vowel))
  face(rig, 'Fcl_MTH_I', mouth * 0.16 * (1 - vowel))
  face(rig, 'Fcl_MTH_U', mouth * 0.1 * (1 - vowel))
  face(rig, 'Fcl_MTH_E', mouth * 0.11 * vowel)
  face(rig, 'Fcl_ALL_Joy', rise * 0.22 * (1 - mouth))
  face(rig, 'Fcl_ALL_Surprised', !dead ? flinch * 0.14 * (1 - lids) * (1 - mouth) : 0)
}

export function avatarCrowd(scene, city, models, camera, small) {
  const rigs = city.locals.map((p) => makeRig(models[p.model], p))
  const stats = { visible: 0, avatars: rigs.length, models: models.length, poses: {} }
  return {
    stats,
    rigs,
    scare: (pos, radius, why) => city.residents.panic(pos, radius, why),
    update(dt = 0) {
      viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      frustum.setFromProjectionMatrix(viewMatrix)
      stats.visible = 0
      stats.distant = 0
      stats.poses = {}
      for (let i = 0; i < city.locals.length; i++) {
        const p = city.locals[i],
          rig = rigs[i]
        sphere.center.copy(p.pos)
        if (!p.dead) {
          sphere.center.y += rig.height * 0.5
          if (city.time - p.risen < 0.72)
            sphere.center.lerp(p.recallFrom, 1 - THREE.MathUtils.smoothstep(city.time - p.risen, 0, 0.72))
        }
        const distance = camera.position.distanceToSquared(sphere.center)
        const shown = distance < (small ? 55 : 76) ** 2 && frustum.intersectsSphere(sphere)
        if (!shown) {
          if (rig.shown) rig.root.removeFromParent()
          rig.shown = false
          continue
        }
        const far = small ? 14 : 20
        const low = !!rig.distant && distance > (far + (rig.low ? -1 : 1)) ** 2
        const changed = low !== rig.low
        rig.low = low
        if (low) stats.distant++
        const age = city.time - rig.lastPose
        const interval = distance > 43 ** 2 ? 1 / 16 : distance > 27 ** 2 ? 1 / 32 : 0
        const refresh = changed || !rig.shown || dt === 0 || age >= interval || p.dead !== rig.wasDown
        if (!rig.shown) {
          scene.add(rig.root)
          rig.shown = true
        }
        if (refresh) animate(rig, p, city.time, dt ? max(dt, age) : 0)
        for (const mesh of rig.meshes) {
          mesh.visible = low ? mesh === rig.distant : mesh !== rig.distant
          mesh.castShadow =
            mesh.visible && !mesh.material.transparent && distance < (small ? 16 : 25) ** 2
        }
        stats.visible++
        stats.poses[rig.pose] = (stats.poses[rig.pose] || 0) + 1
      }
    },
    dispose() {
      // Detached culled clones still own bone texture allocations.
      for (const rig of rigs) {
        rig.root.removeFromParent()
        rig.meshes[0]?.skeleton?.dispose()
      }
      for (const model of models) {
        model.root.traverse((mesh) => {
          if (!mesh.isMesh) return
          mesh.geometry.dispose()
          mesh.material.map?.dispose()
          mesh.material.dispose()
          mesh.skeleton?.dispose()
        })
      }
    },
  }
}
