export function bindInput(canvas, state, cam, sfx, pipe, hud) {
  const keys = new Set(),
    stick = document.querySelector('.stick'),
    puck = stick.querySelector('b')
  let drag = null,
    joy = null,
    wx = 0,
    wz = 0,
    hold = null
  const motion = document.querySelector('#motion')
  function reduce() {
    cam.reduce(motion.checked)
    pipe.reduce(motion.checked)
  }
  motion.checked = matchMedia('(prefers-reduced-motion: reduce)').matches
  reduce()
  motion.onchange = reduce
  // Relative motion continues across the transition from run to idle.
  // Before the first gesture, browsers allow only ordinary pointer movement.
  const alt = new Set()
  let freeCursor = false
  const walking = () => keys.has('KeyW') || keys.has('KeyS') || keys.has('KeyA') || keys.has('KeyD')
  const wantsLook = () =>
    (!state.g.field?.rift || state.g.field.state === 'duel') &&
    !freeCursor &&
    !alt.size &&
    !state.paused &&
    !document.hidden
  const captured = () => document.pointerLockElement === canvas
  let pending = false
  function unlockMouse() {
    if (captured()) document.exitPointerLock()
  }
  function captureMouse() {
    if (
      !wantsLook() ||
      captured() ||
      pending ||
      !canvas.requestPointerLock ||
      !matchMedia('(pointer: fine)').matches
    )
      return
    pending = true
    try {
      canvas.requestPointerLock()?.catch(() => {
        pending = false
      })
    } catch {
      pending = false
    }
  }
  document.addEventListener('pointerlockchange', () => {
    pending = false
    if (captured() && !wantsLook()) unlockMouse()
    if (!captured() && !state.paused && !alt.size) {
      // Native Escape can unlock without dispatching a key event.
      freeCursor = true
      drag = hold = null
    }
  })
  document.addEventListener('pointerlockerror', () => {
    pending = false
  })
  function release() {
    unlockMouse()
    alt.clear()
    freeCursor = false
    keys.clear()
    hold = drag = joy = null
    wx = wz = 0
    puck.style.transform = ''
  }
  function pause(val) {
    state.closeMap?.()
    state.paused = val
    release()
    hud.menu(val, state.g)
    if (val) sfx.ctx.suspend()
    else sfx.unlock()
  }
  function audio() {
    sfx.toggle()
    hud.mute(sfx.muted)
  }
  function aimMoon() {
    if (!state.g.lunar) return
    state.g.climb = Number(keys.has('KeyX')) - Number(keys.has('KeyZ'))
    state.g.lookYaw = cam.yaw + Math.PI
    state.g.aimPitch = cam.aimPitch
    state.g.aimLock = state.lock
  }
  for (const button of document.querySelectorAll('[data-altitude]')) {
    button.onpointerdown = (e) => {
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      keys.add(button.dataset.altitude)
    }
    button.onlostpointercapture = () => keys.delete(button.dataset.altitude)
  }
  function act(key) {
    if (!state.paused) {
      sfx.unlock()
      aimMoon()
      state.g.press(key)
      hud.hideHints()
    }
  }
  const swapBtn = document.querySelector('#swap')
  const armory = document.querySelector('#armory')
  function closeArmory() {
    if (!armory || armory.hidden) return
    armory.hidden = true
    swapBtn.setAttribute('aria-expanded', 'false')
  }
  swapBtn.onclick = (e) => {
    e.stopPropagation()
    if (state.paused || state.g.lockWeapon) return
    sfx.unlock()
    const open = armory.hidden
    armory.hidden = !open
    swapBtn.setAttribute('aria-expanded', String(open))
  }
  armory.querySelectorAll('button').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation()
      if (state.paused || state.g.lockWeapon) return
      sfx.unlock()
      if (state.g.selectKit(btn.dataset.kit) || state.g.kit === btn.dataset.kit) closeArmory()
      hud.hideHints()
    }
  })
  document.addEventListener('pointerdown', (e) => {
    if (!armory.hidden && !armory.contains(e.target) && !swapBtn.contains(e.target)) closeArmory()
  })
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.code === 'Escape' && !armory.hidden) {
        closeArmory()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  document.querySelector('#audio').onclick = audio
  document.querySelector('#help').onclick = document.querySelector('#pause').onclick = () => pause(true)
  document.querySelector('#resume').onclick = () => pause(false)
  document.querySelector('#reset').onclick = () => {
    state.reset()
    pause(false)
  }
  function pointerDown(e) {
    if (state.paused) return
    if (e.currentTarget === canvas && e.pointerType === 'mouse' && !alt.size) {
      freeCursor = false
      captureMouse()
    }
    const move = e.currentTarget.dataset.move
    const action = state.g.action
    if (
      !move &&
      e.pointerType === 'touch' &&
      action?.id === 'r' &&
      ((action.bow && action.t < 3.2) || action.hammer)
    ) {
      act('attack')
    } else if (e.button === 2 || e.button === 1 || (!move && e.pointerType === 'touch')) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
      state.lock = false
      if (state.g.field) state.g.field.locked = null
      hud.hideHints()
    } else if (!move || move === 'attack') {
      hold = e.pointerId
      act('attack')
    } else act(move)
    if (!captured() && !pending) e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', pointerDown)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!state.paused) cam.zoom(e.deltaY)
    },
    { passive: true },
  )
  for (const b of document.querySelectorAll('.skill')) {
    b.addEventListener('pointerdown', pointerDown)
    b.addEventListener('click', (e) => {
      if (e.detail === 0) act(b.dataset.move)
    })
  }
  function steer(e) {
    let box = stick.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2,
      z = e.clientY - box.top - box.height / 2
    const scale = box.width * 0.34,
      d = Math.max(Math.hypot(x, z), scale)
    wx = x / d
    wz = z / d
    puck.style.transform = 'translate(' + wx * scale + 'px,' + wz * scale + 'px)'
  }
  stick.addEventListener('pointerdown', (e) => {
    joy = e.pointerId
    stick.setPointerCapture(joy)
    steer(e)
  })
  window.addEventListener('pointermove', (e) => {
    if (joy === e.pointerId) steer(e)
    if (e.pointerType === 'mouse' && wantsLook()) {
      if (!captured()) look(e)
      return
    }
    if (e.pointerId !== drag?.id) return
    cam.orbit(e.clientX - drag.x, e.clientY - drag.y, state.g.lunar)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  // Browsers may suppress compatibility mousemove after a canceled pointerdown.
  // Use pointermove outside pointer lock, never consume both events.
  window.addEventListener('mousemove', (e) => {
    if (captured()) look(e)
  })
  function look(e) {
    if (!captured() && e.target !== canvas && !walking() && !drag && hold === null) return
    if (!wantsLook() || (!e.movementX && !e.movementY) || joy !== null) return
    if (state.g.action?.id === 'r') return
    if (drag) {
      drag.x = e.clientX
      drag.y = e.clientY
    }
    // Explicit lock stays on until Tab or a right drag cancels it.
    if (!state.lock && !state.g.field?.locked) cam.orbit(e.movementX, e.movementY, state.g.lunar)
  }
  function up(e) {
    if (hold === e.pointerId) hold = null
    if (drag?.id === e.pointerId) drag = null
    if (joy === e.pointerId) {
      joy = null
      wx = 0
      wz = 0
      puck.style.transform = ''
    }
  }
  window.addEventListener('pointerup', up)
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0 && hold === 1) hold = null
    if (e.button === 2 || e.button === 1) drag = null
  })
  window.addEventListener('pointercancel', up)
  const hotkeys = {
    KeyV: 'swap',
    KeyQ: 'q',
    KeyE: 'e',
    KeyF: 'f',
    KeyG: 'g',
    KeyR: 'r',
    Digit1: 'q',
    Digit2: 'e',
    Digit3: 'f',
    Digit4: 'r',
    Space: 'dash',
    ShiftLeft: 'dash',
    ShiftRight: 'dash',
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'AltLeft' || e.code === 'AltRight') {
      if (!state.paused) {
        e.preventDefault()
        alt.add(e.code)
        hold = drag = null
        unlockMouse()
      }
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (state.mapKey?.(e.code)) {
      e.preventDefault()
      return
    }
    if (e.code === 'Escape' || e.code === 'KeyH' || e.code === 'KeyP') {
      e.preventDefault()
      pause(!state.paused)
      return
    }
    if (state.paused) return
    if (e.code === 'KeyM') audio()
    if (e.code === 'KeyC' && state.g.field) state.g.field.lock(state.g, true)
    if (e.code === 'Tab') {
      if (state.g.field) state.g.field.lock(state.g)
      else state.lock = !state.lock
      e.preventDefault()
    }
    if (hotkeys[e.code] && (e.code !== 'KeyG' || state.g.kit === 'skyweaver')) {
      e.preventDefault()
      act(hotkeys[e.code])
    }
    if (e.code === 'KeyJ') act('attack')
    keys.add(e.code)
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
      freeCursor = false
      captureMouse()
      hud.hideHints()
    }
  })
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code)
    if (alt.delete(e.code) && !alt.size) {
      freeCursor = false
      captureMouse()
    }
  })
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true)
  })
  window.addEventListener(
    'pointerdown',
    () => {
      if (!state.paused) sfx.unlock()
    },
    { capture: true },
  )
  window.addEventListener(
    'keydown',
    () => {
      if (!state.paused) sfx.unlock()
    },
    { capture: true },
  )
  return {
    pause,
    release,
    get walking() {
      return walking()
    },
    get lock() {
      return state.lock && !drag
    },
    read() {
      aimMoon()
      let u = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + wx,
        v = Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + wz
      const length = Math.max(Math.hypot(u, v), 1),
        s = Math.sin(cam.yaw),
        c = Math.cos(cam.yaw)
      // Keep lateral intent stable as the tracking camera turns behind a cut.
      state.g.steer = u / length
      state.g.drive = -v / length
      state.g.moveDir = u || v ? Math.atan2(u * c + v * s, v * c - u * s) : null
      return [(u * c + v * s) / length, (v * c - u * s) / length, hold !== null || keys.has('KeyJ')]
    },
  }
}
