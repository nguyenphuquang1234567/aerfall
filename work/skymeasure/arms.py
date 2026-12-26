"""Fit both arms across a whole Blender action in shoulder space, in metres.

Outward, up, forward are +X, +Y, +Z on both sides. The forearm hinges on
the upper arm. A bounded roll then turns the palm. The wrist has two
small swing channels and no independent axial twist.
"""

import numpy as np

sin, cos = np.sin, np.cos
rad = np.deg2rad


def unit(v):
    return v / np.maximum(1e-8, np.linalg.norm(v, axis=-1, keepdims=True))


def basis(x):
    x = unit(x)
    y = unit(np.cross([0.0, 0.0, 1.0], x))
    return np.stack((x, y, np.cross(x, y)), axis=-1)


def forward(x):
    # Short swing of the upper arm, then rotation around the humerus.
    a, b, r, flex, roll, dev, bend = x.T
    angle = np.hypot(a, b)
    t = np.sinc(angle / np.pi)
    s = 0.5 * np.sinc(angle / (2 * np.pi)) ** 2
    upper = np.stack((cos(angle), b * t, a * t), axis=1)
    up = np.stack((-b * t, 1 - b * b * s, -a * b * s), axis=1)
    front = np.stack((-a * t, -a * b * s, 1 - a * a * s), axis=1)

    def turn(y, z, angle):
        c = cos(angle)[:, None]
        s = sin(angle)[:, None]
        return y * c + z * s, z * c - y * s

    up, front = turn(up, front, r)
    arm = np.stack((upper, up, front), axis=-1)
    fore, front = turn(upper, front, flex)
    up, front = turn(up, front, roll)
    lower = np.stack((fore, up, front), axis=-1)
    hand, front = turn(fore, front, dev)
    hand, up = turn(hand, up, bend)
    return arm, lower, np.stack((hand, up, front), axis=-1)


def smooth_step(x, residual, jac, damping, speed, curve):
    # Gauss-Newton with velocity and acceleration costs. Group successive
    # poses in pairs so the normal equations have just one block on each
    # side. No external solver dependency in Blender's Python.
    n, d = x.shape
    pairs = (n + 1) // 2
    diag = jac.transpose(0, 2, 1) @ jac + damping * np.eye(d)
    rhs = -np.einsum("nkj,nk->nj", jac, residual)
    lhs = np.tile(np.eye(2 * d), (pairs, 1, 1))
    off = np.zeros_like(lhs)
    for i in range(2):
        span = np.s_[i * d : (i + 1) * d]
        lhs[: len(diag[i::2]), span, span] = diag[i::2]
    for w, coef in ((speed, [-1, 1]), (curve, [1, -2, 1])):
        length = n - len(coef) + 1
        rate = np.diff(x, n=len(coef) - 1, axis=0)
        for i, u in enumerate(coef):
            rhs[i : i + length] -= w * w * u * rate
            for j, v in enumerate(coef):
                for parity in (0, 1):
                    count = (length + 1 - parity) // 2
                    row, col = i + parity, j + parity
                    if row // 2 > col // 2:
                        continue
                    block = lhs if row // 2 == col // 2 else off
                    block[
                        row // 2 : row // 2 + count,
                        (row % 2) * d + np.arange(d),
                        (col % 2) * d + np.arange(d),
                    ] += (
                        u * v * w * w
                    )
    rhs = np.pad(rhs, ((0, n % 2), (0, 0))).reshape(pairs, 2 * d)

    # Cyclic reduction keeps the time dimension vectorized.
    def tridiagonal(A, B, v):
        if len(A) == 1:
            return np.linalg.solve(A[0], v[0])[None]
        m = len(A) // 2
        l = (len(A) - 1) // 2
        H = np.linalg.inv(A[1::2])
        L = B[::2][:m] @ H
        R = B[1::2][:l].transpose(0, 2, 1) @ H[:l]
        C = A[::2].copy()
        b = v[::2].copy()
        C[:m] -= L @ B[::2][:m].transpose(0, 2, 1)
        C[1:] -= R @ B[1::2][:l]
        b[:m] -= np.einsum("nij,nj->ni", L, v[1::2])
        b[1:] -= np.einsum("nij,nj->ni", R, v[1::2][:l])
        E = np.zeros_like(C)
        E[:l] = -L[:l] @ B[1::2][:l]
        y = np.empty_like(v)
        y[::2] = tridiagonal(C, E, b)
        z = v[1::2] - np.einsum("nji,nj->ni", B[::2][:m], y[::2][:m])
        z[:l] -= np.einsum("nij,nj->ni", B[1::2][:l], y[2::2])
        y[1::2] = np.einsum("nij,nj->ni", H, z)
        return y

    return tridiagonal(lhs, off, rhs).reshape(-1, d)[:n]


def fit(
    name,
    side,
    bind,
    socket,
    rod,
    targets,
    axis,
    grab,
    pins,
    stakes,
    reference,
    torso,
    guide,
):
    count = len(targets)
    # Keep the authored line through the attack beats. During a flourish
    # allow the point to follow the knuckles and avoid a forced wrist flip.
    hits = {
        "a": [12, 15],
        "b": [13, 16],
        "c": [33, 36],
        "q": [14, 62, 66],
        "e": [18, 22, 44, 48, 82, 86],
        "f": [19, 54, 76, 80, 84],
        "r": [20, 43, 208, 260, 265, 271],
    }
    peak = np.zeros(count)
    for f in hits.get(name, []):
        peak = np.maximum(peak, np.exp(-(((np.arange(count) - f) / 2.9) ** 2)))
    peak = np.maximum(peak, stakes)
    if name == "f":
        peak[64:92] = 1
    if side:
        peak[:] = 1
    torso = np.array(torso)
    radii = np.array([0.155, 0.157, 0.146, 0.161, 0.156, 0.157, 0.159])

    base = np.array(bind)
    neutral = [basis(v) for v in base]
    if guide is not None and not np.any(grab):
        # Exact forward kinematics while unarmed. No pole-vector branch
        # change when the hand crosses the shoulder line.
        return [R @ B.T for R, B in zip(forward(guide), neutral)], guide[0].copy()
    a, b = np.linalg.norm(base[:2], axis=1)
    palm = neutral[2].T @ socket
    through = neutral[2].T @ rod
    low = rad([-79, -111, -94, 11, -58, -23, -27])
    high = rad([123, 103, 79, 122, 58, 23, 27])
    rest = rad([3, -40, -30, 70, 15, 0, 0])
    scale = np.array([0.58, 0.56, 0.77, 0.59, 0.76, 2.6, 2.1])
    force = (30 + 9 * peak)[:, None]
    if side == 1:
        force += grab[:, None] ** 4 * 25
    x = np.tile(rest, (count, 1)) if guide is None else guide.copy()
    if reference is not None:
        x[[0, -1]] = reference

    def predict(q):
        U, F, H = forward(q)
        elbow = U[:, :, 0] * a
        wrist = elbow + F[:, :, 0] * b
        centre = wrist + H @ palm
        desired = np.where(stakes[:, None], unit(pins - centre), axis)
        return U, F, H, elbow, centre, desired

    def loss(q, align):
        U, F, H, elbow, centre, desired = predict(q)
        target_error = (centre - targets) * (
            force + (hold * grab[:, None] ** 4 if side else 0)
        )
        along = H @ through
        direction = (along - desired) * (align * (0.37 + 1.53 * peak) * grab)[:, None]
        if side:
            # Ease in/out of the guided pose at the brace. When the
            # fingers close the second hand has to sit on the shaft.
            target_error *= grab[:, None]
            clearance = (q - guide) * (1 - grab[:, None]) ** 2 * 19
        else:
            to = torso - centre[:, None, :]
            theta = np.arccos(
                np.clip(
                    (along * desired).sum(axis=1, keepdims=True), -0.999999, 0.999999
                )
            )
            bias = np.minimum(0.47, rad(8) / theta)
            rod_axis = unit(
                sin((1 - bias) * theta) * along + sin(bias * theta) * desired
            )
            distance = np.linalg.norm(np.cross(to, rod_axis[:, None, :]), axis=-1)
            clearance = np.maximum(0, radii - distance) * grab[:, None] * 57
        # Bound the upper arm relative to the rib cage. Retraction
        # tapers off as the elbow rises. A dangling arm is allowed
        # further back than one extended at shoulder height.
        down = np.clip(-U[:, 1, 0], 0, 1)
        free_hand = 1 - grab
        limit = rad(13 + 16 * down - 5 * free_hand)
        shoulder_back = np.maximum(0, -U[:, 2, 0] - sin(limit)) * 46
        wrist_back = (
            np.maximum(0, -0.042 - 0.057 * down - elbow[:, 2] - b * F[:, 2, 0]) * 160
        )
        # Keep the elbow outside the ribs.
        clear = (
            np.maximum(0, 0.012 - elbow[:, 0] - np.maximum(0, elbow[:, 2] - 0.04)) * 38
        )
        over = np.maximum(0, np.hypot(q[:, 5], q[:, 6]) - rad(23))
        end = np.zeros_like(q)
        if reference is not None:
            end[[0, -1]] = (q[[0, -1]] - reference) * 50
        return np.column_stack(
            (
                target_error,
                direction,
                clearance,
                shoulder_back * retract,
                wrist_back * retract,
                clear,
                over * 29,
                (q - rest) * scale,
                end,
                (q - np.clip(q, low, high)) * 21,
            )
        )

    def cost(q, r, speed, curve):
        return (
            (r * r).sum()
            + (np.diff(q, axis=0) ** 2).sum() * speed**2
            + (np.diff(q, n=2, axis=0) ** 2).sum() * curve**2
        )

    eps = 1.0e-5
    for align, speed, curve, iters, hold in [
        (3.0, 6.0, 16.0, 10, 0),
        (8.0, 7.0, 24.0, 10, 55),
        (14.0, 8.0, 27.0, 12, 260),
        (17.0, 9.0, 30.0, 10, 840),
    ]:
        retract = np.clip((align - 8) / 6, 0, 1)
        lam = 1.0
        for _ in range(iters):
            residual = loss(x, align)
            jac = np.stack(
                [(loss(x + e, align) - residual) / eps for e in np.eye(7) * eps],
                axis=-1,
            )
            delta = smooth_step(x, residual, jac, lam, speed, curve)
            delta *= min(1.0, 0.48 / max(1.0e-6, abs(delta).max()))
            old = cost(x, residual, speed, curve)
            for step in (1.0, 0.5, 0.25, 0.125):
                nxt = x + delta * step
                if cost(nxt, loss(nxt, align), speed, curve) < old:
                    x = nxt
                    lam = max(0.15, lam * 0.6)
                    break
            else:
                lam *= 4
            if abs(delta).max() < 1.0e-5:
                break
    if guide is not None:
        # Preserve the authored free motion outside the contact window.
        blend = np.convolve(grab > 0, np.ones(13), mode="same")[:, None]
        x = guide + (x - guide) * np.clip(blend / 6, 0, 1)
    x = np.clip(x, low, high)
    x[:, 5:] /= np.maximum(
        1.0, np.linalg.norm(x[:, 5:], axis=1, keepdims=True) / rad(24)
    )
    if reference is not None:
        x[[0, -1]] = reference
    else:
        x[[0, -1]] = (x[0] + x[-1]) * 0.5
    # The prop still follows the solved fist in studio.py. Test the
    # evaluated action after that pass, including the planted frames.
    return [R @ B.T for R, B in zip(forward(x), neutral)], x[0].copy()
