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


def sheet(name, length, width, shape, display, back_rows=0):
    # Local X,Y,Z here match glTF/Three coordinates, +Y is up.
    def station(i):
        return .75*i/back_rows if i < 0 else i/length

    def sample(i, j, phase=0):
        x, y, z = shape(station(i), j / width, phase)
        return x, -z, y
    pts, faces, uv, rgb = [], [], [], []
    for i in range(-back_rows, length + 1):
        for j in range(width + 1):
            u, v = station(i), j / width
            pts.append(sample(i, j))
            uv.append((u, 1 - v))
            rgb.append(studio_color(name, abs(u), v))
            if i > -back_rows and j:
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
        # Preview a section through the main breaker. At runtime the
        # sections either side of it roll over at slightly different times.
        def ease(a, b, t):
            k = min(1., max(0., (t-a) / (b-a)))
            return k*k*(3-2*k)

        for index, (phase, label) in enumerate([(-1, "Gather"), (1, "Barrel"), (2, "Impact"), (3, "Runout")]):
            key = ob.shape_key_add(name=label, from_mix=False)
            for i, pt in enumerate(key.data):
                row, col = divmod(i, width + 1)
                pt.co = sample(row-back_rows, col, phase)
            for f in range(1, 61):
                t = (f-1)/59
                roll = ease(.14, .54, t)
                fall = ease(.36, .69, t)
                wash = ease(.51, 1.09, t)
                key.value = (1-ease(-.055, .34, t), roll-fall, fall-wash, wash)[index]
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


# Sections in the direction of travel. The same material points on the
# backwash, face, crown and lip are tracked through all five shapes. The
# curled profile doubles back in X so air can actually pass under the lip.
SECTIONS = {
    -1: [(0, 0), (.15,.03), (.36,.11), (.57,.28), (.65,.46), (.56,.64),
         (.45,.76), (.32,.81), (.24,.74)],
     0: [(0, 0), (.95,.055), (1.71,.15), (1.79,.57), (1.47,1.38), (1.17,2.26),
         (1.14,2.97), (1.36,3.36), (1.86,3.54)],
     1: [(.21,0), (1.31,.06), (2.27,.18), (2.22,.61), (1.85,1.46), (1.78,2.32),
         (2.31,2.94), (3.04,2.78), (3.36,1.9)],
     2: [(.84,0), (1.59,.055), (2.09,.15), (2.38,.43), (2.52,.8), (2.82,1.11),
         (3.39,1.16), (3.88,.78), (4.06,.065)],
     3: [(1.49,0), (2.15,.06), (2.76,.12), (3.36,.1), (3.93,.14), (4.45,.19),
         (4.87,.31), (5.24,.22), (5.6,.045)],
}


def breaker(u, v, phase):
    if u < 0:
        # The inclined back climbs from the wake into the underside of
        # the crown. Both sides meet at |u|=.75 even as the lip rolls out.
        root = breaker(0, v, phase)
        x, y, z = breaker(.75, v, phase)
        k = -u/.75
        belly = k*(1-k)
        return (root[0] + k*(x-root[0]) - .61*belly,
                y*k*(.19+.81*k) + .09*belly*sin(16*v+phase),
                root[2] + k*(z-root[2]) + belly*(2*v-1))
    # Catmull-Rom interpolation of an open cross-section, clamped at the ends.
    profile = SECTIONS[phase]
    i = min(int(u*8), 7)
    t = u*8-i
    def interpolate(axis):
        a, b, c, d = (profile[min(8, max(0, j))][axis] for j in range(i-1, i+3))
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))

    x, y = interpolate(0), interpolate(1)
    w = 2*v-1
    lip = u**5
    # Swells travel on a bowed front. Fine corrugations grow into tongues
    # of water as the lip pitches over, then fan out onto the floor.
    shoulder = .34 + .66 * (1-w*w)**.78
    swell = .094*sin(13*v+1.2) + .061*sin(23*v-.6)
    comb = (.071*sin(38*v+1.7+.83*phase) + .043*sin(68*v+3*u-.97*phase)
            + .026*sin(101*v-4*u+1.74*phase))
    finger = .28*crest(v,.31,.032) + .18*crest(v,.73,.045) - .14*crest(v,.46,.057)
    x *= 1-.15*w*w + u*.048*sin(11*v-3*u)
    x += (.35*u+.4*lip)*(comb+finger)*(1+.24*phase)
    y *= shoulder * (1+swell*u+.82*comb*u*u+finger*lip*.43)
    breadth = {-1:.64, 0:1.75, 1:1.97, 2:2.23, 3:2.83}[phase]
    z = breadth*(w*(.59+.54*sin(u*2.16))+.09*u*u+.04*sin(8*v+6*u)*u)
    return x, y, z


sheet("Foil", 64, 12, foil, (-2.15, 0, 3.12))
sheet("Rift", 24, 10, rift, (-3.97, 0, 1.86))
sheet("Plume", 40, 10, plume, (-3.66, 0, .76))
sheet("Breaker", 36, 60, breaker, (.05, 0, 0), back_rows=10)
scene.frame_set(19)
for f, label in [(1, "Gather"), (6, "Lift"), (19, "Overturn"), (28, "Barrel"), (39, "Impact"), (60, "Runout")]:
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
