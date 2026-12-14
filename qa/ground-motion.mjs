// Sample the actual lowest weighted vertices, not the IK target or root.
import { NodeIO } from '@gltf-transform/core'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Texture, Vector3 } from 'three'
import { actor, animate } from '../src/expedition/motion.js'
import { height } from '../src/expedition/atlas.js'
import { Expedition } from '../src/expedition/field.js'
import assert from 'node:assert/strict'
const io = new NodeIO()
const asset = async (name) => {
  const doc = await io.read('public/assets/' + name + '.glb')
  for (const m of [...doc.getRoot().listMaterials(), ...doc.getRoot().listTextures()]) m.dispose()
  const bin = await io.writeBinary(doc)
  const glb = await new GLTFLoader().parseAsync(
    bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length),
    '',
  )
  glb.scene.traverse((o) => {
    if (o.isMesh) o.material.map = new Texture()
  })
  return glb
}
for (const name of ['briarhog', 'iceclaw']) {
  const root = new Group(),
    obj = actor(await asset(name), name, root)
  const { skin } = obj.fall,
    { position, skinIndex } = skin.geometry.attributes,
    bones = skin.skeleton.bones
  const indices = [0, 1, 2, 3].map((i) => {
    const ids = []
    for (let j = 0; j < position.count; j++) {
      if (['Knee' + i, 'Paw' + i].includes(bones[skinIndex.getX(j)].name)) ids.push(j)
    }
    return ids.sort((a, b) => position.getY(a) - position.getY(b))[0]
  })
  const crab = name === 'iceclaw'
  for (const hz of [60, 30, 120]) {
    for (const move of ['patrol', 'chase', 'strafe', 'turn', 'slope', 'strike', 'stamp']) {
      const g = new Expedition(() => {}, 'viridia', 4),
        f = g.field
      f.enemies = []
      const slope = move === 'slope',
        cast = ['strike', 'stamp'].includes(move)
      const e = f.spawn(name, slope ? -75 : 48, slope ? -94 : -106)
      const x = e.x,
        z = e.z
      e.yaw = 0
      e.aggro = true
      e.ready = Infinity
      e.attack = +(move === 'stamp')
      if (cast) {
        f.travel(g, { x, z: z + (move === 'stamp' ? 2 : crab ? 3.4 : 6) })
        f.attack(e)
      }
      const tmp = new Vector3(),
        last = indices.map(() => new Vector3(0, 100, 0))
      const foot = indices.map(() => ({ lift: 0, land: 0, hold: 0, slide: 0 })),
        slips = []
      let min = 10,
        empty = 0,
        peak = 0,
        peakName = '',
        all = 10
      const quats = bones.map((b) => b.quaternion.clone())
      for (let j = 0; j <= hz * 2; j++) {
        const t = j / hz
        if (cast) {
          if (j) g.tick(1 / hz, 0, 0, false)
        } else {
          const speed =
            move === 'patrol' ? 1.2 : move === 'strafe' ? e.speed * 0.66 : move === 'turn' ? 0 : e.speed
          e.pace = speed
          e.vx = move === 'strafe' ? speed : 0
          e.vz = move === 'strafe' ? 0 : speed
          e.x = x + t * e.vx
          e.z = z + t * e.vz
          if (move === 'turn') e.yaw = Math.min(Math.PI, t * 2.3)
        }
        animate(obj, e, t, t)
        root.updateMatrixWorld(true)
        if (j === 0) continue
        for (const [i, b] of bones.entries()) {
          const diff = b.quaternion.angleTo(quats[i])
          if (j > 1 && diff > peak) {
            peak = diff
            peakName = b.name + '@' + t.toFixed(2)
          }
          quats[i].copy(b.quaternion)
        }
        if (hz === 60 && j % 5 === 0) {
          for (let i = 0; i < position.count; i++) {
            skin.getVertexPosition(i, tmp).applyMatrix4(skin.matrixWorld)
            all = Math.min(all, tmp.y - height(tmp.x, tmp.z))
          }
        }
        let held = 0
        for (const [i, id] of indices.entries()) {
          skin.getVertexPosition(id, tmp).applyMatrix4(skin.matrixWorld)
          tmp.y -= height(tmp.x, tmp.z)
          assert.ok(Number.isFinite(tmp.y))
          const k = foot[i],
            p = last[i]
          min = Math.min(min, tmp.y)
          k.lift = Math.max(k.lift, tmp.y)
          if (tmp.y <= 0.018) held++
          if (tmp.y <= 0.018 && p.y > 0.018) k.land++
          if (tmp.y <= 0.018 && p.y <= 0.018) {
            const delta = Math.hypot(tmp.x - p.x, tmp.z - p.z)
            slips.push(delta * hz)
            k.slide += delta
            k.hold += 1 / hz
          }
          last[i].copy(tmp)
        }
        if (!held) empty++
      }
      slips.sort((a, b) => a - b)
      const p95 = slips[Math.floor(slips.length * 0.95)],
        avg = slips.reduce((a, b) => a + b, 0) / slips.length
      const m = {
        avg,
        p95,
        min,
        all,
        air: empty / hz,
        peak,
        peakName,
        lift: foot.map((k) => k.lift),
        hold: foot.map((k) => k.hold),
        steps: foot.map((k) => k.land),
      }
      assert.ok(Number.isFinite(avg) && avg < (cast ? 0.15 : 0.045), name + ' ' + move + ' drift ' + avg)
      assert.ok(peak * hz < 48, peakName + ' ' + hz + ' angle ' + peak)
      assert.ok(min > -0.024 && all > -0.045, name + ' clearance ' + min + ' mesh ' + all)
      if (!cast) {
        assert.ok(m.air < 0.18, move + ' lost contact ' + m.air)
        assert.ok(
          foot.every((k) => k.land >= 2 && k.hold > 0.34 && k.lift > 0.064),
          move + JSON.stringify(m),
        )
      }
      if (hz === 60)
        console.log(
          name,
          move,
          JSON.stringify(m, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : v)),
        )
    }
  }
}
