// Alternate lens for the local showcase. All characters, cloth, VFX, contacts
// and lights are taken straight from the running WebGL encounter.
export function cinema() {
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
      camera.fov = lens
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    if (a.id === 'palace') {
      if (t < 1.12) {
        const u = rise(0, 1.12)
        shot(-0.46 - 0.29 * u, 1.64 - 0.22 * u, 2.77 + 2.06 * u, 0, 1.46 - 0.23 * u, 0, 33 + 4 * u)
      } else if (t < 2.57) {
        const u = rise(1.12, 2.57)
        shot(1.29 - 1.9 * u, 9.3 + u * 1.6, 14 - u * 3, 0, 2 + 0.84 * u, 0, 59)
      } else if (t < 3.37) {
        const u = rise(2.57, 3.37)
        shot(-1.88 + 0.28 * u, h + 1.42, 3.54, -0.14, h + 1.25, 0, 39, -0.089)
      } else if (t < 4.54) {
        const u = rise(3.37, 4.54)
        shot(1.9 + 0.6 * u, h + 1.56, 3.67, 0.18, h + 1.32, 0, 39, 0.075)
      } else if (t < 5.63) {
        const u = rise(4.54, 5.63)
        shot(-2.26 + 0.42 * u, h + 1.77, 3.43, -0.13, h + 1.19, 0, 41, -0.128)
      } else if (t < 6.96) {
        const u = rise(5.63, 6.96)
        shot(1.4 + 0.6 * u, h + 1.32, 3.42, 0.18, h + 1.41, 0, 39, 0.053)
      } else if (t < 8.04) {
        const u = rise(6.96, 8.04)
        shot(2.02, h + 0.34, 3.59 + 2.43 * u, 0, h + 1.32, 0, 38)
      } else if (t < 9.48) {
        const u = rise(8.04, 9.48)
        shot(-0.61 + 0.72 * u, 6.52 + 1.1 * u, 13.81 + 2 * u, 0, 3.68 + 1.02 * u, 0, 53)
      } else if (t < 10.34) {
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
        const u = rise(10.34, 11.76)
        shot(1.61, 1.5 + 2 * u, 13.81 + 2 * u, 0, 5.7 - 2.66 * u, 0, 60)
      } else if (t < 13.51) {
        const u = rise(11.76, 13.51)
        shot(4.1 - 1.8 * u, 12.78 + 2 * u, 12.19 - 4.31 * u, 0, 1.67, 1.02, 60 - 16 * u)
      } else {
        const u = rise(13.51, 15)
        shot(-1.12 + 0.91 * u, 4.62 - 1.39 * u, 9.58 - 3.35 * u, 0, h + 1.11, 0, 45 - 12 * u)
      }
    } else if (t < 0.26) {
      shot(chin.x - 0.065, chin.y + 0.096, chin.z + 0.412, chin.x - 0.019, chin.y + 0.065, chin.z, 24)
    } else if (t >= 5.49 && t < 6.47) {
      const u = rise(5.49, 6.47)
      shot(0.36 - 0.57 * u, 0.92 + 0.32 * u, 3.91 + 0.98 * u, 0, 1.03 + 0.16 * u, 0, 39 + 3 * u)
    } else if (t >= 6.47 && t < 8.48) {
      const u = rise(6.47, 8.48)
      shot(1.56 - 2.43 * u, h + 0.39 + 0.86 * u, 3.58 + 1.14 * u, 0, h + 1.14, 0, 44 + 6 * u, 0.032)
    } else if (t >= 8.48 && t < 10.57) {
      const u = rise(8.48, 10.57)
      shot(-2.16 + 0.98 * u, h + 0.31 - 0.98 * u, 3.61 + 2.45 * u, 0, h + 1.26 + 1.17 * u, 0, 41 + 9 * u)
    } else if (t >= 10.57 && t < 13.37) {
      const u = rise(10.57, 13.37)
      shot(1.77 + 0.7 * u, 4.21 + 1.32 * u, 15.21 + 1.47 * u, -0.54, 4.27 - 0.67 * u, 0, 50)
    } else if (t >= 13.37 && t < 14.55) {
      const u = rise(13.37, 14.55),
        mark = a.spots.find((m) => m.brand === 1)
      const x = mark.x - f.ox,
        z = mark.z - f.oz
      shot(x + 7.47 - 1.5 * u, 6.6 - u * 3.09, z + 10.31, x * 0.67, 3.87 - 1.62 * u, z * 0.67, 55)
    } else if (t >= 14.55 && t < 15.69) {
      const u = rise(14.55, 15.69)
      shot(0.52 - 0.31 * u, h + 0.95, 6.32 - 2.71 * u, 0, h + 1.24, 0, 39)
    } else if (t >= 15.69 && t < 16.76) {
      const u = rise(15.69, 16.76)
      shot(-0.69 + 0.37 * u, h + 1.86, 2.03 + 0.44 * u, 0, h + 1.74, 0, 38)
    } else if (t >= 16.76 && t < 18.25) {
      const u = rise(16.76, 18.25)
      shot(-2.67, 3.21 + 11.9 * u, 12.24 + 3.7 * u, 0, 4.21 - 1.32 * u, 1.17, 55 + 4 * u)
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
