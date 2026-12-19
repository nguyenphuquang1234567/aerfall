// A dead sovereign whose throne, armour and ribcage have fused.
// 0 breast, 1 reliquary mask, 2–13 four arms, 14 suspended sword.
import * as T from 'three'
import { carver } from './regalia'
import { armour, pair, patina } from './legion'
import { smooth as s, lerp } from '../combat'
import { sentenceAt } from './kingdom'
const { iron, onyx, gold, edge, bone, steel, silk, velvet, coal, blood, ember } = patina
const { sin, cos, PI, abs, max, min } = Math
function crown(b) {
  const { loft, leaf, seam, stud } = b
  // Mask has two shells. Recessed sockets, cheekbones, sagittal ridge,
  // a barred lower jaw, and a circlet of chased gold above the brow.
  loft(
    onyx,
    [
      [-1.87, 0.42, 0.41],
      [-1.4, 0.82, 0.83],
      [-0.31, 1.39, 1.01],
      [0.78, 1.48, 1.19],
      [1.46, 0.99, 0.85],
      [1.71, 0.04, 0.04],
    ],
    0.029,
    32,
  )
  loft(
    bone,
    [
      [-1.68, 0.29, 0.47, 0.42],
      [-1.37, 0.62, 0.61, 0.46],
      [-0.83, 0.74, 0.7, 0.53],
      [-0.59, 1.13, 0.811, 0.43],
      [0.07, 1.19, 0.96, 0.32],
      [0.84, 1.19, 0.81, 0.31],
      [1.13, 0.7, 0.59, 0.19],
    ],
    0.009,
    36,
  )
  for (const h of pair) {
    stud(coal, h * 0.59, -0.104, 1.12, 0.534, 0.333, 0.226)
    leaf(
      coal,
      [
        [h * 0.11, -0.203, 1.323],
        [h * 0.642, 0.046, 1.448],
        [h * 1.31, 0.34, 0.82],
      ],
      0.36,
      [0, 1, 0],
      [0, 0, 1],
      0.082,
    )
    leaf(
      ember,
      [
        [h * 0.178, -0.209, 1.429],
        [h * 0.557, -0.143, 1.49],
        [h * 1.08, 0.18, 1.18],
      ],
      0.081,
      [0, 1, 0],
      [0, 0, 1],
      0.028,
    )
    leaf(
      bone,
      [
        [h * 0.28, -0.487, 1.29],
        [h * 1.36, -0.537, 1.14],
        [h * 1.24, 0.467, 0.721],
      ],
      0.178,
      [0, 1, 0],
      [0, 0, 1],
      0.133,
    )
    seam(
      gold,
      [
        [h * 0.078, -0.051, 1.429],
        [h * 0.61, 0.321, 1.335],
        [h * 1.44, 0.53, 0.714],
      ],
      0.108,
    )
    leaf(
      coal,
      [
        [h * 0.032, -0.28, 1.35],
        [h * 0.061, -0.576, 1.357],
        [h * 0.169, -0.728, 1.302],
      ],
      0.087,
    )
    leaf(
      bone,
      [
        [h * 0.86, -0.56, 1.23],
        [h * 0.935, -1.44, 1.42],
        [h * 0.48, -2.15, 1.17],
      ],
      0.174,
      [1, 0, 0],
      [0, 0, 1],
      0.138,
      13,
    )
    leaf(
      gold,
      [
        [h * 1.06, -0.35, 1.04],
        [h * 1.07, -1.31, 1.23],
        [h * 0.514, -2.18, 1.16],
      ],
      0.08,
      [1, 0, 0],
      [0, 0, 1],
      0.072,
      13,
    )
    for (let i = 0; i < 5; i++) {
      const x = h * (0.078 + 0.134 * i)
      seam(
        coal,
        [
          [x, -0.823 + 0.027 * i, 1.261 - 0.011 * i * i],
          [x, -1.14, 1.22 - 0.009 * i * i],
          [x * 0.68, -1.62, 1.001 - 0.009 * i * i],
        ],
        0.053,
        6,
        0.44,
      )
    }
    for (let i = 0; i < 4; i++) {
      const z = 0.45 - i * 0.44
      const path = [
        [h * 1.05, -0.89, z],
        [h * (1.91 + i * 0.16), 0.32, z],
        [h * (1.57 + i * 0.63), 2.33 - 0.28 * i, z - 0.41],
      ]
      leaf(i % 2 ? steel : iron, path, 0.421, [1, 0, 0], [0, 0, 1], 0.24, 16)
      seam(gold, path, 0.065, 13, 0.08)
    }
    seam(
      edge,
      [
        [h * 1.24, -0.25, 0.66],
        [h * 1.46, -2.14, 0.65],
        [h * 0.37, -2.79, 1.31],
      ],
      0.056,
    )
    stud(blood, h * 1.32, -0.71, 0.74, 0.14, 0.28, 0.18)
  }
  loft(
    gold,
    [
      [0.452, 1.43, 1.28, 0, 1, 0.27],
      [0.601, 1.53, 1.31, 0, 0.86, 0.191],
      [1.014, 1.47, 1.22],
      [1.13, 1.56, 1.28],
    ],
    0.06,
    40,
  )
  for (let j = 0; j < 13; j++) {
    const a = (2 * PI * j) / 13,
      x = sin(a),
      z = cos(a),
      h = 1.64 + 0.81 * cos(a * 5) + 0.7 * max(0, z)
    const path = [
      [1.39 * x, 0.76, 1.24 * z],
      [1.76 * x, 1.62, 1.58 * z],
      [2.05 * x, 1.01 + h, 1.84 * z],
    ]
    leaf(gold, path, 0.399, [z, 0, -x], [x, 0, z], 0.172, 14)
    leaf(
      velvet,
      path.map(([X, Y, Z]) => [X + 0.083 * x, Y + 0.02, Z + 0.083 * z]),
      0.174,
      [z, 0, -x],
      [x, 0, z],
      0.161,
      13,
    )
    stud(edge, x * 1.64, 1.195, z * 1.48, 0.091, 0.148, 0.091)
  }
  leaf(
    gold,
    [
      [0, -0.304, 1.4],
      [0, 0.96, 1.76],
      [0, 2.11, 1.611],
    ],
    0.244,
    [1, 0, 0],
    [0, 0, 1],
    0.21,
  )
  stud(blood, 0, 0.777, 1.802, 0.164, 0.302, 0.092)
}
function gauntlet(b, h, j, rear) {
  const { bind, loft, stud, leaf, seam } = b
  bind(j)
  loft(
    iron,
    [
      [0, 0.73, 0.76],
      [0.21, 1.02, 0.96],
      [0.89, 0.64, 0.665],
      [1, 0.72, 0.732],
    ],
    0.087,
    20,
  )
  for (let i = 0; i < 3; i++) {
    const y = 0.13 + i * 0.11,
      r = (rear ? 1.25 : 1.77) - i * 0.2
    loft(
      i === 1 ? onyx : steel,
      [
        [y - 0.22, 0.23, 0.22],
        [y - 0.131, r * 0.81, r * 0.71],
        [y, r, r * 0.86, 0, 0.73, 0.114],
        [y + 0.044, r * 0.9, r * 0.72, 0, 0.74, 0.125],
      ],
      0.06,
      24,
    )
    loft(
      gold,
      [
        [y - 0.031, r * 1.01, r * 0.89, 0, 1, 0.119],
        [y + 0.019, r, r * 0.86, 0, 1, 0.124],
      ],
      0.06,
      24,
    )
  }
  bind(j + 1)
  loft(
    onyx,
    [
      [-0.03, 0.68, 0.672],
      [0.17, 1.12, 1.04],
      [0.52, 1, 0.901],
      [0.98, 0.61, 0.67],
    ],
    0.104,
    24,
  )
  for (let i = 0; i < 4; i++) {
    const v = 0.32 + i * 0.204,
      r = 1.26 - 0.147 * i
    loft(
      steel,
      [
        [v - 0.221, r * 0.72, r * 0.69],
        [v - 0.032, r, r * 0.96, 0, 1, 0.127],
        [v, r * 0.9, r * 0.86, 0, 0.86, 0.11],
      ],
      0.066,
      24,
    )
    loft(
      gold,
      [
        [v - 0.06, r * 1.014, r * 0.983, 0, 1, 0.127],
        [v - 0.02, r, r * 0.959, 0, 1, 0.131],
      ],
      0.066,
      24,
    )
  }
  bind(j + 2)
  loft(
    iron,
    [
      [-0.84, 0.57, 0.61],
      [-0.45, 1.04, 0.83],
      [0.33, 1.061, 0.782],
      [0.85, 0.68, 0.65],
      [1.11, 0.47, 0.46],
    ],
    0.06,
    22,
  )
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * 0.467,
      y = -0.24 - 0.135 * cos(k * 2.05)
    stud(steel, x, y, 0.611, 0.265, 0.566, 0.426)
    stud(gold, x, y - 0.369, 0.684, 0.261, 0.12, 0.32)
    stud(iron, x, y - 0.614, 0.612, 0.272, 0.36, 0.359)
    leaf(
      bone,
      [
        [x, y - 0.645, 0.863],
        [x, y - 1.065, 0.9],
        [x * 0.9, y - 1.197, 0.053],
      ],
      0.204,
      [1, 0, 0],
      [0, 0, 1],
      0.176,
    )
  }
  seam(
    steel,
    [
      [-h * 0.87, 0.306, 0.436],
      [-h * 1.27, -0.451, 1.308],
      [h * 0.074, -0.57, 1.068],
    ],
    0.345,
    12,
    0.56,
  )
  stud(blood, 0, 0.411, 0.804, 0.281, 0.354, 0.152)
}
function guillotine(b) {
  const { loft, leaf, seam, bind, stud } = b
  bind(14)
  // Tang is fixed between the two hands. A bifurcated fuller extends
  // down a long cathedral lancet, flanked by feathered quillons.
  loft(
    gold,
    [
      [-3.37, 0.032, 0.032],
      [-2.83, 0.538, 0.532],
      [-2.33, 0.317, 0.317],
      [1.54, 0.323, 0.323],
      [1.86, 0.756, 0.437],
      [2.16, 0.747, 0.522],
    ],
    0.048,
    16,
  )
  for (let i = 0; i < 13; i++)
    loft(
      onyx,
      [
        [-2.3 + i * 0.293, 0.345, 0.345],
        [-2.05 + i * 0.293, 0.359, 0.359],
      ],
      0.025,
      16,
    )
  loft(
    steel,
    [
      [1.82, 1.27, 0.47],
      [3.24, 1.91, 0.53],
      [5.74, 1.55, 0.51],
      [18.16, 1.17, 0.37],
      [22.1, 0.013, 0.042],
    ],
    0,
    4,
  )
  for (const h of pair) {
    leaf(
      coal,
      [
        [0, 1.79, h * 0.52],
        [0, 9.89, h * 0.654],
        [0, 21.36, h * 0.11],
      ],
      1.25,
      [1, 0, 0],
      [0, 0, h],
      0.064,
      28,
    )
    leaf(
      blood,
      [
        [0, 1.95, h * 0.626],
        [0, 10.4, h * 0.733],
        [0, 21.35, h * 0.111],
      ],
      0.617,
      [1, 0, 0],
      [0, 0, h],
      0.077,
      28,
    )
    for (let j = 0; j < 7; j++) {
      const width = 0.683 - j * 0.042,
        y = 3.16 + j * 2.18
      for (const k of pair)
        seam(
          gold,
          [
            [0, y, h * (0.732 - j * 0.029)],
            [k * width, y + 0.81, h * (0.726 - j * 0.026)],
            [0, y + 1.87, h * (0.735 - j * 0.032)],
          ],
          0.066,
          7,
          0.62,
        )
    }
    seam(
      ember,
      [
        [0, 2.4, h * 0.722],
        [0, 8.4, h * 0.84],
        [0, 20.4, h * 0.221],
      ],
      0.059,
      18,
      0.12,
    )
    for (const k of pair) {
      seam(
        edge,
        [
          [k * 1.63, 2.96, h * 0.1],
          [k * 1.34, 14.6, h * 0.09],
          [k * 0.11, 21.9, h * 0.039],
        ],
        0.116,
        15,
        0.26,
      )
      for (let i = 0; i < 4; i++) {
        const y = 1.55 + i * 0.48
        leaf(
          i % 2 ? steel : gold,
          [
            [0, y, h * 0.37],
            [k * 2.71, y - 1.26, h * 0.53],
            [k * (4.37 - 0.61 * i), y + 0.82, h * 0.17],
          ],
          0.546,
          [0, 1, 0],
          [0, 0, h],
          0.371,
          12,
        )
      }
    }
    stud(gold, 0, 2, h * 0.51, 0.697, 0.974, 0.31)
    stud(blood, 0, 2, h * 0.76, 0.426, 0.665, 0.173)
  }
}
function sculpture() {
  const b = carver(),
    { loft, leaf, seam, stud, patch, bind } = b
  loft(
    onyx,
    [
      [-9, 5.43, 3.2],
      [-4, 2.11, 1.92],
      [-2, 1.75, 1.7],
      [1, 3.44, 2.15],
      [2.58, 4.26, 1.94],
      [3.49, 2.05, 1.49],
      [3.78, 1.16, 1.18],
    ],
    0.083,
    36,
  )
  for (const h of pair) {
    for (let i = 0; i < 6; i++) {
      const y = 2.45 - i * 0.805,
        w = 3.68 - i * 0.336
      const path = [
        [h * w, y, -0.15],
        [h * (w - 0.17), y + 0.48, 3.02],
        [h * 0.226, y - 1.224, 2.56 - i * 0.083],
      ]
      seam(i === 0 ? gold : bone, path, 0.292 - 0.017 * i, 18, 0.43)
      seam(
        steel,
        path.map(([x, y, z]) => [x, y - 0.26, z - 0.039]),
        0.137,
        17,
        0.62,
      )
    }
    // Broken funeral banners fall from an articulated high collar.
    for (let k = 0; k < 7; k++) {
      const x = 2.21 + 0.52 * k
      patch(18, 9, k % 2 ? velvet : silk, (u, v) => [
        h * (x + v * 1.42 + u * (3.4 + k * 0.39)),
        2.6 + 0.29 * k - u * (10 + 0.49 * k) + 0.42 * sin(v * 5) * u,
        -0.79 - 0.76 * v + u * u * 3.44 + 0.26 * cos(v * 11),
        0.58 + 0.27 * sin(v * 11),
        u * u * 1.9,
      ])
      const path = [
        [h * 2.04, 1.3, -1.59],
        [h * (5 + k * 0.38), 2.49, -1.91],
        [h * (4.16 + k * 1.28), 8.31 - k * 0.75, -3.22],
      ]
      leaf(k % 2 ? iron : steel, path, 0.922, [1, 0, 0], [0, 0, 1], 0.291, 17)
      seam(gold, path, 0.083, 13, 0.14)
    }
    for (let j = 0; j < 3; j++)
      seam(
        gold,
        [
          [h * (4.23 + 0.49 * j), 2.37, 0.21],
          [h * 3.3, -1.87 - j * 0.54, 3.01],
          [h * 0.22, 1.14 - j * 0.24, 2.73],
        ],
        0.046,
        22,
      )
  }
  leaf(
    gold,
    [
      [0, 3.44, 1.69],
      [0, 0.26, 4.18],
      [0, -4.22, 1.87],
    ],
    0.65,
    [1, 0, 0],
    [0, 0, 1],
    0.287,
    22,
  )
  stud(gold, 0, 1.38, 2.916, 0.76, 1.25, 0.397)
  stud(blood, 0, 1.38, 3.169, 0.556, 0.941, 0.349)
  stud(ember, 0, 1.48, 3.49, 0.071, 0.681, 0.094)
  // Articulated breast reliquary and two rows of votive chains.
  for (const h of pair) {
    for (let i = 0; i < 6; i++) {
      const z = 3.28 - 0.08 * i
      leaf(
        gold,
        [
          [h * 0.24, 1.2, z],
          [h * (1.35 + i * 0.35), 2.32 - 0.58 * i, z - 0.38],
          [h * (2.67 + i * 0.16), 2.87 - 0.58 * i, z - 1.12],
        ],
        0.132,
        [0, 1, 0],
        [0, 0, 1],
        0.093,
        15,
      )
    }
    for (let i = 0; i < 12; i++) {
      const k = i / 11
      const drop = 1.36 * sin(PI * k)
      const x = h * (0.46 + 3.8 * k),
        y = 0.44 + 1.54 * k - drop,
        z = 2.91 - 2.3 * k + 0.38 * drop
      stud(gold, x, y, z, 0.084, 0.151, 0.084)
      if (i % 3 === 1)
        leaf(
          edge,
          [
            [x, y, z],
            [x, y - 0.57, z],
            [x, y - 0.91, z],
          ],
          0.117,
          [1, 0, 0],
          [0, 0, 1],
          0.06,
        )
    }
  }
  bind(1)
  crown(b)
  for (let i = 0; i < 4; i++) gauntlet(b, i % 2 ? 1 : -1, 2 + i * 3, i >= 2)
  guillotine(b)
  return b.finish()
}
export function emperor(root, u) {
  const {
    body,
    bones,
    link,
    pose,
    u: mat,
  } = armour(root, u, sculpture(), 'The Forgotten Colossus', 0, false, true)
  const bevel = new T.Matrix4(),
    shoulder = new T.Vector3(),
    fist = new T.Vector3(),
    elbow = new T.Vector3()
  return (a, t) => {
    body.visible = t > 6.59 && t < 16.24
    if (!body.visible) return
    const lift = s(6.65, 8.64, t),
      straight = s(7.27, 8.86, t),
      d = t - sentenceAt
    const kneel = s(-0.302, 0.024, d) - 0.29 * s(0.08, 0.67, d)
    const raise = s(11.51, 13.54, t)
    const sag = s(0.47, 1.84, d)
    const first = s(-0.38, 0.021, t - 9.88) - s(0.12, 0.871, t - 9.88)
    const second = s(-0.38, 0.021, t - 11.38) - s(0.12, 0.871, t - 11.38)
    const weight = first + second
    const roll = 0.162 * a.sign * (first - second)
    const y = -6 + 12.54 * lift - 1.29 * weight - 2.09 * kneel - 6.51 * sag
    const z = -12.79 + lift + weight * 0.84 + kneel * 1.24
    mat.decay.value = s(0.34, 1.91, d)
    mat.charge.value = s(-1.62, -0.17, d) - s(0.071, 0.39, d)
    pose(
      0,
      0,
      y,
      z,
      0.59 - 0.49 * straight + 0.19 * weight + 0.314 * kneel + 0.026 * sin(t * 3.4),
      -0.58 * roll,
      roll,
    )
    fist.set(0, 4.32, 1.12).applyMatrix4(bones[0])
    pose(
      1,
      fist.x,
      fist.y,
      fist.z,
      0.82 - 0.64 * straight - 0.22 * raise + 0.47 * kneel + 0.44 * sag,
      0.84 * roll,
      0.7 * roll,
    )
    // Raise behind the mask first, then accelerate over the forehead.
    // The blade rests with its long edge on the paving at the contact.
    const swing = s(-0.46, 0.002, d)
    const pitch = -1.09 + 1.21 * raise + 1.46 * swing + 0.071 * s(0.015, 0.28, d)
    const cross = raise * (1 - s(-0.558, -0.065, d))
    pose(
      14,
      -5.75 * cross,
      lerp(y + 3.35, 15.83, raise) - 14.97 * s(-0.328, 0.007, d) - sag * 6,
      z - 4.72 + 4.91 * raise + 5.18 * swing,
      pitch,
      0,
      -1.61 * cross,
    )
    bones[14].multiply(bevel.makeRotationY(0.98 * swing))
    for (let i = 0; i < 4; i++) {
      const h = i % 2 ? 1 : -1,
        rear = i >= 2,
        j = 2 + i * 3
      const age = t - a.beats[h === a.sign ? 4 : 3]
      const pull = s(-1.26, -0.461, age) - s(-0.381, -0.039, age)
      const fall = s(-0.39, 0.007, age) - s(0.13, 0.87, age)
      const brace = s(6.63, 7.54, t - 0.166 * i)
      shoulder
        .set(h * (rear ? 2.87 : 3.85), rear ? 2.94 : 2.04, rear ? -1.17 : 0.23)
        .applyMatrix4(bones[0])
      if (rear) {
        fist.set(h * 0.596, h * 0.866 - 0.51, 0).applyMatrix4(bones[14])
        elbow.set(
          h * (6.42 + raise * 1.14) - cross * 2.78,
          y + 3.74 + raise * 3.23 - 5.81 * kneel,
          z - 0.87 + 4.88 * swing,
        )
      } else {
        fist.set(
          h * (6.58 + 0.7 * pull - 2.43 * fall + 3.86 * kneel),
          -2.89 +
            brace * 4.43 +
            straight * 2.06 +
            pull * 6.77 -
            fall * 2.19 +
            raise * 1.81 -
            3.83 * kneel -
            5.97 * sag,
          -6.44 + pull * 1.27 + fall * 6.69 + 1.51 * kneel,
        )
        elbow.set(h * (8.18 - 1.41 * fall), y + 0.51 + pull * 1.98 - fall * 2.34, z + 3.11 + fall * 2.61)
      }
      link(j, shoulder, elbow, 0.2 * h)
      link(j + 1, elbow, fist, 0.12 * h)
      pose(
        j + 2,
        fist.x,
        fist.y,
        fist.z,
        rear ? pitch - 0.8 : -0.36 + 0.51 * fall - 0.41 * pull,
        h * (rear ? -0.47 : -0.15),
        h * (rear ? -0.94 : -0.196),
      )
    }
  }
}
