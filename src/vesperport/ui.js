import { icon } from '../icons.js'
import { lunarMoves } from '../lunarch/moves.js'
import { ledger } from './ledger.js'
import { book } from './magic.js'
import './port.css'
const emblems = [
  'M4 29 40 8 28 22 35 21 7 36 16 24ZM14 18 12 10 21 14M26 30 32 35 31 26',
  'M6 22 15 6 20 17 8 33ZM38 22 29 6 24 17 36 33ZM22 17 27 25 22 38 17 25Z',
  'M22 4 36 12 31 24 22 40 13 24 8 12ZM8 12 34 18 12 25 27 31M22 4V40',
  'M3 9Q13 11 18 21L22 14 26 21Q32 11 41 9L36 25Q28 22 22 37Q16 22 8 25ZM9 14 18 21M35 14 26 21',
  'M6 9 12 15 16 8 22 16 28 8 32 15 38 9 33 24 28 19 22 40 16 19 11 24ZM12 15 22 26 32 15M22 26V16',
  'M2 22Q22 1 42 22Q22 43 2 22ZM22 11 28 22 22 33 16 22ZM22 3V8M22 36V41M10 7 14 12M34 7 30 12M10 37 14 32M34 37 30 32',
]
const glyph = (i) => '<svg viewBox="0 0 44 44"><path d="' + emblems[i] + '"/></svg>'
export function interfaceFor(game, small) {
  const log = (game.journal = ledger(game.city))
  const watch = game.city.watch
  const hud = document.querySelector('#hud')
  hud.className = 'port'
  hud.innerHTML = `<div class="district"><small>THE BLACK MIRROR</small><div>Vesperport</div><span id="bells"></span><span id="lossPort"></span></div>
 <div class="bearing"><i></i><b></b></div>
 <div class="tools"><button id="moonPort" aria-label="Xích Nguyệt" title="B · Xích Nguyệt" aria-pressed="false">☾</button><button id="mutePort" aria-label="Sound">♫</button><button id="menuPort" aria-label="Grimoire">Ⅱ</button></div>
 <div class="reticle"></div><div class="herald"></div>
 <div class="hintPort"></div><div id="watchStatus"></div><div id="chainPort"></div><div id="noticePort"></div>
 <div id="moonMeter" hidden></div><div class="folioPort">${book
   .slice(0, 6)
   .map(
     (s, i) =>
       `<button aria-label="${s.name}" title="${s.name} · ${s.tip}"><i>${glyph(i)}</i><span>${i + 1}</span><b></b></button>`,
   )
   .join('')}</div>
 <div class="portTouch"><div id="stick"><b></b></div><button id="holdPort">Q</button><button id="ridePort" hidden>Ride</button><button id="fly">Fly</button><button id="rise">↑</button><button id="down">↓</button></div>
 <div id="portPause" hidden><section><small>VEYRA &nbsp; ✦ &nbsp; KEEPER OF THE BLACK MIRROR</small><h1>Vesperport</h1>
 <p>Break the five clock towers marked by a gold shard to bring back the sun. Cast 3 to call the dead back. Press Q amid falling rubble to hold it in midair, then Q again to fire it where you aim.</p>
 ${book
   .slice(0, 6)
   .map(
     (s, i) => `<div>${glyph(i)}<span><strong>${i + 1} &nbsp; ${s.name}</strong> ${s.tip}</span></div>`,
   )
   .join('')}
 <p>${small ? 'Drag to look · left stick to move · tap a seal to cast · ↑ jump or rise · ↓ descend' : 'WASD move · Shift sprint · Space jump / rise · F flight · C descend · E ride or release a nearby carriage · Drag to aim · Click to cut · Wheel zoom · P mouse lock · M sound · Esc pause'}</p>
 <p>B or ☾ · Equip Xích Nguyệt. J attacks, Q throws and pursues, E chains five cuts, F rides or dives, X and Z change altitude, Space dodges, R calls the eclipse.</p>
 <footer><button id="resumePort">Resume</button><button id="watchPort"></button><button id="resetPort">Reset city</button><button id="motionPort">Motion</button><button id="exitPort">Expeditions</button></footer><p>V · Night Watch summons flying Wardens. Dodge the locks or take cover. Three hits shatter your mirror. Every new wave repairs one crack. Defeat a Warden to shorten both ultimate cooldowns.</p>
 <details><summary id="journalHeading"></summary><ol id="journalPort"></ol></details></section></div>`
  const $ = (s) => hud.querySelector(s),
    keys = game.keys
  const buttons = Array.from(hud.querySelectorAll('.folioPort button'))
  let until = 0,
    elapsed = 0
  const say = (text, duration = 1.4) => {
    $('.herald').textContent = text
    until = game.city.time + duration
  }
  function pause(on) {
    if (on && document.pointerLockElement) document.exitPointerLock()
    keys.clear()
    if (on) {
      log.update()
      $('#watchPort').textContent = watch.enabled ? 'End pursuit' : 'Night Watch'
      $('#journalHeading').textContent =
        'City records   ·   ' + log.count + ' / 12    •    Best hunt   ' + watch.best
      $('#journalPort').innerHTML = log.feats
        .map(
          ([title, tip], i) =>
            '<li class="' +
            (log.has(i) ? 'earned' : '') +
            '"><b>' +
            (log.has(i) ? '✦ ' : '◇ ') +
            title +
            '</b> ' +
            tip +
            '</li>',
        )
        .join('')
    }
    game.paused = on
    game.audio.pause(on)
    $('#portPause').hidden = !on
  }
  const mute = () => {
    $('#mutePort').textContent = game.audio.mute() ? '×' : '♫'
  }
  const motion = () => {
    $('#motionPort').textContent = game.reduced ? 'Reduced motion' : 'Full motion'
  }
  motion()
  $('#motionPort').onclick = () => {
    game.reduced = !game.reduced
    motion()
  }
  $('#watchPort').onclick = () => {
    watch.toggle()
    pause(false)
  }
  $('#resetPort').onclick = () => location.reload()
  $('#exitPort').onclick = () =>
    location.assign(window.VESPERPORT_ONLY ? './Aerfall.html?mode=expeditions' : '?mode=expeditions')
  $('#menuPort').onclick = () => pause(true)
  $('#resumePort').onclick = () => pause(false)
  $('#mutePort').onclick = mute
  $('#moonPort').onclick = () => game.luna.toggle()
  const lunarKeys = ['attack', 'q', 'e', 'f', 'dash', 'r']
  const lunarControls = ['KeyJ', 'KeyQ', 'KeyE', 'KeyF', 'Space', 'KeyR']
  function equip(on) {
    $('#moonPort').setAttribute('aria-pressed', String(on))
    $('#moonMeter').hidden = !on
    hud.classList.toggle('equipped', on)
    buttons.forEach((b, i) => {
      const name = on ? lunarMoves[lunarKeys[i]]?.name || (i ? 'Dodge' : 'Attack') : book[i].name
      b.setAttribute('aria-label', name)
      b.title = on ? name : name + ' · ' + book[i].tip
      b.querySelector('i').innerHTML = on
        ? icon(['lunar', 'lnq', 'lne', 'lnf', 'dash', 'lnr'][i])
        : glyph(i)
      b.querySelector('span').textContent = on ? ['J', 'Q', 'E', 'F', '␣', 'R'][i] : i + 1
    })
  }
  buttons.forEach((b, i) => {
    b.onclick = () => game.cast(i)
    if (i === 0) {
      b.onpointerdown = (e) => {
        if (!game.lunar) return
        b.setPointerCapture(e.pointerId)
        game.cast(0)
        keys.add('KeyJ')
      }
      b.onlostpointercapture = () => keys.delete('KeyJ')
      b.onclick = (e) => {
        if (!game.lunar || !e.detail) game.cast(0)
      }
    }
  })
  const canvas = document.querySelector('#game')
  let drag = null,
    stick = null
  function look(dx, dy) {
    game.yaw += dx * 0.004
    game.pitch = Math.max(-1.15, Math.min(1.29, game.pitch + dy * 0.0038))
  }
  window.addEventListener('pointerdown', () => game.audio.unlock(), { capture: true })
  canvas.addEventListener('pointerdown', (e) => {
    if (game.paused) return
    if (document.pointerLockElement) {
      game.cast(0)
      return
    }
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, n: 0 }
  })
  canvas.onpointermove = (e) => {
    if (game.paused) return
    if (document.pointerLockElement) {
      look(e.movementX, e.movementY)
      return
    }
    if (e.pointerId !== drag?.id) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    look(dx, dy)
    drag.x = e.clientX
    drag.y = e.clientY
    drag.n += Math.abs(dx) + Math.abs(dy)
  }
  canvas.onpointerup = (e) => {
    if (drag?.id === e.pointerId) {
      if (drag.n < 5 && e.button === 0) game.cast(0)
      drag = null
    }
  }
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onwheel = (e) => (game.zoom = Math.min(13, Math.max(2.45, game.zoom + e.deltaY * 0.006)))
  const pad = $('#stick')
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    stick = e.pointerId
    pad.onpointermove(e)
  }
  pad.onpointermove = (e) => {
    if (stick !== e.pointerId) return
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.x - r.width / 2,
      y = e.clientY - r.y - r.height / 2
    const scale = Math.max(30, Math.hypot(x, y))
    game.stick.set(x / scale, y / scale)
    $('#stick b').style.transform = 'translate(' + (x / scale) * 30 + 'px,' + (y / scale) * 30 + 'px)'
  }
  pad.onlostpointercapture = () => {
    stick = null
    game.stick.set(0, 0)
    $('#stick b').style.transform = ''
  }
  $('#holdPort').onclick = () => game.suspend()
  $('#ridePort').onclick = () => game.ride()
  $('#fly').onclick = () => game.flight()
  for (const [id, key] of [
    ['rise', 'Space'],
    ['down', 'KeyC'],
  ]) {
    const b = $('#' + id)
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      keys.add(game.lunar ? (id === 'rise' ? 'KeyX' : 'KeyZ') : key)
      if (!game.lunar && id === 'rise') game.jump()
    }
    b.onlostpointercapture = () => {
      keys.delete(key)
      keys.delete(id === 'rise' ? 'KeyX' : 'KeyZ')
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Space' || e.code === 'Tab') e.preventDefault()
    if (e.repeat) return
    game.audio.unlock()
    if (e.code === 'Escape' || e.code === 'Tab') {
      pause(!game.paused)
      return
    }
    if (game.paused) return
    keys.add(e.code)
    if (e.code === 'KeyB') return game.luna.toggle()
    if (game.lunar && e.code === 'KeyC') return game.luna.cycle()
    if (game.lunar && lunarControls.includes(e.code)) return game.cast(lunarControls.indexOf(e.code))
    if (/^Digit[1-6]$/.test(e.code)) game.cast(Number(e.code.at(-1)) - 1)
    if (e.code === 'Space') game.jump()
    if (e.code === 'KeyV') watch.toggle()
    if (e.code === 'KeyQ') game.suspend()
    if (e.code === 'KeyE') game.ride()
    if (e.code === 'KeyF') game.flight()
    if (e.code === 'KeyM') mute()
    if (e.code === 'KeyP') canvas.requestPointerLock()?.catch(() => say('Drag to look'))
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => keys.clear())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true)
  })
  const compass = $('.bearing'),
    hint = $('.hintPort'),
    msg = $('.herald'),
    bells = $('#bells')
  function update() {
    const { city: c, magic: m } = game
    msg.style.opacity = until > c.time ? '1' : '0'
    if (c.time < elapsed) return
    elapsed = c.time + 0.061
    log.update()
    $('#watchStatus').textContent = watch.enabled
      ? 'Wave ' +
        watch.wave +
        '   ' +
        '◆'.repeat(Math.max(0, watch.integrity)) +
        '◇'.repeat(Math.min(3, 3 - watch.integrity)) +
        '   ·   ' +
        watch.kills +
        ' down' +
        (watch.warning ? '   /   Dodge!' : '')
      : ''
    $('#watchStatus').classList.toggle('warning', watch.warning)
    $('#chainPort').textContent = c.time - c.lastChain < 1.65 && c.run > 3 ? c.run + ' × cascade' : ''
    $('#noticePort').textContent =
      log.until > c.time
        ? '✦  ' + log.notice
        : !small && c.time > 12 && !watch.enabled && c.time < 23
          ? 'V   Night Watch'
          : ''
    if (c.stasis.size) $('#holdPort').textContent = 'Fire'
    else $('#holdPort').textContent = 'Q'
    buttons.forEach((b, i) => {
      const g = game.luna?.g
      const recast =
        game.lunar && ((i === 1 && g.moon.disc && !g.moon.disc.back) || (i === 3 && g.moon.flight))
      const cd = game.lunar ? (recast ? 0 : g.cd[lunarKeys[i]] || 0) : m.cool[i],
        n = b.querySelector('b')
      b.classList.toggle('casting', recast || m.active?.i === i || (i === 1 && c.held.length > 0))
      n.textContent = cd > 0.08 ? cd.toFixed(cd < 1 ? 1 : 0) : ''
      b.querySelector('i').style.opacity = cd > 0.08 ? '.28' : '1'
    })
    bells.textContent = c.found === 5 ? 'Dawn restored' : c.found + ' / 5   •   Bell towers'
    const near = game.art.towers
      .filter((p) => !p.claimed)
      .sort((a, b) => a.pos.distanceToSquared(c.feet) - b.pos.distanceToSquared(c.feet))[0]
    compass.hidden = !near
    if (near) {
      const dx = near.pos.x - c.feet.x,
        dz = near.pos.z - c.feet.z
      compass.querySelector('i').style.transform = 'rotate(' + (Math.atan2(dx, -dz) - game.yaw) + 'rad)'
      compass.querySelector('b').textContent = Math.round(Math.hypot(dx, dz)) + ' m'
    }
    const d = c.residents.dead
    $('#lossPort').textContent =
      d || c.residents.restored ? d + ' fallen   ·   ' + c.residents.restored + ' recalled' : ''
    $('.reticle').classList.toggle('people', !!game.focus)
    const car = c.ride || c.nearby()
    $('#ridePort').hidden = !car
    $('#ridePort').textContent = c.ride ? 'Exit' : 'Ride'
    if (game.lunar) {
      const l = game.luna.g.moon
      $('#moonMeter').style.setProperty('--momentum', l.momentum + '%')
      $('#moonMeter').textContent =
        'Momentum  ' +
        Math.floor(l.momentum) +
        '   ·   R  ' +
        l.energy +
        '%' +
        (l.flight ? '   ·   ' + l.flight.toFixed(1) + ' s' : '')
      hint.textContent = small
        ? ''
        : 'B   Grimoire      C   Target      X / Z   Altitude      Q   Pursuit      F   Ride / Dive'
      return
    }
    hint.textContent = c.ride
      ? small
        ? 'Steer with the stick'
        : 'WASD   Drive      Shift   Brake      E   Leap off'
      : c.stasis.size
        ? 'Q   ·   Launch ' + c.stasis.size + ' fragments'
        : c.held.length
          ? '2   ·   Fire stolen pieces'
          : c.time < 12
            ? small
              ? 'Drag to look   ·   Tap a seal'
              : 'B   Xích Nguyệt      WASD   Move      Shift   Run      F   Fly      Drag   Aim      1–6   Cast      Q   Suspend      Tab   Grimoire'
            : car && !small
              ? 'E   ·   Ride carriage'
              : game.flying
                ? small
                  ? ''
                  : 'Space   Rise      C   Descend      F   Land'
                : ''
    if (!hint.textContent && c.broken > 0 && !small)
      hint.textContent = 'Q   Suspend rubble     ·     Q again   Hurl'
    $('#fly').textContent = game.flying ? 'Land' : 'Fly'
  }
  return { update, pause, say, equip }
}
