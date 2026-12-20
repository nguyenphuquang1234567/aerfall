import * as T from 'three'

// Four matching convex masonry cells. Planes go through the original triangles,
// including mullions, glazing, awnings, balcony rails and raised ornament.
const corners = [
  [-1.8, -1.8],
  [1.8, -1.8],
  [1.8, 1.8],
  [-1.8, 1.8],
]
const seams = [
  [-0.63, -1.8],
  [1.8, -0.38],
  [0.76, 1.8],
  [-1.8, 0.71],
]
export const split = ['arcade', 'shop', 'balcony', 'lancet', 'floor']
export const cells = corners.map((corner, i) => {
  const points = [corner, seams[i], [0.21, 0.14], seams[(i + 3) % 4]]
  const center = points.reduce((p, [x, y]) => p.add(new T.Vector3(x / 4, y / 4, 0)), new T.Vector3())
  const hull = []
  for (const [x, y] of points)
    for (const z of [-0.28, 0.28]) hull.push((x - center.x) * 0.985, (y - center.y) * 0.985, z)
  return { center, points, hull: Float32Array.from(hull) }
})
function clip(poly, a, b) {
  const side = (v) => (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])
  const res = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i],
      q = poly[(i + 1) % poly.length],
      d = side(p),
      e = side(q)
    if (d >= 0) res.push(p)
    if (d < 0 !== e < 0) res.push(p.map((v, j) => v + ((q[j] - v) * d) / (d - e)))
  }
  return res
}
export function cutFacade(source, cell) {
  if (cell.flat) {
    const planar = source
      .clone()
      .rotateX(Math.PI / 2)
      .scale(1 / 1.49, 1 / 1.49, 1 / 0.47)
    const g = cutFacade(planar, cell.flat)
      .scale(1.49, 1.49, 0.47)
      .rotateX(-Math.PI / 2)
    planar.dispose()
    return g
  }
  const { position, normal, color } = source.attributes,
    index = source.index.array,
    vertices = [],
    normals = [],
    colours = []
  const { center, points } = cell
  const vertex = (i) => [
    position.getX(i),
    position.getY(i),
    position.getZ(i),
    normal.getX(i),
    normal.getY(i),
    normal.getZ(i),
    color.getX(i),
    color.getY(i),
    color.getZ(i),
    color.getW(i),
  ]
  function emit(v) {
    vertices.push(v[0] - center.x, v[1] - center.y, v[2])
    normals.push(v[3], v[4], v[5])
    colours.push(v[6], v[7], v[8], v[9])
  }
  for (let i = 0; i < index.length; i += 3) {
    let poly = [vertex(index[i]), vertex(index[i + 1]), vertex(index[i + 2])]
    for (let j = 1; j <= 2; j++) poly = clip(poly, points[j], points[j + 1])
    for (let j = 2; j < poly.length; j++) {
      emit(poly[0])
      emit(poly[j - 1])
      emit(poly[j])
    }
  }
  for (let j = 1; j <= 2; j++) {
    const [x, y] = points[j],
      [a, b] = points[j + 1],
      l = Math.hypot(x - a, y - b)
    for (const [u, v, z] of [
      [x, y, -1],
      [a, b, -1],
      [a, b, 1],
      [x, y, -1],
      [a, b, 1],
      [x, y, 1],
    ]) {
      emit([u, v, 0.29 * z, (b - y) / l, (x - a) / l, 0, 0.41, 0.19, 0.089, 0])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
  return g
}

// The same cut in horizontal coordinates, with a thinner, wider core for floors.
export const floors = cells.map((c) => {
  const hull = new Float32Array(c.hull.length)
  for (let i = 0; i < hull.length; i += 3) {
    hull[i] = c.hull[i] * 1.49
    hull[i + 1] = c.hull[i + 2] * 0.47
    hull[i + 2] = -c.hull[i + 1] * 1.49
  }
  return { hull, center: new T.Vector3(c.center.x * 1.49, 0, -c.center.y * 1.49), flat: c }
})
export const cellsFor = (kind) => (kind === 'floor' ? floors : cells)
