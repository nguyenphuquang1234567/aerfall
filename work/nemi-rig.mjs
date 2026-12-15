// Nemi's Meshy T3 quad export assigns part of the eyes and hair to the
// arms, shoulders and neck. Keep bind positions, UVs and finger chains intact.
export function fitNemi(doc) {
  const root = doc.getRoot()
  const prim = root.listMeshes()[0].listPrimitives()[0]
  const pos = prim.getAttribute('POSITION')
  const ids = prim.getAttribute('JOINTS_0')
  const weights = prim.getAttribute('WEIGHTS_0')
  const names = root
    .listSkins()[0]
    .listJoints()
    .map((b) => b.getName())
  const head = names.indexOf('Head')
  if (head < 0) throw Error('Missing Nemi head')
  for (let i = 0; i < pos.getCount(); i++) {
    const [x, y] = pos.getElement(i, [])
    if (y > 1.5 && Math.abs(x) < 0.48) {
      ids.setElement(i, [head, 0, 0, 0])
      weights.setElement(i, [1, 0, 0, 0])
    } else if (y < 0.76) {
      // Two points on the inner thighs have a small cross-leg influence.
      const chain = ids.getElement(i, [])
      const w = weights.getElement(i, [])
      const other = x > 0 ? 'Right' : 'Left'
      const j = chain.indexOf(names.indexOf(other + 'UpLeg'))
      if (j < 0 || !w[j]) continue
      const own = chain.indexOf(names.indexOf((x > 0 ? 'Left' : 'Right') + 'UpLeg'))
      if (own < 0) throw Error('Unexpected thigh weights')
      w[own] += w[j]
      w[j] = 0
      weights.setElement(i, w)
    }
  }
}
