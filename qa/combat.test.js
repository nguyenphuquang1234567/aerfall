import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Combat, kits, maxHP } from '../src/combat.js'

const run = (g, seconds, auto = false, x = 0, z = 0, hz = 120) => {
  for (let i = 0; i < seconds * hz; i++) g.tick(1 / hz, x, z, auto)
}
for (let fps of [30, 60, 144]) {
  test('Hit counts and hitstop at ' + fps + ' Hz', () => {
    for (const [key, count] of [
      ['q', 2],
      ['e', 2],
      ['f', 7],
      ['g', 4],
      ['r', 2],
    ]) {
      let events = []
      const g = new Combat((name, data) => {
        if (name === 'hit') events.push([data.a.t, data.i])
      })
      g.press(key)
      run(g, 4.5, false, 0, 0, fps)
      assert.equal(events.length, count)
      assert.equal(maxHP - g.hp, g.total)
      assert.equal(g.action, null)
    }
  })
}
test('Hold to chain three distinct attacks', () => {
  const log = [],
    g = new Combat((name, a) => {
      if (name === 'start') log.push(a.id)
    })
  run(g, 1.43, true)
  assert.deepEqual(log.slice(0, 3), ['a', 'b', 'c'])
  assert.equal(g.hits, 3)
})
test('Out-of-range attacks miss, movement and dash cannot cross the boundary', () => {
  const g = new Combat(() => {})
  run(g, 4, false, 0, 1)
  assert.ok(g.distance <= 10.901)
  g.press('attack')
  run(g, 0.64)
  assert.equal(g.total, 0)
  g.press('dash')
  run(g, 0.65)
  assert.ok(g.distance <= 10.901)
})
test('Recovery and cooldown are independent and queued input never interrupts ultimate', () => {
  const g = new Combat(() => {})
  g.hp = 2
  g.press('r')
  run(g, 2.6)
  assert.equal(g.hp, 0)
  g.press('q')
  run(g, 2)
  assert.equal(g.hp, maxHP)
  assert.equal(g.action, null)
  g.press('r')
  assert.equal(g.action, null)
  run(g, 8)
  g.press('r')
  assert.equal(g.action.id, 'r')
})
test('Heavenfall crosses the arena from the far boundary before the wing reveal ends', () => {
  const g = new Combat(() => {})
  g.z = 10.9
  g.x = 0
  g.press('r')
  run(g, 1.6)
  assert.ok(Math.abs(g.distance - 2.68) < 0.0001)
  run(g, 2.6)
  assert.equal(g.hits, 2)
})
for (const hz of [30, 60, 144]) {
  test('Footfalls follow the running cycle and stop at the rim at ' + hz + ' Hz', () => {
    const steps = []
    const g = new Combat((name, side) => {
      if (name === 'step') steps.push([side, g.time])
    })
    run(g, 3.7, false, 0, -1, hz)
    assert.equal(steps.length, 10)
    for (let i = 0; i < steps.length; i++) {
      assert.equal(steps[i][0], i % 2 === 0 ? 'left' : 'right')
      if (i > 0) assert.ok(Math.abs(steps[i][1] - steps[i - 1][1] - 0.276) < 1 / hz + 0.009)
    }
    run(g, 2, false, 0, -1, hz)
    assert.equal(steps.length, 10)
    // Forward input still slides tangentially along the round edge. Release before checking idle.
    run(g, 0.6, false, 0, 0, hz)
    assert.equal(g.gait.phase, 0)
  })
}
test('No running sounds during dash, recovery or while idle', () => {
  const steps = []
  const g = new Combat((name) => {
    if (name === 'step') steps.push(g.time)
  })
  run(g, 0.5, false, 0, -1)
  const n = steps.length
  assert.ok(n > 0)
  g.press('dash')
  run(g, 0.7)
  g.press('q')
  run(g, 1.4)
  run(g, 1)
  assert.equal(steps.length, n)
})

test('Pushing directly against the boundary cannot produce footsteps', () => {
  const g = new Combat((name) => assert.notEqual(name, 'step'))
  g.x = 0
  g.z = 10.9
  run(g, 2, false, 0, 1)
  assert.equal(g.gait.phase, 0)
})
for (const hz of [30, 60, 144]) {
  test('Nightbloom hits and audio markers once per swing at ' + hz + ' Hz', () => {
    for (const [key, count] of [
      ['q', 2],
      ['e', 7],
      ['f', 4],
      ['r', 3],
    ]) {
      const hits = [],
        cues = []
      const g = new Combat((name, payload) => {
        if (name === 'hit') hits.push([payload.a.t, payload.a.sword])
        if (name === 'cue') cues.push([g.action.t, payload[0]])
      }, 'nightbloom')
      const m = g.moves[key]
      g.press(key)
      run(g, 5, false, 0, 0, hz)
      assert.equal(hits.length, count)
      hits.forEach(([t, kit], i) => assert.ok(kit && Math.abs(t - m.hit[i]) < 1 / hz + 1e-6))
      assert.equal(cues.length, m.cues.length)
      for (const [idx, [time, name]] of cues.entries()) {
        assert.equal(name, m.cues[idx][1])
        assert.ok(Math.abs(time - m.cues[idx][0]) <= 1 / hz + 1e-6)
      }
      assert.equal(g.hp, maxHP - g.total)
      assert.equal(g.action, null)
    }
  })
}
test('Style request waits for ultimate, preserves cooldowns, can be withdrawn and shares dash', () => {
  const g = new Combat(() => {}, 'nightbloom')
  g.press('r')
  run(g, 1.36)
  g.press('swap')
  assert.ok(g.sword && g.pendingSwap)
  g.press('q')
  run(g, 3.7)
  assert.ok(!g.sword && !g.pendingSwap && !g.action)
  assert.equal(g.cd.r, 0)
  g.press('q')
  g.press('swap')
  g.press('swap')
  run(g, 1.26)
  assert.ok(!g.sword && g.cd.q > 0)
  g.press('swap')
  assert.ok(g.twin && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.lunar && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.spear && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.hammer && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.glass && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.corsair && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.bow && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.viridia && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.staff && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.cinder && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.vesper && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.tide && g.cd.r === 0)
  g.press('swap')
  assert.ok(g.sword && g.cd.r > 0 && g.cd.q === 0)
  g.press('r')
  assert.equal(g.action, null)
  g.press('dash')
  g.press('swap')
  run(g, 0.5)
  assert.ok(!g.sword && g.cd.dash > 0)
})
test('Nightbloom three-hit chain and long-distance contact', () => {
  const hits = []
  const g = new Combat((event, data) => {
    if (event === 'hit') hits.push(data.a.id)
  }, 'nightbloom')
  run(g, 1.6, true)
  assert.deepEqual(hits.slice(0, 3), ['a', 'b', 'c'])
  for (const key of ['q', 'e', 'f', 'r']) {
    let count = 0
    const arena = new Combat((event) => {
      if (event === 'hit') count++
    }, 'nightbloom')
    arena.x = 10.9
    arena.z = 0
    arena.press(key)
    run(arena, 5)
    assert.equal(count, arena.moves[key].hit.length)
  }
})
for (const hz of [30, 60, 144]) {
  test('Tideglass hit and audio timing at close and far range at ' + hz + ' Hz', () => {
    for (const [id, count] of Object.entries({ a: 1, b: 1, c: 1, q: 2, e: 3, f: 8, r: 3 })) {
      for (const distance of [1.29, 10.9]) {
        const hits = [],
          cues = []
        const g = new Combat((type, data) => {
          if (type === 'hit') hits.push([data.a.t, data.a.tide, data.big])
          if (type === 'cue') cues.push([g.action.t, data[0]])
        }, 'tideglass')
        g.z = distance
        g.x = 0
        const spec = g.moves[id]
        g.press(id)
        run(g, 5.5, false, 0, 0, hz)
        assert.equal(hits.length, count)
        assert.equal(cues.length, spec.cues.length)
        assert.equal(g.action, null)
        assert.equal(maxHP - g.hp, g.total)
        assert.equal(hits.filter((h) => h[2]).length, id === 'r' ? 1 : 0)
        hits.forEach(([t, tide], i) => assert(tide && Math.abs(t - spec.hit[i]) <= 1 / hz + 0.00001))
        cues.forEach(([t, name], i) => {
          assert.equal(name, spec.cues[i][1])
          assert(Math.abs(t - spec.cues[i][0]) <= 1 / hz + 0.00001)
        })
        if (spec.retreat) assert(Math.abs(g.distance - Math.max(distance, spec.retreat)) < 0.00001)
      }
    }
  })
}
test('Tideglass ranged combo and style changes retain cooldowns and share dash', () => {
  const starts = []
  const g = new Combat((ev, a) => {
    if (ev === 'start') starts.push(a.id)
  }, 'tideglass')
  g.z = 10.9
  g.x = 0
  run(g, 1.52, true)
  assert.deepEqual(starts, ['a', 'b', 'c'])
  assert.equal(g.hits, 3)
  run(g, 0.9)
  g.press('r')
  run(g, 1.8)
  g.press('swap')
  assert(g.tide && g.pendingSwap)
  run(g, 3.75)
  assert(g.sword && !g.action && g.cd.r === 0)
  g.press('swap')
  assert.equal(g.kit, 'skyweaver')
  g.press('dash')
  g.press('swap')
  run(g, 0.49)
  assert(g.twin && g.cd.dash > 0)
  g.press('swap')
  assert(g.lunar && g.cd.dash > 0)
  g.press('swap')
  assert(g.spear && g.cd.dash > 0)
  g.press('swap')
  assert(g.hammer && g.cd.dash > 0)
  g.press('swap')
  assert(g.glass && g.cd.dash > 0)
  g.press('swap')
  assert(g.corsair && g.cd.dash > 0)
  g.press('swap')
  assert(g.bow && g.cd.dash > 0)
  g.press('swap')
  assert(g.viridia && g.cd.dash > 0)
  g.press('swap')
  assert(g.staff && g.cd.dash > 0)
  g.press('swap')
  assert(g.cinder && g.cd.dash > 0)
  g.press('swap')
  assert(g.vesper && g.cd.dash > 0)
  g.press('swap')
  assert(g.tide && g.cd.dash > 0 && g.cd.r > 0)
})

for (const hz of [30, 60, 144]) {
  test('Vesper casts, notes and hits at ' + hz + ' Hz', () => {
    for (const [id, count] of Object.entries({ a: 1, b: 1, c: 1, q: 3, e: 6, f: 5, r: 4 })) {
      for (const distance of [1.29, 4.4, 10.9]) {
        const hits = [],
          cues = []
        const g = new Combat((type, data) => {
          if (type === 'hit') hits.push([data.a.t, data.a.vesper, data.big, data.rapid])
          if (type === 'cue') cues.push([g.action.t, ...data])
        }, 'vesper')
        g.z = distance
        g.x = 0
        const m = g.moves[id]
        g.press(id)
        run(g, m.length + 0.52, false, 0, 0, hz)
        assert.equal(g.action, null)
        assert.equal(g.hits, count)
        assert.equal(hits.length, count)
        assert.equal(g.total, maxHP - g.hp)
        assert.equal(cues.length, m.cues.length)
        assert.equal(hits.filter((x) => x[2]).length, id === 'r' ? 1 : 0)
        assert.equal(hits.filter((x) => x[3]).length, m.rapidUntil ?? 0)
        hits.forEach(([t, kit], i) => assert(kit && Math.abs(t - m.hit[i]) <= 1 / hz + 0.00001))
        cues.forEach(([t, ...sound], i) => {
          const [at, ...expected] = m.cues[i]
          assert.deepEqual(sound, expected)
          assert(Math.abs(t - at) <= 1 / hz + 0.00001)
        })
        for (const [at, key] of m.notes) {
          assert(key >= 0 && key < 7)
          assert(m.cues.some(([time, name]) => time === at && name === 'lyre'))
        }
        if (id === 'f') assert(Math.abs(g.distance - Math.max(4.2, distance)) < 0.001)
      }
    }
  })
}
test('Vesper combo, queue, separate cooldowns and common dash', () => {
  const events = []
  const g = new Combat((event, data) => {
    if (event === 'start') events.push(data.id)
  }, 'vesper')
  run(g, 1.42, true)
  assert.deepEqual(events, ['a', 'b', 'c'])
  run(g, 0.82)
  g.press('r')
  run(g, 0.8)
  g.press('swap')
  g.press('swap')
  assert(!g.pendingSwap)
  g.press('swap')
  run(g, 5.04)
  for (const kit of ['tideglass', 'nightbloom', 'skyweaver', 'kasane', 'lunarch', 'skymeasure', 'fulmen', 'zephyr', 'undertow', 'vela', 'viridia', 'aporia', 'cindermaw']) {
    assert.equal(g.kit, kit)
    assert.equal(g.cd.r, 0)
    g.press('swap')
  }
  assert(g.vesper && g.cd.r > 0)
  g.press('dash')
  g.press('swap')
  run(g, 0.52)
  assert(g.tide && g.cd.dash > 0)
})

for (const hz of [30, 60, 144]) {
  test('Viridia contact timing, six stacks, empowered ticks and detonation at ' + hz + ' Hz', () => {
    for (const distance of [1.3, 10.89]) {
      const log = []
      const g = new Combat((event, d) => {
        if (event === 'hit') log.push([d.a.id, d.a.t, d.i, d.spent])
        if (event === 'poison') log.push(['tick', d.power, d.enhanced])
      }, 'viridia')
      g.x = 0
      g.z = distance
      const play = (id) => {
        g.press(id)
        for (let i = 0; i < 6 * hz && g.action; i++) g.tick(1 / hz, 0, 0, false)
        const hits = log.filter((row) => row[0] === id)
        assert.equal(hits.length, g.moves[id].hit.length)
        for (const [, t, i] of hits) assert.ok(Math.abs(t - g.moves[id].hit[i]) <= 1 / hz + 1e-6)
      }
      play('q')
      assert.equal(g.venom.stacks, 2)
      play('e')
      assert.equal(g.venom.stacks, 3)
      play('f')
      assert(g.distance >= 4.599)
      assert.equal(g.venom.stacks, 6)
      play('r')
      assert(log.some(([k, v, boost]) => k === 'tick' && v === 768 && boost))
      assert.equal(g.venom.stacks, 0)
      assert.equal(log.at(-1)[3], 6)
      assert.equal(g.hp, maxHP - g.total)
      const sum = g.total
      run(g, 5, false, 0, 0, hz)
      assert.equal(g.total, sum)
    }
  })
  test('Viridia periodic damage is independent of hitstop and persists on swap at ' + hz + ' Hz', () => {
    const dots = []
    const g = new Combat((event, data) => {
      if (event === 'poison') dots.push(data.power)
    }, 'viridia')
    g.press('a')
    g.press('swap')
    run(g, 1, false, 0, 0, hz)
    assert(g.staff && g.venom.stacks === 1)
    g.press('swap')
    assert(g.cinder && g.venom.stacks === 1)
    g.press('swap')
    assert(g.vesper && g.venom.stacks === 1)
    const t = g.time
    g.tick(0, 0, 0, false)
    assert.equal(g.time, t)
    run(g, 5, false, 0, 0, hz)
    assert.deepEqual(dots, Array(6).fill(64))
    assert.equal(g.venom.stacks, 0)
    assert.equal(g.total, 312 + 384)
  })
}
test('Viridia cannot damage the next dummy or carry stacks between resets', () => {
  const g = new Combat(() => {}, 'viridia')
  g.hp = 320
  g.press('a')
  run(g, 1.3)
  assert.ok(g.restore && !g.venom.stacks && !g.venom.wellUntil)
  run(g, 5)
  assert.equal(g.hp, maxHP)
  g.press('r')
  run(g, 5.75)
  assert(!g.venom.stacks && g.total > 10000)
})
test('Six-stack cap, no application on missed casts and no tick drift on refresh', () => {
  const g = new Combat(() => {}, 'viridia')
  g.x = 20
  g.press('a')
  g.tick(0.35, 0, 0, false)
  assert.equal(g.venom.stacks, 0)
  run(g, 0.4)
  g.press('q')
  run(g, 0.57)
  const next = g.venom.next
  run(g, 0.343)
  assert.equal(g.venom.next, next)
  run(g, 5, true)
  assert.equal(g.venom.stacks, 6)
})

for (const hz of [30, 60, 144]) {
  test('Cindermaw combo and contacts at ' + hz + ' Hz', () => {
    const events = [],
      cues = []
    const g = new Combat((type, data) => {
      if (type === 'hit') events.push([data.a.id, data.i, data.a.t])
      if (type === 'cue') cues.push(data[0])
    }, 'cindermaw')
    g.z = 10.7
    g.x = 0
    for (const [key, hits, embers] of [
      ['q', 2, 2],
      ['e', 5, 3],
      ['f', 2, 0],
      ['r', 3, 0],
    ]) {
      g.press(key)
      run(g, g.moves[key].length + 0.31, false, 0, 0, hz)
      assert.equal(g.action, null)
      assert.equal(g.embers, embers)
      const landed = events.filter(([id]) => id === key)
      assert.equal(landed.length, hits)
      for (const [, i, t] of landed) assert.ok(Math.abs(t - g.moves[key].hit[i]) <= 1 / hz + 1e-8)
      assert.equal(cues.splice(0).length, g.moves[key].cues.length)
    }
    assert.equal(g.total, maxHP - g.hp)
    assert.equal(events.length, 12)
    run(g, 1.21, true, 0, 0, hz)
    assert.deepEqual(
      events.slice(12).map(([id]) => id),
      ['a', 'b', 'c'],
    )
    assert.equal(g.embers, 3)
  })
}
test('Embers require confirmed hits, survive a swap and are spent once on both Kilnfall impacts', () => {
  const g = new Combat(() => {}, 'cindermaw')
  g.x = 0
  g.z = 10.8
  g.press('e')
  run(g, 1.8)
  assert.equal(g.embers, 0)
  g.press('q')
  g.press('swap')
  run(g, 1.22)
  assert.equal(g.embers, 2)
  assert(g.vesper)
  while (!g.cinder) g.press('swap')
  assert(g.cd.q > 0)
  g.z = 10.8
  g.press('f')
  run(g, 1.8)
  assert.equal(g.embers, 2)
  for (let count = 0; count <= 3; count++) {
    const powers = []
    const testGame = new Combat((type, d) => {
      if (type === 'hit') powers.push(d.power)
    }, 'cindermaw')
    testGame.embers = count
    testGame.press('f')
    run(testGame, 2)
    const base = 1850 * (1 + 0.27 * count)
    assert.deepEqual(powers, [Math.round(base), Math.round(base * 0.63 * 1.015)])
    assert.equal(testGame.embers, 0)
  }
})

test('Only Skyweaver gets G, and its cooldown survives a style change', () => {
  const g = new Combat(() => {})
  for (const kit of kits) {
    if (kit === 'skyweaver') continue
    g.selectKit(kit)
    g.press('g')
    assert.equal(g.action, null, kit)
    g.press('q')
    g.press('g')
    assert.equal(g.next, null, kit)
    run(g, 4)
  }
  g.selectKit('skyweaver')
  g.press('g')
  assert.equal(g.cd.g, 7)
  run(g, 2.1)
  assert.ok(g.selectKit('viridia'))
  run(g, 2)
  g.selectKit('skyweaver')
  g.press('g')
  assert.equal(g.action, null)
  run(g, 3.5)
  g.press('g')
  assert.equal(g.action.id, 'g')
})

test('Thunderweave cues match damage at each stroke, with a dodge exit between them', () => {
  for (const dodge of [false, true]) {
    const events = []
    const g = new Combat((name, data) => {
      if (name === 'cue' && data[0].startsWith('sw_')) events.push([data[0], g.action.t])
      if (name === 'hit') events.push([data.power, data.a.t])
    })
    g.press('g')
    run(g, 0.77)
    if (dodge) g.press('dash')
    run(g, 1.4)
    assert.deepEqual(
      events.map(([id]) => id),
      dodge
        ? ['sw_draw', 'sw_bolt', 900]
        : ['sw_draw', 'sw_bolt', 900, 'sw_echo', 761, 'sw_rip', 773, 'sw_split', 1254],
    )
    for (let i = 1; i < events.length; i += 2) {
      assert.equal(events[i][1], events[i + 1][1])
      assert.ok(Math.abs(events[i][1] - g.moves.g.hit[(i - 1) / 2]) <= 1 / 120)
    }
    assert.equal(g.action, null)
  }
})
