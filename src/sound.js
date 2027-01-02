import { thunder } from './skyweaver/thunder.js'
import { sounds as glassCues } from './zephyr/moves.js'
import { tideCues } from './undertow/moves.js'
import { iceClips } from './ice/duel.js'
import { spearCues } from './skymeasure/moves.js'
import { lunarCues } from './lunarch/moves.js'
import { lastNote } from './athy/keepsake.js'
import { clips as courtClips } from './athy/duel.js'
import { execution } from './sayo/alibi.js'
import { sounds as puppetSounds } from './kurome/duel.js'
import { repertoire } from './rift/hard/score'
import { fulmenCues } from './fulmen/moves.js'
import { bowCues } from './vela/moves.js'
import { twinCues } from './kasane/moves.js'
import { kits } from './combat.js'
import { resource } from './files'
export const fieldCues =
  'meadow rapids pine basalt bells grunt clack flap cap owl snarl stormcall rift fault vaelcast bruise evade clear'
// Lengthy cues follow simulation time, even through a player ultimate.
const scores = new Map([
  ['v_vt_music', ['vesperal', 0]],
  ['iq_dragon', ['wyrm', 0]],
  ['iq_crown', ['calve', 1.09]],
  ['at_lullaby', ['swan', 0]],
  ['at_palace', ['palace', 0]],
  ['at_decree', ['verdict', 0]],
  ['kn_sm_taste', ['heir', .06]],
  ['kn_sm_again', ['heir', 6.71]],
  ['kn_fw_wake', ['trace', .05]],
  ['kn_mh_sigh', ['moth', .28]],
  ['kn_heirloom', ['sisters', 0]],
  ['kn_waltz', ['ball', 4.05]],
  ['kn_requiemarmy', ['kingdom', 0]],
  ['s_paper', ['alibi', 0]],
  ['il_section', ['lastBow', 0]],
  ['n_fable', ['final', 0]],
])
export class Sound {
  constructor(
    field = false,
    rift = false,
    garden = false,
    rooftop = false,
    folio = false,
    veil = false,
    ferry = false,
    athy = false,
    ice = false,
  ) {
    this.rift = rift
    this.bedName = ice ? 'iq_field' : athy ? 'at_court' : ferry
      ? 'k_bank'
      : veil
        ? 'v_palace'
        : folio
          ? 'n_library'
          : rooftop
            ? 's_eaves'
            : garden
              ? 'm_conservatory'
              : rift
                ? 'hall'
                : 'wind'
    this.muted = false
    this.buffers = {}
    this.active = new Set()
    this.ctx = new AudioContext()
    this.mix = this.ctx.createGain()
    this.mix.gain.value = 0.72
    // Pull the entire rooftop mix away, including footfalls and weapon tails.
    // The latch and the cut have their own path through the master limiter.
    this.room = this.ctx.createGain()
    this.room.connect(this.mix)
    const limiter = this.ctx.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 8
    limiter.ratio.value = 5
    limiter.attack.value = 0.002
    limiter.release.value = 0.19
    this.output = limiter
    this.mix.connect(limiter).connect(this.ctx.destination)
    const extra =
      rift && !veil && !ferry && !athy && !ice
        ? repertoire({ folio, sayo: rooftop, clockrose: garden }).flatMap((id) => [
            'h_' + id + '_rise',
            'h_' + id + '_hit',
          ])
        : []
    this.ready = Promise.all(
      (
        'cut arc strike burst fall air chime charge step stepR plume peal wind draw silk clang gale bloom eclipse sunder crash rill pearl foam surge carp current oracle undertow deluge harp lyre prism strum flutter whisper snap timpani halo reverse coda glint dew sap thorn briar fume molt coil sigil wyrm eclipseRise ruin nectar c_puff c_punch c_drum c_sizzle c_rush c_draw c_lion c_sun c_charm c_clasp c_fault y_suzu y_swish y_flit y_snap y_seal y_bolt y_sprint y_fox y_howl y_summon y_heaven y_rain y_arc y_discharge y_spark' +
        (field
          ? ' ' + fieldCues
          : ice ? ' ' + iceClips.join(' ') : athy ? ' ' + courtClips.join(' ') : ferry
            ? ' k_bank ' + puppetSounds.join(' ')
            : veil
              ? ' v_bite v_bone v_cave v_crash v_doom v_draw v_dust v_flutter v_gaze v_mirror v_palace v_sever v_shard v_shriek v_thread v_toll v_veil v_wings v_vt_music v_vt_sleeve v_vt_return v_vt_arc v_vt_thunder v_vt_glass v_vt_chime v_vt_hail v_vt_shear v_vt_crush v_vt_freeze v_vt_grind v_vt_gale v_vt_splinter v_vt_break v_vt_draw v_vt_fall v_vt_quake v_vt_stone v_vt_wake v_vt_burst v_wf_silk v_wf_wisps v_wf_seal v_wf_draw v_wf_cast v_wf_fly v_wf_pass v_wf_burst v_wf_crush v_wf_ash v_orb_silk v_orb_snap v_orb_fault v_orb_rush v_orb_rip v_orb_wind v_orb_tide v_orb_pull v_orb_crush v_orb_pawl v_orb_tick v_orb_turn v_orb_break v_orb_land v_updraft v_sparks v_firmament v_awaken v_split v_streak v_meteor v_quarry v_collapse v_rubble v_embers v_landslide v_breakair v_sear'
              : folio
                ? ' n_library n_stamp n_open n_turn n_hop n_quill n_splash n_unfold n_slam n_crank n_tower n_song n_surf n_surge n_ward n_fable n_inscribe n_flight n_constellation n_feather n_stardrop n_wingspan n_drawin n_sunrise n_leafturn n_bell n_shimmer n_glide'
                : rooftop
                  ? ' s_breath s_call s_cut s_dawn s_eaves s_feint s_flock s_gong s_heart s_paper s_brush s_flight s_peel s_draw s_lock s_panel s_stamp s_rend s_drop s_line s_moon s_roof s_shard s_snap s_step s_storm s_twill s_vault s_vow s_wing'
                  : garden
                    ? ' m_briar m_bud m_butterfly m_carillon m_chrysalis m_conservatory m_curtsy m_diadem m_flit m_glassfall m_imprint m_midnight m_pin m_roundel m_unspool m_watch m_windup m_wings m_zip'
                    : rift
                      ? ' battuta cathedral column curtain il_section il_tap il_snap il_draw il_left il_right il_tutti il_solo finale fracture hall organ rainkey reprise rushline shiver string undertone undertowBell unfold'
                      : '')
      )
        .split(' ')
        .filter((k) => !k.startsWith('y_') || kits.includes('yozora'))
        .concat(
          extra,
          thunder.cues.map(([, cue]) => cue),
          spearCues,
          tideCues,
          glassCues,
          twinCues,
          lunarCues,
          bowCues,
          fulmenCues,
          'ap_key ap_swish ap_spark ap_rise ap_ray ap_ratchet ap_glass ap_binary ap_nova ap_choir ap_well ap_blink ap_creation ap_dust'.split(
            ' ',
          ),
        )
        .map(async (k) => {
          const response = await fetch(resource('./sfx/' + k + '.wav'))
          this.buffers[k] = await this.ctx.decodeAudioData(await response.arrayBuffer())
        }),
    )
  }
  unlock() {
    if (this.ctx.state !== 'running') this.ctx.resume()
    if (!this.ambience) this.ambience = this.play(this.bedName, 0.21, 1, 0, true)
  }
  play(k, vol = 1, rate = 1, pan = 0, loop = false, offset = 0) {
    const ctx = this.ctx
    if (!this.buffers[k]) return
    let src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      p = ctx.createStereoPanner()
    src.buffer = this.buffers[k]
    src.loop = loop
    src.playbackRate.value = rate
    p.pan.value = pan
    // Follow the leading edge across the stereo image during a moving cut.
    if (pan && (k === 'zk_hiss' || k === 'zk_keel'))
      p.pan.linearRampToValueAtTime(-pan, ctx.currentTime + 0.142 / rate)
    else if (
      (k === 'zk_foil' || k === 'zk_whisk' || k === 'zk_spear' || k === 'ut_rip' || k === 'ut_cut' || k === 'ut_air' || k === 's_flight' ||
        k === 's_brush' ||
        k === 's_peel' ||
        k === 'il_draw' ||
        k === 'fu_cast' ||
        k === 'fu_pull' ||
        k === 'fu_whip' ||
        k === 'vl_jibe' ||
        k === 'vl_skim' ||
        k === 'vl_breach' ||
        k === 'ks_red' ||
        k === 'ks_ivory' ||
        k === 'ks_reed' ||
        k === 'ap_binary' ||
        k === 'ap_swish' ||
        k === 'kn_mh_sweep' ||
        k === 'kn_mh_flock' ||
        k === 'n_flight' ||
        k === 'n_surge' ||
        k === 'y_flit' ||
        k === 'y_sprint' ||
        k === 'c_rush' ||
        k === 'c_puff' ||
        k === 'thorn' ||
        k === 'molt' ||
        k === 'whisper' ||
        k === 'flutter' ||
        k === 'silk' ||
        k === 'rill' ||
        k === 'surge') &&
      pan
    )
      p.pan.linearRampToValueAtTime(
        -pan,
        ctx.currentTime + (k === 'surge' || k === 'n_surge' || k === 'n_flight' ? 0.83 : 0.22) / rate,
      )
    if (k === this.bedName) this.windLevel = gain.gain
    if (loop) src.level = gain.gain
    const lightning = k.startsWith('sw_')
    if (lightning) src.thunderGain = gain.gain
    gain.gain.value = k.startsWith('zk_') ? vol * .63 : k.startsWith('ut_') ? vol * (k === 'ut_crash' || k === 'ut_broadside' ? .84 : .61) : vol
    const dry =
      lightning ||
      k.startsWith('v_vt_') ||
      k.startsWith('ut_') || k.startsWith('zk_') ||
      k.startsWith('tx_') ||
      k.startsWith('ln_') ||
      k === 'kn_mh_pin' ||
      k === 's_lock' ||
      k === 's_rend' ||
      k === 'at_breakwater' ||
      k === 'at_chime' ||
      k === 'at_masonry' ||
      k === 'at_prism' ||
      k === 'at_end' ||
      k === 'at_coda' ||
      k === 'at_shatter' ||
      k === 'at_riposte'
    src.connect(gain).connect(p).connect(dry ? this.mix : this.room)
    if (scores.has(k)) {
      const [id,at]=scores.get(k)
      this.story = {
        src,
        gain,
        vol,
        k,
        id,
        at,
        started: ctx.currentTime - offset,
      }
      if (offset > 0) {
        gain.gain.value = 0
        gain.gain.setTargetAtTime(vol, ctx.currentTime, 0.012)
      }
    }
    src.start(0, offset)
    if (!loop) this.active.add(src)
    src.onended = () => {
      this.active.delete(src)
      src.disconnect()
      gain.disconnect()
      p.disconnect()
    }
    return src
  }
  // Keep natural outdoor echoes after contact, but fade them across style changes.
  fadeThunder() {
    const now = this.ctx.currentTime
    for (const src of this.active) {
      if (!src.thunderGain) continue
      src.thunderGain.setTargetAtTime(0, now, 0.025)
      src.stop(now + 0.15)
    }
  }
  // The orchestra follows simulated time even through player hit stops.
  // Suspend already freezes the audio clock on pause.
  syncStory(cast) {
    this.setVacuum(
      (cast?.moth && cast.t >= cast.beats[4] - 0.097 && cast.t < cast.beats[4]) ||
      (cast?.id === 'swan' && cast.t >= lastNote - 0.12 && cast.t < lastNote) ||
      (cast?.id === 'alibi' && cast.t >= 10.45 && cast.t < execution) ||
      (cast?.id === 'palace' && cast.t >= 15.06 && cast.t < 15.28) ||
      (cast?.id === 'verdict' && cast.t >= 16.68 && cast.t < 17.05),
    )
    const music = this.story
    if (!music) return
    const now = this.ctx.currentTime
    if (cast?.id !== music.id || cast.t - music.at >= music.src.buffer.duration) {
      music.gain.gain.setTargetAtTime(0, now, 0.064)
      music.src.stop(now + 0.28)
      this.story = null
      return
    }
    // The player can start an ultimate during either spoken line. Hold the
    // phrase at its current sample instead of playing the onset repeatedly.
    if (music.id === 'vesperal' || music.id === 'calve' || music.id === 'wyrm' || music.id === 'heir' || cast?.moth || music.k === 'kn_fw_wake') {
      const stalled = music.position === cast.t
      if (stalled !== !!music.held) {
        music.src.playbackRate.value = stalled ? 0 : 1
        if (stalled) music.held = now
        else {
          music.started += now - music.held
          music.held = null
        }
      }
      music.position = cast.t
      if (stalled) return
    }
    const drift = now - music.started - (cast.t - music.at)
    if (Math.abs(drift) > 0.115) {
      music.gain.gain.setTargetAtTime(0, now, 0.012)
      music.src.stop(now + 0.05)
      this.story = null
      this.play(music.k, music.vol, 1, 0, false, Math.max(0, cast.t - music.at))
    }
  }
  setVacuum(quiet) {
    if (quiet === this.quiet) return
    this.quiet = quiet
    this.room.gain.setTargetAtTime(quiet ? 0 : 1, this.ctx.currentTime, quiet ? 0.022 : 0.065)
  }
  biome(key) {
    if (!this.ambience || this.bed?.key === key) return
    const t = this.ctx.currentTime
    if (this.bed) {
      this.bed.level.setTargetAtTime(0, t, 0.42)
      this.bed.stop(t + 2)
    }
    this.bed = this.play(key, 0, 1, 0, true)
    this.bed.key = key
    this.bed.level.setTargetAtTime(0.32, t, 0.56)
  }
  focus(on) {
    if (!this.windLevel) return
    const now = this.ctx.currentTime
    this.windLevel.cancelScheduledValues(now)
    this.windLevel.setTargetAtTime(on ? 0.024 : 0.21, now, on ? 0.16 : 0.57)
  }
  // Drive contact layers from confirmed hits, so a miss only plays the air cue.
  venomPulse(enhanced, count) {
    this.play('dew', enhanced ? 0.235 : 0.155, 1.12 + 0.079 * count, count % 2 ? 0.19 : -0.19)
  }
  staffHit({ a, i, power, big }) {
    if (!power) return
    if (a.aligned && i === 0) this.play('ap_key', 0.38, 1.5, -0.16)
    if (a.id === 'r') {
      this.play(big ? 'ap_nova' : 'ap_glass', big ? 0.55 : 0.34, [0.73, 0.49, 0.83][i])
    } else if (a.id === 'e') {
      this.play(i ? 'ap_glass' : 'ap_ratchet', i ? 0.86 : 0.43, i ? 0.81 : 1.96)
    } else if (a.id === 'f') {
      this.play(i ? 'ap_nova' : 'ap_ray', i ? 0.83 : 0.47, i ? 0.96 : 0.73)
    } else {
      this.play(
        'ap_spark',
        0.73,
        { a: 1.16, b: 0.96, c: 0.66, q: 0.75 }[a.id],
        a.id === 'a' ? -0.12 : 0.12,
      )
      if (a.id === 'q') this.play('ap_glass', a.aligned ? 0.64 : 0.41, 0.92)
    }
  }
  yozoraHit({ a, i, big, rapid, power }) {
    if (!power) return
    const pan = i % 2 ? 0.27 : -0.27
    if (a.id === 'e') {
      if (!i) this.play('y_seal', 0.94, 0.86)
      else {
        this.play('y_spark', 0.69, 1.08, -0.09)
        this.play('y_discharge', 0.87, 0.82, 0.08)
      }
      return
    }
    this.play('y_snap', rapid ? 0.47 : 0.69, big ? 0.6 : 1.06 + 0.14 * i, pan)
    if (big) {
      this.play('y_heaven', 0.93, 0.96)
      this.play('y_seal', 0.69, 0.75)
    } else if (a.id === 'r') {
      this.play('y_seal', [0.44, 0.52, 0.69][i], [1.49, 1.15, 0.86][i], i === 2 ? 0 : -pan)
      if (i === 2) this.play('y_bolt', 0.63, 1.24)
      else this.play('y_suzu', 0.28, i ? 1.31 : 1.02, pan)
    } else if (a.id === 'f') {
      this.play('y_seal', 0.62, i ? 0.83 : 1.09, pan)
      if (i) this.play('y_suzu', 0.52, 1.65, -pan)
    } else this.play('y_suzu', rapid ? 0.22 : 0.29, (a.id === 'c' ? 0.81 : 1.1) * [1, 1.26, 1.5][i], -pan)
  }
  cinderHit({ a, i, rapid, big, power }) {
    if (!power) return
    const side = (a.id === 'b' || i % 2 ? 1 : -1) * 0.21
    const heavy = big || a.id === 'f' || a.id === 'c' || (i > 0 && !rapid)
    this.play('c_punch', rapid ? 0.58 : 0.84, rapid ? 1.1 + i * 0.084 : heavy ? 0.74 : 1.04, side)
    this.play('c_clasp', rapid ? 0.105 : heavy ? 0.236 : 0.175, 1.38 - 0.117 * i, -side)
    if (a.id === 'e' || a.id === 'r' || heavy)
      this.play(
        'c_drum',
        big ? 0.99 : rapid ? 0.53 : 0.72,
        rapid ? 1.07 + i * 0.155 : big ? 0.65 : 0.89,
        side * 0.5,
      )
    if (a.id === 'f' && a.embers && i === 1) this.play('c_sun', 0.19 * a.embers, 1.46 - 0.125 * a.embers)
    if (a.ignition === i) this.play('c_charm', 0.24, 1.54)
  }
  viridiaHit({ a, i, big, rapid, spent }) {
    const side = i % 2 ? 0.37 : -0.37
    this.play(
      'sap',
      big ? 0.87 : rapid ? 0.47 : 0.71,
      (big ? 0.69 : rapid ? 1.33 : 1.1) + 0.097 * i,
      side,
    )
    if (big) {
      this.play('ruin', 1, 0.94)
      this.play('briar', 0.66, 0.84)
      this.play('nectar', 0.25 + 0.067 * spent, 0.62)
      return
    }
    if (a.id === 'e' || a.id === 'r') this.play('briar', rapid ? 0.42 : 0.57, 1.46 - i * 0.17, -side)
    if (!rapid) this.play('strike', a.id === 'f' ? 0.66 : 0.37, a.id === 'c' ? 0.86 : 1.07)
    if (a.id === 'q' || a.id === 'f' || a.id === 'c')
      this.play('nectar', rapid ? 0.104 : 0.257, 1.14 + i * 0.17, -side)
    else this.play('dew', 0.24, 1.15 + i * 0.24, -side)
  }
  vesperHit({ a, i, big, rapid }) {
    const id = a.id
    const side = i % 2 ? 0.37 : -0.37
    const full = big || id === 'c' || (id === 'f' && i === 4) || (id === 'e' && i === 5)
    const tone =
      id === 'e'
        ? [0.5, 0.667, 0.7937, 0.891, 1, 1.334][i]
        : id === 'q'
          ? [0.56, 0.749, 1.122][i]
          : [0.667, 0.794, 1, 1.335, 0.5][i]
    this.play('snap', rapid ? 0.32 : full ? 0.69 : 0.48, full ? 0.71 : 1.02 + i * 0.093, side * 0.64)
    this.play('prism', id === 'e' ? 0.33 : 0.145, tone * 0.973, side)
    if (!rapid) this.play('timpani', big ? 0.98 : full ? 0.78 : 0.52, full ? 0.82 : 1.37 - 0.08 * i)
    if (id === 'r' || full) this.play('burst', big ? 0.66 : 0.32, big ? 0.84 : 1.44, -side)
    if (full) this.play('glint', 0.29, big ? 0.664 : 1.26, -side)
  }
  tideHit({ a, i, big, rapid }) {
    const side = i % 2 ? 0.31 : -0.31,
      id = a.id
    if (rapid) {
      this.play('foam', 0.38, 1.64 - i * 0.076, side)
      this.play('pearl', 0.23, [1, 1.1225, 1.26, 1.498, 1.68, 1.888, 2][i], -side)
      return
    }
    const heavy = big || id === 'c' || id === 'f' || (id === 'e' && i === 2)
    this.play('foam', 0.8, heavy ? 0.72 : id === 'b' ? 1.39 : 1.18 - 0.13 * i, side * 0.4)
    this.play('strike', heavy ? 0.7 : 0.49, heavy ? 0.73 : 1.12 - 0.15 * i)
    if (heavy || id === 'r') {
      this.play('burst', big ? 0.57 : 0.36, big ? 0.87 : 1.25, -side * 0.36)
      this.play('current', big ? 0.72 : 0.41, big ? 0.65 : 1.24)
    } else this.play('pearl', 0.24, id === 'q' ? 1.26 + i * 0.43 : 1.62 + i * 0.17, -side)
  }
  swordHit({ a, i, rapid, big }, chain) {
    const side = i % 2 ? -0.43 : 0.43
    if (a.id === 'e') {
      if (rapid) {
        const rate = [1, 1.1225, 1.2599, 1.4983, 1.6818, 2][i]
        this.play('clang', 0.37, rate, side)
        this.play('draw', 0.21, rate * 1.26, -side)
        this.play('strike', 0.19, 1.19, 0)
      } else {
        this.play('burst', 0.58, 1.41)
        this.play('clang', 0.36, 0.74)
      }
    } else if (a.id === 'f') {
      if (rapid) {
        this.play('arc', 0.34, 1.32 + i * 0.17, -side)
        this.play('strike', 0.44, 1.09 - i * 0.09, side)
      } else {
        this.play('crash', 0.71, 0.84)
        this.play('plume', 0.34, 1.62)
      }
    } else if (a.id === 'r') {
      if (big) {
        this.play('crash', 0.82, 0.64)
        this.play('burst', 0.52, 0.89, 0.13)
      } else {
        this.play('clang', 0.39, i ? 1.4 : 1.06, side)
        this.play('chime', 0.16, i ? 1.49 : 1.16, -side)
      }
    } else if (a.id === 'q') {
      this.play('crash', i ? 0.72 : 0.49, i ? 0.77 : 1.23, side)
      this.play('clang', 0.36, i ? 0.81 : 1.24, -side)
      this.play('arc', 0.38, i ? 1.19 : 1.46, side * 0.4)
    } else {
      this.play('strike', 0.45, 0.93 + 0.1 * Math.cos(chain * 2), 0.12)
      this.play('clang', 0.34, 0.89 + 0.14 * Math.sin(chain), -0.14)
      this.play(
        'crash',
        a.id === 'c' ? 0.73 : 0.46,
        a.id === 'c' ? 0.75 : 0.99 + 0.085 * Math.sin(chain * 2),
        0.1,
      )
    }
  }
  // Keep the initial crack unfiltered and give the short resonant tail its own envelope.
  thud(force) {
    const { ctx } = this
    const src = ctx.createBufferSource(),
      eq = ctx.createBiquadFilter(),
      env = ctx.createGain()
    eq.type = 'lowpass'
    eq.frequency.value = 240
    eq.Q.value = 0.65
    src.buffer = this.buffers.fall
    src.playbackRate.value = 0.91
    const now = ctx.currentTime
    env.gain.setValueAtTime(0.001, now)
    env.gain.exponentialRampToValueAtTime(force, now + 0.012)
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
    src.connect(eq).connect(env).connect(this.room)
    this.active.add(src)
    src.onended = () => {
      this.active.delete(src)
      src.disconnect()
      eq.disconnect()
      env.disconnect()
    }
    src.start(now, 0.36, 0.36)
  }
  toggle() {
    this.muted = !this.muted
    this.mix.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02)
  }
  reset() {
    this.story = null
    this.setVacuum(false)
    this.focus(false)
    for (const src of this.active) src.stop()
  }
}
