import { dodge } from './dodge.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
const hard = process.argv.includes('--hard')
const seam = process.argv.includes('--seam')
const tempest = process.argv.includes('--tempest')
const dir = tempest
  ? 'work/record/veyra/tempest/'
  : seam
    ? 'work/record/veyra/seam/'
    : hard
      ? 'work/record/veyra/totality/'
      : 'work/record/veyra/'
const interrupts = process.argv.includes('--interrupts')
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const p = await browser.newPage()
  const unwanted = []
  p.on('request', (r) => {
    if (/\/(assets\/yozora\.glb|sfx\/y_[^/]+\.wav)(\?|$)/.test(r.url())) unwanted.push(r.url())
  })
  await p.goto(
    (process.env.VEYRA_URL || 'http://127.0.0.1:5177/?mode=veyra') +
      '&style=yozora' +
      (hard ? '&difficulty=hard' : ''),
  )
  await p.waitForFunction(() => window.qa && !document.querySelector('#load'))
  await p.evaluate('window.dodge=' + dodge.toString())
  const sample = await p.evaluate(
    async ({ interrupts, seam, tempest }) => {
      await qa.sfx.ready
      if (
        qa.hero.yozora ||
        qa.g.kit !== 'viridia' ||
        Object.keys(qa.sfx.buffers).some((k) => k.startsWith('y_'))
      )
        throw Error('Inactive style requested by URL')
      const { scene, frame, state } = qa
      qa.freeze()
      const root = scene.getObjectByName('Veyra'),
        skin = root.getObjectByProperty('isSkinnedMesh', true)
      const { position: pos, skinWeight: w, skinIndex: j } = skin.geometry.attributes
      const hands = ['LeftHand', 'RightHand'].map((n) => root.getObjectByName(n))
      const local = (name) =>
        root.worldToLocal(root.getObjectByName(name).getWorldPosition(root.position.clone()))
      const palms = hands.map((hand, i) => {
        const bone = (name) => root.getObjectByName(hand.name + name)
        const middle = bone('Middle1'),
          index = bone('Index1'),
          pinky = bone('Pinky1')
        const a = root.position.clone(),
          b = a.clone(),
          c = a.clone()
        return () => {
          middle.getWorldPosition(a).sub(hand.getWorldPosition(b))
          index.getWorldPosition(b).sub(pinky.getWorldPosition(c))
          return a.cross(b).normalize().y * (i ? -1 : 1)
        }
      })
      const fingers = skin.skeleton.bones.filter((b) =>
        /Hand(Thumb|Index|Middle|Ring|Pinky)[123]$/.test(b.name),
      )
      if (fingers.length !== 30) throw Error('missing digits')
      // Bind-space X runs down the extended hand. Compare its skinned
      // direction on adjacent segments so palm roll doesn't count as flexion.
      const handAxes = hands.map((hand) => {
        const offset = (bone) => 16 * skin.skeleton.bones.indexOf(bone)
        return {
          fore: offset(hand.parent),
          palm: offset(hand),
          ends: ['Index', 'Middle', 'Ring', 'Pinky'].map((digit) =>
            offset(root.getObjectByName(hand.name + digit + '3')),
          ),
        }
      })
      const axis = root.position.clone()
      const degrees = 180 / Math.PI
      // Measure the extra bend relative to the parent. A moving arm or a
      // rising character alone must not register as sleeve or hair motion.
      const tips = ['Left', 'Right'].flatMap((side) =>
        ['SleeveTip', 'Hem', 'InnerCurl', 'OuterCurl'].map((name) => {
          const bone = root.getObjectByName(side + name)
          if (!bone?.isBone) throw Error('Missing drape joint ' + side + name)
          return bone
        }),
      )
      const rest = root.quaternion.clone().identity()
      const v = root.position.clone(),
        feet = []
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0.05) feet.push(i)
      const stats = {},
        frames = []
      const hard = qa.g.hard
      const clips = tempest
        ? ['vesperal']
        : seam
          ? ['seam']
          : hard
            ? ['trace', 'orrery', 'dirge']
            : [
                'idle',
                'intro',
                'jump',
                'hex',
                'flockfall',
                'seam',
                'maw',
                'vesperal',
                'witness',
                'broken',
                'defeat',
                'turn',
              ]
      // Interrupt near each wind-up, strike and recovery. Only the last ultimate
      // can be lethal to Veyra. Ultimates cannot be staggered.
      const cuts = []
      if (interrupts)
        for (const id of seam
          ? ['seam']
          : hard
            ? ['trace', 'orrery', 'dirge']
            : ['hex', 'flockfall', 'seam', 'maw', 'witness'])
          for (const result of ['witness', 'orrery', 'dirge'].includes(id) ? ['won'] : ['won', 'broken'])
            for (const fraction of [0.15, 0.36, 0.55, 0.69, 0.86]) cuts.push({ id, result, fraction })
      for (const { id, result, fraction } of interrupts ? cuts : clips.map((id) => ({ id }))) {
        state.reset()
        const g = qa.g,
          f = g.field
        if (id === 'intro') f.enter(g)
        else f.begin(g)
        f.oz = 0
        f.idle = 50
        g.z = 6
        g.x = 0
        f.resolve(g)
        frame(0.01, false)
        if (id === 'jump') f.approach(g, 'maw')
        else if (id === 'broken') f.open = 2.75
        else if (id === 'defeat') f.end(g, true)
        else if (!['intro', 'turn', 'idle'].includes(id)) f.conduct(g, id)
        qa.input.read = () => {
          if (!['dirge', 'orrery', 'vesperal'].includes(f.cast?.id)) return [0, 0]
          const [x, z] = window.dodge(f),
            d = Math.hypot(x, z)
          return d > 0.17 ? [x / d, z / d] : [0, 0]
        }
        const label = result ? [id, result, fraction].join('-') : id
        if (result) {
          f.phase = 3
          const stopAt = fraction * f.cast.length
          while (f.cast.t < stopAt) frame(1 / 60, false)
          // No player action can land during the locked portrait. Exercise
          // the early exit blend directly there, then use real damage in play.
          if (result === 'won' && f.cueing) f.end(g, true)
          else g.damage(result === 'won' ? g.hp : f.poise)
        }
        const len = result
          ? 0.82
          : ({ intro: 8.39, idle: 2, turn: 4, broken: 2.74, defeat: 1.89, jump: 1.11 }[id] ??
            f.cast.length)
        const last = hands.map((b) => b.quaternion.clone())
        const raised = [1, 1]
        const swing = tips.map(() => ({ min: Infinity, max: -Infinity }))
        let minY = 1,
          maxY = -1,
          peakBend = 0,
          peakCurl = 0,
          peak = 0,
          at = 0
        for (let k = 0; k < len * 60 - 1; k++) {
          if (id === 'turn') {
            g.x = 3 * Math.sin(k / 29)
            g.z = 3 * Math.cos(k / 29)
          }
          frame(1 / 60, false)
          if (id === 'vesperal' && !result) {
            const t = f.cast.t
            if (t >= 1.06 && t <= 2.3 && palms[1]() < 0.7)
              throw Error('Lightning hand turned away at ' + t)
            if (t >= 1.35 && t <= 17.85) {
              const gap = local('LeftLeg').x - local('RightLeg').x
              if (!(gap > 0 && gap < 0.14)) throw Error('Storm knee spacing at ' + t)
            }
            if (t >= 14.3 && t <= 14.6) {
              const l = local('LeftHandMiddle1'),
                r = local('RightHandMiddle1')
              if (!(l.x < -0.07 && r.x > 0.07 && l.z > r.z && Math.abs(l.y - r.y) < 0.045))
                throw Error('Missed crossed hands at ' + t)
              const heel = local('LeftFootSole').sub(local('RightFootSole'))
              if (!(heel.y > 0.1 && heel.z < -0.1)) throw Error('Missing heel lift at ' + t)
            }
            if (t >= 14.95 && t <= 15.4 && local('LeftHand').x - local('RightHand').x < 0.95)
              throw Error('Seals released before arms opened at ' + t)
          }
          for (const [i, bone] of tips.entries()) {
            if (!result && id === 'dirge' && f.cast?.t >= 1.4 && f.cast.t <= 6.68) {
              swing[i].min = Math.min(swing[i].min, bone.rotation.z)
              swing[i].max = Math.max(swing[i].max, bone.rotation.z)
            }
            if (
              (result
                ? k >= 24
                : id === 'trace'
                  ? f.cast?.t > 4.11
                  : id === 'orrery'
                    ? f.cast?.t > 17.5
                    : id === 'vesperal'
                      ? f.cast?.t > f.cast?.length - 0.06
                      : id !== 'dirge' || f.cast?.t > 17.9) &&
              bone.quaternion.angleTo(rest) > 1e-5
            )
              throw Error('Drape did not settle on ' + label + ' at ' + k + ' ' + bone.name)
          }
          for (let i = 0; i < 2; i++) {
            if (!result && id === 'dirge' && f.cast?.t >= 0.38 && f.cast.t < 6.68) {
              const y = palms[i]()
              if (y < (f.cast.t < 0.59 ? 0.25 : 0.6))
                throw Error('palm turned away ' + hands[i].name + ' at ' + f.cast.t + ' ' + y)
              raised[i] = Math.min(raised[i], y)
            }
            const a = (last[i].angleTo(hands[i].quaternion) * 180) / Math.PI
            if (a > peak) {
              peak = a
              at = k
            }
            last[i].copy(hands[i].quaternion)
          }
          if (root.position.y < 0.0001) {
            let low = Infinity
            for (const i of feet) {
              skin.applyBoneTransform(i, v.fromBufferAttribute(pos, i))
              low = Math.min(low, v.y)
            }
            minY = Math.min(minY, low)
            maxY = Math.max(maxY, low)
          }
          skin.skeleton.update()
          if (id === 'vesperal' && !result) {
            const matrices = skin.skeleton.boneMatrices
            for (const { fore, palm, ends } of handAxes) {
              axis.fromArray(matrices, palm)
              peakBend = Math.max(peakBend, degrees * axis.angleTo(v.fromArray(matrices, fore)))
              for (const end of ends)
                peakCurl = Math.max(peakCurl, degrees * axis.angleTo(v.fromArray(matrices, end)))
            }
            if (!(peakBend < 18 && peakCurl < 115))
              throw Error('Overfolded wrist or fingers at ' + f.cast.t + ' ' + [peakBend, peakCurl])
          }
          frames.push([
            label,
            k,
            btoa(String.fromCharCode(...new Uint8Array(skin.skeleton.boneMatrices.buffer))),
          ])
        }
        if ((result === 'won' && f.state !== 'won') || (result === 'broken' && !f.open))
          throw Error('Missed transition ' + label)
        if (id === 'dirge' && !result)
          for (const [i, { min, max }] of swing.entries())
            if (!(min < -0.03 && max > 0.03 && max - min < 0.72))
              throw Error('Unexpected swing on ' + tips[i].name + ' ' + min + '…' + max)
        if (minY < -0.001 || maxY > 0.001 || !Number.isFinite(peak) || peak > 12)
          throw Error(
            'ground or rotation failure in ' + label + ' ' + JSON.stringify({ minY, maxY, peak, at }),
          )
        stats[label] = {
          minMm: Math.round(minY * 1000),
          maxMm: Math.round(maxY * 1000),
          peakWristDeg: +peak.toFixed(2),
          peakFrame: at,
          ...(id === 'vesperal' && !result
            ? { bendDeg: +peakBend.toFixed(2), curlDeg: +peakCurl.toFixed(2) }
            : {}),
          ...(id === 'dirge' && !result ? { minPalmUp: raised.map((y) => +y.toFixed(3)) } : {}),
        }
      }
      const flat = (a) =>
        Array.from({ length: a.count * a.itemSize }, (_, i) =>
          a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize),
        )
      return {
        stats,
        frames,
        p: flat(pos),
        w: flat(w),
        j: flat(j),
        faces: [...skin.geometry.index.array],
      }
    },
    { interrupts, seam, tempest },
  )
  if (unwanted.length) throw Error('Inactive asset requests: ' + unwanted)
  console.table(sample.stats)
  fs.writeFileSync(dir + (interrupts ? 'interrupts' : 'motion') + '.json', JSON.stringify(sample))
} finally {
  await browser.close()
}
