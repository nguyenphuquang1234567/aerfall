"""Render the new Thiên Kính cuts from the 48 kHz recordings in foley/.

The last two F strikes and all of R use the original PCM assets in public/sfx.
Do not render over pin, rift, fall, swell, fold, thunder, return, undertone,
pour, toll or the five sea_* layers.
"""

from sound import cut, mix, steel, weight

# Air passes crest a few frames before contact. They must work on a miss.
mix(
    "foil", 0.4,
    cut("skate", 0.278, 0.629, -9, 1.86, low=1460, attack=0.069, release=0.051),
    cut("pass", 0.1, 0.57, -5, 1.55, low=245, attack=0.075, release=0.14),
    cut("edge", 0.137, 0.572, -5, 1.68, low=1410, attack=0.108, release=0.11),
    cut("draw", 0.34, 0.617, -11, 1.54, 0.012, 2500, attack=0.09, release=0.073),
    peak=0.51, room=0.14,
)
mix(
    "whisk", 0.42,
    cut("split", 0.333, 0.694, -5, -1.64, low=265, attack=0.12, release=0.079),
    cut("whip", 0.027, 0.412, -14, 1.68, low=174, attack=0.068),
    cut("surge", 0.68, 1.62, -2, 3.92, low=88, attack=0.103, release=0.122),
    cut("rend", 0.045, 0.318, -10, -1.29, low=1380, attack=0.12, release=0.066),
    cut("edge", 0.256, 0.564, -7, 1.14, 0.044, 2340, attack=0.07, release=0.14),
    peak=0.49, room=0.18,
)
mix(
    "spear", 0.23,
    cut("pass", 0.172, 0.568, -6, 2.71, low=571, attack=0.05, release=0.083),
    cut("draw", 0.379, 0.719, -5, 2.13, low=1860, attack=0.06, release=0.074),
    steel(1215, 0.032, -15, 0.024, bend=0.41, attack=0.036),
    peak=0.42, room=0.12,
)
mix(
    "lift", 0.6,
    cut("surge", 0.17, 1.91, 0, 3.4, low=125, attack=0.154, release=0.253),
    cut("breaker", 0.29, 1.47, -6, 2.4, low=415, attack=0.152, release=0.23),
    cut("air", 0.07, 1.5, -9, 2.92, low=820, attack=0.21, release=0.23),
    peak=0.56,
)
mix(
    "dive", 0.47,
    cut("pass", 0.052, 0.575, 0, 1.18, low=61, attack=0.162, release=0.219),
    cut("breaker", 0.38, 1.21, -8, -2.21, low=201, attack=0.16, release=0.176),
    cut("draw", 0.385, 0.747, -12, -1.54, 0.048, 1460, attack=0.153, release=0.074),
    peak=0.76, room=0.18,
)
# Each of the following thirteen cues is a complete hit. The first
# few milliseconds are the cutting edge. The weight settles behind it.
mix(
    "touch", 0.62,
    cut("spike", 0.136, 0.261, -5, 0.87, low=341, release=0.077),
    cut("carve", 0.105, 0.576, -3, 1.76, low=140, release=0.15),
    cut("slice", 0.17, 0.247, -8, 0.86, low=230, release=0.036),
    cut("bite", 0.263, 0.697, -6, 1.04, low=1520, release=0.23),
    cut("pressure", 0.077, 0.407, -1, 1.21, 0.001, 96, 4650, release=0.149),
    cut("edge", 0.226, 0.56, -11, 1.64, 0.006, 670, pan=-0.19, release=0.12),
    steel(1135, 0.112, -13, 0.019, -0.054, 0.19),
    weight(78, 0.094, at=0.002, rise=0.013),
    room=0.26, drive=0.54, contour=[(0.105, 1), (0.185, 0.68), (0.31, 0.48)],
)
mix(
    "cleave", 0.56,
    cut("split", 0.382, 0.811, -3, 1.73, 0.005, 260, release=0.131),
    cut("rend", 0.048, 0.265, -4, 1.21, low=726, release=0.103),
    cut("shatter", 0.099, 0.364, -10, 1.28, low=1530, pan=0.23, release=0.15),
    cut("crush", 0.061, 0.378, -2, 1.61, low=104, high=2700, release=0.133),
    cut("draw", 0.409, 0.852, -11, 1.21, 0.009, 2040, pan=-0.18, release=0.21),
    steel(863, 0.087, -15, 0.012, 0.096),
    weight(82, 0.072, at=0.003, rise=0.011),
    peak=0.86, room=0.23,
)
mix(
    "back", 0.71,
    cut("broad", 0.033, 0.684, -3, 1.38, low=125, release=0.251),
    cut("sky", 0.377, 0.766, -2, 1.21, low=80, release=0.17),
    cut("bite", 0.262, 0.675, -6, 0.82, low=880, release=0.28),
    cut("slice", 0.188, 0.305, -4, 0.74, low=150, high=6550, release=0.082),
    cut("fault", 0.266, 0.592, -4, 1.5, 0.005, 126, 2130, release=0.115),
    cut("anvil", 0.054, 0.48, -15, 0.84, 0.031, 900, pan=0.22),
    cut("shard", 0.052, 0.549, -14, 0.79, 0.076, 3700, pan=-0.24),
    steel(945, 0.115, -14, 0.034, -0.11),
    weight(69, 0.1, at=0.003, rise=0.02),
    room=0.32,
)

# Alternating points on the mirrors. The E volley can be 100 ms apart.
mix(
    "pierce", 0.304,
    cut("spike", 0.135, 0.285, -3, 1.24, low=381, release=0.058),
    cut("lunge", 0.235, 0.443, -4, 1.61, low=205, release=0.073),
    cut("slice", 0.188, 0.28, -8, 1.34, low=173, release=0.033),
    cut("shard", 0.059, 0.303, -7, 1.28, low=2520, release=0.115),
    cut("snap", 0.473, 0.655, -5, 1.62, 0.004, 295, release=0.07),
    cut("pressure", 0.077, 0.26, -2, 1.78, low=122, high=1750, release=0.066),
    steel(1517, 0.039, -13, 0.012, 0.22),
    weight(87, 0.054, at=0.001, rise=0.013),
    peak=0.8, room=0.18, tail=0.49,
)
mix(
    "stitch", 0.318,
    cut("snap", 0.474, 0.713, -2, 1.49, low=287, release=0.072),
    cut("carve", 0.105, 0.496, -2, 1.83, low=88, release=0.11),
    cut("frost", 0.149, 0.32, -7, 1.43, low=320, release=0.083),
    cut("edge", 0.265, 0.526, -3, 1.56, low=1550, attack=0.013, release=0.107),
    cut("crush", 0.061, 0.279, -1, 1.97, low=141, high=2200, release=0.07),
    cut("anvil", 0.054, 0.266, -11, 1.12, 0.007, 1580, release=0.147),
    steel(795, 0.048, -14, 0.006, -0.13),
    weight(79, 0.056, at=0.003, rise=0.012),
    peak=0.81, room=0.19, tail=0.48,
)

# The descending E swords split ice. F fires alternating broad projectiles.
mix(
    "splinter", 0.394,
    cut("spike", 0.136, 0.319, -3, 1.37, low=160, release=0.074),
    cut("sky", 0.389, 0.794, -2, 1.74, low=135, release=0.135),
    cut("shatter", 0.102, 0.48, -9, 1.45, low=1820, release=0.162),
    steel(1380, 0.052, -12, 0.014, 0.105),
    weight(98, 0.06, -1, rise=0.016),
    peak=0.81, room=0.19, tail=0.61,
)
mix(
    "bolt", 0.39,
    cut("split", 0.588, 0.854, -2, 1.38, low=402, release=0.097),
    cut("snap", 0.474, 0.742, -3, 1.78, low=157, release=0.085),
    cut("lunge", 0.104, 0.427, -1, 1.91, low=68, release=0.089),
    cut("frost", 0.219, 0.605, -7, 1.42, 0.003, 513, release=0.11),
    cut("draw", 0.435, 0.662, -8, 1.63, low=2930, release=0.092),
    weight(73, 0.078, at=0.002, rise=0.009),
    peak=0.87, room=0.26, tail=0.72,
)
mix(
    "ascend", 0.8,
    cut("sky", 0.379, 1.097, 0, 1.24, low=64, release=0.3),
    cut("spike", 0.137, 0.27, -5, 0.77, low=354, release=0.102),
    cut("draw", 0.341, 0.911, -8, 1.33, 0.009, 1720, pan=0.26, attack=0.076),
    cut("split", 0.302, 0.641, -6, 1.6, low=195, pan=-0.19, release=0.121),
    weight(68, 0.116, -1, at=0.003, rise=0.024),
    steel(833, 0.123, -14, 0.037, -0.154, -0.14, attack=0.044),
    room=0.3, drive=0.54,
)
mix(
    "scissor", 0.84,
    cut("bite", 0.262, 0.61, -6, 0.97, low=990, pan=-0.25, release=0.187),
    cut("carve", 0.11, 0.84, 0, 1.25, 0.004, 97, pan=0.25, release=0.28),
    cut("split", 0.428, 0.723, -3, 1.33, 0.027, 281, pan=-0.33, release=0.117),
    cut("fault", 0.267, 0.613, -4, 1.28, 0.018, 105, 1260, release=0.144),
    cut("shard", 0.058, 0.516, -12, 0.91, 0.104, 1790, pan=0.26, release=0.2),
    weight(77, 0.119, at=0.006, rise=0.023),
    steel(1117, 0.144, -13, 0.044, 0.09),
    drive=0.56, room=0.29,
)
mix(
    "sweep", 0.7,
    cut("pressure", 0.077, 0.541, -2, 1.34, low=121, high=5520, release=0.229),
    cut("snap", 0.474, 0.96, -4, 1.38, low=336, pan=0.13, release=0.213),
    cut("skate", 0.334, 0.728, -7, 1.38, low=1550, pan=-0.23, attack=0.051, release=0.162),
    cut("broad", 0.034, 0.841, -5, 1.56, 0.016, 90, release=0.28),
    weight(71, 0.134, rise=0.025),
    room=0.28, drive=0.53,
)

# J3 drops the edge into the ground. Q shuts the two mirror faces across it.
mix(
    "crack", 0.86,
    cut("broad", 0.034, 0.822, -3, 1.45, low=113, release=0.24),
    cut("carve", 0.103, 0.82, 0, 1.14, low=86, release=0.24),
    cut("quake", 0.255, 1.327, -3, 1.67, 0.047, 38, 1014, attack=0.076, release=0.335),
    cut("snap", 0.472, 0.88, -5, 1.25, low=420, release=0.17),
    cut("bite", 0.263, 0.631, -9, 0.87, 0.003, 1040, pan=-0.18, release=0.25),
    cut("pressure", 0.077, 0.68, 0, 1.15, 0.003, 98, 3500, release=0.246),
    cut("fault", 0.263, 0.79, -6, 1.36, 0.038, 102, 960, release=0.16),
    cut("shatter", 0.133, 0.477, -15, 1.22, 0.075, 1700, pan=0.28, release=0.21),
    weight(61, 0.153, 1.5, at=0.004, rise=0.027),
    steel(654, 0.14, -15, 0.02, 0.12),
    room=0.3, drive=0.61,
)
mix(
    "cross", 0.9,
    cut("sky", 0.392, 0.955, 0, 1, low=66, release=0.186),
    cut("split", 0.577, 0.851, -2, 1.16, 0.001, 154, release=0.144),
    cut("slice", 0.177, 0.289, -4, 0.68, low=141, pan=-0.29, release=0.072),
    cut("shatter", 0.099, 0.513, -8, 0.93, 0.006, 520, pan=0.33, release=0.298),
    cut("crush", 0.062, 0.445, -3, 1.32, 0.007, 104, 2690, release=0.164),
    cut("rend", 0.045, 0.41, -8, 0.79, 0.031, 970, pan=-0.22, release=0.235),
    cut("draw", 0.482, 1.034, -11, 0.86, 0.036, 1840, pan=0.26),
    cut("breaker", 0.621, 1.55, -15, 1.32, 0.09, 410, attack=0.081, release=0.37),
    weight(69, 0.115, 2.5, at=0.005, rise=0.022),
    room=0.32, tail=1.13, drive=0.56,
)

# E plunges after the volley. The reflected blades fall through the hole
# after the physical strike, while the player can already link into F.
mix(
    "break", 1.15,
    cut("sky", 0.392, 0.963, 0, 0.91, low=54, release=0.21),
    cut("quake", 0.188, 1.437, -1, 1.51, 0.009, 38, 1840, attack=0.057, release=0.452),
    cut("bite", 0.261, 0.67, -7, 0.68, low=970, release=0.31),
    cut("snap", 0.473, 0.92, -3, 1.13, 0.003, 210, 10800, release=0.228),
    cut("pressure", 0.077, 0.752, 1, 0.89, 0.001, 96, 3300, release=0.34),
    cut("crush", 0.061, 0.463, -1, 1.04, 0.04, 107, 2250, release=0.17),
    cut("shatter", 0.098, 0.65, -7, 0.67, 0.084, 1110, pan=-0.25, release=0.357),
    cut("frost", 0.228, 1.1, -12, 1.28, 0.116, 1820, pan=0.34, release=0.31),
    cut("breaker", 0.41, 1.83, -10, 1.72, 0.103, 145, attack=0.044, release=0.41),
    weight(56, 0.193, 2, at=0.006, rise=0.037),
    steel(618, 0.153, -14, 0.052, -0.072, 0.16),
    room=0.31, tail=1.36, drive=0.63,
    contour=[(0.203, 1), (0.433, 0.78), (0.68, 0.42)],
)

# Mirror summons, broken glass in flight, and the actual parry.
mix(
    "mirror", 0.68,
    cut("breaker", 0.306, 1.284, -4, -1.95, low=349, attack=0.18, release=0.221),
    cut("draw", 0.296, 0.933, -10, 1.18, low=1590, attack=0.108),
    cut("air", 0.142, 1.369, -4, -2.45, low=460, pan=-0.23, attack=0.12, release=0.29),
    cut("pass", 0.08, 0.596, 0, 1.23, low=166, attack=0.147, release=0.26),
    steel(1037, 0.145, -15, 0.049, -0.05, 0.2, attack=0.104),
    peak=0.64, room=0.34,
)
mix(
    "lace", 1.18,
    cut("shard", 0.148, 0.674, -4, 0.57, low=3020, pan=-0.35, attack=0.041),
    cut("frost", 0.371, 1.469, -8, 1.29, low=1890, pan=0.29, attack=0.017),
    cut("breaker", 0.611, 1.682, -2, 1.37, low=1120, attack=0.057, release=0.37),
    cut("air", 0.437, 2.24, -6, 1.93, low=1950, pan=-0.08, attack=0.17, release=0.42),
    peak=0.51, room=0.44, tail=1.5,
)
mix(
    "refract", 0.91,
    cut("surge", 0.603, 1.85, 0, 1.58, low=86, attack=0.132, release=0.33),
    cut("draw", 0.36, 0.866, -8, -0.77, low=1325, pan=0.3, attack=0.31),
    cut("air", 0.05, 1.615, -6, 1.96, low=610, pan=-0.32, attack=0.162, release=0.41),
    cut("frost", 0.224, 1.06, -10, -1.42, 0.01, 1380, attack=0.4, release=0.093),
    peak=0.79, room=0.34, tail=1.14,
)
mix(
    "guard", 0.99,
    cut("anvil", 0.054, 0.518, -3, 0.72, low=415),
    cut("slice", 0.182, 0.288, -3, 0.74, low=63),
    cut("bite", 0.263, 0.691, -5, 0.91, 0.016, 1810, pan=-0.22),
    cut("crush", 0.061, 0.494, 0, 1.15, 0.012, 92, 1680, release=0.191),
    steel(582, 0.216, -8, 0.011, -0.032, 0.18),
    weight(86, 0.093, -2),
    room=0.43, tail=1.61,
)
