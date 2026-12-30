import { curtain as iceCurtain } from '../ice/ending'
import { hardIce } from '../ice/polar'
import { curtain } from '../athy/lastPage'
import { moves as courtMoves } from '../athy/duel'
import { kits } from '../combat'
import { icon } from '../icons'
import { hardSpells } from '../veil/duel'
import { inkBeat } from '../sayo/alibi'
import { sealPower } from '../clockrose/garden'
import { hardMoves, repertoire, threat } from './hard/score'
import { vitality } from './duel'
import './rift.css'
const $ = (s) => document.querySelector(s)
function travel(state, mode) {
  const url = new URL(location.href)
  url.searchParams.delete('opening')
  if (mode === 'expeditions') url.searchParams.delete('difficulty')
  url.searchParams.set('mode', mode)
  url.searchParams.set('style', state.g.kit)
  location.assign(url.href)
}
export function riftEntry(state) {
  const go = document.createElement('button')
  go.className = 'mode-switch rift-portal'
  go.textContent = 'Boss Rift   ›'
  go.onclick = () => travel(state, 'rift')
  const port = go.cloneNode()
  port.textContent = 'Veyra · Sandbox  ›'
  port.onclick = () => travel(state, 'sandbox')
  $('.panel').append(go, port)
  const entrance = go.cloneNode(true)
  entrance.className = 'rift-entry'
  entrance.setAttribute('aria-label', 'Boss Rift')
  entrance.innerHTML = '<span>♢</span> Boss Rift'
  entrance.onclick = go.onclick
  $('nav').prepend(entrance)
}
const fan = `<svg viewBox="0 0 102 58" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M1 33 Q10 4 51 1 Q92 4 101 33 L51 53 Z M7 32 Q51 -18 95 32 L51 51Z"/>${Array.from({ length: 11 }, (_, i) => `<path transform="rotate(${12 * i - 60} 51 53)" d="M51 53L47 20L51 9L55 20Z" />`).join('')}<path d="M40 53L51 47L62 53L51 57Z" fill="currentColor"/></svg>`
const fmt = new Intl.NumberFormat('en-US').format
const weaponNames = {
  zephyr: ['Thiên Kính', 'aster'],
  undertow: ['Hải Táng', 'hook'],
  skymeasure: ['Thiên Xích', 'spear'],
  skyweaver: ['Skyweaver', 'r'],
  nightbloom: ['Nightbloom', 'blade'],
  tideglass: ['Tideglass', 'compass'],
  vesper: ['Vesper', 'lyre'],
  cindermaw: ['Cindermaw', 'lion'],
  fulmen: ['Fulmen', 'hammer'],
  vela: ['Vela', 'bow'],
  lunarch: ['Xích Nguyệt','lunar'],
  kasane: ['Kasane', 'twin'],
  aporia: ['Aporia', 'staff'],
  viridia: ['Viridia', 'orchid'],
}
export function riftUI(state, input, cam) {
  const hud = $('#hud')
  const garden = !!state.g.field.clockrose
  const night = !!state.g.field.sayo
  const folio = !!state.g.field.folio
  const veil = !!state.g.field.veil
  const ferry = !!state.g.field.kurome
  const athy = !!state.g.field.athy
  const ice = !!state.g.field.ice
  const title = ice ? 'Ice Queen' : athy ? 'Athanasia' : ferry
    ? 'Kurome'
    : veil
      ? 'Veyra'
      : folio
        ? 'Nemi'
        : night
          ? 'Sayo'
          : garden
            ? 'Mirelle'
            : 'Ilyra'
  const alternate = night ? 'Ilyra' : garden ? 'Ilyra' : 'Mirelle'
  const emblem = ice ? `<svg viewBox="0 0 120 72" fill="none" stroke="currentColor" stroke-width="1.8"><defs><path id="ice-ray" d="M60 36L54 20L60 2L66 20Z M48 14L60 23L72 14"/></defs>${Array.from({length:6},(_,i)=>'<use href="#ice-ray" transform="rotate('+60*i+' 60 36)"/>').join('')}<path d="M2 36L19 33L24 36L19 39Z M118 36L101 33L96 36L101 39Z" fill="currentColor"/></svg>` : athy ? `<svg viewBox="0 0 106 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 15L33 34 53 3 73 34 94 15 85 48 Q53 41 21 48Z M22 54 Q53 47 84 54 M53 20 L60 32 53 42 46 32Z"/><path fill="currentColor" d="M6 10l5 -8 5 8 -5 7Z M90 10l5 -8 5 8 -5 7Z M48 55l5 -6 5 6 -5 7Z"/></svg>` : ferry
    ? `<svg viewBox="0 0 100 65" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 54 Q46 40 95 4 Q71 37 4 54 M10 5 L91 55 M18 24L30 4 M68 43L80 60 M50 8L59 21 50 34 41 21Z"/></svg>`
    : veil
      ? `<svg viewBox="0 0 100 65" stroke="currentColor" fill="none" stroke-width="2"><path d="M2 32Q50 -6 98 32Q50 70 2 32ZM50 2L73 32 50 63 27 32Z"/><path d="M50 13Q34 32 50 51Q66 32 50 13Z" fill="currentColor"/></svg>`
      : folio
        ? `<svg viewBox="0 0 100 66" fill="none" stroke="currentColor" stroke-width="2"><path d="M50 58Q33 43 8 48V16Q33 11 50 32Q67 11 92 16V48Q67 43 50 58V32M3 23V54Q28 48 50 62Q72 48 97 54V23"/><path fill="currentColor" d="M50 2L53 11L61 14L53 17L50 26L47 17L39 14L47 11Z"/></svg>`
        : night
          ? `<svg viewBox="0 0 110 65" fill="currentColor"><path d="M75 4A32 32 0 1 0 84 47A28 28 0 0 1 75 4Z"/><path d="M43 37Q61 11 93 12L76 22 83 22 56 33 66 33 42 42 22 57Z"/></svg>`
          : garden
            ? `<svg viewBox="0 0 110 68" fill="none" stroke="currentColor" stroke-width="2"><path d="M55 42 Q36 2 3 4 Q6 36 37 40 Q14 47 26 62 Q46 64 55 42 Q69 66 84 62 Q96 44 73 40 Q102 37 107 4 Q77 2 55 42Z M55 42L16 15M55 42L94 15M54 35L43 9M56 35L67 9"/><path fill="currentColor" d="M55 22L62 37L55 54L48 37Z"/></svg>`
            : fan
  hud.classList.toggle('clockrose', garden)
  hud.classList.toggle('folio', folio)
  hud.classList.toggle('sayo', night)
  hud.classList.add('theatre')
  hud.classList.toggle('athy', athy)
  hud.classList.toggle('ice', ice)
  hud.classList.toggle('ferry', ferry)
  hud.classList.toggle('veil', veil)
  $('#reset').textContent = 'Leave duel'
  $('.reference').insertAdjacentHTML(
    'beforeend',
    ice ? '<br>Follow the silver aisle. Step between the sword cracks and dodge the dragon.<br>Hard · Exit red, return to the blue diamond. Dashing outside it won’t save you.<br>Remember both breath marks. Return to I, then II. Escape between the petals.' : athy ? '<br>Evade crimson. Lure falling towers. Hide in their blue shadows.<br>In Hard, dodge the feathers, then retrace them in blue.<br>Stand on a gold clasp until the blade locks, then dash out.<br>Sever two chains. Tap attack once at the flash.' : ferry
      ? '<br>Requiem · Step across red. Parry on contact.<br>Centipede · Cross red spines. Watch the fork.<br>Room for One · Take three ivory aisles, then get out.<br>Read the strings and follow the ivory dancer.<br>Hard · Slip into ivory, then leave as it turns red.<br>Escape the moth or attack on landing to parry.<br>Lead Akame’s blade through the rose, then<br>sidestep on the click. Each cut widens the white petals.'
      : veil
        ? '<br>Sever the Seam reads your escape. Turn out of the second cut<br>or cross the silver scar to reflect it and damage her guard.<br>Vesper Tempest · Dodge lightning and three ice waves.<br>Sidestep the tornado, flee the meteor and return to the crater.<span id="veil-guide" hidden><br>Witchfire Volley · Dodge four bursts of violet flame.<br>Midnight Orrery · Stand in the silver overlap.<br>Follow it three times, rewind twice, then leave both moons.<br>Dark Flame · Dodge six volleys. Enter the silver scar, then get out.</span>'
        : folio
          ? '<br>Avoid coral ink. Enter the blue star. Leave it when it turns coral.'
          : night
            ? '<br>Vermilion warns of danger. Silver marks an opening.<br>Cross the folds. Hide inside the ink bird.'
            : garden
              ? '<br>Dash at impact to recover health. Leave the coral areas.<br>When time stops, attack Mirelle to shatter the cocoon.'
              : '<br>Dash at impact to recover health and break her guard.<br>One Last Bow · Leave each red stroke. Both return wider.',
  )
  $('.panel').insertAdjacentHTML(
    'beforeend',
    '<button id="retreat" class="mode-switch">Expeditions ›</button>',
  )
  hud.insertAdjacentHTML(
    'beforeend',
    `
 <section id="playbill">
 <button id="return">‹ &nbsp; Expeditions</button>
 <div class="rivals"><button id="ice-rift">${ice ? 'Ilyra' : 'Ice Queen'} &nbsp; ›</button><button id="athy-rift">${athy ? 'Ilyra' : 'Athanasia'} &nbsp; ›</button><button id="ferry-rift">${ferry ? 'Ilyra' : 'Kurome'} &nbsp; ›</button><button id="veil-rift">${veil ? 'Ilyra' : 'Veyra'} &nbsp; ›</button><button id="folio-rift">${folio ? 'Ilyra' : 'Nemi'} &nbsp; ›</button><button id="other-rift">${night ? 'Mirelle' : 'Sayo'} &nbsp; ›</button><button id="change-rift">${alternate} &nbsp; ›</button></div>
 <article>
 <div class="bill-sign"><i></i>${emblem}<i></i></div>
 <div class="bill-over">Boss Rift</div>
 <h1>${title}</h1>
 <div class="bill-sub">${ice ? 'Sovereign of the Polar Night' : athy ? 'The Princess Who Defied Fate' : ferry ? 'Daughter of the Last Thread' : veil ? 'Keeper of the Black Mirror' : folio ? 'Witch of the Unwritten' : night ? 'The Last Nightjar' : garden ? 'Keeper of the Last Wish' : 'Conductor of the Sunken Opera'}</div>
 <div class="bill-rule"><i></i>✦<i></i></div>
 <p>${ice ? 'Two reflections step out onto the ice.<br>Above them, an ice dragon spreads its wings.' : athy ? 'The last page bears a death sentence.<br>She has torn it from the book.' : ferry ? 'Eight souls sleep inside her sword.<br>Tonight, someone pulls her strings.' : veil ? 'She hid the moon behind a looking glass.<br>Something on the other side blinked.' : folio ? 'She drew a sea across the sky.<br>Now something stirs beneath the ink.' : night ? 'The rain stopped for a single breath.<br>Only her shadow crossed the roof.' : garden ? 'She stole a minute from midnight.<br>Every rose has bloomed in it ever since.' : 'The tide has taken the orchestra.<br>She still conducts the final movement.'}</p>
 <p class="signature"></p>
 <div class="weapons" role="group" aria-label="Choose weapon">${kits.map((id) => { const [label, glyph] = weaponNames[id] || [id, 'r']; return `<button data-weapon="${id}" aria-pressed="${state.g.kit === id}">${icon(glyph)}<span>${label}</span></button>` }).join('')}</div>
 <div class="difficulty" role="group" aria-label="Rift difficulty">
 <button id="normal" aria-pressed="true">Normal</button>
 <button id="hard" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1L15 8 21 5 17 17 12 23 7 17 3 5 9 8Z M12 10L9 14 12 19 15 14Z" fill="currentColor" fill-rule="evenodd"/></svg> Hard</button>
 </div>
 <div id="risk" aria-live="polite"></div>
 <button id="enter-rift"><span>Enter Rift</span> <span>›</span></button>
 </article></section>
 <div id="overture"><div class="title-shot"><small>${ice ? 'THE MIRROR SEA' : athy ? 'THE WINTER COURT' : ferry ? 'THE VELVET WAKE' : veil ? 'THE MIRROR COURT' : folio ? 'THE FLOATING LIBRARY' : night ? 'THE SILENT EAVES' : garden ? 'THE CLOCKROSE GARDEN' : 'THE SUNKEN OPERA'}</small><b>${title}</b></div><button id="skip-rift">Skip &nbsp; »</button></div>
 <div id="movement"><small></small><b>${title}</b>
 <div class="boss-life"><i></i></div><div class="resolve"><i></i></div><em></em></div>
 <div id="instruction"><b></b><span></span><i></i></div>
 ${athy ? '<div id="athy-verse"></div><div id="athy-clash" hidden><b></b></div>' : ''}
 ${ferry ? '<div id="sister-verse"></div>' : ''}
 <div id="applause"><strong></strong></div>
 <div id="endscreen"><div class="bill-sign"><i></i>${emblem}<i></i></div><div class="bill-over">Boss Rift</div><b></b><p></p><button id="retry">Fight again</button><button id="leave-rift">Return to Expeditions</button></div>`,
  )
  const names = ice ? hardIce.palace.name + '  ·  ' + hardIce.solstice.name : athy ? courtMoves.waltz.name + '  ·  ' + courtMoves.swan.name : ferry
    ? 'Death’s-Head Silk  ·  Eternal Sisterhood'
    : (veil ? Object.values(hardSpells) : repertoire(state.g.field).map((id) => hardMoves[id]))
        .map((move) => move.name)
        .join('  ·  ')
  function syncDifficulty() {
    const hard = state.g.hard
    hud.classList.toggle('hard', hard)
    if (veil) $('#veil-guide').hidden = !hard
    $('#normal').setAttribute('aria-pressed', String(!hard))
    $('#hard').setAttribute('aria-pressed', String(hard))
    $('#risk').textContent = hard
      ? (ice || athy) ? '+50% HP  ·  +30% DMG  ·  5 abilities  ·  3 ultimates' : veil || ferry
        ? '+50% HP  ·  +30% DMG  ·  3 ultimates'
        : '+50% HP  ·  +30% DMG  ·  2 new moves'
      : '4 abilities  ·  2 ultimates'
    if (state.g.field.startWithTempest) $('#risk').textContent = 'Vesper Tempest  ·  68% HP' + (hard ? '  ·  Hard' : '')
    if (hard && state.g.field.startWithOrrery) $('#risk').textContent = 'Midnight Orrery  ·  51% HP  ·  Hard'
    if (hard && state.g.field.startWithSolstice) $('#risk').textContent = 'Winter Solstice  ·  18% HP  ·  Hard'
    if (hard && state.g.field.startWithSwan) $('#risk').textContent = 'The Name He Forgot  ·  Act II  ·  Hard'
    if (state.g.field.startWithAlibi) {
      $('#risk').textContent = 'An Alibi in Ink  ·  Watch III' + (hard ? '  ·  Hard' : '')
    }
    if (state.g.field.startWithBow) {
      $('#risk').textContent = 'One Last Bow  ·  Movement III' + (hard ? '  ·  Hard' : '')
    }
    $('#playbill p').hidden = hard
    $('#playbill .signature').hidden = !hard
    $('#playbill .signature').textContent = names
    $('#endscreen .bill-over').textContent = hard ? 'Boss Rift · Hard' : 'Boss Rift'
  }
  function choose(hard) {
    if (state.g.field.state !== 'ready' || state.g.hard === hard) return
    const url = new URL(location.href)
    if (hard) url.searchParams.set('difficulty', 'hard')
    else url.searchParams.delete('difficulty')
    // file:// restricts history changes in some browsers.
    try {
      history.replaceState(history.state, '', url.href)
    } catch {
      location.replace(url.href)
      return
    }
    state.g.setHard(hard)
    syncDifficulty()
  }
  $('#normal').onclick = () => choose(false)
  $('#hard').onclick = () => choose(true)
  function syncWeapons() {
    document
      .querySelectorAll('#playbill .weapons button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.weapon === state.g.kit)))
  }
  function chooseWeapon(id) {
    if (state.g.field.state !== 'ready' || !kits.includes(id) || state.g.kit === id) return
    const url = new URL(location.href)
    url.searchParams.set('style', id)
    try {
      history.replaceState(history.state, '', url.href)
    } catch {
      location.replace(url.href)
      return
    }
    state.g.selectKit(id)
    syncWeapons()
  }
  document
    .querySelectorAll('#playbill .weapons button')
    .forEach((b) => (b.onclick = () => chooseWeapon(b.dataset.weapon)))
  syncWeapons()
  syncDifficulty()
  $('#ice-rift').onclick = () => travel(state, ice ? 'rift' : 'icequeen')
  $('#athy-rift').onclick = () => travel(state, athy ? 'rift' : 'athanasia')
  $('#ferry-rift').onclick = () => travel(state, ferry ? 'rift' : 'kurome')
  $('#veil-rift').onclick = () => travel(state, veil ? 'rift' : 'veyra')
  $('#folio-rift').onclick = () => travel(state, folio ? 'rift' : 'nemi')
  $('#other-rift').onclick = () => travel(state, night ? 'clockrose' : 'sayo')
  $('#change-rift').onclick = () => travel(state, night || garden ? 'rift' : 'clockrose')
  const home = () => travel(state, 'expeditions')
  $('#return').onclick = $('#retreat').onclick = $('#leave-rift').onclick = home
  const resultDelay = (f) => f.state === 'won' ? (ice ? iceCurtain : athy ? curtain : 1.7) : 1.7
  function advance() {
    if (state.paused) return
    const g = state.g,
      f = g.field
    if (f.state === 'ready') {
      input.release()
      if (f.startWithTempest || f.startWithBow || f.startWithAlibi || (g.hard && (f.startWithSwan || f.startWithSolstice || f.startWithOrrery || f.startWithVolley))) f.begin(g)
      else f.enter(g)
    } else if (f.state === 'intro') f.begin(g)
    else if (f.result > resultDelay(f)) {
      state.reset()
      state.g.field.begin(state.g)
    }
  }
  for (const id of ['#enter-rift', '#skip-rift', '#retry']) $(id).onclick = advance
  state.mapKey = (k) => {
    const f = state.g.field
    if (state.paused || f.state === 'duel') return false
    if (f.state === 'ready' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
      choose(k === 'ArrowRight')
      return true
    }
    if (k === 'Enter' || (k === 'Space' && f.state === 'intro')) {
      advance()
      return true
    }
    return !['KeyM', 'KeyH', 'KeyP', 'Escape'].includes(k)
  }
  const show = (selector, value) => {
    const el = $(selector)
    if (el.textContent !== value) el.textContent = value
  }
  return {
    update(g) {
      const f = g.field,
        a = f.cast
      hud.classList.toggle('orchestra', a?.id === 'lastBow')
      hud.classList.toggle('pickup', !!f.cueing && !cam.reduced)
      hud.classList.toggle('salute', !!f.curtainCall && !cam.reduced)
      hud.classList.toggle(
        'rift-aria',
        ((ice || athy) && !!a) || !!a?.ultimate ||
          (ferry &&
            (a?.funeral || a?.id === 'moth' || a?.id === 'phantom' || a?.id === 'heir')) ||
          (night && (a?.id === 'dive' || a?.id === 'wire')),
      )
      if (ferry) {
        hud.classList.toggle('sword-duet', a?.id === 'sisters' && a.t > 2.69 && a.t < 25)
        hud.classList.toggle('last-vow', a?.id === 'sisters' && a.t > 24.99)
        hud.classList.toggle('reunion', a?.id === 'sisters' && (a.t < 2.69 || a.t > 32.18))
        let line = ''
        if (a?.id === 'sisters') {
          const t = a.t
          if (t > 0.56 && t < 2.87) line = 'Welcome home, Sis.'
          else if (t > 3.23 && t < 5.48) line = 'Follow my lead, just like old times.'
          else if (t > 10.05 && t < 12.18) line = 'Don’t cut that thread.'
          else if (t > 16.32 && t < 18.68) line = 'Don’t leave me alone again!'
          else if (t > 25.72 && t < 28.13) line = 'Now we’ll always be together.'
          else if (t > 33.46 && t < 35.98) line = 'Hey… will you hold me?'
        }
        if (a?.id === 'heir') {
          if (a.t > 0.07 && a.t < 1.25) line = 'Just one bite.'
          if (a.t > 6.72 && a.t < 7.81) line = 'I can still fight.'
        }
        show('#sister-verse', line)
      }
      if (hud.dataset.play !== f.state) hud.dataset.play = f.state
      $('.title-shot').style.opacity = f.intro > 5.05 && f.intro < 6.93 ? 1 : 0
      $('#endscreen').classList.toggle('result', f.result > resultDelay(f))
      if (athy) {
        let line = ''
        if (f.state === 'intro' && f.intro > 1.87 && f.intro < 4.91) line = 'I know what happens on the last page.'
        if (a?.id === 'palace' && a.t < a.prologue) line = 'Let the heavens take back their throne.'
        if (a?.id === 'swan' && a.t < a.prologue) line = 'He forgot my name. His hands remembered the tune.'
        if (a?.id === 'swan' && a.t > 14.54 && a.t < 16.93 && a.saved === 6) line = 'Once more, Papa.'
        if (a?.id === 'verdict' && a.t < a.prologue) line = 'Papa, I refuse this ending.'
        const duel = a?.id==='verdict' && a.t>=15.34 && a.t<17.59 && a.broken>=2
        const mark=$('#athy-clash')
        mark.hidden=!duel
        if (duel) {
          const ready=a.t>=16.5
          mark.classList.toggle('now',ready&&!a.attempted)
          mark.style.setProperty('--gap',Math.max(0,16.5-a.t)*11+'vw')
          show('#athy-clash b', a.deflected?'Shatter':a.attempted?'Too soon':a.t>=17.05?'Missed':ready?'Attack': 'Hold')
        }
        show('#athy-verse', line)
      }
      if (f.result) {
        show('#endscreen b', f.life ? 'Rift Cleared' : 'Defeat')
        show(
          '#endscreen p',
          fmt(g.total) +
            ' damage   ·   ' +
            Math.floor(f.fightTime / 60) +
            ':' +
            String(Math.floor(f.fightTime % 60)).padStart(2, '0'),
        )
      }
      if (f.state !== 'duel') return
      $('.health i').style.transform = 'scaleX(' + f.life / vitality + ')'
      show('.points', fmt(f.life) + ' / 18,640')
      show(
        '#movement small',
        (g.hard ? 'HARD  ·  ' : '') +
          (ice ? 'TIDE  ' : athy ? 'ACT  ' : ferry
            ? 'PASSAGE  '
            : veil
              ? 'VEIL  '
              : folio
                ? 'CHAPTER  '
                : night
                  ? 'WATCH  '
                  : garden
                    ? 'HOUR  '
                    : 'MOVEMENT  ') +
          ['I', 'II', 'III'][f.phase - 1],
      )
      $('.boss-life i').style.transform = 'scaleX(' + g.hp / g.maxLife + ')'
      $('.resolve i').style.transform =
        'scaleX(' +
        (a?.id === 'cocoon' ? a.seal / sealPower : f.open ? f.open / 2.75 : f.poise / 10300) +
        ')'
      show(
        '#movement em',
        [
          ferry && a?.id === 'sisters'
            ? 'Threads cut  ' + (a.freed || 0) + ' / 3'
            : ferry && (a?.id === 'phantom' || a?.id === 'heir')
              ? 'Cuts  ' + a.fired + ' / ' + a.beats.length
              : ferry && a?.id === 'ball'
                ? 'Steps  ' +
                  (a.dances || 0) +
                  ' / 6' +
                  (a.knots ? '   ·   Curse +' + 22 * a.knots + '%' : '')
                : ferry && a?.id === 'kingdom'
                  ? a.chapter || ''
                  : a?.id === 'cocoon' && !a.broken && a.t < a.beats[0]
                    ? 'Cocoon ' + fmt(a.seal)
                    : f.hpGate
                      ? 'Guarded'
                      : g.venom.stacks
                        ? 'Venom ×' + g.venom.stacks
                        : '',
          f.locked ? '◆ Locked' : '',
        ]
          .filter(Boolean)
          .join('   '),
      )
      const beat = a?.id === 'alibi' ? inkBeat(a.t) : a?.beats.findIndex((b) => a.t < b)
      const freezing = ice && f.freezing
      const warn =
        freezing ||
        (night && a?.id === 'dive' && a.t < 3.74) ||
        (!athy && a?.broken) ||
        beat >= 0 ||
        (a?.id === 'surge' && a.t < 3.2)
      const opening = ((ice || athy) && a && !freezing && a.fired === a.beats.length) ||
        ferry &&
        (a?.funeral || a?.id === 'moth' || a?.id === 'phantom' || a?.id === 'heir') &&
        a.fired === a.beats.length
      $('#instruction').classList.toggle('active', !!(warn || opening || f.open || (f.hpGate && !a)))
      $('#instruction').classList.toggle(
        'jade',
        !!(opening || f.open || f.shelter || (a?.extra && beat >= 0 && threat(a, beat, f.x, f.z) > 0)),
      )
      show('#instruction b', f.open ? 'Guard broken' : a?.name || 'Interlude')
      show(
        '#instruction span',
        f.open
          ? 'Strike now  ·  +48%'
          : a?.extra
            ? a.cue
            : f.hint
              ? f.hint
              : f.shelter
                ? 'Sheltered'
                : a?.cue || 'Next movement',
      )
      const prev = a?.tells?.[beat] ?? (beat > 0 ? a.beats[beat - 1] : 0)
      const fraction = freezing
        ? 1 - (a.t - a.beats.at(-1)) / a.finalHold
        : opening && (ice || athy) ? 1 : beat >= 0 ? Math.max(0, a.t - prev) / (a.beats[beat] - prev) : 0
      $('#instruction i').style.transform = 'scaleX(' + fraction + ')'
      const parry = ferry && f.clock - f.parry < 0.57
      $('#applause').classList.toggle('active', parry || f.clock - f.dodge < 0.73)
      show('#applause strong', parry ? 'Perfect parry' : 'Perfect dodge')
      $('.skill.r').classList.toggle('sealed', !!(a?.ultimate || f.flightPlan || f.hpGate))
    },
  }
}
