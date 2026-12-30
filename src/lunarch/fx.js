import * as T from 'three'
import { smooth as S, clamp } from '../combat.js'
import { makeAtlas } from '../aporia/ink.js'
import { ground, aerial, breaks, orbit, impact, exchange } from './moves.js'
import { wash } from './sumi.js'
import { orbitHit } from './pinions.js'
import { bladeTrail } from './trail.js'
import { waltz } from './waltz.js'
import { bloodMoon } from './rushFX.js'

const { abs, max } = Math
const windowAt = (t, a, b, c, d) => S(a, b, t) * (1 - S(c, d, t))
const leadHand = { a: 0, b: 1, c: 0, d: 1, rise: 0, talon: 1, helix: 0, relay: 1, shear: 0 }
const inclinations = {
  a: -0.42,
  b: 0.61,
  c: 0.24,
  d: -0.33,
  rise: 1.13,
  talon: -0.89,
  helix: 0.56,
  relay: -0.24,
  shear: -1.01,
  f: 0.05,
  dive: -0.55,
}

// One short counter-cut drawn through the hit point. No particle emitter.
// Pull the centre to the near side of the contact, but still test walls.
function glint(group, pipe, atlas) {
  const params = { value: new T.Vector3() }
  const mesh = wash(
    group,
    pipe,
    atlas,
    'Lunar • incision',
    7,
    new T.PlaneGeometry(2, 2),
    /* glsl */ `
  uniform vec3 params;
  void main(){
    vec2 p=2.*st-1.;
    float x=p.x, y=p.y;
    float tip=max(0.,1.-abs(x));
    float w=tip*tip*(.041+.069*params.z);
    float blade=line(y,w);
    float silver=line(y-.17*w,.19*w);
    float crossCut=line(x+.16*y,.046*max(.0,1.-abs(y)*1.56))*max(0.,1.-abs(y)*1.5);
    float flake=line(y-.42*x,.019*tip)*smoothstep(.04,.22,abs(x))*(1.-smoothstep(.28,.57,abs(x)));
    crossCut=max(crossCut,flake);
    float shine=exp(-7.*length(vec2(x*1.9,y)))*params.z;
    float hot=max(crossCut*params.z,silver);
    vec3 c=mix(vec3(1.15,.002,.042),vec3(3.61,2.41,1.81),hot);
    c+=vec3(2.4,1.05,.53)*shine;
    paint(c,max(shine,max(hot,blade)*smoothstep(.0,.36,tip))*params.y,.11);
  }`,
    { params },
    /* glsl */ `
    uniform vec3 params;
    varying vec2 st;
    void main(){
      st=uv;
      vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
      float c=cos(params.x),s=sin(params.x);
      p.xy+=mat2(c,s,-s,c)*(position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)));
      p.z+=.54;
      gl_Position=projectionMatrix*p;
    }`,
  )
  const point = new T.Vector3()
  let at = -10,
    angle = 0,
    size = 1,
    shot = false
  return {
    hit(g, d) {
      const id = d.a.id
      at = g.time
      shot = id === 'shot'
      point.copy(d.point)
      angle = inclinations[id] ?? (d.i % 2 ? -1 : 1) * 0.82
      size =
        id === 'moonfall'
          ? 2.85
          : id === 'dive'
            ? 2.05
            : shot
              ? 0.84
              : id === 'rise' || id === 'shear'
                ? 1.4
                : 1.02
    },
    reset() {
      at = -10
      mesh.visible = false
    },
    update(g) {
      const f = g.field,
        age = g.time - at
      mesh.visible = age >= 0 && age < 0.226
      if (!mesh.visible) return
      const flash = 1 - S(0.012, 0.087, age)
      mesh.position.copy(point)
      mesh.position.x -= f?.ox || 0
      mesh.position.y -= f?.oy || 0
      mesh.position.z -= f?.oz || 0
      mesh.scale.set(size * (0.44 + 0.63 * S(0, 0.078, age)), size * (0.18 + 0.48 * flash), 1)
      params.value.set(angle, 1 - S(0.046, 0.219, age), flash * (pipe.reduced ? 0.38 : 1))
      if (!shot && age < 0.18)
        pipe.focusImpact?.(mesh.position.x, mesh.position.y, mesh.position.z, age, 0.28 * size, false)
    },
  }
}

function sweep(g, trail, b, j) {
  const a = g.action,
    id = a?.id,
    l = g.moon,
    t = a?.t || 0
  const hand = j ^ (a?.swapFrom ?? l.swapped)
  let weight = 0,
    life = 0.096,
    width = 0.9,
    detach = 0,
    ink = false,
    flash = 0,
    token = a
  if (l.disc) {
    token = l.disc
    const u = g.time - (l.disc.back || l.disc.at)
    weight = (hand ? 0.46 : 1) * (1 - S(0.55, 0.93, u))
    detach = 0.62
    width = 1.12
  } else if (ground.includes(id) || aerial.includes(id)) {
    const hit = g.moves[id].hit[0]
    const lead = hand === leadHand[id]
    const swap = id === 'c' || id === 'relay'
    const spin = id === 'd' || id === 'helix'
    const heavy = spin || id === 'rise' || id === 'shear'
    weight = windowAt(
      t,
      swap ? exchange.low.release : hit - (spin ? 0.14 : 0.115),
      hit - 0.024,
      hit + 0.052,
      hit + (swap ? 0.131 : 0.154),
    )
    if (id === 'd' && lead) weight *= 0.4
    else if (!lead && !spin) weight *= swap ? 0 : 0.12
    life = (spin ? 0.084 : swap ? 0.076 : 0.103) / a.haste
    width = (heavy ? 1.38 : id === 'b' ? 1.33 : 1.07) * (lead || id === 'd' ? 1 : spin ? 0.59 : 0.46)
    detach = swap ? 0.68 * b.free : 0
  } else if (id === 'e') {
    // Only the flying half leaves a wake. Fold it at the outer turn and
    // let the assembled wheel start from clean history after the latch.
    const first = hand ? breaks[0] : breaks[2]
    const turn = first + (breaks[1] - breaks[0]) / 2
    const back = hand ? orbit.catch : orbit.lock
    const throwWeight = windowAt(t, orbit.release[hand], first - 0.058, back - 0.114, back - 0.028)
    const close = hand ? 0 : windowAt(t, orbit.drive - 0.018, breaks[4] - 0.016, 1.57, 1.685)
    weight = throwWeight * (0.21 + 0.79 * S(0.018, 0.085, abs(t - turn))) + close
    life = (close ? 0.14 : 0.123) / a.haste
    width = close ? 1.62 : 1.07
    detach = 0.22 * b.free
  } else if (id === 'wake' || id === 'bloodstep' || id === 'moonfall' || g.moves[id]?.rush) {
    ink = true
    // The draw follows the clutch cue. Subsequent flashes follow the
    // active hand at each contact, including the two-part finish.
    if (id === 'wake') {
      weight = windowAt(t, 0.016, 0.103, 0.204, 0.316)
      flash = windowAt(t, 0.086, 0.13, 0.152, 0.218)
    } else if (id === 'moonfall') {
      weight =
        0.53 * windowAt(t, 0.061, 0.115, 0.26, 0.35) + windowAt(t, 0.316, impact - 0.04, 0.488, 0.682)
      flash = windowAt(t, impact - 0.061, impact - 0.01, impact + 0.026, impact + 0.125)
    } else if (id === 'bloodstep') {
      weight = windowAt(t, 0.015, 0.073, 0.254, 0.348)
      flash = windowAt(t, 0.16, 0.234, 0.256, 0.323)
    } else {
      const hits = g.moves[id].hit
      const first = id === 'rake' || id === 'sunder' || id === 'riposte' ? 1 : 0
      for (let j = 0; j < hits.length; j++) {
        const age = t - hits[j]
        const lead = hand === (first ^ j)
        weight = max(weight, windowAt(age, -0.134, -0.047, 0.039, 0.126) * (lead ? 1 : 0.19))
        if (lead) flash = max(flash, windowAt(age, -0.071, -0.014, 0.024, 0.104))
      }
    }
    width = id === 'moonfall' ? 1.74 : id === 'bloodstep' ? 1.16 : 1.64
    life = id === 'moonfall' ? 0.173 : id === 'bloodstep' ? 0.18 : 0.135
  } else if (id === 'dive') {
    weight = windowAt(t, 0.135, 0.32, 0.578, 0.751) * (hand ? 0.54 : 1)
    life = 0.098
    width = 1.12
    detach = 0.6
  } else if (id === 'q' || id === 'pursuit' || id === 'f') {
    weight =
      id === 'f'
        ? windowAt(t, 0.043, 0.144, 0.254, 0.384)
        : id === 'q'
          ? S(0.046, 0.2, t)
          : windowAt(t, 0.079, 0.28, 0.563, 0.776)
    width = 0.68
    detach = 0.45
  }
  trail.draw(g, b, clamp(weight), life, width, detach, token, ink, flash)
}

export function lunarFX(scene, pipe, rig) {
  const group = new T.Group()
  group.name = 'Xích Nguyệt • silver and carmine'
  group.visible = false
  scene.add(group)
  const atlas = pipe.staffAtlas || makeAtlas(192)
  const trails = rig.halves.map((_, i) => bladeTrail(group, pipe, atlas, i))
  const contact = orbitHit(group, pipe, atlas, rig)
  const flight = waltz(group, pipe, atlas)
  const sky = bloodMoon(group, pipe, atlas)
  const cuts = [glint(group, pipe, atlas), glint(group, pipe, atlas)]
  let cursor = 0
  function reset() {
    group.visible = false
    for (const r of trails) r.reset()
    for (const cut of cuts) cut.reset()
    contact.reset()
    flight.reset()
    sky.reset()
    cursor = 0
  }
  return {
    reset,
    hit(data, g) {
      sky.hit(g, data)
      if (data.a.id === 'e') contact.hit(g, data)
      else cuts[cursor++ % cuts.length].hit(g, data)
    },
    dispose() {
      group.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose()
          o.material.dispose()
          if (o.isInstancedMesh) o.dispose()
        }
      })
      if (!pipe.staffAtlas) atlas.dispose()
      group.removeFromParent()
    },
    update(g) {
      if (!g.lunar || g.field?.down) {
        if (group.visible) reset()
        return
      }
      group.visible = true
      for (let i = 0; i < 2; i++) sweep(g, trails[i], rig.halves[i], i)
      for (const cut of cuts) cut.update(g)
      contact.update(g)
      flight.update(g, rig)
      sky.update(g, rig)
    },
  }
}
