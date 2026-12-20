from geometry import *

a = np.load(D / "bake/geom.npz")
p, uv, t, lab = (a[key] for key in "p uv t lab".split())
# adjacency by shared point and UV
_, c = np.unique(np.round(np.column_stack((p, uv)), 6), axis=0, return_inverse=True)
c = c.ravel()
e = c[t][:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
k, l = connected_components(
    coo_matrix((np.ones(len(e)), e.T), shape=(max(c) + 1, max(c) + 1)), directed=False
)
L = l[c]
sizes = np.bincount(L[t[:, 0]])
area = uv[t[:, 1:]] - uv[t[:, :1]]
area = abs(area[:, 0, 0] * area[:, 1, 1] - area[:, 0, 1] * area[:, 1, 0]) / 2
areas = np.bincount(L[t[:, 0]], weights=area)
print("Number of UV charts:", k, "area", sum(areas))
sort = np.argsort(-areas)
chart = np.argsort(sort)[L]
chart[t[:, 0]].astype("i4").tofile(D / "bake/charts.bin")
print("id   part    n    %      xyz min,xyz max in mm, UV bounds in px")
for i, x in enumerate(sort):
    v = L == x
    if i < 105:
        print(
            "%3d %3d %5d %5.2f " % (i, lab[v][0], sizes[x], areas[x] * 100),
            *[
                "%4d" % a
                for a in np.rint(
                    np.r_[
                        p[v].min(0) * 1000,
                        p[v].max(0) * 1000,
                        uv[v].min(0) * 2048,
                        uv[v].max(0) * 2048,
                    ]
                )
            ],
        )
from scipy.spatial import cKDTree

q = p[t]
ids = chart[t[:, 0]]
rim = np.unique(q[ids == 1].reshape(-1, 3), axis=0)
crown = np.unique(
    q[(lab[t[:, 0]] == 2) & ~np.isin(ids, [0, 1, 46, 48])].reshape(-1, 3), axis=0
)
edge = rim[cKDTree(crown).query(rim)[0] < 1e-5]
assert len(edge) == 46
angles = np.arctan2(edge[:, 0], edge[:, 2] + 0.015)
np.interp(
    np.arange(4096) * np.pi * 2 / 4096, angles, edge[:, 1], period=np.pi * 2
).astype("<f4").tofile(D / "bake/band.bin")
