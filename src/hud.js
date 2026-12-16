import { venomLife, maxVenom, venomBonus } from './viridia.js'
import { icon } from './icons'
import { V } from './mesh'
import { maxHP, clamp } from './combat'
import './style.css'
// Reuse the locale formatter so the first damage readout has no setup cost.
const damageText = new Intl.NumberFormat('en-US').format
const entries = [
  ['q', 'Slipstream', 'Rush in and cut across the target twice.'],
  ['e', 'Frostbloom', 'Raise a crown of glacial petals.'],
  ['f', 'Sunshower', 'Rain seven blazing plumes on the target.'],
  ['r', 'Heavenfall', 'Unfurl solar wings and dive into a double eruption.'],
]
const bladeEntries = [
  ['q', 'Rift Waltz', 'Close the gap and carve two intersecting crescents.'],
  ['e', 'Astral Court', 'Call down six astral swords and seal the formation.'],
  ['f', 'Lotus Spiral', 'Spin skyward and split open a giant lotus.'],
  ['r', 'Eclipse Requiem', 'Cross the eclipse with two cuts and summon Nightbloom.'],
]
const tideEntries = [
  ['q', 'Twin Tides', 'Send two spirit koi racing along crossing paths.'],
  ['e', 'Breakwater', 'Fold two waves inward, then raise a towering spring.'],
  ['f', 'Dragonspout', 'Channel a pressurized current and release a final surge.'],
  ['r', 'Ocean of Stars', 'Call the celestial koi from the depths and bring the sea crashing down.'],
]
const vesperEntries = [
  ['q', 'Triplet', 'Pluck three strings to send a flight of butterflies.'],
  ['e', 'Bellgarden', 'Sound five crystal bells, then burst them in unison.'],
  ['f', 'Silkstorm', 'Rise into a spiral of wings and slam the storm shut.'],
  ['r', 'Midnight Aria', 'Play the twilight refrain and call down the empress of moths.'],
]
const viridiaEntries = [
  ['q', 'Adderkiss', 'Send two coils of sap. Each hit adds a stack of Venom.'],
  ['e', 'Briarwell', 'Root the target in a pool that doubles Venom damage for 4s.'],
  ['f', 'Molting Veil', 'Vault away and double Venom on impact, up to six stacks.'],
  ['r', 'Reign of the Basilisk', 'Refresh Venom, then consume it for 985 bonus damage per stack.'],
]
const cinderEntries = [
  ['q', 'Lionstep', 'Close the gap with two lunging strikes. Each hit lights an Ember.'],
  ['e', 'Drumfire', 'Land four quick blows and a rising finisher to fill all three Embers.'],
  ['f', 'Kilnfall', 'Slam down, then trigger a second blast. Spend up to 3 Embers for +27% damage each.'],
  ['r', 'Twin Suns', 'Summon two guardian lions, then dive through their flames.'],
]
const yozoraEntries = [
  ['q', 'Foxfire Weave', 'Weave three homing flames into a single target.'],
  ['e', 'Thunder Shrine', 'Leap back, drop a shrine gate and call down lightning.'],
  ['f', 'Spirit Recall', 'The returning fox cuts 2s from Q and E on hit.'],
  ['r', 'Night of Nine Tails', 'Summon the nine-tailed guardian for three strikes and a diving finish.'],
]
const titles = {
  yozora: 'Yozora',
  cindermaw: 'Cindermaw',
  viridia: 'Viridia',
  vesper: 'Vesper',
  skyweaver: 'Skyweaver',
  nightbloom: 'Nightbloom',
  tideglass: 'Tideglass',
}
const point = new V()
const $ = (s) => document.querySelector(s)
function ability(key, title, label) {
  return `<button class="skill ${key}" data-move="${key}" aria-label="${title}" title="${title}"><span>${icon(key)}</span><i></i><strong></strong>${key === 'f' ? '<small class="embers" aria-hidden="true"><b></b><b></b><b></b></small>' : ''}<kbd>${label}</kbd></button>`
}
export function makeHUD() {
  $('#hud').innerHTML = `
 <div class="vignette"></div>
 <section class="place"><div>${icon('place')}</div><aside>Cloudspire Terrace<small>Training Grounds</small></aside></section>
 <nav><button id="swap" title="Switch style (V)"><span></span><b></b><kbd>V</kbd></button><button id="audio" aria-label="Mute" title="Audio (M)">${icon('sound')}</button><button id="help" aria-label="Controls" title="Controls (H)">${icon('help')}</button><button id="pause" aria-label="Pause" title="Pause (Esc)">${icon('pause')}</button></nav>
 <div class="target"><aside class="venom" hidden><b>Venom</b><div></div><small></small><i></i></aside><div><span>Lv. 80</span> Training Dummy</div><div class="hp" role="meter" aria-label="Dummy HP" aria-valuemin="0" aria-valuemax="${maxHP}"><i></i><b></b></div><em></em></div>
 <div class="numbers"></div><div class="combo"><b></b> Hits<small></small></div>
 <section class="player"><div class="portrait"><div></div></div>
 <article><div class="name">Liora <span>Lv. 80</span></div>
 <div class="health"><i></i></div><div class="charge"></div><div class="points">18,640 <span>/ 18,640</span></div></article></section>
 <div class="abilities">${entries.map(([k, n]) => ability(k, n, k.toUpperCase())).join('')}</div>
 <div class="hints"><kbd>WASD</kbd> Move · Mouse to look <kbd class="mouse"></kbd> Attack <kbd>Space</kbd> Dash <kbd>Alt</kbd> Cursor</div>
 <div class="mobile">${ability('dash', 'Dash', '')}${ability('attack', 'Attack', '')}<div class="stick"><b></b></div></div>
 <div class="bar top"></div><div class="bar bottom"></div>
 <div class="detonation"><small></small><strong></strong></div>
 <div class="callout"><small>LIORA</small>Heavenfall</div>
 <div class="menu" hidden><div class="panel">
  <div class="rule">${icon('star')}</div><h1>Training Grounds</h1>
  <div class="stats">Total damage <strong></strong></div>
  ${entries.map(([k, n, desc]) => `<div class="row">${icon(k)}<kbd>${k.toUpperCase()}</kbd><div><b>${n}</b><p>${desc}</p></div></div>`).join('')}
  <div class="reference">WASD · Move &nbsp; / &nbsp; Mouse · Look &nbsp; / &nbsp; Hold left click · Combo &nbsp; / &nbsp; Space · Dash<br>Hold Alt · Cursor &nbsp; / &nbsp; Scroll · Zoom &nbsp; / &nbsp; Tab · Lock on &nbsp; / &nbsp; V · Switch style</div>
  <label><input id="motion" type="checkbox"> Reduce camera motion</label>
  <div class="choices"><button id="reset">Reset training</button><button id="resume">Resume</button></div>
 </div></div>`
  const ui = Object.fromEntries(
    ['target', 'numbers', 'combo', 'menu', 'callout', 'detonation', 'hints', 'charge'].map((n) => [
      n,
      $('.' + n),
    ]),
  )
  const skills = Array.from(document.querySelectorAll('.skill')).map((el) => [
    el.dataset.move,
    el,
    el.querySelector('strong'),
  ])
  const embers = $('.embers')
  let kit
  function style(g) {
    if (kit === g.kit) return
    kit = g.kit
    $('#hud').classList.toggle('yozora', g.yozora)
    $('#hud').classList.toggle('cinder', g.cinder)
    $('#hud').classList.toggle('blade', g.sword)
    $('#hud').classList.toggle('tide', g.tide)
    $('#hud').classList.toggle('viridia', g.viridia)
    $('#hud').classList.toggle('vesper', g.vesper)
    const title = titles[kit]
    $('#swap span').innerHTML = icon(
      g.yozora
        ? 'fox'
        : g.cinder
          ? 'lion'
          : g.viridia
            ? 'orchid'
            : g.vesper
              ? 'lyre'
              : g.tide
                ? 'compass'
                : g.sword
                  ? 'blade'
                  : 'r',
    )
    $('#swap b').textContent = title
    const next = 'Switch to ' + titles[g.nextKit]
    $('#swap').setAttribute('aria-label', next)
    $('#swap').title = next + ' (V)'
    $('.menu h1').textContent = title
    const list = g.yozora
      ? yozoraEntries
      : g.cinder
        ? cinderEntries
        : g.viridia
          ? viridiaEntries
          : g.vesper
            ? vesperEntries
            : g.tide
              ? tideEntries
              : g.sword
                ? bladeEntries
                : entries
    $('.callout').innerHTML = '<small>LIORA</small>' + list[3][1]
    const rows = document.querySelectorAll('.row')
    list.forEach(([k, n, description], i) => {
      const art = icon(
          (g.yozora
            ? 'y'
            : g.cinder
              ? 'c'
              : g.viridia
                ? 'p'
                : g.vesper
                  ? 'v'
                  : g.tide
                    ? 't'
                    : g.sword
                      ? 's'
                      : '') + k,
        ),
        el = $('.skill.' + k)
      el.title = n
      el.setAttribute('aria-label', n)
      el.querySelector('span').innerHTML = art
      rows[i].innerHTML =
        art + '<kbd>' + k.toUpperCase() + '</kbd><div><b>' + n + '</b><p>' + description + '</p></div>'
    })
    $('.mobile .attack span').innerHTML = icon(
      g.yozora
        ? 'fox'
        : g.cinder
          ? 'lion'
          : g.viridia
            ? 'orchid'
            : g.vesper
              ? 'lyre'
              : g.tide
                ? 'compass'
                : g.sword
                  ? 'blade'
                  : 'attack',
    )
  }
  let showUntil = 0,
    damage = 0,
    seen = 0,
    previousHP = -1
  const hp = $('.hp b'),
    delayed = $('.hp i'),
    hint = $('.target em'),
    hits = $('.combo b'),
    total = $('.combo small')
  const venom = $('.venom'),
    pipBox = venom.querySelector('div'),
    gauge = venom.querySelector('i'),
    venomCount = venom.querySelector('small')
  pipBox.innerHTML = '<i></i>'.repeat(maxVenom)
  function float(text, color, big = false, tick = false) {
    let el = document.createElement('span')
    const j = seen++ % 4
    el.style.cssText =
      'color:' +
      color +
      ';left:' +
      Math.round((point.x * 0.5 + 0.5) * innerWidth + (j % 2 === 1 ? -1 : 1) * (33 + j * 16)) +
      'px;top:' +
      Math.round((-point.y * 0.5 + 0.5) * innerHeight + 83 + (j % 3) * 24) +
      'px'
    if (big) el.className = 'crit'
    if (tick) el.className = 'tick'
    el.textContent = text
    ui.numbers.appendChild(el)
    el.addEventListener('animationend', () => el.remove())
  }
  return {
    mute(m) {
      $('#audio').innerHTML = icon(m ? 'mute' : 'sound')
      $('#audio').setAttribute('aria-label', m ? 'Unmute' : 'Mute')
    },
    hideHints() {
      ui.hints.classList.add('gone')
    },
    menu(open, g) {
      ui.menu.hidden = !open
      $('.stats strong').textContent = damageText(g.total)
      $('#hud').classList.toggle('paused', open)
    },
    reset() {
      ui.numbers.replaceChildren()
      showUntil = 0
      damage = 0
      seen = 0
    },
    poison({ power, enhanced }, g) {
      if (g.hits === 1) damage = 0
      damage += power
      if (g.action?.id !== 'r') float(damageText(power), enhanced ? '#faff96' : '#b7ff78', false, true)
      hits.textContent = g.hits
      total.textContent = damageText(damage) + ' DMG'
    },
    hit({ a, power, big, i, spent }, g) {
      if (spent) {
        ui.detonation.querySelector('small').textContent = 'VENOM  × ' + spent
        ui.detonation.querySelector('strong').textContent = '+' + damageText(spent * venomBonus) + ' DMG'
      }
      if (g.hits === 1) damage = 0
      damage += power
      if (!big && a.id !== 'r')
        float(
          damageText(power),
          a.yozora
            ? '#8ffbef'
            : a.cinder
              ? '#ffcc70'
              : a.viridia
                ? '#ceff9a'
                : a.vesper
                  ? '#ffcef9'
                  : a.tide
                    ? '#93fff4'
                    : a.sword
                      ? '#f1c6ff'
                      : a.id === 'e'
                        ? '#95ebff'
                        : a.id === 'f'
                          ? '#ffca68'
                          : '#fff2b4',
          a.id === 'c' || i === 6,
        )
      hits.textContent = g.hits
      total.textContent = damageText(damage) + ' DMG'
      if (g.hits > 1 && a.id !== 'r') {
        ui.combo.animate([{ scale: 1.25 }, { scale: 1 }], { duration: 245 })
      }
    },
    miss(g) {
      showUntil = g.time + 1
    },
    update(g, camera, locked) {
      style(g)
      if (g.cinder && embers.dataset.count !== String(g.embers)) {
        embers.dataset.count = g.embers
        $('.skill.f').setAttribute('aria-label', 'Kilnfall, ' + g.embers + ' of 3 Embers')
      }
      const moves = g.moves
      $('#swap').classList.toggle('queued', g.pendingSwap)
      const a = g.action,
        t = a?.id === 'r' ? a.t : 0
      $('#hud').classList.toggle(
        'cinematic',
        t > 0.02 &&
          t <
            (g.yozora
              ? 4.58
              : g.cinder
                ? 4.08
                : g.viridia
                  ? 4.62
                  : g.vesper
                    ? 4.48
                    : g.tide
                      ? 4.24
                      : g.sword
                        ? 3.9
                        : 3.36),
      )
      ui.detonation.classList.toggle('visible', !!a?.spent && t > 3.53 && t < 4.485)
      ui.callout.classList.toggle('visible', t > 0.22 && t < 1.73)
      point.set(0, 2.27, 0).project(camera)
      const on =
        point.z < 1 && point.z > 0 && Math.abs(point.x) < 0.9 && point.y > -0.85 && point.y < 0.935
      ui.target.style.visibility = on ? 'visible' : 'hidden'
      ui.target.style.transform =
        'translate(-50%,-100%) translate(' +
        Math.round((point.x * 0.5 + 0.5) * innerWidth) +
        'px,' +
        Math.round((-point.y * 0.5 + 0.5) * innerHeight) +
        'px)'
      const status = g.venom
      if (venom.hidden !== !status.stacks) venom.hidden = !status.stacks
      if (status.stacks) {
        if (venom.dataset.count !== String(status.stacks)) {
          venom.dataset.count = String(status.stacks)
          venomCount.textContent = status.stacks + '/' + maxVenom
          Array.from(pipBox.children).forEach((o, i) => o.classList.toggle('active', i < status.stacks))
        }
        const enhanced = status.wellUntil > g.time
        if (venom.classList.contains('enhanced') !== enhanced) {
          venom.classList.toggle('enhanced', enhanced)
          venom.querySelector('b').textContent = enhanced ? 'Venom ×2' : 'Venom'
        }
        gauge.style.transform = 'scaleX(' + clamp((status.until - g.time) / venomLife) + ')'
      }
      if (previousHP !== g.hp) {
        previousHP = g.hp
        delayed.style.transform = hp.style.transform = 'scaleX(' + g.hp / maxHP + ')'
        hp.parentElement.setAttribute('aria-valuenow', String(g.hp))
      }
      hint.textContent = g.restore
        ? 'Recovering'
        : showUntil > g.time
          ? 'Out of range'
          : locked
            ? '◆ Locked'
            : ''
      ui.combo.classList.toggle('visible', g.hits > 1)
      ui.charge.style.transform = 'scaleX(' + clamp(1 - g.cd.r / moves.r.cool) + ')'
      for (let [key, el, time] of skills) {
        let cd = g.cd[key] || 0
        el.classList.toggle('cool', cd > 0.01)
        el.classList.toggle('used', a?.id === key)
        time.textContent =
          cd > 0.01 ? (cd < 1 ? (Math.ceil(cd * 10) / 10).toFixed(1) : Math.ceil(cd)) : ''
        if (cd) el.style.setProperty('--remain', (360 * cd) / moves[key].cool + 'deg')
      }
    },
  }
}
