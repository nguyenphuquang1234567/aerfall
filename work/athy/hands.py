"""A continuous manifold palm with articulated digits, built in the Meshy bind space.
Units for sculpting are thousandths of the original model unit, mirrored at export.
"""

import subprocess
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix
from skimage.measure import marching_cubes


def reduce_palm(v, n, rgba, ix, wt, t, wrist):
    # An individual channel per bone preserves the gradients over the knuckles.
    # The slot numbers in ix alone do not identify a particular finger.
    skin = np.zeros((len(v), 17), dtype="f")
    np.add.at(skin, (np.arange(len(v))[:, None], ix), wt)
    skin[:, 0] *= wrist
    skin[:, -1] = 1 - wrist
    # Putting more weight on normal changes at the tips rounds the silhouette.
    tips = skin[:, 3:16:3].sum(1)
    attrs = np.column_stack((n * (1 + 1.4 * tips[:, None]), rgba, skin)).astype("<f4")
    data = (v * 0.001).astype("<f4").tobytes() + attrs.tobytes() + t.astype("<u4").tobytes()
    result = subprocess.run(
        ["node", Path(__file__).with_name("palm.mjs"), str(len(v))],
        input=data,
        stdout=subprocess.PIPE,
        check=True,
    )
    # The header gives the number of near triangles. Compact both lists together.
    indices = np.frombuffer(result.stdout, "<u4")
    used, remap = np.unique(indices[1:], return_inverse=True)
    near, far = np.split(remap.reshape(-1, 3), [indices[0]])
    return v[used], n[used], rgba[used], ix[used], wt[used], near, far


def tube_faces(rings):
    adjacent = np.roll(rings, -1, axis=0)
    top = np.roll(rings, -1, axis=1)
    corner = np.roll(adjacent, -1, axis=1)
    return np.stack((rings, adjacent, top, adjacent, corner, top), axis=-1).reshape(-1, 3)


def sculpt(names, parent, pivots):
    # Index through pinky, with the thumb set below the palm plane.
    digits = [
        (
            "Index",
            [(679, 474, 136), (701, 474, 140), (736, 473, 146), (757, 472, 150), (772, 473, 153)],
            [11.9, 10.3, 8.8, 7.9, 6.8],
        ),
        (
            "Middle",
            [(683, 475, 115), (705, 475, 116), (744, 475, 118), (766, 474, 119), (782, 475, 120)],
            [12.3, 10.8, 9.2, 8.4, 7.1],
        ),
        (
            "Ring",
            [(681, 474, 95), (702, 474, 94), (739, 474, 90), (760, 473, 87), (774, 474, 85)],
            [11.6, 10.1, 8.6, 7.6, 6.8],
        ),
        (
            "Pinky",
            [(674, 471, 78), (693, 471, 74), (720, 470, 66), (737, 469, 61), (751, 470, 57)],
            [10.3, 8.8, 7.8, 6.9, 6.15],
        ),
        (
            "Thumb",
            [(621, 467, 123), (642, 459, 137), (659, 454, 154), (678, 451, 169), (693, 451, 178)],
            [17.5, 15.6, 12.3, 10.7, 8.75],
        ),
    ]
    step = 2.45
    origin = np.array([524, 418, 30])
    grid = np.moveaxis(np.mgrid[524:810:step, 418:520:step, 30:207:step], 0, -1).astype("f")

    def union(a, b, r):
        return np.minimum(a, b) - np.maximum(0, r - np.abs(a - b)) ** 2 / (4 * r)

    def tube(pts, radii):
        val = 1.0e3
        pts = np.array(pts, dtype="f")
        for p, q, r, h in zip(pts, pts[1:], radii, radii[1:]):
            v = q - p
            f = np.clip(((grid - p) @ v) / (v @ v), 0.0, 1.0)
            delta = (grid - p) - f[..., None] * v
            val = union(val, np.sqrt(np.sum(delta * delta, -1)) - r - f * (h - r), 1.4)
        return val

    # Superelliptic transverse sections with a shallow hollow below the metacarpals.
    X, Y, Z = np.moveaxis(grid, -1, 0)
    knots = [555, 575, 603, 626, 648, 670, 683, 692, 700, 705]
    interp = lambda v: np.interp(X, knots, v)
    w = interp([26, 25, 25, 31, 39, 42, 42, 40, 34, 28])
    h = interp([21, 21, 20, 20, 19, 17, 15, 11, 5, 1])
    dz = (Z - interp([100, 101, 103, 105, 106, 107, 108, 109, 112, 113])) / w
    dy = (Y - interp([477, 477, 476, 475, 474, 473, 473, 474, 474, 474]) + dz * dz * 4) / h
    field = np.maximum(
        (np.power(abs(dz) ** 2.5 + abs(dy) ** 2.5, 0.4) - 1) * np.sqrt(h * w),
        np.maximum(X - 703, 554 - X),
    )
    for i, (_, pts, rads) in enumerate(digits):
        field = union(field, tube(pts, rads), 8.9 if i == 4 else 4.4)
    v, t, _, _ = marching_cubes(field, 0, allow_degenerate=False, gradient_direction="ascent")
    v = origin + v * step
    a, b = t.ravel(), np.roll(t, 1, axis=1).ravel()
    adj = csr_matrix((np.ones(len(a)), (a, b)), shape=(len(v), len(v)))
    adj = adj.multiply(1 / adj.sum(axis=1)).tocsr()
    for _ in range(3):
        v += 0.47 * ((adj @ v) - v)
        v -= 0.43 * ((adj @ v) - v)

    def norm(a):
        return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-8)

    def normals(v, t):
        r, s, u = v[t].transpose(1, 0, 2)
        fn = np.cross(s - r, u - r)
        n = np.zeros_like(v)
        for j in range(3):
            np.add.at(n, t[:, j], fn)
        n = norm(n)
        for _ in range(3):
            n = norm(n * 0.38 + 0.62 * (adj @ n))
        return n

    n = normals(v, t)
    if n[v[:, 1] > 490, 1].mean() < 0:
        t = t[:, ::-1]
        n = -n
    X, Y, Z = v.T
    ease = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (
        3 - 2 * np.clip((t - a) / (b - a), 0, 1)
    )
    # Soft occlusion and warm fingertips, no baked outlines between fingers.
    rgba = np.tile([1.0, 0.83, 0.74], (len(v), 1))
    ix = np.zeros((len(v), 4), dtype=int)
    wt = np.zeros_like(ix, dtype=float)
    wt[:, 0] = 1
    near = np.full(len(v), 1e4)
    details = []
    for i, (key, pts, rads) in enumerate(digits):
        for j, (p, q, r0, r1) in enumerate(zip(pts, pts[1:], rads, rads[1:])):
            p, q = np.array(p), np.array(q)
            vec = q - p
            f = np.clip((v - p) @ vec / (vec @ vec), 0, 1)
            score = np.linalg.norm(v - p - f[:, None] * vec, axis=1) - r0 - (r1 - r0) * f
            mask = score < near
            near[mask] = score[mask]
            prog = (v - p) @ vec / (vec @ vec) + j
            fields = np.stack(
                [ease(0.34, 1.42, prog), ease(1.63, 2.44, prog), ease(2.58, 3.49, prog)], axis=1
            )
            k = 1 + 3 * i
            ix[mask] = [0, k, k + 1, k + 2]
            wt[mask] = np.column_stack(
                [
                    1 - fields[:, 0],
                    fields[:, 0] - fields[:, 1],
                    fields[:, 1] - fields[:, 2],
                    fields[:, 2],
                ]
            )[mask]
            warm = (
                0.12 * ease(0.45, 1.7, prog) + 0.42 * ease(2.33, 4, prog) + 0.1 * ease(487, 451, Y)
            )
            rgba[mask] = np.array([1, 0.83, 0.74]) + warm[mask, None] * np.array(
                [-0.018, -0.36, -0.21]
            )
        # Convex, curved nail beds with a pale free edge and a specular fleck.
        end = np.array(pts[-1])
        axis = norm(end - np.array(pts[-2]))
        up = np.array([0, 1, 0]) if i != 4 else np.array([-0.15, 0.78, 0.55])
        across = norm(np.cross(axis, up))
        up = norm(np.cross(across, axis))
        c = end - axis * 3.9 + up * (rads[-1] - 0.24)
        # Keep a row at 105 degrees for the small highlight on each nail.
        rings = np.deg2rad([0, 30, 60, 90, 105, 120, 150, 180])
        A, B = len(rings) - 1, 10
        phi, theta = np.mgrid[0 : A + 1, 0:B]
        phi = rings[phi.ravel()]
        theta = 2 * np.pi * theta.ravel() / B
        a = np.cos(phi)
        b = np.sin(phi) * np.cos(theta)
        d = np.sin(phi) * np.sin(theta)
        p = c + a[:, None] * axis * 8.8 + b[:, None] * across * 4.9 + d[:, None] * up * 1.65
        ng = norm(a[:, None] * axis / 8.8 + b[:, None] * across / 4.9 + d[:, None] * up / 1.65)
        color = np.array([1.0, 0.545, 0.548]) + (
            0.37 * ease(0.37, 0.72, a) + 0.55 * np.exp(-16 * ((a + 0.28) ** 2 + (b - 0.44) ** 2))
        )[:, None] * np.array([0, 0.87, 0.89])
        ar = []
        for j in range(A):
            for m in range(B):
                h = j * B + m
                l = j * B + (m + 1) % B
                if j > 0:
                    ar.append([h, h + B, l])
                if j < A - 1:
                    ar.append([l, h + B, l + B])
        # Share each pole across the nail fan, with outward winding.
        tri = np.array(ar)[:, ::-1]
        tri[tri < B] = 0
        tri[tri >= A * B] = A * B
        use, inverse = np.unique(tri.ravel(), return_inverse=True)
        details.append(
            (p[use], ng[use], np.clip(color[use], 0, 1), inverse.reshape(-1, 3), k + 2, None)
        )
    for _ in range(3):
        rgba = rgba * 0.55 + (adj @ rgba) * 0.45
    v, n, rgba, ix, wt, t, far = reduce_palm(v, n, rgba, ix, wt, t, ease(563, 617, v[:, 0]))
    # Soft scalloped lace and a double gold piping cover the join below
    # the flared pink sleeve, sharing the wrist's forearm weight gradient.
    for center, rx, ry, rz, thickness, base, A, B in [
        (570, 14.5, 26.7, 32, 1.32, [0.98, 0.789, 0.744], 48, 6),
        (582, 2.1, 26.4, 31.5, 1.86, [1.0, 0.67, 0.194], 72, 4),
        (575, 1.1, 28.2, 33.4, 1.12, [1.0, 0.68, 0.22], 72, 4),
    ]:
        a, b = np.mgrid[:A, :B]
        a = a.ravel() * np.pi * 2 / A
        b = b.ravel() * np.pi * 2 / B
        c = np.cos(a)
        s = np.sin(a)
        lace = 1.52 * np.cos(12 * a)
        u = np.cos(b)
        q = np.sin(b)
        pts = np.column_stack(
            [center + rx * q + lace, 476 + (ry + thickness * u) * c, 102 + (rz + thickness * u) * s]
        )
        N = norm(np.column_stack([q / rx, c * u / thickness, s * u / thickness]))
        color = np.minimum(
            1,
            np.array(base)[None, :]
            * (0.88 + 0.11 * u + 0.072 * lace + 0.18 * np.maximum(0, c) ** 4)[:, None],
        )
        # Keep the thin tubes closed. The distant mesh samples a ring per
        # scallop, sharing the full-detail vertices and wrist influences.
        rings = np.arange(A * B).reshape(A, B)
        details.append((pts, N, color, tube_faces(rings), 0, tube_faces(rings[1 :: A // 12])))
    # At distance the nails are subpixel. Retain all digits and both gold bands.
    for p, ng, col, tr, k, low in details:
        if low is not None:
            far = np.vstack((far, low + len(v)))
        t = np.vstack((t, tr + len(v)))
        v = np.vstack((v, p))
        n = np.vstack((n, ng))
        rgba = np.vstack((rgba, col))
        ix = np.vstack((ix, np.tile([k, 0, 0, 0], (len(p), 1))))
        wt = np.vstack((wt, np.tile([1, 0, 0, 0], (len(p), 1))))
    out = []
    for sign, hand in [(1, "Left"), (-1, "Right")]:
        wrist = names.index(hand + "Hand")
        lut = [wrist]
        for key, pts, _ in digits:
            prev = wrist
            for j, p in enumerate(pts[1:4]):
                cur = len(names)
                names.append(hand + key + str(j + 1))
                pivots = np.vstack((pivots, np.array(p) * [sign, 1, 1] * 0.001))
                parent[cur] = prev
                lut.append(cur)
                prev = cur
        j = np.array(lut)[ix]
        # Match the existing wrist through its rotation transition under the lace.
        j[:, 3] = np.where(v[:, 0] < 623, wrist - 1, j[:, 3])
        weights = wt.copy()
        m = v[:, 0] < 623
        mix = ease(563, 617, v[:, 0])
        weights[m] = np.column_stack([mix, 0 * mix, 0 * mix, 1 - mix])[m]
        out.append(
            (
                v * [sign, 1, 1] * 0.001,
                n * [sign, 1, 1],
                rgba,
                j,
                weights,
                t if sign == 1 else t[:, ::-1] + len(v),
                far if sign == 1 else far[:, ::-1] + len(v),
            )
        )
    assert len(v) * 2 <= 65535
    arrays = [
        np.concatenate(pair).astype(type_)
        for pair, type_ in zip(zip(*out), ["<f4"] * 3 + ["u1", "<f4", "<u2", "<u2"])
    ]
    assert np.allclose(arrays[4].sum(1), 1) and arrays[4].min() >= 0
    print("hands", len(arrays[0]), len(arrays[5]), len(arrays[6]), "triangles (near / far)")
    return pivots, arrays
