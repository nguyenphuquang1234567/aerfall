"""Blender in a fresh background process. Units are those of veyra-base.glb."""

import bpy, math, json, sys
from mathutils import Vector
from pathlib import Path

D = Path(__file__).resolve().parents[1]
for fold in ["clay", "qa"]:
    (D / fold).mkdir(exist_ok=True)
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
mode = args[0] if args else "clay"
src = (
    (D / "../meshy/veyra/veyra-base.glb").resolve()
    if mode in ("clay", "before")
    else D / "output/Veyra-Base-2K.glb"
)
bpy.ops.wm.read_factory_settings(use_empty=True)
assert bpy.ops.import_scene.gltf(filepath=str(src), merge_vertices=True) == {"FINISHED"}
(ob,) = [o for o in bpy.context.scene.objects if o.type == "MESH"]
print(
    "dimensions",
    tuple(ob.dimensions),
    "triangles",
    len(ob.data.loop_triangles),
    flush=True,
)
s = bpy.context.scene
s.world = bpy.data.worlds.new("White")
s.world.color = (1, 1, 1)
s.render.engine = "BLENDER_WORKBENCH"
r = s.render
r.resolution_x = r.resolution_y = 2048
r.resolution_percentage = 100
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGBA"
r.image_settings.color_depth = "8"
r.image_settings.compression = 25
r.film_transparent = True
s.view_settings.view_transform = "Standard"
sh = s.display.shading
s.display.render_aa = "8"
r.dither_intensity = 0
sh.show_object_outline = False
sh.show_shadows = False
sh.show_specular_highlight = False
if mode == "clay":
    ob.data.materials.clear()
    # Smooth only the split vertex normals of this disposable clay copy.
    import bmesh

    me = ob.data
    if me.has_custom_normals:
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-7)
    bm.normal_update()
    for e in bm.edges:
        e.smooth = e.calc_face_angle(0.0) < 1.15
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    me.update()
    print("Smoothed preview only", len(me.vertices), len(me.loop_triangles))
    assert len(me.loop_triangles) == 28578
    sh.color_type = "SINGLE"
    sh.single_color = (0.63, 0.63, 0.63)
    sh.light = "STUDIO"
    sh.studio_light = "paint.sl"
    sh.show_cavity = True
    sh.cavity_type = "BOTH"
    sh.cavity_valley_factor = 1.65
    sh.cavity_ridge_factor = 0.38
    sh.curvature_ridge_factor = 0.58
    sh.curvature_valley_factor = 1.25
    s.display.matcap_ssao_distance = 0.018
    s.display.matcap_ssao_attenuation = 1.0
    s.display.matcap_ssao_samples = 12
    assert not ob.data.materials
else:
    sh.color_type = "TEXTURE"
    sh.light = "FLAT"
    sh.show_cavity = False
    for mat in ob.data.materials:
        n = next(n for n in mat.node_tree.nodes if n.type == "TEX_IMAGE")
        mat.node_tree.nodes.active = n
        print("map", n.image.size[:], n.image.colorspace_settings.name)
cam = bpy.data.cameras.new("Ortho")
cam.type = "ORTHO"
cam.ortho_scale = 1.075
cam.clip_start = 0.01
obj = bpy.data.objects.new("Orbit", cam)
s.collection.objects.link(obj)
s.camera = obj
records = []
for k, el in enumerate((0, 28, -24)):
    for j in range(16):
        az = j * 22.5
        azr = math.radians(az)
        elr = math.radians(el)
        eye = Vector(
            (
                math.sin(azr) * math.cos(elr),
                -math.cos(azr) * math.cos(elr),
                math.sin(elr),
            )
        )
        obj.location = 3 * eye
        obj.rotation_euler = (-eye).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()
        ind = k * 16 + j
        fn = f"{ind:02d}_az{az:05.1f}_el{el:+03d}.png"
        records.append(
            dict(
                index=ind,
                azimuth=az,
                elevation=el,
                file=fn,
                world=[list(row) for row in obj.matrix_world],
                scale=cam.ortho_scale,
            )
        )
        out = D / "clay" / fn if mode == "clay" else D / "qa" / f"{mode}-{ind:02d}.png"
        if len(args) > 1 and str(ind) not in args[1:]:
            continue
        if out.exists() and mode == "clay" and len(args) < 2:
            continue
        r.filepath = str(out)
        assert bpy.ops.render.render(write_still=True) == {"FINISHED"}
        print("Saved", fn, flush=True)
if mode == "clay":
    (D / "clay/cameras.json").write_text(json.dumps(records, indent=2))
