"""Allocate additional color texels around eyes. The normal UVs are immutable."""

from princess import Model, OUT, report
import numpy as np
import rectpack as rp

SCALE = {
    6.25: [59, 74, 1249, 353],
    3.7: [910, 901, 1714, 138, 1233],
    3.1: [1542, 1263, 169, 290, 520, 1757],
    2.6: [1540, 1802, 1378, 1180, 1310, 846, 890, 1805, 1838],
    2.1: [1708, 522, 1155, 966, 1507, 1934],
    1.9: [705, 9, 1897, 1087, 745, 747, 992, 954],
}


def unwrap(m):
    chart = np.full(len(m.xyz), -1, "i")
    chart[m.tri.ravel()] = np.repeat(m.chart, 3)
    assert (chart[m.tri] == m.chart[:, None]).all()
    ori = m.uv * 4096
    sizes = {
        i: np.ptp(ori[chart == i], axis=0) for group in SCALE.values() for i in group
    }
    for side in range(412, 600, 4):
        main = 4096 - side
        pack = rp.newPacker(pack_algo=rp.MaxRectsBssf)
        pack.add_bin(side, 4096)
        pack.add_bin(main, side)
        records = {}
        for s, group in SCALE.items():
            for i in group:
                ratio = min(s, (side - 12) / max(1, min(sizes[i])))
                wh = tuple(map(int, np.ceil(sizes[i] * ratio) + 12))
                pack.add_rect(*wh, rid=i)
                records[i] = [wh, float(ratio)]
        pack.pack()
        if len(pack.rect_list()) == len(sizes):
            break
    else:
        raise ValueError("No room for face")
    uv = 2 + m.uv * (main - 4)
    for b, x, y, w, h, i in pack.rect_list():
        wh, r = records[i]
        pick = chart == i
        local = ori[pick]
        if wh != (w, h):
            local = local[:, ::-1]
        offset = np.array([x + (main if b == 0 else 0) + 6, y + (main if b else 0) + 6])
        uv[pick] = offset + (local - local.min(0)) * r
    assert np.all((uv >= 0) & (uv < 4096))
    m.originalUV = m.uv
    m.uv = uv / 4096
    report(OUT / "layout.json", dict(side=side, detail=records))
    return m


if __name__ == "__main__":
    m = unwrap(Model().parts())
    print((OUT / "layout.json").read_text()[:480])
