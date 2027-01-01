// Alternate lens for the local showcase. All characters, cloth, VFX, contacts
// and lights are taken straight from the running WebGL encounter.
export function cinema(page) {
  return page.evaluate(setupCamera)
}

function setupCamera() {
  const { scene, camera, pipe, hero } = window.qa
  const root = scene.getObjectByName('Ice Queen')
  const sea = scene.getObjectByName('Mirror Sea')
  const floor = sea.children.find((c) => c.material?.uniforms?.bounds).material.uniforms
  const wind = window.qa.effects.getObjectByName('Tornado · snow wall')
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
    // The solo camera also hides the player's opening in the snow.
    if (a.id === 'palace') wind.material.uniforms.player.value.y = -80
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
      camera.translateZ(0.29 * hit)
      camera.fov = lens + 1.24 * hit
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    if (a.id === 'palace') {
      if (t < 3.95) {
        const open = rise(1.78, 3.45),
          gather = rise(0.08, 1.71)
        shot(
          -1.82 + 2.08 * gather,
          1.3 - 0.44 * gather + 0.62 * open,
          4.14 - 0.12 * gather + 7.38 * open,
          0,
          1.11 + 0.24 * rise(2.04, 2.32) + 3.04 * open,
          0,
          37 + 17 * open,
        )
      } else if (t >= 5.26 && t < 6.22) {
        // Inside the eye as she spots the next pass.
        const u = rise(5.26, 6.22)
        const angle = f.yaw - 0.62 + 0.99 * u
        const radius = 0.98 - 0.34 * u
        shot(
          chin.x + Math.sin(angle) * radius,
          chin.y + 0.051 + 0.051 * u,
          chin.z + Math.cos(angle) * radius,
          chin.x,
          chin.y + 0.057,
          chin.z,
          30 + 3 * u,
        )
      } else if (t < 9.91) {
        const u = rise(3.95, 9.91)
        const x = -0.59 * f.ox,
          z = -0.59 * (f.oz - 4)
        shot(x - 11.7 + 3.9 * u, 5.44 - 2.4 * u, z + 4.2 + 3.9 * u, x, 4.36, z, 53)
      } else if (t < 12.32) {
        const u = rise(9.91, 11.36)
        const shatter = rise(11.29, 11.96)
        // Hold the last approach, in the gap between two sword pairs.
        const angle = (a.run?.yaw ?? a.yaw) - 0.17 + 0.22 * u
        const range = 10.4 - 2.57 * u + 4.11 * shatter
        shot(
          Math.sin(angle) * range,
          1.62 + 1.68 * u + 4.44 * shatter,
          Math.cos(angle) * range,
          0,
          4.12 + 2.3 * u - 0.48 * shatter,
          0,
          53 + 5 * u,
        )
      } else {
        const u = rise(12.32, 13.53)
        const angle = a.yaw + 0.16 * (1 - u)
        shot(
          5.9 * Math.sin(angle),
          1.22 + 0.78 * h,
          5.9 * Math.cos(angle),
          0,
          1.35 + 0.94 * h,
          0,
          51 - 8 * u,
        )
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
