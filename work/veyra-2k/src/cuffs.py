"""Inside faces for the two open bell sleeves, in the existing UV atlas."""

import numpy as np


def lining_mesh():
    # Rest-space sections (height, distance from shoulder plane, min/max z)
    # measured in the 2048 px side camera. Recess the fabric inside the brim.
    section = [
        [544, 540, 21, 33], [548, 546, 12, 42], [554, 549, 5, 49],
        [562, 551, 0, 54], [570, 552, -6, 59], [582, 553, -11, 64],
        [600, 554, -15, 66], [622, 555, -17, 67], [647, 555, -18, 67],
        [674, 554, -18, 67], [700, 552, -17, 67], [724, 550, -16, 66],
        [752, 548, -15, 65], [778, 545, -14, 64], [804, 543, -13, 62],
        [830, 540, -10, 59], [856, 537, -7, 55], [878, 533, -4, 51],
        [897, 530, 1, 46], [915, 527, 7, 41], [924, 528, 13, 35],
        [930, 531, 17, 31], [934, 535, 21, 28],
    ]
    # Existing empty UV rectangles. Break only UVs, never the skinned surface.
    slots = [
        [(1954,72,94),(1516,0,85),(1601,0,80),(1438,0,77),(1313,0,73)],
        [(1716,0,87),(1052,0,84),(273,50,79),(0,224,77),(1956,0,72)],
    ]
    pts, uv, normals, faces = [], [], [], []
    for side, group in zip((-1,1), slots):
        for k, (x, y, size) in enumerate(group):
            top = 544 + 78*k
            scale = (size-10)/88
            first = len(pts)
            for h, dist, low, high in section:
                if not top <= h <= top+78:
                    continue
                for j in range(5):
                    u = j*.25
                    z = low + u*(high-low)
                    # A shallow concavity gives the cuff a real interior in 3/4 view.
                    inset = (high-low)*.28*4*u*(1-u)
                    idx = len(pts)
                    pts.append([side*(dist-inset),1024-h,z])
                    uv.append([x+size/2-side*(z-25)*scale,y+size/2+(h-top-39)*scale])
                    normals.append([side,0,(.5-u)*.9])
                    if j and idx>=first+5:
                        for tri in ([idx-6, idx-5, idx], [idx-6, idx, idx-1]):
                            faces.append(tri if side==1 else tri[::-1])
    normals = np.asarray(normals)
    normals /= np.linalg.norm(normals,axis=1,keepdims=True)
    return (np.asarray(pts)*(1.075/2048), normals, np.asarray(uv)/2048, np.asarray(faces))

