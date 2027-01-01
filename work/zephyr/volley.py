"""Still Water, frames 111–170. Run alone to render just the volley."""

from sound import cut, mix, steel, weight


def render():
    # Only blade movement, the open mirror and air are heard on a miss.
    # A short inhale crests when the first sword clears the gate.
    mix(
        "refract", 1.26,
        cut("volley/rush", 0.061, 0.325, -5, 1.39, low=141, release=0.048),
        cut("volley/silver", 0.533, 1.185, -9, -1.28, low=1340, attack=0.11, release=0.15),
        cut("volley/foil", 0.768, 1.21, -15, 0.83, low=760, attack=0.065, release=0.14),
        steel(581, 0.134, -14, 0.096, -0.097, attack=0.031),
        steel(961, 0.102, -13, 0.131, 0.082, pan=-0.54, attack=0.015),
        cut("volley/silver", 0.581, 0.868, -8, 0.51, 0.092, 230, 2400, attack=0.04, release=0.086),
        cut("volley/rush", 0.508, 0.916, -6, 0.62, 0.456, 330, 4100, attack=0.068, release=0.19),
        # Keep pressure under the whole flight. Use long, detuned air
        # tails, independent of the four short close-miked impacts.
        cut("volley/rush", 0.344, 0.693, -1, 0.49, 0.131, 39, 359, attack=0.046, release=0.32),
        cut("volley/rush", 0.349, 0.772, -2, -0.52, 0.115, 48, 440, attack=0.26, release=0.117),
        weight(65, 0.117, -4, 0.166, 0.032),
        weight(83, 0.103, -5, 0.368, 0.039),
        weight(74, 0.093, -5, 0.701, 0.021),
        weight(58, 0.065, -4, 0.917, 0.015),
        peak=0.84, room=0.23,
    )
    # The swish is cued five frames before the target. Bring its peak
    # forward by ~20 ms to leave the attack of the impact uncovered.
    mix(
        "hiss", 0.206,
        cut("volley/rush", 0.271, 0.328, -3, 0.73, low=135, high=3100, release=0.019),
        cut("volley/foil", 0.936, 1.073, -11, 0.79, low=640, attack=0.032, release=0.071),
        steel(513, 0.041, -16, 0.043, 0.11),
        peak=0.59, room=0.12, drive=0.35,
    )
    mix(
        "keel", 0.238,
        cut("volley/foil", 0.928, 1.05, -12, -1.19, low=970, attack=0.029, release=0.032),
        cut("volley/rush", 0.283, 0.328, -3, 0.5, low=91, high=2700, release=0.026),
        cut("volley/rush", 0.581, 0.736, -9, 0.76, 0.059, low=417, release=0.12),
        steel(643, 0.037, -16, 0.053, -0.19),
        peak=0.64, room=0.16, drive=0.35,
    )

    # Each confirmed stroke begins with one of three distinct steel
    # transients. A second bright fragment and a lower thud follow it.
    for name, start, speed, hz, snap, scatter, pan in [
        ("bolt", 0.24, 1.06, 104, 893, 0.169, -0.54),
        ("shred", 1.24, 0.88, 85, 1252, 0.337, 0.48),
        ("cascade", 2.253, 0.82, 72, 688, 0.109, 0.37),
    ]:
        last = name == "cascade"
        mix(
            name, 0.56 if last else 0.315,
            cut("volley/shear", start, start + 0.18, -2, speed, low=110, release=0.087),
            cut("volley/silver", scatter, scatter + 0.31, -5, 0.77 * speed, low=570, release=0.15),
            cut("volley/rush", 0.328, 0.55, -2, 1.26 * speed, 0.006, high=3300, release=0.12),
            cut("volley/shear", 1.242, 1.34, -6, 0.73 * speed, 0.049, low=260, pan=pan),
            cut("volley/silver", 0.549, 0.989 if last else 0.739, -7, 1.13 * speed,
                0.1, low=1301, pan=-pan, release=0.16),
            steel(snap, 0.073 if last else 0.048, -9, 0.003, bend=0.081),
            steel(snap * 1.74, 0.047, -16, 0.052, bend=-0.065, pan=pan),
            weight(hz, 0.071 if last else 0.054, 1, 0.003, 0.008),
            peak=0.9, drive=0.49, room=0.24 if last else 0.14, tail=0.59,
        )


if __name__ == "__main__":
    render()
