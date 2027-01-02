import { thunder } from './skyweaver/thunder.js'
import { entries as glassEntries } from './zephyr/moves.js'
import './zephyr/hud.css'
import { undertowEntries } from './undertow/moves.js'
import './undertow/hud.css'
import { spearEntries } from './skymeasure/moves.js'
import './skymeasure/hud.css'
import { lunarEntries, rushTime, rushLimit } from './lunarch/moves.js'
import './lunarch/hud.css'
import { fulmenEntries, canCatch } from './fulmen/moves.js'
import './fulmen/hud.css'
import {
  bowEntries,
  atCrest,
  catchOpen,
  catchClose,
  hasReturn,
  pinDistance,
  pinLife,
  strung,
} from './vela/moves.js'
import './vela/hud.css'
import { activeFold, twinEntries } from './kasane/moves.js'
import './kasane/hud.css'
import { makeAlignment } from './aporia/hud.js'
import { staffEntries } from './aporia/moves.js'
import './aporia/hud.css'
import { venomLife, maxVenom, venomBonus } from './viridia.js'
import { icon } from './icons'
import { V } from './mesh'
import { maxHP, clamp, kits } from './combat'
import './style.css'
// Reuse the locale formatter so the first damage readout has no setup cost.
const damageText = new Intl.NumberFormat('en-US').format
const entries = [
  ['q', 'Slipstream', 'Rush in and cut across the target twice.'],
  ['e', 'Frostbloom', 'Raise a crown of glacial petals.'],
  ['f', 'Sunshower', 'Rain seven blazing plumes on the target.'],
  ['g', thunder.name, 'Call down four lightning strikes. Dashing cancels the remaining bolts.'],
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
const styles = {
  zephyr: ['Thiên Kính', 'aster', 'zk', glassEntries],
  undertow: ['Hải Táng', 'hook', 'ut', undertowEntries],
  skymeasure: ['Thiên Xích', 'spear', 'tx', spearEntries],
  fulmen: ['Fulmen', 'hammer', 'fu', fulmenEntries],
  vela: ['Vela', 'bow', 'vl', bowEntries],
  lunarch: ['Xích Nguyệt', 'lunar', 'ln', lunarEntries],
  kasane: ['Kasane', 'twin', 'ks', twinEntries],
  aporia: ['Aporia', 'staff', 'ap', staffEntries],
  yozora: ['Yozora', 'fox', 'y', yozoraEntries],
  cindermaw: ['Cindermaw', 'lion', 'c', cinderEntries],
  viridia: ['Viridia', 'orchid', 'p', viridiaEntries],
  vesper: ['Vesper', 'lyre', 'v', vesperEntries],
  skyweaver: ['Skyweaver', null, '', entries],
  nightbloom: ['Nightbloom', 'blade', 's', bladeEntries],
  tideglass: ['Tideglass', 'compass', 't', tideEntries],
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
 <nav><button id="swap" aria-haspopup="true" aria-expanded="false" title="Choose weapon (V to cycle)"><span></span><b></b><kbd>V</kbd></button><div id="armory" role="menu" aria-label="Choose weapon" hidden>${kits
   .map((id) => {
     const [name, emblem] = styles[id]
     return `<button role="menuitemradio" data-kit="${id}" aria-checked="false"><span>${icon(emblem ?? 'r')}</span><b>${name}</b></button>`
   })
   .join(
     '',
   )}</div><button id="audio" aria-label="Mute" title="Audio (M)">${icon('sound')}</button><button id="help" aria-label="Controls" title="Controls (H)">${icon('help')}</button><button id="pause" aria-label="Pause" title="Pause (Esc)">${icon('pause')}</button></nav>
 <div class="target"><aside class="venom" hidden><b>Venom</b><div></div><small></small><i></i></aside><div><span>Lv. 80</span> Training Dummy</div><div class="hp" role="meter" aria-label="Dummy HP" aria-valuemin="0" aria-valuemax="${maxHP}"><i></i><b></b></div><em></em></div>
 <div class="numbers"></div><div class="combo"><b></b> Hits<small></small></div>
 <section class="player"><div class="portrait"><div></div></div>
 <article><div class="name">Liora <span>Lv. 80</span></div>
 <div class="health"><i></i></div><div class="charge"></div><div class="points">18,640 <span>/ 18,640</span></div></article></section>
 <aside class="lunar-height"><button data-altitude="KeyX" aria-label="Climb">▲</button><button data-altitude="KeyZ" aria-label="Descend">▼</button></aside>
 <div class="abilities"><div class="lunar-meter"><span>MOMENTUM</span> <i><b></b></i><strong></strong><em></em></div>${entries.map(([k, n]) => ability(k, n, k.toUpperCase())).join('')}</div>
 <div class="hints"><kbd>WASD</kbd> Move · Mouse to look <kbd class="mouse"></kbd> Attack <kbd>Space</kbd> Dash <kbd>Alt</kbd> Cursor</div>
 <div class="mobile">${ability('dash', 'Dash', '')}${ability('attack', 'Attack', '')}<div class="stick"><b></b></div></div>
 <div class="bar top"></div><div class="bar bottom"></div>
 <div class="detonation"><small></small><strong></strong></div>
 <aside class="catch-tide" hidden></aside>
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
  const meter = $('.lunar-meter')
  const [meterTitle,meterFill,meterCount,meterHint] = ['span','b','strong','em'].map(part=>meter.querySelector(part))
  const tap = matchMedia('(pointer: coarse)').matches
  const tide = $('.catch-tide')
  const catchLabel = matchMedia('(pointer: coarse)').matches ? 'Tap  ·  Catch' : 'J  ·  Catch'
  const embers = $('.embers')
  const fold = document.createElement('aside')
  fold.className = 'return-cut'
  fold.hidden = true
  fold.innerHTML = '<b></b><i></i>'
  $('.abilities .f').append(fold)
  const label = fold.firstChild,
    life = fold.lastChild
  const alignment = makeAlignment()
  let kit
  function style(g) {
    if (kit === g.kit) return
    kit = g.kit
    $('#hud').classList.toggle('skyweaver', kit === 'skyweaver')
    $('#hud').classList.toggle('zephyr', g.glass)
    $('#hud').classList.toggle('undertow', g.corsair)
    $('#hud').classList.toggle('skymeasure', g.spear)
    $('#hud').classList.toggle('fulmen', g.hammer)
    $('#hud').classList.toggle('vela', g.bow)
    $('#hud').classList.toggle('kasane', g.twin)
    $('#hud').classList.toggle('lunarch', g.lunar)
    $('#hud').classList.toggle('aporia', g.staff)
    $('#hud').classList.toggle('yozora', g.yozora)
    $('#hud').classList.toggle('cinder', g.cinder)
    $('#hud').classList.toggle('blade', g.sword)
    $('#hud').classList.toggle('tide', g.tide)
    $('#hud').classList.toggle('viridia', g.viridia)
    $('#hud').classList.toggle('vesper', g.vesper)
    const [title, emblem, prefix, list] = styles[kit]
    $('#swap span').innerHTML = icon(emblem ?? 'r')
    $('#swap b').textContent = title
    $('#swap').setAttribute('aria-label', 'Choose weapon (' + title + ')')
    $('#swap').title = 'Choose weapon (V to cycle)'
    document
      .querySelectorAll('#armory button')
      .forEach((b) => b.setAttribute('aria-checked', String(b.dataset.kit === kit)))
    $('.menu h1').textContent = title
    $('.callout').innerHTML = '<small>LIORA</small>' + list.find(([key]) => key === 'r')[1]
    const rows = document.querySelectorAll('.panel .row')
    $('.skill.g').hidden = kit !== 'skyweaver'
    rows.forEach((row, i) => (row.hidden = i >= list.length))
    list.forEach(([k, n, description], i) => {
      const art = icon(prefix + k),
        el = $('.skill.' + k)
      el.title = n
      el.setAttribute('aria-label', n)
      el.querySelector('span').innerHTML = art
      rows[i].innerHTML =
        art + '<kbd>' + k.toUpperCase() + '</kbd><div><b>' + n + '</b><p>' + description + '</p></div>'
    })
    $('.mobile .attack span').innerHTML = icon(emblem ?? 'attack')
  }
  let showUntil = 0,
    missHint = 'Out of range',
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
      if (big && a.id === 'moonfall') float(damageText(power), '#fff2ae', true)
      if (!big && a.id !== 'r')
        float(
          damageText(power),
          a.bow
            ? a.strike || a.crest
              ? '#ffdd85'
              : '#99efff'
            : a.twin
              ? a.closed === i
                ? '#ffdf78'
                : g.moves[a.id].hands[i] === 1
                  ? '#fff5dc'
                  : '#ff9073'
              : a.staff
                ? a.aligned
                  ? '#ffe085'
                  : '#9ce8ff'
                : a.yozora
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
                            : a.id === 'g'
                              ? '#bae4ff'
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
      missHint =
        g.hammer && g.action?.blocked
          ? 'Blocked'
          : g.bow && g.action?.id === 'f'
            ? 'Off line'
            : 'Out of range'
      showUntil = g.time + 1
    },
    update(g, camera, locked) {
      style(g)
      const mark = g.twin && activeFold(g)
      const bell = g.action
      const flashing = g.hammer && bell?.id !== 'r' && canCatch(bell)
      const ringing = g.chimes > 0 && g.time - g.rangAt < 0.61
      const counter = g.spear && bell?.id === 'f' && bell.t >= 17 / 60 &&
        (bell.t <= 55 / 60 || (bell.parried && bell.t < 1.5))
      const bind = g.glass && bell?.id === 'f' && bell.t >= .1 && (bell.t <= .4 || (bell.parried && bell.t < bell.move.hit.at(-1)))
      fold.hidden =
        !bind && !counter &&
        !mark &&
        !(g.bow && g.pin) &&
        !(g.hammer && bell?.id !== 'r' && (g.chimes || g.post || flashing || bell?.caught))
      $('.skill.q').classList.toggle('returning', g.hammer && !!g.post)
      if (bind) {
        label.textContent = bell.parried ? 'Q ready  ·  ×2' : 'Parry'
        fold.classList.toggle('open', !!bell.parried)
        life.style.transform = 'scaleX(' + (bell.parried ? 1 : clamp((24 - bell.t * 60) / 18)) + ')'
      } else if (counter) {
        const text = bell.parried ? 'Q ready  ·  +50%' : 'Parry'
        if (label.textContent !== text) label.textContent = text
        fold.classList.toggle('open', !!bell.parried)
        life.style.transform = 'scaleX(' + (bell.parried ? 1 : clamp((55 - bell.t * 60) / 38)) + ')'
      } else if (g.hammer && !fold.hidden) {
        const text = flashing
          ? catchLabel
          : ringing && bell?.stolen
            ? 'Absorbed  ·  ' + g.chimes
            : bell?.caught && !bell.rung
              ? 'Caught'
              : g.post
                ? 'Q  ·  Recall'
                : 'Chime  × ' + g.chimes
        if (label.textContent !== text) label.textContent = text
        fold.classList.toggle('open', !!(flashing || ringing || bell?.caught))
        life.style.transform =
          'scaleX(' +
          (flashing
            ? clamp(
                ((bell.move.close ?? bell.move.catch) - bell.t) /
                  ((bell.move.close ?? bell.move.catch) - bell.move.window),
              )
            : g.chimes / 3) +
          ')'
      } else if (g.bow && g.pin) {
        const crest = atCrest(g.action) && g.action.confirmed && !g.cd.f
        const ready = strung(g)
        const text =
          crest || g.pin.caught
            ? 'F  ·  Hook'
            : hasReturn(g)
              ? 'F  ·  Return'
              : (ready ? 'Taut  ' : 'Line  ') + pinDistance(g).toFixed(1) + ' m'
        if (label.textContent !== text) label.textContent = text
        fold.classList.toggle('open', ready || crest || !!g.pin.caught || hasReturn(g))
        life.style.transform =
          'scaleX(' +
          clamp(hasReturn(g) ? (g.pin.returnUntil - g.time) / 1.45 : (g.pin.until - g.time) / pinLife) +
          ')'
      } else if (mark) {
        const returned = g.time - mark.closedAt < 0.62
        const d = mark.angle - Math.atan2(g.x, g.z)
        const turn = Math.atan2(Math.sin(d), Math.cos(d))
        const text = returned
          ? 'Fold  +640'
          : mark.open
            ? Math.abs(turn) < 0.419
              ? 'Cut now'
              : turn > 0
                ? 'Return  ›'
                : '‹  Return'
            : 'Flank  ' + Math.min(60, Math.floor((Math.abs(turn) * 180) / Math.PI)) + '°'
        if (label.textContent !== text) label.textContent = text
        fold.classList.toggle('open', mark.open || returned)
        life.style.transform = 'scaleX(' + clamp((mark.until - g.time) / (mark.open ? 1.85 : 2)) + ')'
      }
      if (g.cinder && embers.dataset.count !== String(g.embers)) {
        embers.dataset.count = g.embers
        $('.skill.f').setAttribute('aria-label', 'Kilnfall, ' + g.embers + ' of 3 Embers')
      }
      const moves = g.moves
      alignment(g.action, moves[g.action?.id], g.staff && g.foresight && !g.pendingSwap)
      $('#swap').classList.toggle('queued', g.pendingSwap)
      const a = g.action,
        t = a?.id === 'r' ? a.t : 0
      $('#hud').classList.toggle(
        'cinematic',
        t > 0.02 &&
          t <
            (g.glass ? 4.6 : g.corsair ? 3.81 : g.spear ? 4.91 : g.hammer
                ? 4.82
                : g.bow
                  ? 4.49
                  : g.twin
                    ? 3.78
                    : g.staff
                      ? 5.11
                      : g.yozora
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
      tide.hidden = g.hammer
        ? t < 1.79 || t > 2.49
        : !g.bow || t < catchOpen || t > catchClose || !!(a.tried && !a.caught)
      if (!tide.hidden) {
        const prompt = g.hammer
          ? a.caught
            ? 'Resonance'
            : catchLabel.replace('Catch', 'Ring')
          : a.caught
            ? 'Hook set'
            : catchLabel
        if (tide.textContent !== prompt) tide.textContent = prompt
        tide.classList.toggle('caught', !!a.caught)
        tide.style.setProperty(
          '--left',
          g.hammer ? (2.49 - t) / 0.7 : (catchClose - t) / (catchClose - catchOpen),
        )
      }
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
          ? missHint
          : locked
            ? '◆ Locked'
            : ''
      ui.combo.classList.toggle('visible', g.hits > 1)
      const l = g.moon
      ui.charge.style.transform =
        'scaleX(' + (g.lunar ? l.energy / 100 : clamp(1 - g.cd.r / moves.r.cool)) + ')'
      if (g.lunar) {
        const r = l.rush
        const broken = r && g.time - r.torn < .43
        const pass = r && g.time < r.step && !g.cd.dash && !l.flight
        meter.classList.toggle('hunting',!!r)
        meter.classList.toggle('full',r?.cuts === rushLimit)
        meter.classList.toggle('crumbling',!!r && r.cuts > 0 && (r.until-g.time < 1.5 || r.decay-g.time < .32))
        meterTitle.textContent = !r ? 'MOMENTUM' : broken ? 'BROKEN' : r.cuts ? (tap ? 'MOONFALL' : 'R · MOONFALL') : (tap ? 'ATTACK' : 'J · RUSH')
        meterFill.style.transform = 'scaleX(' + (r ? r.cuts/rushLimit : l.momentum / 100) + ')'
        meterCount.textContent = r ? r.cuts+'/'+rushLimit : Math.floor(l.momentum)
        if(r){
          const hint = g.time<r.counter && !l.flight ? (tap ? 'Riposte' : 'J ↶') : pass ? (tap ? 'Dash' : 'Space') : ''
          meterHint.textContent = (hint ? hint+' › ' : '')+ Math.max(0,r.until-g.time).toFixed(1)+'s'
          ui.charge.style.transform='scaleX('+clamp((r.until-g.time)/rushTime)+')'
        } else meterHint.textContent = l.flight ? 'F ↓ ' + l.flight.toFixed(1) : l.disc && !l.disc.back ? 'Q ↗ ' + Math.max(0,4-g.time+l.disc.at).toFixed(1) : 'R '+l.energy+'%'
      }
      for (let [key, el, time] of skills) {
        if (el.hidden) continue
        const recast =
          (g.glass && key === 'e' && a?.id === 'e' && !a.called && a.t >= 58/60 && a.t < 80/60) ||
          g.lunar && ((key==='r' && !!l.rush) || (key==='dash' && l.rush?.step > g.time && !g.cd.dash && !l.flight) || (key === 'q' && l.disc && !l.disc.back) || (key === 'f' && l.flight > 0))
        el.classList.toggle('recast', !!recast)
        el.classList.toggle('empty', g.lunar && key === 'r' && (l.rush ? !l.rush.cuts : l.energy < 100))
        let cd = recast ? 0 : g.cd[key] || 0
        el.classList.toggle('cool', cd > 0.01)
        el.classList.toggle('used', a?.id === key)
        time.textContent =
          cd > 0.01 ? (cd < 1 ? (Math.ceil(cd * 10) / 10).toFixed(1) : Math.ceil(cd)) : ''
        if (cd) el.style.setProperty('--remain', (360 * cd) / moves[key].cool + 'deg')
      }
    },
  }
}
