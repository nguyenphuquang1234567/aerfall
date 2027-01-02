import {
  regions,
  regionAt,
  shrines,
  radius,
  height,
  landmarks,
  dist,
  paths,
  altar,
  waterAt,
  inside,
  winds,
} from './atlas.js'
import { terrainColor } from './landscape.js'
import { vitality } from './field.js'
import { V, TAU } from '../mesh.js'
import { clamp } from '../combat.js'
import './map.css'
const $ = (s) => document.querySelector(s)
const fmt = new Intl.NumberFormat('en-US').format
const bearing = (f, p) => Math.atan2(p.x - f.x, f.z - p.z) + (f.view || 0)
function atlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 840
  const ctx = canvas.getContext('2d'),
    pixels = ctx.createImageData(420, 420)
  for (let i = 0; i < 420; i++)
    for (let j = 0; j < 420; j++) {
      const x = j - 210,
        z = i - 210,
        k = 4 * (i * 420 + j),
        r = Math.hypot(x, z),
        edge = radius(x, z) - r
      if (edge < 0) continue
      const c = terrainColor(x, z)
      const h = height(x, z)
      const shade = clamp(
        0.83 + 0.19 * (h - height(x - 2, z - 2)) - 0.09 * (h % 4 < 0.42 ? 1 : 0),
        0.44,
        1.21,
      )
      if (waterAt(x, z)) c.set(0x40d5e2)
      c.convertLinearToSRGB()
      const rgba =
        edge < 2 ? [255, 229, 174] : [c.r * 210 * shade, c.g * 217 * shade, c.b * 191 * shade + 26]
      pixels.data.set([...rgba, 255], k)
    }
  const image = document.createElement('canvas')
  image.width = image.height = 420
  image.getContext('2d').putImageData(pixels, 0, 0)
  ctx.drawImage(image, 0, 0, 840, 840)
  ctx.translate(420, 420)
  ctx.scale(2, 2)
  ctx.lineCap = 'round'
  for (const [w, c] of [
    [2.7, '#51423090'],
    [1.48, '#ffe8b1'],
  ]) {
    ctx.beginPath()
    for (const [x, z, a, b] of paths) {
      ctx.moveTo(x, z)
      ctx.lineTo(a, b)
    }
    ctx.strokeStyle = c
    ctx.lineWidth = w
    ctx.stroke()
  }
  for (const [type, x, z] of landmarks) {
    ctx.fillStyle = '#292633a8'
    ctx.fillRect(x - 2, z - 2, 4, 4)
    ctx.fillStyle = '#e8ce94'
    ctx.fillRect(x - 1, z - 2, 2, 3)
  }
  return canvas
}
function renderMap(canvas, background, g, full) {
  const f = g.field,
    c = canvas.getContext('2d'),
    w = canvas.width,
    range = full ? 420 : 104,
    s = w / range
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = full ? '#173850' : '#20374a'
  c.fillRect(0, 0, w, w)
  c.translate(w / 2, w / 2)
  if (!full) c.rotate(f.view || 0)
  c.scale(s, s)
  if (!full) c.translate(-f.x, -f.z)
  c.globalAlpha = full ? 0.96 : 0.92
  c.drawImage(background, -210, -210, 420, 420)
  c.globalAlpha = 1
  const unit = full ? 1 : 0.55
  function dot(x, z, r, tint, points = 0) {
    c.beginPath()
    if (!points) c.arc(x, z, r * unit, 0, TAU)
    else
      for (let i = 0; i <= points; i++)
        c.lineTo(x + Math.sin((i * TAU) / points) * r * unit, z - Math.cos((i * TAU) / points) * r * unit)
    c.fillStyle = tint
    c.fill()
    c.strokeStyle = '#163047'
    c.lineWidth = unit * 1.1
    c.stroke()
  }
  for (const e of f.enemies)
    if (e.hp && !e.boss)
      dot(
        e.x,
        e.z,
        e.elite ? 5 : full ? 1.9 : 2.5,
        e.elite ? '#ffbf3c' : e.aggro ? '#ff3631' : '#f47351',
        e.elite ? 4 : 0,
      )
  for (const h of f.events) {
    dot(h.x, h.z, 8, '#f7d0ff', 6)
    dot(h.x, h.z, 5, '#9d40cb', 6)
  }
  dot(altar.x, altar.z, 8, f.boss ? '#ff482f' : '#f4b66a', 4)
  dot(altar.x, altar.z, 4, '#482643', 4)
  if (full) {
    c.textAlign = 'center'
    c.font = 'bold 11px Alegreya,serif'
    c.lineJoin = 'round'
    c.lineWidth = 2.8
    c.strokeStyle = '#243547'
    c.fillStyle = '#fff4cb'
    for (const [i, { x, z, name }] of regions.entries()) {
      const y = z + [-24, -17, -14, 38, -38][i]
      c.strokeText(name, x, y)
      c.fillText(name, x, y)
    }
  }
  for (const h of winds) {
    const yaw = Math.atan2(h.b - h.z, h.a - h.x)
    c.save()
    c.translate(h.x, h.z)
    c.rotate(yaw)
    c.strokeStyle = '#dcfffa'
    c.lineWidth = 1.64 * unit
    for (let j = 0; j < 2; j++) {
      c.beginPath()
      c.moveTo(j * 3 - 3, -3)
      c.lineTo(j * 3, 0)
      c.lineTo(j * 3 - 3, 3)
      c.stroke()
    }
    c.restore()
  }
  for (const h of shrines) {
    dot(h.x, h.z, 7.3, '#fff5cc', 4)
    dot(h.x, h.z, 4, '#29dddf', 4)
  }
  if (f.pin) dot(f.pin.x, f.pin.z, 6.1, '#fff159', 4)
  c.translate(f.x, f.z)
  c.rotate(-(f.view || 0))
  c.scale(unit, unit)
  c.beginPath()
  c.moveTo(0, -11)
  c.lineTo(-7, 8)
  c.lineTo(0, 5)
  c.lineTo(7, 8)
  c.closePath()
  c.lineWidth = 1.72
  c.strokeStyle = '#17374d'
  c.stroke()
  c.fillStyle = '#fff'
  c.fill()
}
export function expeditionHUD(state, cam, camera, input, active) {
  const button = document.createElement('button')
  button.className = 'mode-switch'
  button.textContent = active ? 'Training Grounds' : 'Expeditions  ›'
  function change() {
    const url = new URL(location.href)
    url.searchParams.set('mode', active ? 'training' : 'expeditions')
    url.searchParams.set('style', state.g.kit)
    location.assign(url.href)
  }
  button.onclick = change
  $('.panel').append(button)
  if (!active) {
    const b = button.cloneNode(true)
    b.onclick = change
    $('.place').append(b)
    return
  }
  const root = $('#hud')
  root.classList.add('field')
  $('.place').remove()
  $('#reset').textContent = 'New expedition'
  $('.reference').insertAdjacentHTML(
    'beforeend',
    '<br><span id="atlasKey">G</span> · World map &nbsp; / &nbsp; C · Cycle target<br>X · Ride a wind current or land early<br>Stand in a sky breach for 9s or intercept a patrol.<br>Venture north to awaken Vael at the storm court.',
  )
  root.insertAdjacentHTML(
    'beforeend',
    `
 <div id="compass"><button id="atlasBtn" aria-label="World map" title="World map (G)"><canvas width="312" height="312"></canvas><em>N</em><kbd>G</kbd></button>
 <div class="where"><small>EXPEDITIONS</small><b></b></div></div>
 <div id="objectives"></div><div id="bars"></div><div id="toast"></div><div id="red"></div>
 <div id="crown" hidden><small>WORLD BOSS</small><strong>Vael, Crown of Thunder</strong><div><i></i></div><b></b></div>
 <button id="updraft" hidden></button>
 <button id="awake" hidden><kbd>T</kbd> Awaken Vael</button><div id="heading"></div>
 <section id="atlas" hidden><article><canvas width="840" height="840"></canvas><span class="north">✦ N</span></article>
 <aside><small>EXPEDITIONS &nbsp; / &nbsp; WORLD MAP</small><h1>The Shattered Choir</h1>
 <div id="record"></div><p>Select a waystone to travel. Tap the map to mark a destination.</p>
 <div id="stones">${regions.map((r, i) => '<button data-zone="' + i + '"><i>◆</i>' + r.name + '<span>↗</span></button>').join('')}</div>
 <div class="legend"><b>●</b> Wild pack &nbsp; <b>◆</b> Elite &nbsp; <b>⬢</b> Event</div>
 <div id="forecast"></div>
 <div class="foot"><button id="back">Return &nbsp; G</button><button id="training">Training Grounds</button></div></aside></section>`,
  )
  const panel = $('#atlas'),
    small = $('#atlasBtn canvas'),
    large = $('#atlas canvas'),
    bg = atlas(),
    p = new V(),
    bars = [],
    objectives = $('#objectives')
  const hp = $('.health i'),
    points = $('.points'),
    notices = $('#toast'),
    crown = $('#crown')
  let oldLife = -1,
    last = -1,
    previous = -1,
    fade
  function close() {
    if (panel.hidden) return
    panel.hidden = true
    state.paused = false
    root.classList.remove('chart')
  }
  function pin(point) {
    const f = state.g.field
    f.pin = point
    close()
  }
  function open() {
    if (!panel.hidden) {
      close()
      return
    }
    const g = state.g,
      f = g.field
    if (state.paused || f.down || g.action?.id === 'r') return
    input.release()
    state.paused = true
    root.classList.add('chart')
    panel.hidden = false
    renderMap(large, bg, g, true)
    $('#record').textContent = f.kills + ' defeated   ·   ' + f.clears + ' events cleared'
    $('#forecast').textContent = f.boss
      ? 'Vael is awake at the storm court.'
      : 'Vael awakens in ' + Math.ceil(f.nextBoss - f.clock) + 's. Call him early at the northern court.'
    const busy = !!g.action || f.engaged > 0 || f.flight != null
    $('#atlas aside p').textContent = busy
      ? 'Travel unavailable during combat. Tap the map to pin a route.'
      : 'Select a waystone to travel. Tap the map to mark a destination.'
    for (const b of document.querySelectorAll('#stones button')) b.disabled = busy
  }
  function warp(i) {
    const g = state.g
    if (!g.action && !g.field.engaged && g.field.travel(g, shrines[i])) close()
  }
  $('#atlasBtn').onclick = open
  $('#training').onclick = change
  $('#back').onclick = close
  const soar = $('#updraft')
  soar.onclick = () => {
    const g = state.g,
      f = g.field
    if (state.paused) return
    if (f.flight) f.land()
    else f.launch(g, f.stream)
  }
  $('#awake').onclick = () => {
    if (!state.paused && !state.g.field.boss) state.g.field.awaken()
  }
  for (const b of document.querySelectorAll('#stones button')) b.onclick = () => warp(+b.dataset.zone)
  large.onclick = (e) => {
    const rect = large.getBoundingClientRect(),
      x = ((e.clientX - rect.left) / rect.width - 0.5) * 420,
      z = ((e.clientY - rect.top) / rect.height - 0.5) * 420
    for (const s of shrines)
      if (dist(x, z, s) < 8 && !state.g.field.engaged && !state.g.action) return warp(s.i)
    if (inside(x, z)) pin({ x, z })
  }
  state.closeMap = close
  state.mapKey = (k) => {
    if (k === (state.g.kit === 'skyweaver' ? 'KeyB' : 'KeyG')) {
      open()
      return true
    }
    if (!panel.hidden) {
      if (k === 'Escape') close()
      return true
    }
    if (k === 'KeyX' && !soar.hidden) {
      soar.click()
      return true
    }
    if (k === 'KeyT' && !$('#awake').hidden) {
      $('#awake').click()
      return true
    }
    return false
  }
  function project(f, e) {
    p.set(e.x - f.ox, height(e.x, e.z) - f.oy + e.size + (e.hover || 0) + 0.28, e.z - f.oz).project(
      camera,
    )
    return p.z > 0 && p.z < 1 && Math.abs(p.x) < 0.99 && Math.abs(p.y) < 0.96
  }
  function toast(label) {
    clearTimeout(fade)
    notices.textContent = label
    notices.classList.add('show')
    fade = setTimeout(() => notices.classList.remove('show'), 2300)
  }
  function event(name, data) {
    if (name === 'notice') toast(data)
    if (
      name === 'miss' &&
      data.id.length === 1 &&
      'qefrg'.includes(data.id) &&
      !state.g.field.target?.dead
    ) {
      const f = state.g.field
      if (data.bow && (data.blocked || (f.target && !f.clearStrike(f.target)))) toast('Line blocked')
      else toast(data.bow && data.id === 'f' ? 'Off line' : 'Out of range')
    }
    if (name === 'wound') $('#red').animate([{ opacity: 0.92 }, { opacity: 0 }], { duration: 470 })
    if (name === 'splash' && state.g.action?.id !== 'r' && project(state.g.field, data.e)) {
      const el = document.createElement('span')
      el.textContent = fmt(data.value)
      el.className = 'tick'
      el.style.cssText = 'left:' + (50 + 50 * p.x) + '%;top:' + (54 - 50 * p.y) + '%;color:#ffda8e'
      $('.numbers').append(el)
      el.onanimationend = () => el.remove()
    }
  }
  let mapKey
  function update(g) {
    const key = g.kit === 'skyweaver' ? 'B' : 'G'
    if (key !== mapKey) {
      mapKey = key
      $('#atlasBtn kbd').textContent = $('#atlasKey').textContent = key
      $('#atlasBtn').title = 'World map (' + key + ')'
      $('#back').textContent = 'Return   ' + key
    }
    const f = g.field
    if (previous !== f.zone) {
      previous = f.zone
      $('.where b').textContent = regions[f.zone].name
    }
    if (g.time - last > 0.085 || last < 0 || g.time < last) {
      last = g.time
      renderMap(small, bg, g, false)
      $('#atlasBtn em').style.transform =
        'translate(-50%,-50%) rotate(' + f.view + 'rad) translateY(-3.96em) rotate(' + -f.view + 'rad)'
      const list = f.boss && !f.boss.aggro ? [f.boss, ...f.events] : f.events
      while (objectives.childElementCount > list.length) objectives.lastChild.remove()
      list.forEach((ev, i) => {
        if (!objectives.children[i])
          objectives.insertAdjacentHTML(
            'beforeend',
            '<button><span>➤</span><div><b></b><small></small></div></button>',
          )
        const b = objectives.children[i],
          d = Math.round(dist(f.x, f.z, ev)),
          near = d < 18
        b.onclick = () => pin(ev)
        b.querySelector('b').textContent = ev.boss ? 'Vael has awakened' : ev.kind
        b.querySelector('small').textContent =
          (near
            ? ev.kind === 'Sky breach'
              ? 'Hold circle ' + Math.floor(ev.progress) + '/9s'
              : ev.kind === 'Invasion'
                ? 'Wave ' + ev.wave + '/2'
                : (ev.left || 1) + ' left'
            : d + ' m') +
          '  ·  ' +
          Math.max(0, Math.ceil((ev.ends ?? ev.expires) - f.clock)) +
          's'
        b.querySelector('span').style.transform = 'rotate(' + (bearing(f, ev) - Math.PI / 2) + 'rad)'
      })
    }
    if (oldLife !== Math.ceil(f.life)) {
      oldLife = Math.ceil(f.life)
      points.firstChild.nodeValue = fmt(oldLife) + ' '
      hp.style.transform = 'scaleX(' + f.life / vitality + ')'
    }
    f.stream = winds.find((o) => dist(f.x, f.z, o) < 5.5)
    soar.hidden = (!f.stream && !f.flight) || !!g.action || !!f.down || f.engaged > 0 || !!f.flight?.drop
    const label = f.flight
      ? 'Land here'
      : f.stream
        ? 'Ride to ' + regions[regionAt(f.stream.a, f.stream.b)].name
        : ''
    if (soar.dataset.label !== label) {
      soar.dataset.label = label
      soar.innerHTML = '<kbd>X</kbd>' + label
    }
    const awake = $('#awake')
    awake.hidden =
      !!f.boss ||
      !!g.action ||
      !!f.down ||
      !!f.flight ||
      dist(f.x, f.z, altar) > 13 ||
      f.nextBoss - f.clock > 150
    const heading = $('#heading')
    heading.hidden = !f.pin
    if (f.pin) {
      const d = dist(f.x, f.z, f.pin)
      heading.innerHTML =
        '<i style="transform:rotate(' + bearing(f, f.pin) + 'rad)">↑</i> ' + Math.round(d) + ' m'
      if (d < 4 || f.pin.remove || f.pin.dead) f.pin = null
    }
    crown.hidden = !f.boss?.aggro
    if (!crown.hidden) {
      $('#crown i').style.transform = 'scaleX(' + f.boss.hp / f.boss.max + ')'
      $('#crown b').textContent = ['', 'I', 'II', 'III'][f.boss.phase] + '  ·  ' + fmt(f.boss.hp)
    }
    let n = 0
    for (const e of f.enemies) {
      if (!e.hp || e.boss || dist(f.x, f.z, e) > (e.elite ? 27 : 18) || !project(f, e)) continue
      if (!bars[n]) {
        const el = document.createElement('div')
        el.innerHTML = '<b></b><div><i></i></div><small></small>'
        $('#bars').append(el)
        bars.push(el)
      }
      const el = bars[n++],
        focus = e === f.target
      el.hidden = false
      el.className = (focus ? 'focus ' : '') + (e.elite ? 'elite' : '')
      el.style.transform =
        'translate(-50%,-100%) translate(' +
        Math.round((p.x + 1) * innerWidth * 0.5) +
        'px,' +
        Math.round((1 - p.y) * innerHeight * 0.5) +
        'px)'
      const title = (e === f.locked ? '⌖ ' : focus ? '◆ ' : '') + e.name
      if (el.firstChild.textContent !== title) el.firstChild.textContent = title
      el.querySelector('i').style.transform = 'scaleX(' + e.hp / e.max + ')'
      const tip = e.guard
        ? 'Flank to break'
        : e.mode === 'channel'
          ? 'Break · ' + e.breakLeft
          : e.mode === 'mend'
            ? 'Healing'
            : e.mode === 'broken'
              ? 'Vulnerable'
              : e.venom.stacks
                ? 'Venom ×' + e.venom.stacks
                : ''
      if (el.lastChild.textContent !== tip) el.lastChild.textContent = tip
    }
    while (n < bars.length) bars[n++].hidden = true
  }
  return { event, update }
}
