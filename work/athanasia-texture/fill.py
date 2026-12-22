from views import SETS
import sys
import cv2 as cv
import numpy as np
from princess import OUT, read, write, thumb, job_image
from project import restore, prepare
from project import layer, save, see, plate


def parts(name):
    cams = SETS[name][0]
    pics = read(job_image(name))
    pieces = [
        q.copy() for row in np.vsplit(pics, len(cams) // 2) for q in np.hsplit(row, 2)
    ]
    return zip(cams, pieces)


def check(name):
    for c, p in parts(name):
        v = cv.imread(str(OUT / "refs" / c.name / "visible.png"), 0) // 255
        b = cv.resize(p, (c.w, c.h))
        mask = (plate(b, c) > 0).astype("uint8")
        print(
            c.name,
            cv.boundingRect(mask),
            cv.boundingRect(v),
            "iou",
            round(np.sum(v * mask) / np.sum(v | mask), 4),
        )
        d = np.nan_to_num(np.load(OUT / "refs" / c.name / "depth.npy"), nan=-1)
        b[d - cv.erode(d, np.ones((3, 3), "uint8")) > 0.01] = [0, 255, 215]
        write(OUT / ("overlay-" + c.name + ".png"), thumb(b, 650))


def add(a, name, first, factor):
    for i, (c, p) in enumerate(parts(name)):
        layer(a, c, p, first + i, factor)


def side(a):
    add(a, "profiles", 5, 1.18)
    add(a, "sides", 9, 0.87)
    save(a, "side")


if __name__ == "__main__":
    for name in sys.argv[1:]:
        check(name)
    if len(sys.argv) == 1:
        a = restore(prepare(), "base")
        side(a)
        see(a, "second", [0, 45, -58, 72, 90, 130, 180])


def complete(a):
    for name, i, gain in [
        ("quarters", 13, 0.72),
        ("above", 17, 0.63),
        ("lower", 21, 0.51),
    ]:
        add(a, name, i, gain)
        save(a, name)
