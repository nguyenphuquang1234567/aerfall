"""Keep the visible stocking on the femur and blend around the actual knee pivot."""

import numpy as np


def fit_legs(pos, joints, weights):
    x, y, _ = pos.T
    leg = ((joints >= 16) & (joints <= 23) & (weights > 0)).any(1)

    def ramp(top, bottom):
        f = np.clip((y - top) / (bottom - top), 0, 1)
        return f * f * (3 - 2 * f)

    # Fade at the hidden attachment instead of halfway down the visible thigh.
    # A common weight around each cross-section avoids shear at the stocking seam.
    hip = ramp(-0.014, -0.109)
    # The kneecap protrudes above the rig pivot (y = -0.3575). Center the
    # transition on the bend in the stocking so it follows the shin across
    # the front of the joint without compressing the upper calf.
    knee = ramp(-0.2515, -0.3835)
    for side, thigh in ((1, 16), (-1, 20)):
        m = leg & (side * x > 0) & (y < -0.014) & (y > -0.558)
        j = np.array([0, thigh, thigh + 1, 0])
        w = np.stack((1 - hip[m], hip[m] - knee[m], knee[m], np.zeros_like(hip[m])), axis=1)
        order = np.argsort(-w, axis=1, kind="stable")
        joints[m] = j[order]
        weights[m] = np.take_along_axis(w, order, axis=1)
