import { mirrorX, mirrorZ, mirrorYaw } from '../../../src/ice/polar.js'

// Alternate lens for the local showcase. All characters, cloth, VFX, contacts
// and lights are taken straight from the running WebGL encounter.
export function cinema(page) {
  return page.evaluate(setupCamera, { mirrorX, mirrorZ, mirrorYaw })
}

function setupCamera({ mirrorX, mirrorZ, mirrorYaw }) {
  const { scene, camera, pipe, hero } = window.qa
  const root = scene.getObjectByName('Ice Queen')
  const sea = scene.getObjectByName('Mirror Sea')
  const floor = sea.children.find((c) => c.material?.uniforms?.bounds).material.uniforms
  let player = hero.nodes.Hips
  while (player.parent && player.parent !== scene) player = player.parent
  const draw = pipe.draw.bind(pipe)
  const chin = camera.position.clone(),
    hand = chin.clone()
  document.querySelector('#hud').style.display = 'none'
  pipe.draw = (dt, g) => {
    const f = g.field,
      a = f.cast
    if (!a?.hardOnly) return draw(dt, g)
    player.visible = false
    floor.contacts.value.z = floor.contacts.value.w = 50
    for (const v of floor.bounds.value) v.z = 0
    const t = a.t
    const rise = (lo, hi) => {
      const x = Math.min(1, Math.max(0, (t - lo) / (hi - lo)))
      return x * x * (3 - 2 * x)
    }
    const h = root.position.y
    root.getObjectByName('mixamorigHead').getWorldPosition(chin)
    root.getObjectByName('mixamorigRightHand').getWorldPosition(hand)
    function shot(x, y, z, X, Y, Z, lens, bank = 0) {
      camera.position.set(x, y, z)
      camera.lookAt(X, Y, Z)
      camera.rotateZ(bank)
      let hit = 0
      for (const beat of a.beats) {
        if (t >= beat - 0.03 && t < beat + 0.27)
          hit = rise(beat - 0.02, beat + 0.035) - rise(beat + 0.035, beat + 0.26)
      }
      if (a.id === 'palace') {
        for (const at of [3, 6.35]) {
          hit += 1.16 * (rise(at, at + 0.03) - rise(at + 0.03, at + 0.165))
        }
        for (const at of [3.96, 5.24]) {
          hit += 0.64 * (rise(at, at + 0.04) - rise(at + 0.04, at + 0.197))
        }
      }
      camera.translateZ(0.29 * hit)
      camera.fov = lens + 1.24 * hit
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    // See the rear elbow past the torso. Settle on the pane through
    // compression, then let the queen leave the frame on release.
    function punch(side, at, height, release) {
      const load = rise(at - 0.39, at - 0.22)
      const unlock = rise(release + 0.042, release + 0.276)
      const lock = load * (1 - unlock)
      const depth = (side < 0 ? 1.77 : 2.3) - (side < 0 ? 0.8 : 1.32) * rise(at - 0.092, at + 0.065)
      const x = lock * (a.x - f.ox + side * (mirrorX - Math.sin(mirrorYaw) * depth))
      const z = lock * (a.z - f.oz + mirrorZ + Math.cos(mirrorYaw) * depth)
      const y = h + 1.45 + lock * (height - 0.21 - h - 1.45)
      const arc = rise(at - 0.42, release + 0.18)
      shot(
        x - side * (2.93 + 0.17 * arc),
        y + 0.76 + 0.4 * (1 - arc),
        z - 2.53,
        x,
        y,
        z,
        39,
        side * 0.021,
      )
    }
    if (a.id === 'palace') {
      if (t < 1.12) {
        const u = rise(0, 1.12)
        shot(-0.46 - 0.29 * u, 1.64 - 0.22 * u, 2.77 + 2.06 * u, 0, 1.46 - 0.23 * u, 0, 33 + 4 * u)
      } else if (t < 1.79) {
        const u = rise(1.12, 1.79)
        shot(1.29 - 1.9 * u, 9.3 + u * 1.6, 14 - u * 3, 0, 2 + 0.84 * u, 0, 59)
      } else if (t < 2.56) {
        const u = rise(1.79, 2.56)
        shot(1.44, 0.56 + 0.93 * u, 4.03 + 1.07 * u, -0.24, 1.13 + h * 0.95, 0, 41, -0.04)
      } else if (t < 3.29) {
        punch(-1, 3, 4.05, 3 + 8 / 60)
      } else if (t < 3.68) {
        const u = rise(3.29, 3.68)
        const X = a.spots[0].x - f.ox,
          Z = a.spots[0].z - f.oz
        shot(X + 2.54, 2.13 + 0.64 * u, Z + 10.54, X - 2.11, 3.67 - 1.85 * u, Z - 0.81, 50, -0.054)
      } else if (t < 5.699) {
        // Frame the transfer against the fixed glass instead of keeping
        // her hip at screen centre through takeoff.
        const right = t < 4.56,
          side = right ? 1 : -1
        const at = right ? 3.96 : 5.24
        const lock = rise(at - 0.18, at - 0.07) - rise(at + 0.35, at + 0.54)
        const dx = lock * 0.68 * (a.side(at) - a.side(t))
        const dz = lock * 0.68 * (a.front(at) - a.front(t))
        const y = h + lock * (a.height(at) - h) * 0.64
        const approach = rise(at - 0.36, at + 0.17)
        shot(
          side * (2.29 - 0.38 * approach) + dx,
          y + 1.5,
          3.81 + dz,
          side * 0.07 + dx,
          y + 1.24,
          dz,
          40,
          -side * 0.023,
        )
      } else if (t < 5.915) {
        const m = a.spots.find((m) => m.i === 2)
        const u = rise(5.699, 5.915),
          X = m.x - f.ox,
          Z = m.z - f.oz
        shot(X - 4.68, 1.34 + 2.96 * u, Z + 9.48, X, 3.89 - 2.54 * u, Z - 0.28, 54, 0.029)
      } else if (t < 6.96) {
        punch(1, 6.35, 4.29, 6.35 + 10 / 60)
      } else if (t < 8.074) {
        const u = rise(6.96, 8.074)
        shot(3.74 - 0.28 * u, 1.32 + h * 0.92, 1.31 + 0.68 * u, 0, 1.27 + h - 0.27 * u, 0, 39)
      } else if (t < 9.48) {
        const u = rise(8.074, 9.48)
        shot(-0.61 + 0.72 * u, 6.52 + 1.1 * u, 13.81 + 2 * u, 0, 2.36 + 1.37 * u, 0, 53)
      } else if (t < 10.055) {
        const u = rise(9.48, 10.08)
        shot(
          -0.54 + 0.22 * u,
          h + 1.88,
          2.17 - 0.32 * u,
          hand.x * 0.71,
          0.52 * chin.y + 0.48 * hand.y + 0.071,
          hand.z * 0.63,
          38,
        )
      } else if (t < 11.76) {
        const u = rise(10.055, 11.76)
        shot(1.61, 2.81 + 2 * u, 14.81 + 1.6 * u, 0, 2.64 + 2.74 * u, 0.83, 56)
      } else if (t < 13.51) {
        const u = rise(11.76, 13.51)
        shot(8.46 - 2.61 * u, 12.03 + 3.52 * u, 10.78 - 3.41 * u, 0, 1.93, 1.35, 62 - 18 * u)
      } else {
        const u = rise(13.51, 15)
        shot(-1.12 + 0.91 * u, 4.62 - 1.39 * u, 9.58 - 3.35 * u, 0, h + 1.11, 0, 45 - 12 * u)
      }
    } else if (t < 0.26) {
      shot(chin.x - 0.065, chin.y + 0.096, chin.z + 0.412, chin.x - 0.019, chin.y + 0.065, chin.z, 24)
    } else if (t >= 2.34 && t < 3.82) {
      const u = rise(2.34, 3.82)
      shot(
        -1.04 + 0.38 * u,
        0.81 + 0.42 * u,
        4.4 - 0.22 * u,
        0,
        1.22 + 0.11 * u + 0.44 * h,
        0,
        40,
        -0.031,
      )
    } else if (t >= 3.82 && t < 4.66) {
      const u = rise(3.82, 4.66)
      shot(-0.57, 0.44 + 0.27 * u, 5.31 + 0.79 * u, 0, 1.17, 0, 39, 0.036)
    } else if (t >= 4.66 && t < 5.48) {
      const u = rise(4.66, 5.48)
      shot(0.78 - 0.61 * u, h + 1.69, 2.99 + 0.24 * u, 0, h + 1.72, 0, 37)
    } else if (t >= 5.48 && t < 6.82) {
      const u = rise(5.48, 5.83),
        v = rise(6.13, 6.82)
      shot(
        0.54 - 0.74 * u,
        0.62 + 0.61 * u + 0.16 * v,
        5.13 - 0.82 * u + 2.72 * v,
        0,
        1.54 - 0.32 * u + 2.5 * v,
        0,
        39 + 10 * v,
      )
    } else if (t >= 6.82 && t < 8.39) {
      const u = rise(6.82, 8.39)
      const point = a.spots[0]
      const X = point.x - f.ox,
        Z = point.z - f.oz
      shot(X * 0.83 - 4.04 + 1.41 * u, 2.28 + 0.83 * u, Z + 9.19, X * 0.73, 2.61 - 0.66 * u, Z * 0.75, 55)
    } else if (t >= 8.39 && t < 9.11) {
      const u = rise(8.39, 9.11)
      shot(-0.88 + 0.47 * u, h + 1.56, 2.47 + 0.48 * u, 0, h + 1.51, 0, 38)
    } else if (t >= 9.11 && t < 10.62) {
      const u = rise(9.11, 10.62)
      shot(1.51 - 0.69 * u, 3.01 - 1.6 * u, 14.93 + 0.57 * u, 0, 2.62 + 0.32 * u, 1.65, 51 + 4 * u)
    } else if (t >= 10.62 && t < 13.37) {
      const u = rise(10.62, 13.37)
      shot(4.09 - 1.31 * u, 3.93 + 0.59 * u, 13.35 + 0.97 * u, -0.34, 4.04 - 0.51 * u, 0, 49)
    } else if (t >= 13.37 && t < 14.55) {
      const u = rise(13.37, 14.55),
        mark = a.spots.find((m) => m.brand === 1)
      const x = mark.x - f.ox,
        z = mark.z - f.oz
      shot(x + 7.47 - 1.5 * u, 6.6 - u * 3.09, z + 10.31, x * 0.67, 3.87 - 1.62 * u, z * 0.67, 55)
    } else if (t >= 14.55 && t < 15.69) {
      const u = rise(14.55, 15.69)
      shot(0.52 - 0.31 * u, h + 0.95, 6.32 - 2.71 * u, 0, h + 1.24, 0, 39)
    } else if (t >= 15.69 && t < 16.61) {
      const u = rise(15.69, 16.61)
      const point = a.spots.find((m) => m.i === 8)
      const X = point.x - f.ox,
        Z = point.z - f.oz
      shot(X + 3.64 - 0.6 * u, 3.07 - 1.04 * u, Z + 10.53, X * 0.67, 2.54 + 0.46 * u, Z * 0.69, 54)
    } else if (t >= 16.61 && t < 17.33) {
      const u = rise(16.61, 17.33)
      shot(-0.49 + 0.42 * u, h + 1.83, 2.51 - 0.49 * u, 0, h + 1.79, 0, 37)
    } else if (t >= 17.33 && t < 18.25) {
      const u = rise(17.33, 18.25)
      shot(0.56 - 0.36 * u, 3.46 - 0.41 * u, 8.28 + 2.31 * u, 0, 4.63 + 0.48 * u, 0, 55)
    } else if (t >= 18.25 && t < 19.57) {
      const u = rise(18.25, 19.57)
      shot(-0.66 + 0.52 * u, 7.91 - 4.61 * u, 7.98 - 1.02 * u, 0, h + 1.09, 0, 39)
    } else if (t >= 19.57) {
      const u = rise(19.57, 21)
      shot(-1.08 - 0.22 * u, 1.77 + 0.22 * u, 1.69 + 0.18 * u, 0, 1.78, 0, 33)
    }
    draw(dt, g)
  }
}
