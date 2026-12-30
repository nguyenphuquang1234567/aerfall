"""Author the Thiên Kính effects library in Blender. Run from the game root.

The blade sweeps from the hand (u=0) to the oldest sample (u=1). For the
other three meshes u goes from impact to tip. v crosses a folded surface.
These are open two-sided FX membranes. The runtime reads local vertex
coordinates, not the display arrangement of the four objects in this file.
"""
import math
from pathlib import Path
import bpy

pi, sin, cos, exp = math.pi, math.sin, math.cos, math.exp
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/assets/zephyr.wake.glb"
BLEND = ROOT / "work/zephyr/Thien-Kinh-VFX.blend"
scene = bpy.context.scene
assert bpy.app.background and not bpy.data.filepath, "Use -b --factory-startup"
for obj in list(scene.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
scene.render.fps, scene.frame_start, scene.frame_end = 60, 1, 60
scene.world.color = (.004, .009, .035)
scene.view_settings.view_transform = 'Standard'
lib = bpy.data.collections.new("COL_FX_Inverted_Sea")
scene.collection.children.link(lib)
objects = []


def crest(x, c, w):
    return exp(-((x - c) / w) ** 2)


def studio_color(name, u, v):
    # A vertex-painted preview of the main value groups. Refraction, moving
    # foam, fragmentation, hot lines and grading run in the game shaders.
    if name == "Breaker":
        w = .4 * u + .23 * v + .11 * sin(9 * v + 7 * u)
        white = .9 * crest(u, .96, .09) + .57 * crest(v, .84 - .2 * u, .043)
    elif name == "Rift":
        w = .8 * crest(v, .69, .21)
        white = crest(v, .65, .096) + .76 * crest(v, .26, .048)
    elif name == "Foil":
        w = v ** 2 * (1 - u ** 2)
        white = 1.37 * crest(v, .84, .115) * crest(u, .22, .29)
    else:
        w = v ** 2 * (.7 + .25 * sin(11 * u))
        white = .81 * crest(v, .88 - .32 * u, .068)
    return (.009 + w * w * .065 + white, .016 + .61 * w + white,
            .103 + 1.26 * w + .84 * white, 1)


def sheet(name, length, width, shape, display):
    # Local X,Y,Z here match glTF/Three coordinates, +Y is up.
    def sample(i, j, phase=0):
        x, y, z = shape(i / length, j / width, phase)
        return x, -z, y
    pts, faces, uv, rgb = [], [], [], []
    for i in range(length + 1):
        for j in range(width + 1):
            u, v = i / length, j / width
            pts.append(sample(i, j))
            uv.append((u, 1 - v))
            rgb.append(studio_color(name, u, v))
            if i and j:
                k = len(pts) - 1
                faces.append((k-width-2, k-1, k, k-width-1))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(pts, [], faces)
    assert not mesh.validate()
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    lib.objects.link(ob)
    ob.location = display
    objects.append(ob)
    layer = mesh.uv_layers.new(name="Flow")
    for loop in mesh.loops:
        layer.uv[loop.index].vector = uv[loop.vertex_index]
    attr = mesh.color_attributes.new(name="Tint", type="FLOAT_COLOR", domain="POINT")
    for i, color in enumerate(rgb):
        attr.data[i].color = color
    mat = bpy.data.materials.new("M_" + name)
    mat.diffuse_color = studio_color(name, .42, .7)
    tree = mat.node_tree
    ink = tree.nodes.new("ShaderNodeVertexColor")
    ink.layer_name = "Tint"
    ink.location = (-380, 260)
    bs = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    tree.links.new(ink.outputs["Color"], bs.inputs["Base Color"])
    tree.links.new(ink.outputs["Color"], bs.inputs["Emission Color"])
    bs.inputs["Emission Strength"].default_value = .79
    bs.inputs["Metallic"].default_value = .31
    bs.inputs["Roughness"].default_value = .32
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    if name == "Breaker":
        ob.shape_key_add(name="Breaking crest")
        for phase, label, keys in [
            (-1, "Gather", [(1, 1), (6, .48), (19, 0), (60, 0)]),
            (1, "Runout", [(1, 0), (19, 0), (34, .29), (48, .87), (60, 1)]),
        ]:
            key = ob.shape_key_add(name=label, from_mix=False)
            for i, pt in enumerate(key.data):
                row, col = divmod(i, width + 1)
                pt.co = sample(row, col, phase)
            for f, k in keys:
                key.value = k
                key.keyframe_insert(data_path="value", frame=f)
    print(name, len(faces) * 2, "tris", len(pts), "verts")


def foil(u, v, _):
    # A drawn crescent with a cupped back and a heel, much wider under the
    # leading third. The undeformed centreline is removed when skinning it
    # onto the recorded blade path. Store the radial profile in local Y.
    bow = sin(pi * u) ** .63
    edge = .035 + .086 * bow + .09 * crest(u, .21, .17)
    sweep = (.98 - .68 * u) * (.028 + .97 * sin(pi * u ** .65) ** .63)
    notch = 1 - .33 * crest(u, .46, .09) - .39 * crest(u, .7, .056)
    y = edge - sweep * (1-v) * (notch + (1-notch) * v)
    z = bow * ((.18 - .4*u) * (v - .69) + .095 * sin(pi*v) - .043 * crest(v, .8, .16))
    return 3.6*u - 1.8, y + 2.9*u*(1-u), z


def rift(u, v, _):
    # A split-plane fracture, razor edge to dark bevel to a torn rear lip.
    w = (.019 + sin(pi*u) ** .93) * (.92 + .17 * sin(8*u))
    nick = .34 * crest(u,.32,.045) + .26 * crest(u,.81,.026)
    back = (1-v) ** 5 * (nick + .065*sin(39*u))
    y = (v - .53 + back) * w
    z = w * (.118 * (1 - abs(v-.53)*2) + .054 * sin(7*u + 4*v) - .063 * crest(v,.22,.08))
    return 3.6*u, y, z


def plume(u, v, _):
    # A banking wing with three stepped clefts in the lower web. It can be
    # pitched into the launch, unfurled in pairs, or caught by the dive.
    a = sin(pi*u)
    edge = (.25*sin(2*pi*u) - .46*a) * (1-u*.23)
    split = .56*crest(u,.59,.048) + .65*crest(u,.78,.037) + .38*crest(u,.365,.031)
    width = (.01+a**.81) * (1-.55*u) * (1-split*(1-v)**2)
    ridge = .08 * sin(pi*v) - .13 * crest(v,.71,.16)
    tilt = -.61 + 1.66*u
    y = edge + width * ((v-.52)*cos(tilt)-ridge*sin(tilt))
    z = .21*sin(2*pi*u)*a + width * ((v-.52)*sin(tilt)+ridge*cos(tilt))
    return 2.95*u, y, z


def breaker(u, v, phase):
    # A single advancing wall. All three poses have corresponding roots,
    # crests and spray fingers, so the lip can roll over and fall forward.
    w = 2*v-1
    swell = .45 + .55 * (1-w*w) ** .7
    fingers = (crest(v,.06,.044)*.24 + crest(v,.19,.061)*.45 +
               crest(v,.4,.097)*.63 + crest(v,.535,.035)*.32 +
               crest(v,.71,.078)*.51 + crest(v,.908,.029)*.27)
    tear = .09*sin(37*v+2) + .05*sin(71*v+u) + .031*sin(106*v-4*u)
    height = swell + (fingers + tear - .38) * u**2
    fold = (.13*sin(17*v+4*u)+.075*sin(36*v-5*u)+.033*sin(86*v+2*u))*u
    curl = crest(u,.93,.25)
    x = .59*u + .21*sin(pi*u) - .14*u**5 + .1*w*u + fold*.31
    y = (.092 + 1.21*u*u*(1.72-.99*u))*height + .045*fold
    z = (w*(.21+.85*u) + .22*u**2 + .045*sin(7*u+8*v)*u)
    x += .18*curl*height - .28*u**7
    y -= .087*u**8
    if phase < 0:
        x = x*.28 + .21*u**4 + .057*u
        y = (.11*u + .24*u**3)*height
        z = .45*z - .16*u**2
    elif phase > 0:
        x = x*1.18 + .98*u**2 + .16*u
        y = .03 + (.17*sin(pi*u) + .06*u) * height + .02*fold
        z = z*1.25 + .13*u
    y *= min(1., u*4.5)
    return 3.4*x, 3.4*y, 1.8*z


sheet("Foil", 64, 12, foil, (-2.15, 0, 3.12))
sheet("Rift", 24, 10, rift, (-3.97, 0, 1.86))
sheet("Plume", 40, 10, plume, (-3.66, 0, .76))
sheet("Breaker", 36, 60, breaker, (.05, 0, 0))
scene.frame_set(19)
for f, label in [(1, "Impact"), (6, "Lift"), (19, "Overturn"), (34, "Break"), (60, "Runout")]:
    scene.timeline_markers.new(label, frame=f)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.shading.type = 'SOLID'
            space.shading.color_type = 'VERTEX'
            space.shading.light = 'FLAT'
            space.shading.background_type = 'VIEWPORT'
            space.shading.background_color = (.006, .011, .032)
            space.region_3d.view_location = (0, 0, 1.75)
            space.region_3d.view_distance = 7.2
            space.region_3d.view_rotation = (cos(.68), sin(.68), 0, 0)
            space.region_3d.view_perspective = 'ORTHO'
bpy.context.view_layer.update()
for ob in objects:
    print(ob.name, "size", tuple(round(v, 4) for v in ob.dimensions))
    ob.select_set(True)
bpy.context.view_layer.objects.active = objects[-1]
bpy.context.preferences.filepaths.save_version = 0
assert bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True) == {'FINISHED'}
assert bpy.ops.export_scene.gltf(filepath=str(OUT), export_format='GLB',
    export_yup=True, use_selection=True, export_materials='NONE', export_normals=False,
    export_morph=True, export_morph_normal=False, export_animations=False,
    export_texcoords=True, export_vertex_color='NONE') == {'FINISHED'}
print("Saved", OUT, OUT.stat().st_size, "bytes")
