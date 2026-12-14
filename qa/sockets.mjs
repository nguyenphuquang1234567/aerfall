import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal'] })
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:5177/?mode=training')
  await page.waitForFunction(() => window.qa && !document.querySelector('#load'))
  const result = await page.evaluate(() => {
    qa.sample('', 0)
    const { obj, nodes } = qa.hero,
      m = obj.getObjectByProperty('isSkinnedMesh', true),
      p = obj.position.clone(),
      att = m.geometry.attributes,
      im = m.material.map.image
    const c = document.createElement('canvas')
    c.width = im.width
    c.height = im.height
    const ctx = c.getContext('2d')
    ctx.drawImage(im, 0, 0)
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data
    const vec = (v) => v.toArray().map((n) => Math.round(n * 1000))
    const vertices = []
    for (let i = 0; i < att.position.count; i++) {
      p.fromBufferAttribute(att.position, i)
      if (p.y < 1.3 || Math.abs(p.x) > 0.17 || p.z > 0) continue
      const offset =
        (Math.floor(att.uv.getY(i) * im.height) * im.width + Math.floor(att.uv.getX(i) * im.width)) * 4
      let [r, g, b] = pixels.slice(offset, offset + 3)
      if (r < 80 || r < g * 2 || r < b * 1.55) continue
      const xyz = vec(p)
      m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld)
      vertices.push([i, ...xyz, ...vec(obj.worldToLocal(p)), r, g, b])
    }
    return [
      Object.entries(nodes)
        .filter(([n]) => n.match(/neck|Spine|Hand|Head|Arm/) && !n.includes('Left'))
        .map(([n, b]) => [
          n,
          ...vec(obj.worldToLocal(b.getWorldPosition(p))),
          ...vec(b.axis),
          ...vec(b.position),
        ]),
      vertices,
    ]
  })
  console.log(
    result[0],
    result[1].length,
    result[1]
      .sort((a, b) => a[3] - b[3])
      .filter((v) => Math.abs(v[1]) < 38)
      .slice(0, 14),
  )
} finally {
  await browser.close()
}
