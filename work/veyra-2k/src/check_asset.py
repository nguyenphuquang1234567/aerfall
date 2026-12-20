import bpy, sys, os, json
from pathlib import Path

D = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path.home() / ".codex/skills/blender-asset-qa/scripts"))
import qa_check


def verify(path, label):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert bpy.ops.import_scene.gltf(
        filepath=str(path.resolve()), merge_vertices=True
    ) == {"FINISHED"}
    obs = [
        o
        for o in bpy.context.scene.objects
        if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)
    ]
    for arm in bpy.data.armatures:
        arm.pose_position = "REST"
    bpy.context.view_layer.update()
    report = qa_check.run(
        objects=[ob.name for ob in obs], profile="game", eps=0.0002, tol=0.002
    )
    report["dimensions"] = [list(ob.dimensions) for ob in obs]
    report["textures"] = [
        (im.name, list(im.size), im.colorspace_settings.name) for im in bpy.data.images
    ]
    (D / "qa" / ("check-" + label + ".json")).write_text(json.dumps(report, indent=2))
    print(
        label,
        report["pass"],
        len(report["errors"]),
        report["errors"][:3],
        report["warnings"][:5],
        report["objects"],
        report["dimensions"],
        report["textures"][:2],
        flush=True,
    )


for n, path in [
    ("original", D / "../meshy/veyra/editable/Veyra-Fitted.glb"),
    ("rig", D / "output/Veyra-Rig-2K.glb"),
    ("violet", D / "output/Veyra-Violet-2K.glb"),
]:
    verify(path, n)
# Inspect the same base topology once. Violet has an extra inner winding for the lining.
import review_shots

bpy.ops.wm.read_factory_settings(use_empty=True)
assert bpy.ops.import_scene.gltf(
    filepath=str(D / "output/Veyra-Rig-2K.glb"), merge_vertices=True
) == {"FINISHED"}
for mode in ["wire", "random"]:
    review_shots.run(
        objects=["Mesh_0"],
        out=str(D / "bake" / f"{mode}.png"),
        views=["front", "right", "back", "three_quarter"],
        mode=mode,
        res=420,
    )
