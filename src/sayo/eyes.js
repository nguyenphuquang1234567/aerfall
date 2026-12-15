import { complexion } from '../rift/complexion'
import * as T from 'three'
import { smooth } from '../combat'

// Linework in bind-space millimetres, mirrored around the bridge of the nose.
function portrait(closed) {
  const canvas = document.createElement('canvas')
  canvas.width = 1280
  canvas.height = 640
  const c = canvas.getContext('2d')
  c.translate(640, 320)
  c.scale(8, 8)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    const fill = (d, color) => {
      c.fillStyle = color
      c.fill(new Path2D(d))
    }
    const oval = (x, y, r, h, color) => {
      c.beginPath()
      c.ellipse(x, y, r, h, 0, 0, Math.PI * 2)
      c.fillStyle = color
      c.fill()
    }
    fill('M10 -4 Q33 -31 59 -26 Q38 -28 21 -10Z', '#251628')
    fill('M12 -2 Q34 -22 54 -18 Q27 -16 12 -2', '#ae6964')
    if (!closed) {
      const shape = 'M11 6 Q28 -6 55 -10 Q46 15 11 6'
      fill(shape, '#fff6f2')
      c.save()
      c.clip(new Path2D(shape))
      const red = c.createLinearGradient(0, -7, 0, 10)
      red.addColorStop(0, '#240c26')
      red.addColorStop(0.4, '#8f1136')
      red.addColorStop(0.79, '#ee3334')
      red.addColorStop(1, '#ffab52')
      oval(33, 0.45, 11, 11, '#291027')
      oval(33, 0.55, 9.5, 10, red)
      oval(33, -0.2, 4.1, 7.1, '#210d21')
      fill('M12 6 Q34 -3 55 -5 L56 -14 L20 -7Z', '#23112960')
      oval(28 + side * 2, -1, 2.6, 1.8, '#fff8ea')
      oval(39, 4, 1.05, 1.25, '#ffdc99')
      c.restore()
      fill('M10 7 Q26 -9 46 -10 L59 -15 L54 -9 L60 -11 L51 1 L50 -6 Q31 -5 10 7', '#180f20')
      fill('M15 7 Q42 11 51 -2 Q46 12 15 7', '#713746')
    } else fill('M11 4 Q34 8 58 -4 L52 2 L56 2 Q32 13 11 4', '#180f20')
    fill('M49 10 L46 11 L48 12Z', '#a7343b')
    c.restore()
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function eyes(model) {
  const mat = model.getObjectByProperty('isSkinnedMesh', true).material,
    base = mat.onBeforeCompile
  const gaze = portrait(false),
    shut = portrait(true),
    lid = { value: 0 }
  mat.customProgramCacheKey = () => 'Sayo-portrait'
  mat.onBeforeCompile = (shader) => {
    base(shader)
    complexion(shader, false, gaze, shut, lid)
  }
  return (f) => {
    const u = (f.clock + 0.79) % 4.16
    lid.value =
      f.state === 'won'
        ? smooth(0.41, 0.82, f.result)
        : smooth(0, 0.078, u) * (1 - smooth(0.101, 0.206, u))
  }
}
