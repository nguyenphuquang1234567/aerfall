// A journal of physically distinct feats. Completing one carries between
// district resets. Free play never locks a spell behind an achievement.
export function ledger(c) {
  const feats = [
    ['Cut the strings', 'Break a lantern cable by dropping its supporting wall.', () => c.cables > 0],
    ['Street thief', 'Pick up a moving car with The Thief’s Hand.', () => c.stolenCar],
    ['The long way down', 'Drop a tower by taking out its supports.', () => c.towerFall],
    ['The road rises', 'Tear 30 sections of paving free.', () => c.paved >= 30],
    ['Avalanche', 'Cause 60 collision breaks in a single chain.', () => c.bestChain >= 60],
    ['Held breath', 'Hold 60 pieces of rubble with Q.', () => c.stasis.size >= 60],
    ['Storm glass', 'Unleash three suspended volleys.', () => c.castsOfRain >= 3],
    ['Mercy', 'Recall three fallen citizens in one cast.', () => c.mercy >= 3],
    ['The second city', 'Restore 500 building and street sections.', () => c.rebuilt >= 500],
    ['The first light', 'Break the five bell towers.', () => c.found === 5],
    ['Clock hunter', 'Bring down five Wardens in one pursuit.', () => c.watch.kills >= 5],
    ['The last hour', 'Survive to wave six of the Night Watch.', () => c.watch.wave >= 6],
  ]
  const storage = 'vesperport.feats.1'
  let mask = 0
  try {
    mask = Number(localStorage.getItem(storage)) || 0
  } catch {}
  const has = (i) => !!(mask & (1 << i))
  const journal = { feats, has, notice: '', until: 0, count: 0 }
  function update() {
    let count = 0
    for (let i = 0; i < feats.length; i++) {
      if (!has(i) && feats[i][2]()) {
        mask |= 1 << i
        journal.notice = feats[i][0]
        journal.until = c.time + 3.4
        try {
          localStorage.setItem(storage, String(mask))
        } catch {}
      }
      if (has(i)) count++
    }
    journal.count = count
  }
  journal.update = update
  return journal
}
