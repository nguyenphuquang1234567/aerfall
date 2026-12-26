"""Render the source Blender viewport for the ice portrait comparison."""

import pathlib
import sys
import bpy

root = pathlib.Path(__file__).resolve().parents[2]
out = root / "work" / "record" / "ice-face"
out.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / "work" / "IceQueen" / "v2-color" / "src"))
from show import sc, setview, prepare_camera, render

sc.frame_set(1)
viewport = next(a.spaces.active.shading for a in bpy.context.screen.areas if a.type == "VIEW_3D")
setview()
shading = sc.display.shading
for attr in (
    "light",
    "color_type",
    "show_cavity",
    "cavity_type",
    "cavity_ridge_factor",
    "cavity_valley_factor",
):
    setattr(shading, attr, getattr(viewport, attr))
sc.camera.data.type = "ORTHO"
for center, span, key in [((0, -0.053, 1.508), 0.409, "head"), ((0, 0, 0.85), 1.79, "full")]:
    prepare_camera(0, 0, center, span, (960, 960))
    render(out / ("blender-shaded-" + key + ".png"))
