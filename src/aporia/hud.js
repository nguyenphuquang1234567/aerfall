import { clamp } from '../combat.js'

export function makeAlignment() {
  const panel = document.createElement('div')
  panel.className = 'alignment'
  panel.hidden = true
  panel.innerHTML = '<b></b><div><i></i><i></i></div>'
  const hud = document.querySelector('#hud')
  hud.appendChild(panel)
  const charge = document.createElement('div')
  charge.className = 'foresight'
  charge.textContent = '✦  Instant Q · E · F'
  hud.appendChild(charge)
  const caption = panel.querySelector('b')
  const touch = matchMedia('(pointer: coarse)').matches
  const labels = { q: 'Fourfold', e: 'Time ward', f: 'Collapse' }
  const buttons = Object.fromEntries(
    Object.keys(labels).map((id) => [id, document.querySelector('.skill.' + id)]),
  )
  let active
  return (a, m, charged) => {
    hud.classList.toggle('foreseen', charged)
    const visible = !!m?.align && a.t < m.release + (a.aligned ? 0.66 : 0)
    if (active && (!visible || a.id !== active)) {
      buttons[active].classList.remove('retap', 'gold')
      panel.classList.remove('ready', 'aligned')
      active = null
    }
    if (panel.hidden === visible) panel.hidden = !visible
    if (!visible) return
    const [start, end] = m.align
    const ready = a.t >= start && a.t <= end
    active = a.id
    const progress = clamp(
      a.t < start ? a.t / start : a.t <= end ? 1 : 1 - (a.t - end) / (m.release - end),
    )
    panel.style.setProperty('--offset', (a.aligned ? 0 : (1 - progress) * 47) + '%')
    panel.classList.toggle('ready', ready)
    panel.classList.toggle('aligned', !!a.aligned)
    buttons[active].classList.toggle('retap', a.t < m.release)
    buttons[active].classList.toggle('gold', ready)
    const title = a.captured
      ? 'Caught +' + a.captured
      : a.aligned
        ? labels[active]
        : (touch ? 'Tap ' : 'Press ') + a.id.toUpperCase() + (ready ? ' now' : ' on gold')
    if (caption.textContent !== title) caption.textContent = title
  }
}
