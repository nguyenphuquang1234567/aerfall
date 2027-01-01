// Both viewers step through Blender frames, but the ruler is in gameplay seconds.
export function elapsed(move, t = move.length) {
  return move.clock ? move.clock.elapsed(t) : t
}

export function sample(move, seconds) {
  return move.clock ? move.clock.sample(seconds) : seconds
}

export function describe(move) {
  const label = (t) => elapsed(move, t).toFixed(2) + 's'
  const hits = move.hit.map((t) => `f${Math.round(t * 60)} (${label(t)})`).join(', ')
  return `Len ${label(move.length)} (f${Math.round(move.length * 60)}) • Cancel ${label(move.cancel)} • Hits: ${hits || 'none'}`
}
