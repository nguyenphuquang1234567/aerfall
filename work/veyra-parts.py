"""Recover garment islands from the Meshy triangle corners split at UV seams."""
from pathlib import Path
import json
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

folder = Path('work/record/veyra')
data = json.loads((folder / 'dump.json').read_text())
pos = np.array(data[0]).reshape(-1,3)
tri = np.array(data[-1]).reshape(-1,3)
points, corners = np.unique(np.round(pos,5),axis=0,return_inverse=True)
corners = corners.ravel()
edges = corners[tri][:,[0,1,1,2,2,0]].reshape(-1,2)
graph = coo_matrix((np.ones(len(edges)),edges.T),shape=(len(points),len(points)))
count, labels = connected_components(graph,directed=False)
assert count == 26 and max(np.bincount(labels)) == 5992
labels[corners].astype(np.uint8).tofile(folder / 'parts.bin')
